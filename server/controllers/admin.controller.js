const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const Admin = require('../models/Admin');
const CenterAdmin = require('../models/CenterAdmin');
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

exports.bulkUpdateStatus = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { ids, status, selectAll, statusFilter } = req.body;

    const Model = type === 'exam' ? ExamUser : InternshipUser;

    // Validate status value
    const examStatuses = ['registered', 'fee-pending', 'fee-paid', 'admit-card-issued', 'rejected'];
    const internshipStatuses = ['pending', 'approved', 'rejected'];
    const allowed = type === 'exam' ? examStatuses : internshipStatuses;
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status: ${status}` });
    }

    let query = {};

    if (selectAll) {
      // Update ALL candidates matching current filter — no IDs needed
      if (statusFilter) query.status = statusFilter;
      // query = {} means update everyone if no filter
    } else {
      // Update only the provided IDs
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'No candidate IDs provided.' });
      }
      query._id = { $in: ids };
    }

    // Count how many were already in target status (will be skipped by MongoDB)
    const alreadyInStatus = await Model.countDocuments({ ...query, status });

    const result = await Model.updateMany(query, { $set: { status } });

    res.json({
      success: true,
      updatedCount: result.modifiedCount,
      skippedCount: alreadyInStatus,
      message: `Updated ${result.modifiedCount} candidate(s) to "${status}". ${alreadyInStatus} were already in this status.`
    });
  } catch (err) {
    next(err);
  }
};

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
    const { type } = req.params;
    const { editWindowStart, editWindowEnd, isEditLocked } = req.body;
    const Model = type === 'exam' ? ExamUser : InternshipUser;

    // Apply to ALL students in the selected portal at once
    await Model.updateMany(
      {},
      { editWindowStart, editWindowEnd, isEditLocked }
    );

    res.json({
      success: true,
      message: `Global edit window applied to all ${type === 'exam' ? 'exam' : 'internship'} students successfully`
    });
  } catch (err) {
    next(err);
  }
};

// ── Dummy Data Upload (Temporary) ───────────────────────────────────────────

const parseDateValue = (value) => {
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? undefined : value;
  }

  if (typeof value === 'number') {
    // Excel date serial numbers can be converted to JS Date
    return new Date(Math.round((value - 25569) * 86400 * 1000));
  }

  if (typeof value !== 'string') {
    return undefined;
  }

  const cleaned = value.trim();
  if (!cleaned) return undefined;

  const dmy = cleaned.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
  }

  const ymd = cleaned.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  if (ymd) {
    const [, yyyy, mm, dd] = ymd;
    return new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
  }

  const parsed = new Date(cleaned);
  return isNaN(parsed.getTime()) ? undefined : parsed;
};

const normalizeDummyHeaders = (row) => {
  const headerMap = {
    registrationid: 'registrationId',
    registrationno: 'registrationId',
    registrationnumber: 'registrationId',
    regno: 'registrationId',
    applregno: 'registrationId',
    applicationregno: 'registrationId',
    applicationregistrationid: 'registrationId',
    applicationregistrationno: 'registrationId',
    firstname: 'firstName',
    first_name: 'firstName',
    lastName: 'lastName',
    lastname: 'lastName',
    last_name: 'lastName',
    fathername: 'fatherName',
    father_name: 'fatherName',
    mothername: 'motherName',
    mother_name: 'motherName',
    email: 'email',
    emailid: 'email',
    email_id: 'email',
    mobilenumber: 'mobile',
    mobile: 'mobile',
    mobile_no: 'mobile',
    mobileno: 'mobile',
    phone: 'mobile',
    phonenumber: 'mobile',
    aadhaar: 'aadhaar',
    aadhar: 'aadhaar',
    aadhaarno: 'aadhaar',
    aadharno: 'aadhaar',
    aadhaarnumber: 'aadhaar',
    aadharnumber: 'aadhaar',
    password: 'password',
    status: 'status',
    dob: 'dob',
    dateofbirth: 'dob',
    date_of_birth: 'dob',
    gender: 'gender',
    examcity1: 'examCity1',
    exam_city_1: 'examCity1',
    examcity2: 'examCity2',
    exam_city_2: 'examCity2',
    examcity3: 'examCity3',
    exam_city_3: 'examCity3',
    examcity: 'examCity',
    exam_city: 'examCity'
  };

  return Object.entries(row).reduce((normalized, [key, value]) => {
    const cleanKey = String(key).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const mappedKey = headerMap[cleanKey] || key;
    normalized[mappedKey] = value;
    return normalized;
  }, {});
};

const normalizeAadhaarValue = (value) => {
  if (value === undefined || value === null) return undefined;
  const digits = String(value).replace(/\D/g, '').trim();
  return digits.length === 12 ? digits : undefined;
};

exports.uploadDummyData = async (req, res, next) => {
  try {
    const { portalType, data } = req.body;
    
    if (!Array.isArray(data)) {
      return res.status(400).json({ success: false, message: 'Data must be an array' });
    }

    const meaningfulRows = data.filter((row) => {
      return Object.values(row).some((value) => value !== '' && value !== null && value !== undefined);
    });

    if (meaningfulRows.length === 0) {
      return res.status(400).json({ success: false, message: 'Excel file contains no valid candidate rows.' });
    }

    const Model = portalType === 'exam' ? ExamUser : InternshipUser;

    const normalizedRows = meaningfulRows.map(normalizeDummyHeaders);

    const requestedRegistrationIds = normalizedRows
      .map((r) => r.registrationId)
      .filter(Boolean)
      .map((value) => String(value).trim());
    const requestedEmails = normalizedRows
      .map((r) => r.email)
      .filter(Boolean)
      .map((value) => String(value).trim().toLowerCase());
    const requestedAadhaars = normalizedRows
      .map((r) => normalizeAadhaarValue(r.aadhaar))
      .filter(Boolean);
    const requestedMobiles = normalizedRows
      .map((r) => r.mobile)
      .filter(Boolean)
      .map((value) => String(value).trim());

    const existingRecords = await Model.find({
      $or: [
        { registrationId: { $in: requestedRegistrationIds } },
        { email: { $in: requestedEmails } },
        { aadhaar: { $in: requestedAadhaars } },
        { mobile: { $in: requestedMobiles } }
      ]
    }).select('registrationId email aadhaar mobile').lean();

    const usedRegistrationIds = new Set(existingRecords.map((r) => r.registrationId).filter(Boolean));
    const usedEmails = new Set(existingRecords.map((r) => r.email).filter(Boolean));
    const usedAadhaars = new Set(existingRecords.map((r) => r.aadhaar).filter(Boolean));
    const usedMobiles = new Set(existingRecords.map((r) => r.mobile).filter(Boolean));

    const makeUniqueRegistrationId = (base) => {
      let candidate = String(base).trim();
      while (usedRegistrationIds.has(candidate)) {
        candidate = `${String(base).trim()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      }
      usedRegistrationIds.add(candidate);
      return candidate;
    };

    const makeUniqueEmail = (base) => {
      const email = String(base).trim().toLowerCase();
      if (!email.includes('@')) {
        const candidate = `${email.replace(/[^a-z0-9]+/g, '')}@example.com`;
        if (!usedEmails.has(candidate)) {
          usedEmails.add(candidate);
          return candidate;
        }
      }

      const [local, domain = 'example.com'] = email.split('@');
      let candidate = email;
      let suffix = 0;
      while (usedEmails.has(candidate)) {
        suffix += 1;
        candidate = `${local}+${suffix}@${domain}`;
      }
      usedEmails.add(candidate);
      return candidate;
    };

    const makeUniqueAadhaar = (base) => {
      let candidate = String(base).trim();
      if (!/^[0-9]{12}$/.test(candidate)) {
        candidate = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      }
      while (usedAadhaars.has(candidate)) {
        candidate = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      }
      usedAadhaars.add(candidate);
      return candidate;
    };

    const makeUniqueMobile = (base) => {
      let candidate = String(base).trim();
      if (!/^\d{10}$/.test(candidate)) {
        candidate = `9${Math.floor(100000000 + Math.random() * 900000000)}`;
      }
      while (usedMobiles.has(candidate)) {
        candidate = candidate.substring(0, 6) + Math.floor(1000 + Math.random() * 9000).toString();
      }
      usedMobiles.add(candidate);
      return candidate;
    };

    const processedData = await Promise.all(normalizedRows.map(async (doc) => {
      const normalizedDoc = { ...doc };
      const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
      const processedDoc = { ...normalizedDoc };

      processedDoc.status = normalizedDoc.status || (portalType === 'exam' ? 'fee-paid' : 'approved');
      processedDoc.isDummy = true;

      if (processedDoc.registrationId) {
        processedDoc.registrationId = makeUniqueRegistrationId(processedDoc.registrationId);
      } else {
        processedDoc.registrationId = makeUniqueRegistrationId(`DUMMY-${randStr}`);
      }

      const normalizedAadhaar = normalizeAadhaarValue(normalizedDoc.aadhaar);
      if (normalizedAadhaar) {
        processedDoc.aadhaar = normalizedAadhaar;
      } else {
        processedDoc.aadhaar = makeUniqueAadhaar(null);
      }

      if (processedDoc.dob) {
        const parsedDob = parseDateValue(processedDoc.dob);
        if (parsedDob) {
          processedDoc.dob = parsedDob;
        } else {
          delete processedDoc.dob;
        }
      }

      if (processedDoc.email) {
        processedDoc.email = makeUniqueEmail(processedDoc.email);
      } else {
        processedDoc.email = makeUniqueEmail(`dummy${randStr}@example.com`);
      }

      if (processedDoc.mobile) {
        processedDoc.mobile = makeUniqueMobile(processedDoc.mobile);
      } else {
        processedDoc.mobile = makeUniqueMobile(null);
      }

      if (processedDoc.password) {
        processedDoc.password = await bcrypt.hash(processedDoc.password, 10);
      } else {
        processedDoc.password = await bcrypt.hash('Password@123', 10);
      }

      if (!processedDoc.firstName) {
        processedDoc.firstName = 'Dummy';
      }
      if (!processedDoc.lastName) {
        processedDoc.lastName = 'User';
      }

      return processedDoc;
    }));

    if (processedData.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid dummy rows to insert after normalization.' });
    }

    let result;
    try {
      result = await Model.insertMany(processedData, { ordered: false });
    } catch (insertErr) {
      const insertedCount = insertErr.insertedCount
        ?? insertErr.result?.nInserted
        ?? insertErr.result?.result?.nInserted
        ?? insertErr.insertedDocs?.length
        ?? 0;

      if (insertErr.name === 'BulkWriteError' || insertErr.name === 'MongoBulkWriteError' || insertErr.code === 11000) {
        if (insertedCount > 0) {
          return res.status(200).json({
            success: true,
            count: insertedCount,
            message: `Partially inserted ${insertedCount} records. Some rows failed due to duplicates or validation.`
          });
        }

        return res.status(400).json({
          success: false,
          count: 0,
          message: 'No dummy records were inserted because all rows failed due to duplicate keys or validation errors.'
        });
      }
      throw insertErr;
    }

    if (!Array.isArray(result) || result.length === 0) {
      return res.status(400).json({ success: false, count: 0, message: 'No dummy records were inserted.' });
    }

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

