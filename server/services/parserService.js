const logger = require('../utils/logger');

const EXPENSE_KEYWORDS = ['debited', 'spent', 'paid', 'sent', 'purchase', 'charged'];
const INCOME_KEYWORDS = ['credited', 'received', 'refund', 'cashback', 'deposited'];

function normalizeAmount(raw) {
  if (!raw) return null;
  const cleaned = String(raw).replace(/[, ]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function inferType(text) {
  const lower = text.toLowerCase();
  if (EXPENSE_KEYWORDS.some((k) => lower.includes(k))) return 'expense';
  if (INCOME_KEYWORDS.some((k) => lower.includes(k))) return 'income';
  return null;
}

function extractAmount(text) {
  const inrPatterns = [
    /(?:₹|inr|rs\.?)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:₹|inr|rs\.?)/i,
  ];
  for (const re of inrPatterns) {
    const match = text.match(re);
    if (match?.[1]) {
      const amount = normalizeAmount(match[1]);
      if (amount) return amount;
    }
  }
  return null;
}

function extractMerchant(text) {
  const match = text.match(
    /(?:at|to|from|via)\s+([a-z0-9&][a-z0-9& .,'_-]{1,45})/i
  );
  if (!match?.[1]) return 'Unknown';
  return match[1].trim();
}

function extractBank(from, subject, body) {
  const combined = `${from || ''} ${subject || ''} ${body || ''}`.toLowerCase();
  const banks = ['hdfc', 'icici', 'sbi', 'axis', 'kotak', 'idfc', 'yes bank', 'paytm', 'phonepe', 'gpay'];
  const found = banks.find((b) => combined.includes(b));
  if (!found) return null;
  return found
    .split(' ')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(' ');
}

function parseWithRegex(email) {
  const text = `${email.subject || ''}\n${email.snippet || ''}\n${email.body || ''}`;
  const amount = extractAmount(text);
  const type = inferType(text);

  if (!amount || !type) return null;

  return {
    amount,
    type,
    merchant_name: extractMerchant(text),
    bank_name: extractBank(email.from, email.subject, email.body),
    date: email.internalDate
      ? new Date(Number(email.internalDate)).toISOString()
      : new Date().toISOString(),
    confidence: 'regex',
  };
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    const block = raw.match(/\{[\s\S]*\}/);
    if (!block) return null;
    try {
      return JSON.parse(block[0]);
    } catch {
      return null;
    }
  }
}

async function parseWithGemini(email) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    'Extract one financial transaction from this email and return ONLY valid JSON.',
    'JSON keys: amount(number), type("income"|"expense"), merchant_name(string), bank_name(string|null), date(ISO string|null).',
    'If unknown merchant use "Unknown". If data is not a transaction, return {"skip": true}.',
    '',
    `From: ${email.from || ''}`,
    `Subject: ${email.subject || ''}`,
    `Snippet: ${email.snippet || ''}`,
    `Body: ${email.body || ''}`,
  ].join('\n');

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 },
      }),
    }
  );

  if (!response.ok) {
    logger.warn('Gemini parse request failed', { status: response.status });
    return null;
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = safeJsonParse(text);
  if (!parsed || parsed.skip) return null;

  const amount = normalizeAmount(parsed.amount);
  const type = parsed.type === 'income' || parsed.type === 'expense' ? parsed.type : null;
  if (!amount || !type) return null;

  return {
    amount,
    type,
    merchant_name: parsed.merchant_name || 'Unknown',
    bank_name: parsed.bank_name || null,
    date: parsed.date ? new Date(parsed.date).toISOString() : new Date().toISOString(),
    confidence: 'gemini',
  };
}

async function parseEmailTransaction(email) {
  const regexParsed = parseWithRegex(email);
  if (regexParsed) return regexParsed;

  try {
    const aiParsed = await parseWithGemini(email);
    if (aiParsed) return aiParsed;
  } catch (err) {
    logger.warn('Gemini parser failed', { error: err.message });
  }

  return null;
}

module.exports = { parseEmailTransaction };
