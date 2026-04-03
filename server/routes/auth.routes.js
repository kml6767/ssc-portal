const express = require('express');
const router = express.Router();
const {
  sendOtp, verifyOtp,
  registerInternshipAccount, registerExam, registerExamPartial,
  login, forgotPassword, resetPassword,
} = require('../controllers/auth.controller');
const { otpLimiter, loginLimiter } = require('../middleware/rateLimiter');

const upload = require('../middleware/uploadMiddleware');

const examUploadFields = upload.fields([
  { name: 'photograph', maxCount: 1 },
  { name: 'signature', maxCount: 1 },
  { name: 'idProofDoc', maxCount: 1 },
  { name: 'cert10th', maxCount: 1 },
  { name: 'categoryCert', maxCount: 1 },
  { name: 'livePhoto', maxCount: 1 },
  { name: 'highestQualificationDoc', maxCount: 1 }
]);

router.post('/send-otp',               otpLimiter,   sendOtp);
router.post('/verify-otp',                           verifyOtp);
router.post('/register/internship/account',          registerInternshipAccount);
router.post('/register/exam/account',                registerExamPartial);
router.post('/register/exam',          examUploadFields, registerExam);
router.post('/login',                  loginLimiter, login);
router.post('/forgot-password',        otpLimiter,   forgotPassword);
router.post('/reset-password',                       resetPassword);

module.exports = router;
