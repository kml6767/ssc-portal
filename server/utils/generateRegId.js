const crypto = require('crypto');

/**
 * Generate Starparth Registration ID
 * Internship: STARPARTH-INT-2025-XXXXXX  (6 chars)
 * Exam:       STARPARTH-OTR-2025-XXXXXXXX (8 chars)
 */
const generateRegId = (type = 'internship') => {
  const year = new Date().getFullYear();
  const prefix = type === 'internship' ? 'INT' : 'OTR';
  const len = type === 'internship' ? 6 : 8;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let suffix = '';
  for (let i = 0; i < len; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const basePrefix = type === 'exam' ? 'STAR' : 'STARPARTH';
  return `${basePrefix}-${prefix}-${year}-${suffix}`;
};

module.exports = generateRegId;
