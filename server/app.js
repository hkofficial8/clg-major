// ─────────────────────────────────────────────────────────────
// Express Application  —  app.js (v2)
//
// v2 IMPROVEMENTS:
//   ✅ General rate limiting on all API routes
//   ✅ Security headers hardened
//   ✅ No passport.js references
// ─────────────────────────────────────────────────────────────

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// ── Import routes ──
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const billRoutes = require('./routes/billRoutes');
const gmailRoutes = require('./routes/gmailRoutes');
const emailRoutes = require('./routes/emailRoutes');
const accountRoutes = require('./routes/accountRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const networthRoutes = require('./routes/networthRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const categorizationRoutes = require('./routes/categorizationRoutes');
const sightRoutes = require('./routes/sightRoutes');

// ── Import middleware ──
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');
const { generalLimiter } = require('./middlewares/rateLimiter');

const app = express();

// ═══════════════════════════════════════
// 1. GLOBAL MIDDLEWARE
// ═══════════════════════════════════════

// Security headers
app.use(helmet());

// CORS — allow the frontend origin
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON request bodies (limit size to prevent abuse)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// HTTP request logger
app.use(morgan('dev'));

// General rate limiting on all API routes
app.use('/api', generalLimiter);

// ═══════════════════════════════════════
// 2. HEALTH CHECK
// ═══════════════════════════════════════

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'SpendFlow API is running 🚀',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ═══════════════════════════════════════
// 3. API ROUTES
// ═══════════════════════════════════════

app.use('/api/auth', authRoutes);         // auth routes have additional strict rate limiting
app.use('/api/transactions', transactionRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/gmail', gmailRoutes);
app.use('/api/emails', emailRoutes);      // demo route
app.use('/api/accounts', accountRoutes);   // bank account management
app.use('/api/dashboard', dashboardRoutes); // dashboard-only aggregates
app.use('/api/networth', networthRoutes);  // net worth tracking
app.use('/api/analytics', analyticsRoutes); // financial analytics (linked, non-excluded, post-tracking-start)
app.use('/api/categorization', categorizationRoutes); // broad categories + budgets + Categorization dashboard
app.use('/api/sight', sightRoutes); // Smart Insights (heuristic sight feed)

// ═══════════════════════════════════════
// 4. ERROR HANDLING (must be LAST)
// ═══════════════════════════════════════

app.use(notFound);
app.use(errorHandler);

module.exports = app;
