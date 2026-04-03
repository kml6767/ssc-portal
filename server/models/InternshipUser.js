const mongoose = require('mongoose');

const internshipUserSchema = new mongoose.Schema({
  firstName:      { type: String, required: true, trim: true },
  lastName:       { type: String, required: true, trim: true },
  mobile:         { type: String, unique: true, sparse: true, match: /^[6-9]\d{9}$/ },
  email:          { type: String, unique: true, sparse: true, lowercase: true },
  emailVerified:  { type: Boolean, default: false },
  mobileVerified: { type: Boolean, default: false },
  
  // State flags
  hasFilledApplication: { type: Boolean, default: false },
  
  // New application fields from photos
  fatherName:     { type: String, trim: true },
  dob:            { type: Date },
  gender:         { type: String, enum: ['Male', 'Female', 'Other'] },
  category:       { type: String, enum: ['General', 'OBC', 'SC', 'ST', 'EWS'] },
  
  qualification:  { type: String }, // e.g., Graduation, 10+2
  branch:         { type: String }, // e.g., Computer Science, BCA
  specialization: { type: String }, // e.g., AI ML
  semester:       { type: String }, // e.g., '1st Semester', '2nd Semester', etc.
  isPassout:      { type: Boolean, default: false },
  passingYear:    { type: Number },
  percentage:     { type: Number }, // CGPA/Percentage
  institute:      { type: String },
  
  technology:     { type: String }, // e.g., Java Development, AI ML
  duration:       { type: String, enum: ['2 Months', '3 Months', '4 Months', '6 Months'] }, // e.g., 3 Months, 6 Months
  availableFrom:  { type: Date },
  
  // Documents
  resume:         { type: String }, // Path to uploaded PDF
  
  // Auth
  password:       { type: String, required: true },
  status:         { type: String, default: 'pending', enum: ['pending', 'approved', 'rejected', 'admit-card-issued'] },
  adminMessage:   { type: String }, 

  // ... (rest of the fields like edit window, centers, etc. stay same)
  editWindowStart: { type: Date },
  editWindowEnd:   { type: Date },
  isEditLocked:    { type: Boolean, default: false },

  allocatedCenter: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamCenter' },
  allocatedShift:  { 
    shiftName: String,
    reportingTime: String,
    examStartTime: String
  },
  examDate:        { type: Date },
  rollNumber:      { type: String, unique: true, sparse: true },
  admitCardReleased: { type: Boolean, default: false },
  admitCardFile:   { type: String }, 

}, { timestamps: true });

module.exports = mongoose.model('InternshipUser', internshipUserSchema);
