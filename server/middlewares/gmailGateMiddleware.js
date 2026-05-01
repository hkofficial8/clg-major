const { supabaseAdmin } = require('../config/db');
const { isAdminUser } = require('../utils/adminUser');

const DEV_BYPASS_EMAIL = 'dev@spendflow.local';

const requireGmailConnected = async (req, res, next) => {
  try {
    if (req.user?.email === DEV_BYPASS_EMAIL) {
      return next();
    }
    if (isAdminUser(req.user)) {
      return next();
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .select('gmail_connected')
      .eq('id', req.user.id)
      .single();

    if (error) {
      return next(error);
    }

    if (!data?.gmail_connected) {
      return res.status(403).json({
        success: false,
        requiresGmail: true,
        message: 'Connect Gmail to fetch your financial data',
      });
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = { requireGmailConnected, DEV_BYPASS_EMAIL };
