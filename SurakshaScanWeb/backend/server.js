/**
 * SurakshaScan – Backend Server
 * Entry point: Express.js server with CORS, rate limiting, and scan routes
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const scanRoutes  = require('./routes/scanRoutes');
const rateLimiter = require('./middleware/rateLimiter');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── MIDDLEWARE ──────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '10kb' }));

// Serve frontend statically (optional: for production)
app.use(express.static(path.join(__dirname, '../frontend')));

// ── ROUTES ──────────────────────────────────────
app.use('/scan', rateLimiter);
app.use('/scan', scanRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all → serve frontend (Express 5 requires named wildcard)
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── ERROR HANDLER ───────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ── START ───────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════╗');
  console.log('  ║   🛡️  SurakshaScan Backend        ║');
  console.log(`  ║   Running on http://localhost:${PORT}  ║`);
  console.log('  ╚══════════════════════════════════╝');
  console.log('');
  console.log('  → Scanner:  POST /scan');
  console.log('  → Health:   GET  /health');
  console.log('');
});

module.exports = app;