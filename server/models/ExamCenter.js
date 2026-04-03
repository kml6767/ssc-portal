const mongoose = require('mongoose');

const examCenterSchema = new mongoose.Schema({
  portalType: { type: String, required: true, enum: ['exam', 'internship'] },
  centerName: { type: String, required: true },
  centerCode: { type: String, required: true },
  city: { type: String, required: true },
  address: { type: String },
  landmark: { type: String },
  pincode: { type: String },
  state: { type: String },
  googleUrl: { type: String },
  capacity: { type: Number, required: true },
  allocatedCount: { type: Number, default: 0 },
  shiftWiseCount: { type: Map, of: Number, default: {} }
}, { timestamps: true });

// Ensure centerCode is unique per portalType
examCenterSchema.index({ portalType: 1, centerCode: 1 }, { unique: true });

module.exports = mongoose.model('ExamCenter', examCenterSchema);
