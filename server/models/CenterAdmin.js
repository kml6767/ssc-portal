const mongoose = require('mongoose');

const centerAdminSchema = new mongoose.Schema({
  username:   { type: String, required: true, unique: true, trim: true },
  password:   { type: String, required: true },
  centerCode: { type: String, required: true, trim: true },
}, { timestamps: true });

module.exports = mongoose.model('CenterAdmin', centerAdminSchema);
