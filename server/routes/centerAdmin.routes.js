const express = require('express');
const router = express.Router();

const {
  centerAdminLogin,
  getCenterAdminProfile
} = require('../controllers/centerAdmin.controller');

const {
  getConfig, getCenters,
  getCenterShiftCandidates, downloadCenterShiftZip, generateAttendanceSheet
} = require('../controllers/examConfig.controller');

const centerAdminMiddleware = require('../middleware/centerAdminMiddleware');

// Middleware to enforce center admin can only query their own center
const enforceOwnCenter = (req, res, next) => {
  if (req.centerAdmin && req.centerAdmin.centerCode) {
    req.query.centerCode = req.centerAdmin.centerCode;
  }
  next();
};

// Public
router.post('/login', centerAdminLogin);

// Protected (center-admin token required)
router.get('/profile', centerAdminMiddleware, getCenterAdminProfile);

// Core Data endpoints for Center Dashboard
router.get('/config/:type', centerAdminMiddleware, getConfig);
router.get('/centers/:type', centerAdminMiddleware, getCenters);

// Center-specific operations (enforceOwnCenter prevents accessing other centers)
router.get('/center-candidates/:type', centerAdminMiddleware, enforceOwnCenter, getCenterShiftCandidates);
router.get('/center-zip/:type', centerAdminMiddleware, enforceOwnCenter, downloadCenterShiftZip);
router.get('/attendance-sheet/:type', centerAdminMiddleware, enforceOwnCenter, generateAttendanceSheet);

module.exports = router;
