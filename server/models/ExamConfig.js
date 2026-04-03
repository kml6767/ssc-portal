const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema({
  shiftName: { type: String, required: true },
  reportingTime: { type: String, required: true },
  examStartTime: { type: String, required: true }
});

const examConfigSchema = new mongoose.Schema({
  portalType: { type: String, required: true, enum: ['exam', 'internship'], unique: true },
  examName: { type: String, required: true },
  examDate: { type: Date, required: true },
  shifts: [shiftSchema]
}, { timestamps: true });

module.exports = mongoose.model('ExamConfig', examConfigSchema);
