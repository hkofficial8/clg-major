// ─────────────────────────────────────────────────────────────
// Server Entry Point  —  server.js
//
// Loads env vars, imports the configured Express app,
// and starts listening on the configured port.
// ─────────────────────────────────────────────────────────────

// 1. Load environment variables FIRST (before anything else imports them)
require('dotenv').config();

const app = require('./app');
const logger = require('./utils/logger');
const { startEmailSyncJob } = require('./jobs/emailSyncJob');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logger.info(`✅  SpendFlow server listening on http://localhost:${PORT}`);
  logger.info(`📦  Environment: ${process.env.NODE_ENV || 'development'}`);
  startEmailSyncJob();
});
