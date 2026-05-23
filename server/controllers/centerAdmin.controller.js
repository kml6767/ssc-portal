const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const CenterAdmin = require('../models/CenterAdmin');

const signCenterAdminToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

// ── Center Admin Login ────────────────────────────────────────────────────────

exports.centerAdminLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const admin = await CenterAdmin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, admin.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = signCenterAdminToken({
      id: admin._id,
      username: admin.username,
      centerCode: admin.centerCode,
      role: 'center-admin'
    });

    res.json({
      success: true,
      token,
      username: admin.username,
      centerCode: admin.centerCode
    });
  } catch (err) {
    next(err);
  }
};

// ── Center Admin Profile ──────────────────────────────────────────────────────

exports.getCenterAdminProfile = async (req, res, next) => {
  try {
    const admin = await CenterAdmin.findById(req.centerAdmin.id).select('-password');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Center admin not found' });
    }
    res.json({ success: true, data: admin });
  } catch (err) {
    next(err);
  }
};
