const express = require('express');
const cors = require('cors');
const { initializeDb } = require('./db');
const reviewsRouter = require('./routes/reviews');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'PRS API is running', timestamp: new Date().toISOString() });
});

app.use('/api/reviews', reviewsRouter);

app.use((req, res) => res.status(404).json({ success: false, message: `Route ${req.path} not found` }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Initialize DB then start server
initializeDb().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ PRS Backend running on http://localhost:${PORT}`);
    console.log(`📋 API: http://localhost:${PORT}/api/reviews`);
  });
}).catch(err => {
  console.error('❌ Failed to initialize database:', err);
  process.exit(1);
});

module.exports = app;
