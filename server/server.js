require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const authRoutes      = require('./routes/auth.routes');
const candidateRoutes = require('./routes/candidate.routes');
const adminRoutes     = require('./routes/admin.routes');
const errorHandler    = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1); // Fixes rate-limit error on Render

// ── Middleware ────────────────────────────────────────────────────────────

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5177',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ────────────────────────────────────────────────────────────────

app.use('/api/auth',      authRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/admin',     adminRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── Global Error Handler ──────────────────────────────────────────────────

app.use(errorHandler);

// ── Database + Start ──────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/starparth_portal';

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected:', MONGO_URI);
    app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
 
 
