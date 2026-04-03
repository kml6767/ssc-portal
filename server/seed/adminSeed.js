require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/starparth_portal');
  console.log('Connected to MongoDB...');

  const existing = await Admin.findOne({ username: 'admin' });
  if (existing) {
    console.log('✅ Admin already exists. Skipping seed.');
    process.exit(0);
  }

  const hashedPassword = await bcrypt.hash('Admin@123', 12);
  await Admin.create({ username: 'admin', password: hashedPassword, role: 'admin' });

  console.log('✅ Admin seeded successfully!');
  console.log('   Username: admin');
  console.log('   Password: Admin@123');
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
