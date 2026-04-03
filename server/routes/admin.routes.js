const express = require('express');
const router = express.Router();
const {
  adminLogin, getStats, getInternshipApplicants, getExamApplicants,
  updateInternshipStatus, updateExamStatus,
  getInternshipDetails, getExamDetails,
  deleteInternshipApplicant, deleteExamApplicant,
  setEditWindow, setGlobalEditWindow, uploadDummyData
} = require('../controllers/admin.controller');

const {
  getConfig, updateConfig, getCenters, uploadCentersCSV,
  allocateCenters, generateBulkAdmitCards, releaseAdmitCards,
  getCenterShiftCandidates, downloadCenterShiftZip,
  getCityCandidateCount, reallocateCenters, getUnallocatedCandidates,
  generateAttendanceSheet
} = require('../controllers/examConfig.controller');

const adminMiddleware = require('../middleware/adminMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/login', adminLogin);
router.get('/stats', adminMiddleware, getStats);
router.get('/internship-applicants', adminMiddleware, getInternshipApplicants);
router.get('/exam-applicants', adminMiddleware, getExamApplicants);
router.patch('/internship/:id/status', adminMiddleware, updateInternshipStatus);
router.patch('/exam/:id/status', adminMiddleware, updateExamStatus);
router.get('/internship/:id', adminMiddleware, getInternshipDetails);
router.get('/exam/:id', adminMiddleware, getExamDetails);
router.delete('/internship/:id', adminMiddleware, deleteInternshipApplicant);
router.delete('/exam/:id', adminMiddleware, deleteExamApplicant);
router.patch('/:type/:id/edit-window', adminMiddleware, setEditWindow);
router.post('/internship/global-edit-window', adminMiddleware, setGlobalEditWindow);
router.get('/config/:type', adminMiddleware, getConfig);
router.put('/config/:type', adminMiddleware, updateConfig);
router.get('/centers/:type', adminMiddleware, getCenters);
router.post('/centers/:type', adminMiddleware, upload.single('csvFile'), uploadCentersCSV);
router.post('/allocate/:type', adminMiddleware, allocateCenters);
router.post('/reallocate/:type', adminMiddleware, reallocateCenters);
router.post('/generate-pdfs/:type', adminMiddleware, generateBulkAdmitCards);
router.post('/release-admit-cards/:type', adminMiddleware, releaseAdmitCards);
router.post('/upload-dummy', adminMiddleware, uploadDummyData);
router.get('/center-candidates/:type', adminMiddleware, getCenterShiftCandidates);
router.get('/center-zip/:type', adminMiddleware, downloadCenterShiftZip);
router.get('/city-count/:type', adminMiddleware, getCityCandidateCount);
router.get('/unallocated/:type', adminMiddleware, getUnallocatedCandidates);
router.get('/attendance-sheet/:type', adminMiddleware, generateAttendanceSheet);

module.exports = router;
