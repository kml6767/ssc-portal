const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env vars to get MONGO_URI
dotenv.config({ path: __dirname + '/.env' });

// We need the ExamUser model
const ExamUserSchema = new mongoose.Schema({
  photograph: String,
  livePhoto: String
}, { strict: false });

const ExamUser = mongoose.model('ExamUser', ExamUserSchema);
const InternshipUser = mongoose.model('InternshipUser', ExamUserSchema);

async function linkPhotos() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to MongoDB.');

    const uploadedPhotoPath = 'dummy photo/uploaded photo.jpg';
    const livePhotoPath = 'dummy photo/live photo.jpg';

    // Update all Exam candidates
    const examResult = await ExamUser.updateMany(
      {},
      { 
        $set: { 
          photograph: uploadedPhotoPath,
          livePhoto: livePhotoPath
        } 
      }
    );
    console.log(`[TEST SCRIPT] Successfully linked photos to ${examResult.modifiedCount} Exam candidates.`);

    // Update all Internship candidates (just in case they test both)
    const internshipResult = await InternshipUser.updateMany(
      {},
      { 
        $set: { 
          photograph: uploadedPhotoPath,
          livePhoto: livePhotoPath
        } 
      }
    );
    console.log(`[TEST SCRIPT] Successfully linked photos to ${internshipResult.modifiedCount} Internship candidates.`);

    console.log('Testing setup complete! You can safely delete this file anytime.');
    process.exit(0);
  } catch (err) {
    console.error('Error linking photos:', err);
    process.exit(1);
  }
}

linkPhotos();
