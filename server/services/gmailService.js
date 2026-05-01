const crypto = require('crypto');
const { google } = require('googleapis');
const { supabaseAdmin } = require('../config/db');
const { encryptText, decryptText } = require('../utils/crypto');
const logger = require('../utils/logger');
const { parseEmailTransaction } = require('./parserService');
const { saveParsedTransactions } = require('./transactionService');

const TXN_KEYWORDS = ['debited', 'credited', 'spent', 'transaction', 'upi', 'card', 'received'];
const EXCLUDE_KEYWORDS = ['unsubscribe', 'newsletter', 'offer', 'sale', 'promo', 'promotion'];

function getOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('Missing Google OAuth env vars');
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

function stateSecret() {
  return process.env.TOKEN_ENCRYPTION_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
}

function signState(payload) {
  const secret = stateSecret();
  if (!secret) throw new Error('Missing state secret');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyState(stateToken) {
  const secret = stateSecret();
  if (!secret || !stateToken?.includes('.')) return null;
  const [body, sig] = stateToken.split('.');
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  if (sig !== expected) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  if (!payload?.userId || !payload?.exp || Date.now() > payload.exp) return null;
  return payload;
}

async function getUserGmailAuthRow(userId) {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, email, gmail_connected, gmail_connected_email, gmail_access_token_encrypted, gmail_refresh_token_encrypted, gmail_token_expiry, gmail_last_sync')
    .eq('id', userId)
    .single();
  if (error || !data) throw new Error(error?.message || 'User not found');
  return data;
}

function getHeader(headers, name) {
  const target = (headers || []).find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return target?.value || '';
}

function decodeBase64Url(value) {
  if (!value) return '';
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function collectBodyText(payload) {
  if (!payload) return '';
  if (payload.body?.data) return decodeBase64Url(payload.body.data);
  if (!payload.parts?.length) return '';
  return payload.parts.map((p) => collectBodyText(p)).join('\n');
}

function isRelevantEmail(email) {
  if (email.labelIds?.includes('SPAM') || email.labelIds?.includes('CATEGORY_PROMOTIONS')) {
    return false;
  }
  const fullText = `${email.subject || ''} ${email.snippet || ''} ${email.body || ''} ${email.from || ''}`.toLowerCase();
  const include = TXN_KEYWORDS.some((k) => fullText.includes(k));
  if (!include) return false;

  // Only check exclude keywords against subject + from (not body/snippet),
  // because bank alert emails often have "unsubscribe" in their footer boilerplate.
  const headerText = `${email.subject || ''} ${email.from || ''}`.toLowerCase();
  const exclude = EXCLUDE_KEYWORDS.some((k) => headerText.includes(k));
  return !exclude;
}

async function persistTokens(userId, tokens) {
  const updates = {
    gmail_connected: true,
    updated_at: new Date().toISOString(),
  };

  if (tokens.access_token) updates.gmail_access_token_encrypted = encryptText(tokens.access_token);
  if (tokens.refresh_token) updates.gmail_refresh_token_encrypted = encryptText(tokens.refresh_token);
  if (tokens.expiry_date) updates.gmail_token_expiry = new Date(tokens.expiry_date).toISOString();

  await supabaseAdmin.from('users').update(updates).eq('id', userId);
}

async function getConnectUrl(userId, returnTo) {
  const oauth2Client = getOAuthClient();
  const state = signState({
    userId,
    returnTo: returnTo || '/settings',
    exp: Date.now() + 10 * 60 * 1000,
  });

  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/gmail.readonly', 'openid', 'email', 'profile'],
    include_granted_scopes: true,
    state,
  });
}

async function completeOauthCallback(code, state) {
  const payload = verifyState(state);
  if (!payload) throw new Error('Invalid or expired OAuth state');

  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  if (!tokens?.access_token) throw new Error('No access token returned from Google');

  oauth2Client.setCredentials(tokens);
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  const me = await oauth2.userinfo.get();

  await persistTokens(payload.userId, tokens);
  await supabaseAdmin
    .from('users')
    .update({
      gmail_connected_email: me.data.email || null,
      gmail_connected: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', payload.userId);

  return payload;
}

async function getAuthenticatedGmailClient(userRow) {
  const oauth2Client = getOAuthClient();
  const accessToken = userRow.gmail_access_token_encrypted
    ? decryptText(userRow.gmail_access_token_encrypted)
    : null;
  const refreshToken = userRow.gmail_refresh_token_encrypted
    ? decryptText(userRow.gmail_refresh_token_encrypted)
    : null;

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
    expiry_date: userRow.gmail_token_expiry ? new Date(userRow.gmail_token_expiry).getTime() : undefined,
  });

  await oauth2Client.getAccessToken();
  if (oauth2Client.credentials?.access_token) {
    await persistTokens(userRow.id, oauth2Client.credentials);
  }

  return google.gmail({ version: 'v1', auth: oauth2Client });
}