exports.deleteDummyData = async (req, res, next) => {
  try {
    const { type } = req.params;
    const Model = type === 'exam' ? ExamUser : InternshipUser;
    const result = await Model.deleteMany({ isDummy: true });
    return res.json({ success: true, deletedCount: result.deletedCount, message: `Deleted ${result.deletedCount} dummy ${type} record(s).` });
  } catch (err) {
    next(err);
  }
};

// ── Upload Center Admin Credentials via CSV ───────────────────────────────────

exports.uploadCenterAdminsCSV = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a CSV file' });
    }

    const results = [];

    // Parse CSV stream
    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (row) => results.push(row))
        .on('end', resolve)
        .on('error', reject);
    });

    // Cleanup uploaded temp file
    fs.unlinkSync(req.file.path);

    if (results.length === 0) {
      return res.status(400).json({ success: false, message: 'CSV file is empty.' });
    }

    // Validate required columns
    const firstRow = results[0];
    const requiredCols = ['username', 'password', 'centerCode'];
    const missingCols = requiredCols.filter(col => !(col in firstRow));
    if (missingCols.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid CSV format. Missing columns: ${missingCols.join(', ')}. Required: username, password, centerCode`
      });
    }

    let uploaded = 0;
    let skipped = 0;
    const errors = [];

    for (const row of results) {
      const username = (row.username || '').trim();
      const password = (row.password || '').trim();
      const centerCode = (row.centerCode || '').trim();

      if (!username || !password || !centerCode) {
        skipped++;
        errors.push(`Skipped row: missing data — username="${username}" centerCode="${centerCode}"`);
        continue;
      }

      const hashedPw = await bcrypt.hash(password, 10);

      // Upsert: update if username exists, else create new
      await CenterAdmin.findOneAndUpdate(
        { username },
        { username, password: hashedPw, centerCode },
        { upsert: true, new: true, runValidators: true }
      );
      uploaded++;
    }

    res.json({
      success: true,
      message: `Done! ${uploaded} center admin(s) uploaded/updated${skipped > 0 ? `, ${skipped} row(s) skipped (missing data)` : ''}.`,
      uploaded,
      skipped,
      ...(errors.length > 0 && { skippedDetails: errors })
    });
  } catch (err) {
    next(err);
  }
};


