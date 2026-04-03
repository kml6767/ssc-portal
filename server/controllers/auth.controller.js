const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const OTP = require('../models/OTP');
const InternshipUser = require('../models/InternshipUser');
const ExamUser = require('../models/ExamUser');
const generateOTP = require('../utils/generateOTP');
const generateRegId = require('../utils/generateRegId');
const { sendEmail, otpEmailHtml, welcomeEmailHtml, passwordResetEmailHtml } = require('../utils/sendEmail');
const { uploadBuffer } = require('../utils/cloudinary');

// ── Helper ─────────────────────────────────────────────────────────────────

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// ── OTP ─────────────────────────────────────────────────────────────────────

exports.sendOtp = async (req, res, next) => {
  try {
    const { email, mobile } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    // Check if user already exists in either portal
    const [existingExamUser, existingInternUser] = await Promise.all([
      ExamUser.findOne({ email: email.toLowerCase() }),
      InternshipUser.findOne({ email: email.toLowerCase() })
    ]);

    if (existingExamUser || existingInternUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already registered, please use another email.' 
      });
    }

    if (mobile) {
      const [existingExamMobile, existingInternMobile] = await Promise.all([
        ExamUser.findOne({ mobile }),
        InternshipUser.findOne({ mobile })
      ]);

      if (existingExamMobile || existingInternMobile) {
        return res.status(400).json({ 
          success: false, 
          message: 'Mobile number already registered. Please use another number.' 
        });
      }
    }

    // Invalidate old OTPs for this email
    await OTP.deleteMany({ email });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await OTP.create({ email, otp, expiresAt });
    await sendEmail(email, 'Email Verification OTP — Starparth Portal', otpEmailHtml(otp));

    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    next(err);
  }
};

exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required' });

    const record = await OTP.findOne({ email, used: false });
    if (!record) return res.status(400).json({ success: false, message: 'OTP not found or already used' });
    if (record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP has expired' });

    record.used = true;
    await record.save();

    res.json({ success: true, verified: true, message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Register ──────────────────────────────────────────────────────────────

exports.registerInternshipAccount = async (req, res, next) => {
  try {
    const { firstName, lastName, email, mobile, password } = req.body;

    // Check if email or mobile already exists
    if (email) {
      const existingEmail = await InternshipUser.findOne({ email });
      if (existingEmail) return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    if (mobile) {
      const existingMobile = await InternshipUser.findOne({ mobile });
      if (existingMobile) return res.status(400).json({ success: false, message: 'Mobile number already registered' });
    }

    // Verify OTP (if email)
    if (email) {
      const otpRecord = await OTP.findOne({ email, used: true });
      if (!otpRecord) return res.status(400).json({ success: false, message: 'Email not verified.' });
    }
    // Note: Firebase Phone OTP is verified on the frontend. 
    // For backend, we trust the 'mobileVerified' flag if provided or just proceed if phone was used.

    console.log('Registering Internship Account. Body:', req.body);

    const hashedPw = await bcrypt.hash(password, 10);

    const user = await InternshipUser.create({
      firstName,
      lastName,
      email,
      mobile,
      password: hashedPw,
      emailVerified: !!email,
      mobileVerified: !!mobile,
    });

    // Send welcome email if email provided
    const identifier = user.email || user.mobile;
    if (email) {
      await sendEmail(email, 'Account Created — Starparth Portal', welcomeEmailHtml(`${firstName} ${lastName}`, identifier, 'Internship'));
    }

    const token = signToken({ id: user._id, type: 'internship', role: 'candidate' });
    res.status(201).json({ 
      success: true, 
      token, 
      registrationId: identifier, 
      data: { registrationId: identifier, firstName, lastName, email, mobile }, // Add data block for convenience
      message: 'Account created successfully.' 
    });
  } catch (err) {
    next(err);
  }
};

exports.registerExamPartial = async (req, res, next) => {
  try {
    const { firstName, lastName, mobile, email, password, registrationId } = req.body;

    // Verify OTP
    const otpRecord = await OTP.findOne({ email, used: true });
    if (!otpRecord) return res.status(400).json({ success: false, message: 'Email not verified. Please verify your email first.' });

    // Check if account already exists
    const existing = await ExamUser.findOne({ $or: [{ email: email.toLowerCase() }, { mobile }, { registrationId }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists.' });
    }

    const hashedPw = await bcrypt.hash(password, 12);

    const user = await ExamUser.create({
      registrationId,
      firstName,
      lastName,
      mobile,
      email: email.toLowerCase(),
      emailVerified: true,
      password: hashedPw,
      status: 'registered'
    });

    const token = signToken({ id: user._id, type: 'exam', role: 'candidate' });

    await sendEmail(email, 'Account Created — Starparth Portal', welcomeEmailHtml(`${firstName} ${lastName}`, registrationId, 'Exam'));

    res.status(201).json({ 
      success: true, 
      token, 
      registrationId,
      message: 'Account created successfully.' 
    });
  } catch (err) {
    next(err);
  }
};

exports.registerExamPartial = async (req, res, next) => {
  try {
    const { firstName, lastName, mobile, email, password, registrationId } = req.body;

    const otpRecord = await OTP.findOne({ email, used: true });
    if (!otpRecord) return res.status(400).json({ success: false, message: 'Email not verified. Please verify your email first.' });

    const existing = await ExamUser.findOne({ $or: [{ email: email.toLowerCase() }, { mobile }, { registrationId }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists.' });
    }

    const hashedPw = await bcrypt.hash(password, 12);

    const user = await ExamUser.create({
      registrationId,
      firstName,
      lastName,
      mobile,
      email: email.toLowerCase(),
      emailVerified: true,
      password: hashedPw,
      status: 'registered'
    });

    const token = signToken({ id: user._id, type: 'exam', role: 'candidate' });

    await sendEmail(email, 'Account Created — Starparth Portal', welcomeEmailHtml(`${firstName} ${lastName}`, registrationId, 'Exam'));

    res.status(201).json({ 
      success: true, 
      token, 
      registrationId,
      message: 'Account created successfully.' 
    });
  } catch (err) {
    next(err);
  }
};

exports.registerExam = async (req, res, next) => {
  try {
    const {
      firstName, lastName, fatherName, motherName, dob, gender, category, nationality,
      aadhaar, mobile, email,
      
      permanentAddress, state, district, examCity, pincode,
      correspondenceAddress, correspondenceState, correspondenceDistrict, correspondencePincode,
      examState, examCity1, examCity2, examCity3,
      
      board10, roll10, year10, percentage10, highestQualification,
      board12, roll12, year12, percentage12,
      streamGrad, universityGrad, yearGrad, percentageGrad,
      streamPG, universityPG, yearPG, percentagePG,
      otherQualificationDetails,
      
      idType, idNumber,
      registrationId: incomingRegId,
      
      password,
    } = req.body;

    const hashedPw = await bcrypt.hash(password, 12);
    let registrationId = incomingRegId;
    let unique = false;
    
    if (registrationId) {
      const existing = await ExamUser.findOne({ registrationId });
      if (!existing) unique = true;
    }

    while (!unique) {
      registrationId = generateRegId('exam');
      const existing = await ExamUser.findOne({ registrationId });
      if (!existing) unique = true;
    }

    // Upload files to Cloudinary
    const uploadToCloud = async (fieldName) => {
      if (req.files && req.files[fieldName] && req.files[fieldName][0]) {
        const file = req.files[fieldName][0];
        const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
        return await uploadBuffer(file.buffer, 'starparth/uploads', { resource_type: resourceType });
      }
      return undefined;
    };

    const [
      photograph, signature, idProofDoc,
      cert10th, categoryCert, livePhoto, highestQualificationDoc
    ] = await Promise.all([
      uploadToCloud('photograph'),
      uploadToCloud('signature'),
      uploadToCloud('idProofDoc'),
      uploadToCloud('cert10th'),
      uploadToCloud('categoryCert'),
      uploadToCloud('livePhoto'),
      uploadToCloud('highestQualificationDoc'),
    ]);

    const updateData = {
      registrationId, firstName, lastName, fatherName, motherName, dob, gender, category, nationality,
      aadhaar, mobile, email: email.toLowerCase(), emailVerified: true,
      
      permanentAddress, state, district, examCity, pincode,
      correspondenceAddress, correspondenceState, correspondenceDistrict, correspondencePincode,
      examState, examCity1, examCity2, examCity3,
      
      board10, roll10, year10, percentage10, highestQualification,
      board12, roll12, year12, percentage12,
      streamGrad, universityGrad, yearGrad, percentageGrad,
      streamPG, universityPG, yearPG, percentagePG,
      otherQualificationDetails,
      
      idType, idNumber,

      password: hashedPw,
      photograph,
      signature,
      idProofDoc,
      cert10th,
      categoryCert,
      livePhoto,
      highestQualificationDoc,
    };

    const user = await ExamUser.findOneAndUpdate(
      { email: email.toLowerCase() },
      { $set: updateData },
      { new: true, upsert: true }
    );

    // Make email sending asynchronous (non-blocking) to speed up response times
    sendEmail(email, 'Registration Successful — Starparth Exam Portal', welcomeEmailHtml(`${firstName} ${lastName}`, registrationId, 'Exam'))
      .catch(err => console.error("Failed to send welcome email:", err));

    const token = signToken({ id: user._id, type: 'exam', role: 'candidate' });
    res.status(201).json({ success: true, token, registrationId, message: 'Exam registration successful' });
  } catch (err) {
    next(err);
  }
};

// ── Login ─────────────────────────────────────────────────────────────────

exports.login = async (req, res, next) => {
  try {
    const { registrationNumber, password, portalType } = req.body;
    if (!registrationNumber || !password || !portalType) {
      return res.status(400).json({ success: false, message: 'Registration number, password, and portal type are required' });
    }

    const Model = portalType === 'internship' ? InternshipUser : ExamUser;
    
    const query = portalType === 'internship' ? {
      $or: [
        { email: registrationNumber.toLowerCase() },
        { mobile: registrationNumber }
      ]
    } : {
      $or: [
        { registrationId: registrationNumber },
        { email: registrationNumber.toLowerCase() },
        { mobile: registrationNumber }
      ]
    };

    const user = await Model.findOne(query);

    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = signToken({ id: user._id, type: portalType, role: 'candidate' });
    const userIdentifier = portalType === 'internship' ? (user.email || user.mobile) : user.registrationId;
    res.json({ success: true, token, registrationId: userIdentifier });
  } catch (err) {
    next(err);
  }
};

// ── Forgot / Reset Password ───────────────────────────────────────────────

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email, portalType } = req.body;
    const Model = portalType === 'exam' ? ExamUser : InternshipUser;
    const user = await Model.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: 'No account found with this email' });

    await OTP.deleteMany({ email });
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await OTP.create({ email, otp, expiresAt });
    await sendEmail(email, 'Password Reset OTP — Starparth Portal', passwordResetEmailHtml(otp));

    res.json({ success: true, message: 'Password reset OTP sent to your email' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword, portalType } = req.body;
    const record = await OTP.findOne({ email, used: false });
    if (!record || record.otp !== otp || record.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    record.used = true;
    await record.save();

    const Model = portalType === 'exam' ? ExamUser : InternshipUser;
    const hashedPw = await bcrypt.hash(newPassword, 12);
    await Model.findOneAndUpdate({ email }, { password: hashedPw });

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Forgot Password & Reset ───────────────────────────────────────────────

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    // Ensure email exists in our records
    const [existingExamUser, existingInternUser] = await Promise.all([
      ExamUser.findOne({ email: email.toLowerCase() }),
      InternshipUser.findOne({ email: email.toLowerCase() })
    ]);

    if (!existingExamUser && !existingInternUser) {
      return res.status(404).json({ success: false, message: 'Account not found with this email.' });
    }

    // Clear old OTPs
    await OTP.deleteMany({ email });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await OTP.create({ email, otp, expiresAt });
    await sendEmail(email, 'Password Reset OTP — Starparth Portal', passwordResetEmailHtml(otp));

    res.json({ success: true, message: 'Password reset OTP sent to your email.' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
       return res.status(400).json({ success: false, message: 'Email and new password are required' });
    }

    // Verify that the OTP was correctly validated by the frontend
    const otpRecord = await OTP.findOne({ email, used: true });
    if (!otpRecord) {
       return res.status(400).json({ success: false, message: 'Email not verified or verification expired.' });
    }

    const examUser = await ExamUser.findOne({ email: email.toLowerCase() });
    const internUser = await InternshipUser.findOne({ email: email.toLowerCase() });
    const existingUser = examUser || internUser;

    if (!existingUser) {
       return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent password recycling
    const isSamePassword = await bcrypt.compare(newPassword, existingUser.password || '');
    if (isSamePassword) {
       return res.status(400).json({ success: false, message: 'New password cannot be the same as your current password.' });
    }

    const hashedPw = await bcrypt.hash(newPassword, 10);
    
    if (examUser) {
      examUser.password = hashedPw;
      await examUser.save();
    }

    if (internUser) {
      internUser.password = hashedPw;
      await internUser.save();
    }

    // Cleanup OTP so it cannot be reused to reset password again
    await OTP.deleteOne({ _id: otpRecord._id });

    res.json({ success: true, message: 'Password has been reset successfully.' });
  } catch (err) {
    next(err);
  }
};
