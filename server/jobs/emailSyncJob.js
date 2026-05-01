const logger = require('../utils/logger');
const { syncAllConnectedUsers } = require('../services/gmailService');

const TEN_MINUTES_MS = 10 * 60 * 1000;
let timer = null;
let running = false;

async function runEmailSyncCycle() {
  if (running) {
    logger.warn('Email sync skipped because previous cycle is still running');
    return;
  }

  running = true;
  try {
    const results = await syncAllConnectedUsers();
    const totals = results.reduce(
      (acc, row) => {
        if (row.error) {
          acc.errors += 1;
          return acc;
        }
        acc.users += 1;
        acc.inserted += row.inserted || 0;
        acc.duplicates += row.duplicates || 0;
        acc.skipped += row.skipped || 0;
        return acc;
      },
      { users: 0, inserted: 0, duplicates: 0, skipped: 0, errors: 0 }
    );
    logger.info('Email sync cycle completed', totals);
  } catch (err) {
    logger.error('Email sync cycle failed', { error: err.message });
  } finally {
    running = false;
  }
}

function startEmailSyncJob() {
  if (timer) return;
  timer = setInterval(runEmailSyncCycle, TEN_MINUTES_MS);
  setTimeout(runEmailSyncCycle, 15 * 1000);
  logger.info('Email sync job scheduled every 10 minutes');
}

module.exports = { startEmailSyncJob, runEmailSyncCycle };