async function fetchIncrementalEmails(userRow) {
  const gmail = await getAuthenticatedGmailClient(userRow);
  const afterDate = userRow.gmail_last_sync
    ? Math.floor(new Date(userRow.gmail_last_sync).getTime() / 1000)
    : Math.floor((Date.now() - 90 * 24 * 60 * 60 * 1000) / 1000);

  const query = `(debited OR credited OR spent OR transaction OR upi OR card) after:${afterDate} -category:promotions -label:spam`;

  let pageToken;
  const messages = [];

  do {
    const listRes = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      pageToken,
      maxResults: 100,
    });

    const batch = listRes.data.messages || [];
    messages.push(...batch);
    pageToken = listRes.data.nextPageToken;
  } while (pageToken);

  const detailed = [];
  for (const message of messages) {
    const msgRes = await gmail.users.messages.get({ userId: 'me', id: message.id, format: 'full' });
    const data = msgRes.data;
    const subject = getHeader(data.payload?.headers, 'subject');
    const from = getHeader(data.payload?.headers, 'from');
    const body = collectBodyText(data.payload).slice(0, 8000);
    const normalized = {
      id: data.id,
      threadId: data.threadId,
      snippet: data.snippet || '',
      subject,
      from,
      body,
      labelIds: data.labelIds || [],
      internalDate: data.internalDate,
    };
    if (isRelevantEmail(normalized)) {
      detailed.push(normalized);
    }
  }

  return detailed;
}

async function syncUserEmails(userId) {
  const user = await getUserGmailAuthRow(userId);
  if (!user.gmail_connected) return { userId, processed: 0, inserted: 0, duplicates: 0, skipped: 0 };

  const emails = await fetchIncrementalEmails(user);
  const parsedItems = [];
  let skipped = 0;

  for (const email of emails) {
    const parsed = await parseEmailTransaction(email);
    if (!parsed || !parsed.amount || !parsed.type) {
      skipped += 1;
      continue;
    }
    parsedItems.push({ email, parsed });
  }

  const saveStats = await saveParsedTransactions(userId, parsedItems);
  const nowIso = new Date().toISOString();
  await supabaseAdmin
    .from('users')
    .update({ gmail_last_sync: nowIso, updated_at: nowIso })
    .eq('id', userId);

  return {
    userId,
    processed: emails.length,
    inserted: saveStats.inserted,
    duplicates: saveStats.duplicates,
    skipped: saveStats.skipped + skipped,
  };
}

async function syncAllConnectedUsers() {
  const { data: users, error } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('gmail_connected', true)
    .not('gmail_refresh_token_encrypted', 'is', null);

  if (error) {
    throw new Error(error.message);
  }

  const rows = users || [];
  const results = [];
  const concurrency = 3;
  let cursor = 0;

  async function worker() {
    while (cursor < rows.length) {
      const index = cursor++;
      const user = rows[index];
      try {
        const stats = await syncUserEmails(user.id);
        results.push(stats);
      } catch (err) {
        logger.warn('Email sync failed for user', { userId: user.id, error: err.message });
        results.push({ userId: user.id, error: err.message });
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, rows.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function getGmailStatus(userId) {
  const user = await getUserGmailAuthRow(userId);
  return {
    connected: !!user.gmail_connected,
    connected_email: user.gmail_connected_email || null,
    last_sync: user.gmail_last_sync || null,
  };
}

async function disconnectGmail(userId) {
  const nowIso = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from('users')
    .update({
      gmail_connected: false,
      gmail_access_token_encrypted: null,
      gmail_refresh_token_encrypted: null,
      gmail_token_expiry: null,
      gmail_connected_email: null,
      updated_at: nowIso,
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}

module.exports = {
  getConnectUrl,
  completeOauthCallback,
  getGmailStatus,
  disconnectGmail,
  syncUserEmails,
  syncAllConnectedUsers,
};
