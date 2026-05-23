const express = require('express');
const router = express.Router();
const {
  adminLogin, getStats, getInternshipApplicants, getExamApplicants,
  updateInternshipStatus, updateExamStatus,
  getInternshipDetails, getExamDetails,
  deleteInternshipApplicant, deleteExamApplicant,
  setEditWindow, setGlobalEditWindow, uploadDummyData, deleteDummyData, uploadCenterAdminsCSV, bulkUpdateStatus
} = require('../controllers/admin.controller');

const {
  getConfig, updateConfig, getCenters, uploadCentersCSV, updateCenter, deleteCenter,
  allocateCenters, generateBulkAdmitCards, releaseAdmitCards,
  getCenterShiftCandidates, downloadCenterShiftZip,
  getCityCandidateCount, reallocateCenters, getUnallocatedCandidates,
  generateAttendanceSheet
} = require('../controllers/examConfig.controller');

const adminMiddleware = require('../middleware/adminMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');

router.post('/login', loginLimiter, adminLogin);
router.get('/stats', adminMiddleware, getStats);
router.get('/internship-applicants', adminMiddleware, getInternshipApplicants);
router.get('/exam-applicants', adminMiddleware, getExamApplicants);
router.patch('/:type/bulk-status', adminMiddleware, bulkUpdateStatus);
router.patch('/internship/:id/status', adminMiddleware, updateInternshipStatus);
router.patch('/exam/:id/status', adminMiddleware, updateExamStatus);
router.get('/internship/:id', adminMiddleware, getInternshipDetails);
router.get('/exam/:id', adminMiddleware, getExamDetails);
router.delete('/internship/:id', adminMiddleware, deleteInternshipApplicant);
router.delete('/exam/:id', adminMiddleware, deleteExamApplicant);
router.patch('/:type/:id/edit-window', adminMiddleware, setEditWindow);
router.post('/:type/global-edit-window', adminMiddleware, setGlobalEditWindow);
router.get('/config/:type', adminMiddleware, getConfig);
router.put('/config/:type', adminMiddleware, updateConfig);
router.get('/centers/:type', adminMiddleware, getCenters);
router.post('/centers/:type', adminMiddleware, upload.single('csvFile'), uploadCentersCSV);
router.patch('/centers/:type/:centerId', adminMiddleware, updateCenter);
router.delete('/centers/:type/:centerId', adminMiddleware, deleteCenter);
router.post('/allocate/:type', adminMiddleware, allocateCenters);
router.post('/reallocate/:type', adminMiddleware, reallocateCenters);
router.post('/generate-pdfs/:type', adminMiddleware, generateBulkAdmitCards);
router.post('/release-admit-cards/:type', adminMiddleware, releaseAdmitCards);
router.post('/upload-dummy', adminMiddleware, uploadDummyData);
router.delete('/dummy/:type', adminMiddleware, deleteDummyData);
router.get('/center-candidates/:type', adminMiddleware, getCenterShiftCandidates);
router.get('/center-zip/:type', adminMiddleware, downloadCenterShiftZip);
router.get('/city-count/:type', adminMiddleware, getCityCandidateCount);
router.get('/unallocated/:type', adminMiddleware, getUnallocatedCandidates);
router.get('/attendance-sheet/:type', adminMiddleware, generateAttendanceSheet);
router.post('/upload-center-admins', adminMiddleware, upload.single('csvFile'), uploadCenterAdminsCSV);

module.exports = router;
