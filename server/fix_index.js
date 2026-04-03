const mongoose = require('mongoose');
require('dotenv').config();

async function fixIndices() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('internshipusers');

    console.log('Checking indexes for internshipusers...');
    const indexes = await collection.indexes();
    console.log('Current indexes:', JSON.stringify(indexes, null, 2));

    const aadhaarIndex = indexes.find(idx => idx.key.aadhaar === 1);
    
    if (aadhaarIndex) {
      console.log('Dropping aadhaar index:', aadhaarIndex.name);
      await collection.dropIndex(aadhaarIndex.name);
      console.log('Aadhaar index dropped successfully.');
    } else {
      console.log('No aadhaar index found to drop.');
    }

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  } catch (err) {
    console.error('Error fixing indices:', err);
    process.exit(1);
  }
}

fixIndices();
