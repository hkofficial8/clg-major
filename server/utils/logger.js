// ─────────────────────────────────────────────────────────────
// Winston Logger  —  console + file transports
// Usage:  const logger = require('../utils/logger');
//         logger.info('Server started');
//         logger.error('Something broke', { details: err });
// ─────────────────────────────────────────────────────────────

const { createLogger, format, transports } = require('winston');
const path = require('path');

const logger = createLogger({
  // Use 'debug' in development, 'info' in production
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',

  // Combine timestamp + json for structured logging
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),          // capture stack traces
    format.json()
  ),

  defaultMeta: { service: 'spendflow-api' },  // tag every log entry

  transports: [
    // ── Write errors to their own file ──
    new transports.File({
      filename: path.join(__dirname, '..', 'logs', 'error.log'),
      level: 'error',
      maxsize: 5_242_880,   // 5 MB
      maxFiles: 5,
    }),

    // ── Write everything to a combined file ──
    new transports.File({
      filename: path.join(__dirname, '..', 'logs', 'combined.log'),
      maxsize: 5_242_880,
      maxFiles: 5,
    }),
  ],
});

// ── In development, also log to the console with colours ──
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new transports.Console({
      format: format.combine(
        format.colorize(),
        format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length > 1
            ? `  ${JSON.stringify(meta)}`
            : '';
          return `[${timestamp}] ${level}: ${message}${metaStr}`;
        })
      ),
    })
  );
}

module.exports = logger;
