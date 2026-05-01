// ─────────────────────────────────────────────────────────────
// Account Controller
//
// Handles CRUD for bank_accounts.
//   POST   /api/accounts     → createAccount
//   GET    /api/accounts     → getAccounts
//   PUT    /api/accounts/:id → updateAccount
//   DELETE /api/accounts/:id → deactivateAccount
// ─────────────────────────────────────────────────────────────

const accountService = require('../services/accountService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { isAdminUser } = require('../utils/adminUser');
const {
  isAdminDemoAccountId,
  buildAdminDummyBankAccounts,
} = require('../lib/adminDummyBankAccounts');

const createAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const account = await accountService.createAccount(userId, req.body);
    return sendSuccess(res, 'Bank account created', { account }, 201);
  } catch (err) {
    if (err.statusCode === 400) {
      return sendError(res, err.message, 400);
    }
    next(err);
  }
};

const getAccounts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    let accounts = await accountService.getAccounts(userId);
    if (isAdminUser(req.user)) {
      accounts = [...buildAdminDummyBankAccounts(userId), ...accounts];
    }
    return sendSuccess(res, 'Accounts retrieved', { accounts });
  } catch (err) {
    next(err);
  }
};

const updateAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (isAdminDemoAccountId(id)) {
      return sendError(res, 'Demo bank accounts cannot be edited', 400);
    }

    const updated = await accountService.updateAccount(userId, id, req.body);
    if (!updated) return sendError(res, 'Account not found', 404);

    return sendSuccess(res, 'Account updated', { account: updated });
  } catch (err) {
    if (err.statusCode === 400) {
      return sendError(res, err.message, 400);
    }
    next(err);
  }
};

const deactivateAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (isAdminDemoAccountId(id)) {
      return sendError(res, 'Demo bank accounts cannot be deleted', 400);
    }

    const deactivated = await accountService.deactivateAccount(userId, id);
    if (!deactivated) return sendError(res, 'Account not found or already deactivated', 404);

    return sendSuccess(res, 'Account deactivated');
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// GET /api/accounts/onboarding-status
//
// Returns whether user has completed onboarding
// (i.e. has at least 1 bank account).
// ════════════════════════════════════════
const getOnboardingStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const accounts = await accountService.getAccounts(userId);

    const hasAccounts = accounts.length > 0 || isAdminUser(req.user);
    const setupDate =
      accounts.length > 0
        ? accounts
            .reduce((earliest, a) => {
              const d = new Date(a.created_at);
              return d < earliest ? d : earliest;
            }, new Date(accounts[0].created_at))
            .toISOString()
        : null;

    return sendSuccess(res, 'Onboarding status', {
      hasAccounts,
      accountCount: accounts.length,
      setupDate,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createAccount,
  getAccounts,
  updateAccount,
  deactivateAccount,
  getOnboardingStatus,
};
