const { ExamUser, InternshipUser } = require('../models');
const generateRegId = require('../utils/generateRegId');
const { sendEmail, welcomeEmailHtml } = require('../utils/sendEmail');

// ── Candidate Profile ─────────────────────────────────────────────────────

exports.getProfile = async (req, res, next) => {
  try {
    const { id, type } = req.user;
    console.log(`[DEBUG] Fetching profile for ID: ${id}, Type: ${type}`);
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    const user = await Model.findById(id).select('-password');
    if (!user) {
      console.log(`[DEBUG] User NOT FOUND in ${type} collection`);
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    console.error(`[ERROR] Profile Fetch Failure:`, err);
    next(err);
  }
};

// ── Registration Slip (masked sensitive data) ─────────────────────────────

exports.getSlip = async (req, res, next) => {
  try {
    const { id, type } = req.user;
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    const user = await Model.findById(id).select('-password').lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Return full data (no masking needed for dashboard)
    const slipData = {
      ...user,
      portalType: type,
    };

    res.json({ success: true, data: slipData });
  } catch (err) {
    next(err);
  }
};

// ── Dashboard Features (Edit, Status, Admit Card) ─────────────────────────

exports.updateProfile = async (req, res, next) => {
  try {
    const { id, type } = req.user;
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    const user = await Model.findById(id);
    
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Validate Edit Window
    const now = new Date();
    const isWindowOpen = user.editWindowStart && user.editWindowEnd && 
                         now >= new Date(user.editWindowStart) && 
                         now <= new Date(user.editWindowEnd);

    if (user.isEditLocked || !isWindowOpen) {
      return res.status(403).json({ success: false, message: 'Editing is currently locked or outside the allowed window.' });
    }

    // Ensure sensitive fields cannot be updated by the candidate
    const updates = { ...req.body };
    delete updates.email;
    delete updates.password;
    delete updates.status;      // Candidate shouldn't change their own status
    delete updates.rollNumber;
    delete updates.examCenter;
    delete updates.examShift;
    delete updates.admitCardFile;
    delete updates.admitCardReleased;

    const updatedUser = await Model.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select('-password');
    res.json({ success: true, data: updatedUser, message: 'Profile updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getAdmitCard = async (req, res, next) => {
  try {
    const { id, type } = req.user;
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    
    // We only need the admit card info here
    const user = await Model.findById(id).select('admitCardReleased admitCardFile rollNumber allocatedCenter aadhaar').populate('allocatedCenter');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.getStatus = async (req, res, next) => {
  try {
    const { id, type } = req.user;
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    
    // We only need the status info here
    const user = await Model.findById(id).select('status adminMessage admitCardReleased createdAt');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.submitInternshipApplication = async (req, res, next) => {
  try {
    const { id } = req.user;
    const updates = { ...req.body };
    
    // FormData sends booleans as strings — parse them
    if (updates.isPassout !== undefined) {
      updates.isPassout = updates.isPassout === 'true' || updates.isPassout === true;
    }
    if (updates.percentage !== undefined) {
      updates.percentage = parseFloat(updates.percentage) || updates.percentage;
    }
    if (updates.passingYear !== undefined && updates.passingYear) {
      updates.passingYear = parseInt(updates.passingYear);
    }

    // Add file paths if uploaded
    if (req.files) {
      if (req.files.resume) updates.resume = `/uploads/${req.files.resume[0].filename}`;
    }

    // Mark as application-submitted
    updates.hasFilledApplication = true;
    updates.status = 'pending';

    const user = await InternshipUser.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user, message: 'Application submitted successfully' });
  } catch (err) {
    next(err);
  }
};

