const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const ExamCenter = require(path.join(__dirname, '../models/ExamCenter'));
const ExamUser = require(path.join(__dirname, '../models/ExamUser'));

async function checkExamCenters() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✓ Connected to MongoDB');

    // 1. Count exam centers for "exam" portal type
    const examCenterCount = await ExamCenter.countDocuments({ portalType: 'exam' });
    console.log('\n════════════════════════════════════════');
    console.log('1. EXAM CENTERS UPLOADED FOR "EXAM" PORTAL TYPE');
    console.log('════════════════════════════════════════');
    console.log(`Total exam centers: ${examCenterCount}`);

    // 2. Get all exam centers with details
    const allExamCenters = await ExamCenter.find({ portalType: 'exam' }).lean();
    console.log('\n════════════════════════════════════════');
    console.log('2. ALL EXAM CENTERS DETAILS');
    console.log('════════════════════════════════════════');
    console.log(JSON.stringify(allExamCenters, null, 2));

    // 3. Get capacities for Jodhapur and Ajmer
    const jodhapur = await ExamCenter.find({ portalType: 'exam', city: 'Jodhapur' });
    const ajmer = await ExamCenter.find({ portalType: 'exam', city: 'Ajmer' });

    let jodhapurTotalCapacity = 0;
    let jodhapurAllocatedCount = 0;

    jodhapur.forEach(center => {
      jodhapurTotalCapacity += center.capacity;
      jodhapurAllocatedCount += center.allocatedCount;
    });

    let ajmerTotalCapacity = 0;
    let ajmerAllocatedCount = 0;

    ajmer.forEach(center => {
      ajmerTotalCapacity += center.capacity;
      ajmerAllocatedCount += center.allocatedCount;
    });

    console.log('\n════════════════════════════════════════');
    console.log('3. JODHAPUR CENTERS');
    console.log('════════════════════════════════════════');
    console.log(`Number of centers: ${jodhapur.length}`);
    console.log(`Total capacity: ${jodhapurTotalCapacity}`);
    console.log(`Allocated candidates: ${jodhapurAllocatedCount}`);
    console.log(`Available slots: ${jodhapurTotalCapacity - jodhapurAllocatedCount}`);
    if (jodhapur.length > 0) {
      console.log('\nJodhapur Center Details:');
      jodhapur.forEach(center => {
        console.log(`  - ${center.centerName} (${center.centerCode}): ${center.capacity} capacity, ${center.allocatedCount} allocated`);
      });
    }

    console.log('\n════════════════════════════════════════');
    console.log('4. AJMER CENTERS');
    console.log('════════════════════════════════════════');
    console.log(`Number of centers: ${ajmer.length}`);
    console.log(`Total capacity: ${ajmerTotalCapacity}`);
    console.log(`Allocated candidates: ${ajmerAllocatedCount}`);
    console.log(`Available slots: ${ajmerTotalCapacity - ajmerAllocatedCount}`);
    if (ajmer.length > 0) {
      console.log('\nAjmer Center Details:');
      ajmer.forEach(center => {
        console.log(`  - ${center.centerName} (${center.centerCode}): ${center.capacity} capacity, ${center.allocatedCount} allocated`);
      });
    }

    // 4. Count candidates trying to allocate to these cities
    const jodhapurCandidates = await ExamUser.find({ examCity1: 'Jodhapur' }).countDocuments();
    const jodhapurCandidates2 = await ExamUser.find({ examCity2: 'Jodhapur' }).countDocuments();
    const jodhapurCandidates3 = await ExamUser.find({ examCity3: 'Jodhapur' }).countDocuments();

    const ajmerCandidates = await ExamUser.find({ examCity1: 'Ajmer' }).countDocuments();
    const ajmerCandidates2 = await ExamUser.find({ examCity2: 'Ajmer' }).countDocuments();
    const ajmerCandidates3 = await ExamUser.find({ examCity3: 'Ajmer' }).countDocuments();

    console.log('\n════════════════════════════════════════');
    console.log('5. CANDIDATES NEEDING ALLOCATION');
    console.log('════════════════════════════════════════');
    console.log(`Jodhapur (Choice 1): ${jodhapurCandidates} candidates`);
    console.log(`Jodhapur (Choice 2): ${jodhapurCandidates2} candidates`);
    console.log(`Jodhapur (Choice 3): ${jodhapurCandidates3} candidates`);
    console.log(`Ajmer (Choice 1): ${ajmerCandidates} candidates`);
    console.log(`Ajmer (Choice 2): ${ajmerCandidates2} candidates`);
    console.log(`Ajmer (Choice 3): ${ajmerCandidates3} candidates`);

    // 5. Check all unique cities in exam centers
    const allCities = await ExamCenter.distinct('city', { portalType: 'exam' });
    console.log('\n════════════════════════════════════════');
    console.log('6. ALL CITIES WITH EXAM CENTERS');
    console.log('════════════════════════════════════════');
    console.log(`Cities: ${allCities.join(', ')}`);

    // Summary by city
    console.log('\n════════════════════════════════════════');
    console.log('7. SUMMARY BY CITY');
    console.log('════════════════════════════════════════');
    for (const city of allCities) {
      const centers = await ExamCenter.find({ portalType: 'exam', city });
      let totalCapacity = 0;
      let totalAllocated = 0;
      centers.forEach(c => {
        totalCapacity += c.capacity;
        totalAllocated += c.allocatedCount;
      });
      console.log(`${city}: ${centers.length} centers, ${totalCapacity} total capacity, ${totalAllocated} allocated`);
    }

    await mongoose.connection.close();
    console.log('\n✓ Database connection closed');

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkExamCenters();
