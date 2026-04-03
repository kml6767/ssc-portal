const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const InternshipUser = require('../models/InternshipUser');
const ExamUser = require('../models/ExamUser');

const signAdminToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

// ── Admin Login ───────────────────────────────────────────────────────────

exports.adminLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = signAdminToken({ id: admin._id, username: admin.username, role: admin.role });
    res.json({ success: true, token });
  } catch (err) {
    next(err);
  }
};

// ── Dashboard Stats ───────────────────────────────────────────────────────

exports.getStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalInternship, totalExam, 
      pendingInternship, pendingExam, 
      approvedInternship, approvedExam,
      todayInternship, todayExam
    ] = await Promise.all([
        InternshipUser.countDocuments(),
        ExamUser.countDocuments(),
        InternshipUser.countDocuments({ status: 'pending' }),
        ExamUser.countDocuments({ status: { $in: ['pending', 'fee-pending'] } }),
        InternshipUser.countDocuments({ status: 'approved' }),
        ExamUser.countDocuments({ status: { $in: ['approved', 'fee-paid'] } }),
        InternshipUser.countDocuments({ createdAt: { $gte: today } }),
        ExamUser.countDocuments({ createdAt: { $gte: today } }),
      ]);

    res.json({
      success: true,
      data: {
        totalInternship,
        totalExam,
        pendingInternship,
        pendingExam,
        approvedInternship,
        approvedExam,
        todayInternship,
        todayExam,
        // Legacy aggregated fields
        totalApplicants: totalInternship + totalExam,
        pendingApprovals: pendingInternship + pendingExam,
        todayRegistrations: todayInternship + todayExam,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Internship Applicants ─────────────────────────────────────────────────

exports.getInternshipApplicants = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await InternshipUser.countDocuments(query);
    const applicants = await InternshipUser.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, data: applicants, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// ── Exam Applicants ───────────────────────────────────────────────────────

exports.getExamApplicants = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { registrationId: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await ExamUser.countDocuments(query);
    const applicants = await ExamUser.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, data: applicants, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// ── Update Status ─────────────────────────────────────────────────────────

exports.updateInternshipStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const user = await InternshipUser.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, data: user, message: `Status updated to ${status}` });
  } catch (err) {
    next(err);
  }
};

exports.updateExamStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const user = await ExamUser.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, data: user, message: `Status updated to ${status}` });
  } catch (err) {
    next(err);
  }
};
// ── Detailed View ──────────────────────────────────────────────────────────

exports.getInternshipDetails = async (req, res, next) => {
  try {
    const user = await InternshipUser.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.getExamDetails = async (req, res, next) => {
  try {
    const user = await ExamUser.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ── Delete Applicant ──────────────────────────────────────────────────────

exports.deleteInternshipApplicant = async (req, res, next) => {
  try {
    const user = await InternshipUser.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, message: 'Applicant and associated data deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.deleteExamApplicant = async (req, res, next) => {
  try {
    // findByIdAndDelete triggers our 'findOneAndDelete' hook in ExamUser.js
    const user = await ExamUser.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, message: 'Applicant and associated files deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Edit Window ─────────────────────────────────────────────────────────────

exports.setEditWindow = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { editWindowStart, editWindowEnd, isEditLocked } = req.body;
    const Model = type === 'exam' ? ExamUser : InternshipUser;

    const user = await Model.findByIdAndUpdate(
      id,
      { editWindowStart, editWindowEnd, isEditLocked },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ success: false, message: 'Applicant not found' });
    res.json({ success: true, data: user, message: 'Edit window updated successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Global Edit Window (Internship) ──────────────────────────────────────────

exports.setGlobalEditWindow = async (req, res, next) => {
  try {
    const { editWindowStart, editWindowEnd, isEditLocked } = req.body;

    // Apply to ALL internship students at once
    await InternshipUser.updateMany(
      {},
      { editWindowStart, editWindowEnd, isEditLocked }
    );

    res.json({
      success: true,
      message: 'Global edit window applied to all internship students successfully'
    });
  } catch (err) {
    next(err);
  }
};

// ── Dummy Data Upload (Temporary) ───────────────────────────────────────────

exports.uploadDummyData = async (req, res, next) => {
  try {
    const { portalType, data } = req.body;
    
    if (!Array.isArray(data)) {
      return res.status(400).json({ success: false, message: 'Data must be an array' });
    }

    const Model = portalType === 'exam' ? ExamUser : InternshipUser;
    
    // Hash passwords and ensure uniqueness
    const processedData = await Promise.all(data.map(async (doc) => {
      const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
      const processedDoc = { ...doc };
      
      processedDoc.status = doc.status || (portalType === 'exam' ? 'fee-paid' : 'approved');
      
      // Avoid Duplicate Key Errors by randomizing unique fields
      if (processedDoc.registrationId) processedDoc.registrationId = `${processedDoc.registrationId}-${randStr}`;
      
      // Ensure aadhaar exists to avoid E11000 unique sparse null duplicate crash
      const randAadhaar = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      processedDoc.aadhaar = doc.aadhaar || randAadhaar;
      
      if (processedDoc.email) {
        const parts = processedDoc.email.split('@');
        processedDoc.email = `${parts[0]}+${randStr.toLowerCase()}@${parts[1] || 'example.com'}`;
      }
      if (processedDoc.mobile && processedDoc.mobile.length === 10) {
        // Change last 4 digits randomly to keep it 10 digits valid
        processedDoc.mobile = processedDoc.mobile.substring(0, 6) + Math.floor(1000 + Math.random() * 9000).toString();
      }
      
      if (processedDoc.password) {
        processedDoc.password = await bcrypt.hash(processedDoc.password, 10);
      }
      return processedDoc;
    }));

    const result = await Model.insertMany(processedData, { ordered: false });

    res.json({
      success: true,
      count: result.length,
      message: `Successfully inserted ${result.length} dummy records`
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: `Validation Error: ${err.message}` });
    }
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: `Duplicate Key Error: ${err.message}` });
    }
    // Return the actual error message instead of generic 500 if possible
    res.status(500).json({ success: false, message: err.message || 'Server Error during insertion' });
  }
};
