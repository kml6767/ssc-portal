const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { deleteFromCloudinary } = require('../utils/cloudinary');

const examUserSchema = new mongoose.Schema({
  registrationId: { type: String, unique: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  fatherName: { type: String, trim: true },
  motherName: { type: String, trim: true },
  dob: { type: Date },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  category: { type: String, enum: ['General-UR', 'General-EWS', 'OBC', 'OBC-NCL', 'SC', 'ST', 'PwD-LD', 'PwD-VI', 'PwD-HH', 'PwD-OD', 'Ex-SM', 'Dependent-Ex-SM'] },
  nationality: { type: String },
  aadhaar: { type: String, unique: true, sparse: true, match: /^\d{12}$/ },
  mobile: { type: String, required: true, unique: true, sparse: true, match: /^[6-9]\d{9}$/ },
  email: { type: String, required: true, unique: true, sparse: true, lowercase: true },
  emailVerified: { type: Boolean, default: false },

  // Address Details (Step 2)
  permanentAddress: { type: String },
  state: { type: String },
  district: { type: String },
  pincode: { type: String },
  
  // Correspondence Address
  correspondenceAddress: { type: String },
  correspondenceState: { type: String },
  correspondenceDistrict: { type: String },
  correspondencePincode: { type: String },
  examCity1: { type: String },
  examCity2: { type: String },
  examCity3: { type: String },
  examCity: { type: String }, // Keep for legacy/compat
  pincode: { type: String },

  // Academic Details (Step 3)
  board10: { type: String },
  roll10: { type: String },
  year10: { type: String },
  percentage10: { type: String },
  highestQualification: { type: String },

  // 12th Details
  board12: { type: String },
  roll12: { type: String },
  year12: { type: String },
  percentage12: { type: String },

  // Grad Details
  streamGrad: { type: String },
  universityGrad: { type: String },
  yearGrad: { type: String },
  percentageGrad: { type: String },

  // PG Details
  streamPG: { type: String },
  universityPG: { type: String },
  yearPG: { type: String },
  percentagePG: { type: String },

  // ID Details (Step 4)
  idType: { type: String },
  idNumber: { type: String },

  // Legacy fields (Made optional)
  qualification: { type: String },
  passingYear: { type: Number },
  institute: { type: String },
  examination: { type: String },
  medium: { type: String },
  examState: { type: String },
  examCentre: { type: String },
  feePaid: { type: Boolean, default: false },
  // File Uploads
  photograph: { type: String },
  signature: { type: String },
  idProofDoc: { type: String },
  cert10th: { type: String },
  categoryCert: { type: String },
  livePhoto: { type: String },
  highestQualificationDoc: { type: String },

  // Auth
  password: { type: String, required: true },
  status: { type: String, default: 'registered', enum: ['registered', 'fee-pending', 'fee-paid', 'admit-card-issued', 'rejected'] },
  adminMessage: { type: String }, // For rejection/approval reasons

  // Edit Window Restrictions
  editWindowStart: { type: Date },
  editWindowEnd: { type: Date },
  isEditLocked: { type: Boolean, default: false },

  // Center Allocation & Admit Card
  allocatedCenter: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamCenter' },
  allocatedShift: {
    shiftName: String,
    reportingTime: String,
    examStartTime: String
  },
  examDate: { type: Date },
  rollNumber: { type: String, unique: true, sparse: true },
  admitCardReleased: { type: Boolean, default: false },
  admitCardFile: { type: String }, // Path to the generated PDF

}, { timestamps: true });

// ── Middleware Hooks for File Cleanup ──────────────────────────────────────

const deleteFile = async (filePath) => {
  if (!filePath) return;
  if (filePath.startsWith('http')) {
    // Cloudinary URL — determine resource type by folder
    const resourceType = filePath.includes('/admitcards/') ? 'raw' : 'image';
    await deleteFromCloudinary(filePath, resourceType);
  } else {
    // Legacy local path (/uploads/filename)
    const absolutePath = path.join(__dirname, '..', filePath);
    if (fs.existsSync(absolutePath)) {
      try {
        fs.unlinkSync(absolutePath);
        console.log(`Successfully deleted: ${absolutePath}`);
      } catch (err) {
        console.error(`Error deleting file: ${absolutePath}`, err);
      }
    }
  }
};

// Hook for findOneAndDelete (often used in controllers)
examUserSchema.post('findOneAndDelete', async function (doc) {
  if (doc) {
    const files = [doc.photograph, doc.signature, doc.idProofDoc, doc.cert10th, doc.categoryCert, doc.livePhoto, doc.highestQualificationDoc, doc.admitCardFile];
    await Promise.all(files.map(file => deleteFile(file)));
  }
});

// Hook for direct document.remove()
examUserSchema.post('remove', async function (doc) {
  const files = [doc.photograph, doc.signature, doc.idProofDoc, doc.cert10th, doc.categoryCert, doc.livePhoto, doc.highestQualificationDoc, doc.admitCardFile];
  await Promise.all(files.map(file => deleteFile(file)));
});

module.exports = mongoose.model('ExamUser', examUserSchema);
