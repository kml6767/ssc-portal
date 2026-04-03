const express = require('express');
const router = express.Router();
const { getProfile, getSlip, updateProfile, getAdmitCard, getStatus, submitInternshipApplication } = require('../controllers/candidate.controller');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/profile',    authMiddleware, getProfile);
router.put('/profile',    authMiddleware, updateProfile);

router.get('/slip',       authMiddleware, getSlip);
router.get('/admit-card', authMiddleware, getAdmitCard);
router.get('/status',     authMiddleware, getStatus);

router.post('/internship/application', authMiddleware, upload.fields([{ name: 'resume', maxCount: 1 }]), submitInternshipApplication);
router.put('/internship/application',  authMiddleware, upload.fields([{ name: 'resume', maxCount: 1 }]), submitInternshipApplication);

module.exports = router;
