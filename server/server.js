require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');

const authRoutes      = require('./routes/auth.routes');
const candidateRoutes = require('./routes/candidate.routes');
const adminRoutes     = require('./routes/admin.routes');
const centerAdminRoutes = require('./routes/centerAdmin.routes');
const errorHandler    = require('./middleware/errorHandler');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────

// Security Headers
app.use(helmet({
  crossOriginResourcePolicy: false, // Allow cross-origin images to load if needed
}));

// Sanitize data (prevent NoSQL injection)
app.use(mongoSanitize());

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS 
      ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()) 
      : ['http://localhost:5173']; // default fallback
      
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else if (!process.env.ALLOWED_ORIGINS && origin.startsWith('http://localhost:')) {
      callback(null, true); // Fallback for dev if env is not configured yet
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ────────────────────────────────────────────────────────────────

app.use('/api/auth',         authRoutes);
app.use('/api/candidate',    candidateRoutes);
app.use('/api/admin',        adminRoutes);
app.use('/api/center-admin', centerAdminRoutes);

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
 
 
