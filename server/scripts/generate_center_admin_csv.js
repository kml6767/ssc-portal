/**
 * generate_center_admin_csv.js
 * 
 * Run: node scripts/generate_center_admin_csv.js
 * 
 * DB se sabhi exam centers fetch karke center_admin_credentials.csv generate karta hai.
 * Format: username, password, centerCode
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const ExamCenter = require('../models/ExamCenter');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/starparth_portal';

const generatePassword = (centerCode) => {
  // Pattern: Center@[CenterCode]#2025  e.g. Center@CTR001#2025
  return `Center@${centerCode}#2025`;
};

const generateUsername = (centerCode) => {
  // Pattern: [centerCode]_admin  e.g. CTR001_admin
  return `${centerCode}_admin`.toLowerCase();
};

const run = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected');

    const centers = await ExamCenter.find({ portalType: 'exam' }).sort({ centerCode: 1 });

    if (centers.length === 0) {
      console.log('⚠️  No exam centers found in DB. Please upload centers first.');
      process.exit(0);
    }

    console.log(`Found ${centers.length} centers. Generating CSV...`);

    // CSV Header
    const rows = ['username,password,centerCode'];

    centers.forEach(center => {
      const username = generateUsername(center.centerCode);
      const password = generatePassword(center.centerCode);
      const centerCode = center.centerCode;
      rows.push(`${username},${password},${centerCode}`);
    });

    const csvContent = rows.join('\n');
    const outputPath = path.join(__dirname, '..', 'admin_centers.csv');
    fs.writeFileSync(outputPath, csvContent, 'utf8');

    console.log(`\n✅ CSV generated successfully!`);
    console.log(`📄 File: ${outputPath}`);
    console.log(`📊 Total Centers: ${centers.length}`);
    console.log('\n--- Preview (first 5 rows) ---');
    rows.slice(0, 6).forEach(r => console.log(r));
    if (centers.length > 5) console.log(`... and ${centers.length - 5} more rows`);
    console.log('------------------------------');
    console.log('\n⚠️  IMPORTANT: Change passwords before sharing with center admins!');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await mongoose.connection.close();
    console.log('\nDB connection closed.');
  }
};

run();
