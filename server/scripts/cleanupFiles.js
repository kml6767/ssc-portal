const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load env vars – resolve path relative to this file so it works
// regardless of which directory the script is executed from
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Connect to Database
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected for Cleanup...');
    } catch (err) {
        console.error('Database connection error:', err);
        process.exit(1);
    }
};

const ExamUser = require('../models/ExamUser');

const cleanupOrphanedFiles = async () => {
    await connectDB();

    const uploadsDir = path.join(__dirname, '..', 'uploads');
    const admitCardsDir = path.join(uploadsDir, 'admitcards');

    if (!fs.existsSync(uploadsDir)) {
        console.log('Uploads directory not found.');
        process.exit(0);
    }

    // Fetch all users once – grab both document fields AND admitCardFile
    const users = await ExamUser.find({}, 'photograph signature idProofDoc cert10th categoryCert livePhoto highestQualificationDoc admitCardFile');

    // ── Phase 1: Orphaned upload files (photos / docs) ──────────────────────
    console.log('\n========== PHASE 1: Upload Files ==========');

    // Only read files directly inside uploads/ (not subdirectory contents)
    const filesOnDisk = fs.readdirSync(uploadsDir).filter(f => {
        const fullPath = path.join(uploadsDir, f);
        return fs.statSync(fullPath).isFile(); // skip subdirectories like admitcards/
    });
    console.log(`Found ${filesOnDisk.length} files in uploads/ directory.`);

    const validUploadFileNames = new Set();
    const docFields = ['photograph', 'signature', 'idProofDoc', 'cert10th', 'categoryCert', 'livePhoto', 'highestQualificationDoc'];
    users.forEach(user => {
        docFields.forEach(field => {
            if (user[field]) {
                validUploadFileNames.add(path.basename(user[field]));
            }
        });
    });
    console.log(`Found ${validUploadFileNames.size} valid upload files referenced in DB.`);

    let deletedUploads = 0;
    filesOnDisk.forEach(file => {
        if (file.startsWith('.')) return; // skip hidden files
        if (!validUploadFileNames.has(file)) {
            const filePath = path.join(uploadsDir, file);
            try {
                fs.unlinkSync(filePath);
                console.log(`DELETED ORPHANED UPLOAD: ${file}`);
                deletedUploads++;
            } catch (err) {
                console.error(`FAILED TO DELETE: ${file}`, err);
            }
        }
    });
    console.log(`Phase 1 complete: ${deletedUploads} orphaned upload files removed.`);

    // ── Phase 2: Orphaned admit card PDFs ────────────────────────────────────
    console.log('\n========== PHASE 2: Admit Card Files ==========');

    if (!fs.existsSync(admitCardsDir)) {
        console.log('admitcards/ directory not found, skipping.');
    } else {
        const admitCardsOnDisk = fs.readdirSync(admitCardsDir).filter(f => {
            return fs.statSync(path.join(admitCardsDir, f)).isFile();
        });
        console.log(`Found ${admitCardsOnDisk.length} files in uploads/admitcards/ directory.`);

        const validAdmitCardFileNames = new Set();
        users.forEach(user => {
            if (user.admitCardFile) {
                validAdmitCardFileNames.add(path.basename(user.admitCardFile));
            }
        });
        console.log(`Found ${validAdmitCardFileNames.size} valid admit card files referenced in DB.`);

        let deletedAdmitCards = 0;
        admitCardsOnDisk.forEach(file => {
            if (file.startsWith('.')) return; // skip hidden files
            if (!validAdmitCardFileNames.has(file)) {
                const filePath = path.join(admitCardsDir, file);
                try {
                    fs.unlinkSync(filePath);
                    console.log(`DELETED ORPHANED ADMIT CARD: ${file}`);
                    deletedAdmitCards++;
                } catch (err) {
                    console.error(`FAILED TO DELETE: ${file}`, err);
                }
            }
        });
        console.log(`Phase 2 complete: ${deletedAdmitCards} orphaned admit card files removed.`);
    }

    console.log('\n==================================================');
    console.log('FULL CLEANUP COMPLETE.');
    console.log('==================================================');

    mongoose.connection.close();
};

cleanupOrphanedFiles();
