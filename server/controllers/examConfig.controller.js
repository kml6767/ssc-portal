const ExamConfig = require('../models/ExamConfig');
const ExamCenter = require('../models/ExamCenter');
const ExamUser = require('../models/ExamUser');
const InternshipUser = require('../models/InternshipUser');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { sendEmail, admitCardEmailHtml } = require('../utils/sendEmail');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const archiver = require('archiver');

const getModel = (type) => type === 'exam' ? ExamUser : InternshipUser;

exports.getConfig = async (req, res, next) => {
  try {
    const { type } = req.params;
    let config = await ExamConfig.findOne({ portalType: type });
    if (!config) {
      config = await ExamConfig.create({ portalType: type, examName: 'Not Set', shifts: [] });
    }
    res.json({ success: true, data: config });
  } catch (err) { next(err); }
};

exports.updateConfig = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { examName, examDate, shifts } = req.body;
    let config = await ExamConfig.findOne({ portalType: type });
    if (!config) config = new ExamConfig({ portalType: type });
    config.examName = examName;
    if (examDate) config.examDate = new Date(examDate);
    config.shifts = shifts;
    await config.save();
    res.json({ success: true, data: config, message: 'Configuration saved successfully' });
  } catch (err) { next(err); }
};

exports.getCenters = async (req, res, next) => {
  try {
    const { type } = req.params;
    const centers = await ExamCenter.find({ portalType: type }).sort({ centerName: 1 });
    res.json({ success: true, data: centers });
  } catch (err) { next(err); }
};

exports.uploadCentersCSV = async (req, res, next) => {
  try {
    const { type } = req.params;
    if (!req.file) return res.status(400).json({ success: false, message: 'Please upload a CSV file' });
    const results = [];
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        try {
          if (results.length === 0) return res.status(400).json({ success: false, message: 'CSV file is empty.' });
          
          const firstRow = results[0];
          
          // Create a case-insensitive column mapping
          const columnMapping = {};
          const requiredCols = ['Centre Code', 'Exam Centre Name', 'Full Address', 'City', 'Centre Max Capacity Without Buffer'];
          const optionalCols = ['Land Mark', 'Pin Code', 'State', 'Google URL'];
          const allExpectedCols = [...requiredCols, ...optionalCols];
          
          // Map actual CSV headers to expected headers (case-insensitive)
          for (const actualHeader of Object.keys(firstRow)) {
            const lowerActual = actualHeader.toLowerCase().trim();
            const matched = allExpectedCols.find(expected => expected.toLowerCase() === lowerActual);
            if (matched) {
              columnMapping[matched] = actualHeader;
            }
          }
          
          // Check if all required columns are present (after case-insensitive mapping)
          const missingCols = requiredCols.filter(col => !(col in columnMapping));
          if (missingCols.length > 0) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ 
              success: false, 
              message: `Invalid CSV format. Missing required columns: ${missingCols.join(', ')}. ` + 
                       `Please use the template which has all required column names.` 
            });
          }

          // Pre-flight check: validate duplicate center codes in CSV
          const centreCodeCol = columnMapping['Centre Code'];
          const codesInCsv = results.map(row => row[centreCodeCol]).filter(Boolean);
          const duplicates = codesInCsv.filter((item, index) => codesInCsv.indexOf(item) !== index);
          if (duplicates.length > 0) {
            fs.unlinkSync(req.file.path);
            const uniqueDupes = [...new Set(duplicates)].join(', ');
            return res.status(400).json({ success: false, message: `CSV validation failed: Duplicate Centre Codes found (${uniqueDupes}). Every center must have a unique Centre Code.` });
          }
          
          const formattedCenters = results
            .filter(row => row[columnMapping['Exam Centre Name']])
            .map(row => ({
              portalType: type,
              centerName: row[columnMapping['Exam Centre Name']],
              centerCode: row[columnMapping['Centre Code']],
              city: row[columnMapping['City']],
              address: row[columnMapping['Full Address']],
              landmark: row[columnMapping['Land Mark']] || '',
              pincode: row[columnMapping['Pin Code']] || '',
              state: row[columnMapping['State']] || '',
              googleUrl: row[columnMapping['Google URL']] || '',
              capacity: parseInt(row[columnMapping['Centre Max Capacity Without Buffer']], 10) || 0,
              allocatedCount: 0
            }));
          await ExamCenter.deleteMany({ portalType: type });
          
          // CRITICAL FIX: If replacing centers entirely, we MUST clear old candidate allocations 
          // to prevent them pointing to deleted Center ObjectIDs and risking duplicate roll numbers.
          const Model = type === 'exam' ? ExamUser : InternshipUser;
          await Model.collection.updateMany(
            {},
            { $unset: { rollNumber: "", allocatedCenter: "", allocatedShift: "", admitCardFile: "", examDate: "" } }
          );

          await ExamCenter.insertMany(formattedCenters);
          fs.unlinkSync(req.file.path);
          res.json({ success: true, message: `${formattedCenters.length} centers uploaded successfully` });
        } catch (dbErr) { next(dbErr); }
      });
  } catch (err) { next(err); }
};

exports.updateCenter = async (req, res, next) => {
  try {
    const { type, centerId } = req.params;
    const { centerName, city, capacity, address, landmark, pincode, state, googleUrl } = req.body;
    
    const center = await ExamCenter.findByIdAndUpdate(
      centerId,
      { centerName, city, capacity, address, landmark, pincode, state, googleUrl },
      { new: true }
    );
    
    if (!center) return res.status(404).json({ success: false, message: 'Center not found' });
    res.json({ success: true, data: center, message: 'Center updated successfully' });
  } catch (err) { next(err); }
};

exports.deleteCenter = async (req, res, next) => {
  try {
    const { type, centerId } = req.params;
    
    const center = await ExamCenter.findByIdAndDelete(centerId);
    if (!center) return res.status(404).json({ success: false, message: 'Center not found' });
    
    res.json({ success: true, message: 'Center deleted successfully' });
  } catch (err) { next(err); }
};

const STATE_CODE_MAP = {
  'andhra pradesh': 'AP', 'arunachal pradesh': 'AR', 'assam': 'AS', 'bihar': 'BR',
  'chhattisgarh': 'CG', 'goa': 'GA', 'gujarat': 'GJ', 'haryana': 'HR',
  'himachal pradesh': 'HP', 'jharkhand': 'JH', 'karnataka': 'KA', 'kerala': 'KL',
  'madhya pradesh': 'MP', 'maharashtra': 'MH', 'manipur': 'MN', 'meghalaya': 'ML',
  'mizoram': 'MZ', 'nagaland': 'NL', 'odisha': 'OD', 'punjab': 'PB',
  'rajasthan': 'RJ', 'sikkim': 'SK', 'tamil nadu': 'TN', 'telangana': 'TG',
  'tripura': 'TR', 'uttar pradesh': 'UP', 'uttarakhand': 'UK', 'west bengal': 'WB',
  'delhi': 'DL', 'jammu and kashmir': 'JK', 'ladakh': 'LA', 'chandigarh': 'CH',
  'puducherry': 'PY', 'andaman and nicobar': 'AN', 'lakshadweep': 'LD',
  'dadra and nagar haveli': 'DN', 'daman and diu': 'DD'
};

const getStateCode = (stateName = '') => {
  const key = stateName.toLowerCase().trim();
  return STATE_CODE_MAP[key] || stateName.toUpperCase().substring(0, 2);
};

const getExamInitials = (examName = '') => {
  const initials = examName.trim().split(/\s+/).map(w => w[0]?.toUpperCase() || '').join('');
  return initials.substring(0, 4);
};

const getShiftCode = (shiftName = '') => {
  const match = shiftName.match(/(\d+)/);
  const num = match ? match[1] : shiftName.replace(/\D/g, '');
  return `S${num}`;
};

// Fisher-Yates shuffle (in-place, returns array)
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// ── ALLOCATE CENTERS (multi-day support) ─────────────────────────────────────
exports.allocateCenters = async (req, res, next) => {
  try {
    const { type } = req.params;

    // 1. Load config
    const config = await ExamConfig.findOne({ portalType: type });
    if (!config || config.shifts.length === 0)
      return res.status(400).json({ success: false, message: 'Please configure Exam Details and Shifts first.' });

    // 2. Load all centers
    const centers = await ExamCenter.find({ portalType: type });
    if (centers.length === 0)
      return res.status(400).json({ success: false, message: 'Please upload Exam Centers first.' });

    // 3. Load eligible candidates (fee-paid AND no rollNumber yet)
    const candidates = await ExamUser.find({
      status: { $in: ['fee-paid', 'admit-card-issued'] },
      rollNumber: { $exists: false }
    });
    if (candidates.length === 0)
      return res.json({ success: true, message: 'No pending candidates found for allocation.', allocatedCount: 0, unallocatedCount: 0, unallocatedCandidates: [] });

    const examInitials = getExamInitials(config.examName);

    // 4. Build cityMap: normalized city -> shuffled array of centers
    const cityMap = {};
    const uniqueCities = new Set();
    for (const center of centers) {
      const cityKey = (center.city || '').toLowerCase().trim();
      if (!cityMap[cityKey]) cityMap[cityKey] = [];
      cityMap[cityKey].push(center);
      if (cityKey) uniqueCities.add(cityKey);
    }
    for (const key of Object.keys(cityMap)) {
      shuffle(cityMap[key]);
    }
    const allowOverbook = true;

    // 5. Build in-memory globalTracker: centerIdStr -> slotKey -> currentCount
    // slotKey = "YYYY-MM-DD|ShiftName"  (composite key for multi-day support)
    const globalTracker = {};
    for (const center of centers) {
      const cid = center._id.toString();
      globalTracker[cid] = {};
      for (const shift of config.shifts) {
        const dateKey = shift.date ? new Date(shift.date).toISOString().split('T')[0] : 'unknown';
        const slotKey = `${dateKey}|${shift.shiftName}`;
        const existing = center.shiftWiseCount instanceof Map
          ? (center.shiftWiseCount.get(slotKey) || 0)
          : (center.shiftWiseCount?.[slotKey] || 0);
        globalTracker[cid][slotKey] = existing;
      }
    }

    const trackedCount = Object.values(globalTracker).reduce((sum, centerSlots) => 
      sum + Object.values(centerSlots).reduce((a, b) => a + b, 0), 0);
    
    // Explicitly use the right model for rollNumber checking
    const targetModel = type === 'exam' ? ExamUser : InternshipUser;
    const candidatesWithRollNo = await targetModel.countDocuments({ rollNumber: { $exists: true } });

    if (candidatesWithRollNo > trackedCount) {
      return res.status(400).json({ 
        success: false, 
        message: 'Inconsistent Data Detected: The database contains candidates with assigned roll numbers, but center capacities do not reflect them. This usually happens if you manipulated candidates directly or if tracking was reset. To fix the issue and prevent collisions, please click "Reallocate (Reset All)" first.'
      });
    }

    // Quick center lookup: centerId -> center object
    const centerById = {};
    for (const center of centers) {
      centerById[center._id.toString()] = center;
    }

    // 6. Build seqMap: "prefix" -> last used sequence number
    const seqMap = {};
    for (const center of centers) {
      const cid = center._id.toString();
      const stateCode = getStateCode(center.state);
      for (const shift of config.shifts) {
        const dateKey = shift.date ? new Date(shift.date).toISOString().split('T')[0] : 'unknown';
        const slotKey = `${dateKey}|${shift.shiftName}`;
        const existing = globalTracker[cid][slotKey] || 0;
        
        // Calculate prefix to group counters by exact prefix rather than date
        const shiftDate = new Date(shift.date);
        const shiftYY = String(shiftDate.getFullYear()).slice(-2);
        const shiftMM = String(shiftDate.getMonth() + 1).padStart(2, '0');
        const shiftCode = getShiftCode(shift.shiftName);
        const prefix = `${stateCode}${shiftYY}${shiftMM}${examInitials}${shiftCode}`;

        if (!seqMap[prefix]) seqMap[prefix] = 1000;
        seqMap[prefix] += existing;
      }
    }

    // 7. Shuffle candidates randomly — done ONCE before day-sequential loop
    shuffle(candidates);

    // 8. Sort shifts by date ascending, then group by date into dayGroups
    const sortedShifts = [...config.shifts].sort((a, b) => new Date(a.date) - new Date(b.date));
    const dayGroups = [];
    const seenDates = {};
    for (const shift of sortedShifts) {
      const dateKey = new Date(shift.date).toISOString().split('T')[0];
      if (!seenDates[dateKey]) {
        seenDates[dateKey] = true;
        dayGroups.push({ dateKey, shifts: [] });
      }
      dayGroups[dayGroups.length - 1].shifts.push(shift);
    }

    // 9. Allocation data structures
    const candidateBulkOpsMap = new Map();
    const centerDelta = {};
    // allocatedInCity: normalizedCity -> [{ candidateId, candidate, centerId, slotKey }]
    const allocatedInCity = {};

    // ── Helper: assign a candidate to a center+shift, update all state ────────────
    const assignCandidate = (candidate, center, shift, currentDayTracker) => {
      const cid = center._id.toString();
      const stateCode = getStateCode(center.state);
      const dateKey = shift.date ? new Date(shift.date).toISOString().split('T')[0] : 'unknown';
      const slotKey = `${dateKey}|${shift.shiftName}`;
      
      // Compute the exact prefix
      const shiftDate = new Date(shift.date);
      const shiftYY = String(shiftDate.getFullYear()).slice(-2);
      const shiftMM = String(shiftDate.getMonth() + 1).padStart(2, '0');
      const shiftCode = getShiftCode(shift.shiftName);
      const prefix = `${stateCode}${shiftYY}${shiftMM}${examInitials}${shiftCode}`;
      
      const seqNum = seqMap[prefix] + 1;
      seqMap[prefix] = seqNum;
      const rollNo = `${prefix}${seqNum}`;

      globalTracker[cid][slotKey] += 1;
      currentDayTracker[cid][slotKey] += 1;

      if (!centerDelta[cid]) centerDelta[cid] = {};
      centerDelta[cid][slotKey] = (centerDelta[cid][slotKey] || 0) + 1;

      candidateBulkOpsMap.set(candidate._id.toString(), {
        updateOne: {
          filter: { _id: candidate._id },
          update: {
            $set: {
              allocatedCenter: center._id,
              allocatedShift: {
                shiftName: shift.shiftName,
                reportingTime: shift.reportingTime,
                examStartTime: shift.examStartTime
              },
              examDate: shift.date,  // use the shift's own date, not config.examDate
              rollNumber: rollNo
            }
          }
        }
      });

      const cityKey = (center.city || '').toLowerCase().trim();
      if (!allocatedInCity[cityKey]) allocatedInCity[cityKey] = [];
      allocatedInCity[cityKey].push({
        candidateId: candidate._id.toString(),
        candidate,
        centerId: cid,
        slotKey
      });
    };

    // ── Helper: free a candidate's current seat (used only during swaps) ────────
    const unassignCandidate = (candidateId, oldCenterId, oldSlotKey, oldCityKey, currentDayTracker) => {
      globalTracker[oldCenterId][oldSlotKey] -= 1;
      currentDayTracker[oldCenterId][oldSlotKey] -= 1;
      if (centerDelta[oldCenterId]?.[oldSlotKey]) {
        centerDelta[oldCenterId][oldSlotKey] -= 1;
      }
      if (allocatedInCity[oldCityKey]) {
        allocatedInCity[oldCityKey] = allocatedInCity[oldCityKey].filter(
          e => !(e.candidateId === candidateId && e.centerId === oldCenterId && e.slotKey === oldSlotKey)
        );
      }
      // candidateBulkOpsMap entry stays stale -- will be overwritten by next assignCandidate
    };

    // 10. Day-sequential allocation: run full algorithm day by day
    let remainingCandidates = candidates;

    for (const day of dayGroups) {
      if (remainingCandidates.length === 0) break;

      const dayShifts = day.shifts;
      
      // ⚠️ CRITICAL: Build a FRESH tracker using ONLY this day's shifts.
      // Day 2 has NO knowledge of Day 3 shifts. Each day is completely independent.
      const dayTracker = {};
      for (const center of centers) {
        const cid = center._id.toString();
        dayTracker[cid] = {};
        for (const shift of dayShifts) {
          const slotKey = `${day.dateKey}|${shift.shiftName}`;
          dayTracker[cid][slotKey] = globalTracker[cid][slotKey];
        }
      }

      const stillUnallocatedForDay = [];

      // ── Main allocation loop for this day ────────────────────────────────
      for (const candidate of remainingCandidates) {
        const prefs = [candidate.examCity1, candidate.examCity2, candidate.examCity3]
          .map(c => (c || '').toLowerCase().trim())
          .filter(Boolean);

        let assigned = false;

        prefLoop:
        for (const pref of prefs) {
          const centersInCity = cityMap[pref];
          if (!centersInCity || centersInCity.length === 0) continue;

          for (const center of centersInCity) {
            const cid = center._id.toString();
            for (const shift of dayShifts) {
              const dk = new Date(shift.date).toISOString().split('T')[0];
              const sk = `${dk}|${shift.shiftName}`;
              if (allowOverbook || dayTracker[cid][sk] < center.capacity) {
                assignCandidate(candidate, center, shift, dayTracker);
                assigned = true;
                break prefLoop;
              }
            }
          }
        }

        if (!assigned) {
          fallbackLoop:
          for (const centersInCity of Object.values(cityMap)) {
            for (const center of centersInCity) {
              const cid = center._id.toString();
              for (const shift of dayShifts) {
                const dk = new Date(shift.date).toISOString().split('T')[0];
                const sk = `${dk}|${shift.shiftName}`;
                if (allowOverbook || dayTracker[cid][sk] < center.capacity) {
                  assignCandidate(candidate, center, shift, dayTracker);
                  assigned = true;
                  break fallbackLoop;
                }
              }
            }
          }
        }

        if (!assigned) stillUnallocatedForDay.push(candidate);
      }

      // ── Swap optimization phase for this day ─────────────────────────────
      const dayUnallocated = [...stillUnallocatedForDay];
      if (dayUnallocated.length > 0) {
        const MAX_PASSES = 10;
        let pass = 0;

        while (pass < MAX_PASSES) {
          pass++;
          let swapHappened = false;
          const stillUnallocated = [];

          for (const U of dayUnallocated) {
            const uPrefs = [U.examCity1, U.examCity2, U.examCity3]
              .map(c => (c || '').toLowerCase().trim())
              .filter(Boolean);

            let uAssigned = false;

            outerLoop:
            for (const preferredCity of uPrefs) {
              const centersInCity = cityMap[preferredCity];
              if (!centersInCity || centersInCity.length === 0) continue;

              // Step A: Direct seat available in preferred city (this day)?
              for (const center of centersInCity) {
                const cid = center._id.toString();
                for (const shift of dayShifts) {
                  const dk = new Date(shift.date).toISOString().split('T')[0];
                  const sk = `${dk}|${shift.shiftName}`;
                  if (allowOverbook || dayTracker[cid][sk] < center.capacity) {
                    assignCandidate(U, center, shift, dayTracker);
                    uAssigned = true;
                    swapHappened = true;
                    break outerLoop;
                  }
                }
              }

              // Step B: City full -- try swap with an allocated candidate C
              const allocatedHere = allocatedInCity[preferredCity] || [];

              for (const entry of allocatedHere) {
                const C = entry.candidate;
                const cCenterId = entry.centerId;
                const cSlotKey = entry.slotKey;
                const cShiftName = cSlotKey.split('|')[1];
                const cCenter = centerById[cCenterId];

                // C's remaining prefs, excluding the current (full) city
                const cRemainingPrefs = [C.examCity2, C.examCity3]
                  .map(c => (c || '').toLowerCase().trim())
                  .filter(Boolean)
                  .filter(city => city !== preferredCity);

                for (const altCity of cRemainingPrefs) {
                  const altCenters = cityMap[altCity];
                  if (!altCenters || altCenters.length === 0) continue;

                  for (const altCenter of altCenters) {
                    const altCid = altCenter._id.toString();
                    for (const altShift of dayShifts) {
                      const adk = new Date(altShift.date).toISOString().split('T')[0];
                      const ask = `${adk}|${altShift.shiftName}`;
                      if (allowOverbook || dayTracker[altCid][ask] < altCenter.capacity) {
                        // ── SWAP ────────────────────────────────────────────
                        // 1. Free C's current seat in preferredCity
                        unassignCandidate(C._id.toString(), cCenterId, cSlotKey, preferredCity, dayTracker);

                        // 2. Move C to the alt city seat
                        assignCandidate(C, altCenter, altShift, dayTracker);

                        // 3. Place U in C's former seat (now free)
                        const oldShiftObj = dayShifts.find(s => s.shiftName === cShiftName);
                        assignCandidate(U, cCenter, oldShiftObj, dayTracker);

                        uAssigned = true;
                        swapHappened = true;
                        break outerLoop;
                      }
                    }
                  }
                }
              }
            }

            if (!uAssigned) stillUnallocated.push(U);
          }

          dayUnallocated.length = 0;
          dayUnallocated.push(...stillUnallocated);

          if (!swapHappened || dayUnallocated.length === 0) break;
        }

        // Candidates still unallocated after this day carry forward to next day
        remainingCandidates = dayUnallocated;
      } else {
        remainingCandidates = [];
      }
    }

    // Any candidates remaining after all days could not be allocated
    const unallocatedList = remainingCandidates;

    // 11. Bulk-save candidate allocations
    const candidateBulkOps = Array.from(candidateBulkOpsMap.values());
    if (candidateBulkOps.length > 0) {
      await ExamUser.bulkWrite(candidateBulkOps);
    }

    // 12. Bulk-save center shiftWiseCount + allocatedCount (composite slotKey stored in DB)
    if (Object.keys(centerDelta).length > 0) {
      const centerBulkOps = [];
      for (const [cid, slotDeltas] of Object.entries(centerDelta)) {
        const setDoc = {};
        for (const slotKey of Object.keys(slotDeltas)) {
          setDoc[`shiftWiseCount.${slotKey}`] = globalTracker[cid][slotKey];
        }
        setDoc['allocatedCount'] = Object.values(globalTracker[cid]).reduce((a, b) => a + b, 0);
        centerBulkOps.push({
          updateOne: {
            filter: { _id: cid },
            update: { $set: setDoc }
          }
        });
      }
      await ExamCenter.bulkWrite(centerBulkOps);
    }

    // 13. Build final response
    const unallocatedCandidates = unallocatedList.map(c => ({
      registrationId: c.registrationId,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      mobile: c.mobile,
      examCity1: c.examCity1,
      examCity2: c.examCity2,
      examCity3: c.examCity3
    }));

    const allocatedCount = candidateBulkOps.length;
    const unallocatedCount = unallocatedCandidates.length;

    let message = `Successfully allocated centers to ${allocatedCount} candidates.`;
    if (unallocatedCount > 0)
      message += ` ${unallocatedCount} candidate(s) could not be allocated -- their preferred cities were all full.`;

    res.json({
      success: true,
      message,
      allocatedCount,
      unallocatedCount,
      unallocatedCandidates
    });
  } catch (err) { next(err); }
};

// ── REALLOCATE (RESET ALL) ────────────────────────────────────────────────────
exports.reallocateCenters = async (req, res, next) => {
  try {
    const { type } = req.params;
    const Model = getModel(type);

    // Delete PDF admit card files from disk before clearing DB records
    const candidatesWithFiles = await Model.find(
      { admitCardFile: { $exists: true, $ne: '' } },
      'admitCardFile'
    ).lean();
    for (const candidate of candidatesWithFiles) {
      if (candidate.admitCardFile) {
        const absPath = path.join(__dirname, '..', candidate.admitCardFile);
        if (fs.existsSync(absPath)) {
          try { fs.unlinkSync(absPath); }
          catch (e) { console.warn(`Could not delete admit card file: ${absPath}`, e.message); }
        }
      }
    }

    await Model.collection.updateMany(
      {},
      { $unset: { rollNumber: "", allocatedCenter: "", allocatedShift: "", admitCardFile: "", examDate: "" } }
    );
    await Model.updateMany(
      { rollNumber: { $exists: true } },
      { $unset: { rollNumber: 1, allocatedCenter: 1, allocatedShift: 1, admitCardFile: 1, examDate: 1 } }
    );
    await ExamCenter.collection.updateMany(
      { portalType: type },
      { $set: { allocatedCount: 0, shiftWiseCount: {} } }
    );
    res.json({ success: true, message: 'Reset complete! All allocations cleared. Now click Allocate Centers.' });
  } catch (err) {
    console.error('[RESET] Error:', err);
    next(err);
  }
};

// ── GET UNALLOCATED CANDIDATES ────────────────────────────────────────────────
exports.getUnallocatedCandidates = async (req, res, next) => {
  try {
    const { type } = req.params;
    if (type !== 'exam')
      return res.status(403).json({ success: false, message: 'This endpoint is only available for the exam portal.' });

    const candidates = await ExamUser.find(
      { status: { $in: ['fee-paid', 'admit-card-issued'] }, rollNumber: { $exists: false } },
      'registrationId firstName lastName email mobile examCity1 examCity2 examCity3'
    ).lean();

    // Excel download
    if (req.query.download === 'true') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Unallocated Candidates');
      worksheet.columns = [
        { header: 'S.No.', key: 'sno', width: 8 },
        { header: 'Registration ID', key: 'regId', width: 22 },
        { header: 'Candidate Name', key: 'name', width: 28 },
        { header: 'Email', key: 'email', width: 32 },
        { header: 'Mobile', key: 'mobile', width: 16 },
        { header: 'City Preference 1', key: 'city1', width: 20 },
        { header: 'City Preference 2', key: 'city2', width: 20 },
        { header: 'City Preference 3', key: 'city3', width: 20 }
      ];
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };

      candidates.forEach((c, i) => {
        worksheet.addRow({
          sno: i + 1,
          regId: c.registrationId || 'N/A',
          name: `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'N/A',
          email: c.email || 'N/A',
          mobile: c.mobile || 'N/A',
          city1: c.examCity1 || '',
          city2: c.examCity2 || '',
          city3: c.examCity3 || ''
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=unallocated_candidates.xlsx');
      return res.send(buffer);
    }

    res.json({ success: true, count: candidates.length, data: candidates });
  } catch (err) { next(err); }
};

exports.generateBulkAdmitCards = async (req, res, next) => {
  try {
    const { type } = req.params;
    const Model = getModel(type);
    const config = await ExamConfig.findOne({ portalType: type });
    const query = { rollNumber: { $exists: true }, admitCardFile: { $exists: false } };
    const candidates = await Model.find(query).populate('allocatedCenter');
    if (candidates.length === 0)
      return res.json({ success: true, message: 'No pending admit cards to generate.' });
    const admitCardsDir = path.join(__dirname, '..', 'uploads', 'admitcards');
    if (!fs.existsSync(admitCardsDir)) fs.mkdirSync(admitCardsDir, { recursive: true });

    // Respond immediately to unblock the frontend Request
    res.status(202).json({ success: true, message: `Task started in the background. Generating PDFs for ${candidates.length} candidates...` });

    // Background job execution
    (async () => {
      let generatedCount = 0;
      for (let candidate of candidates) {
        if (!candidate.allocatedCenter || !candidate.allocatedShift) continue;
        const fileName = `admitcard_${candidate.rollNumber}.pdf`;
        const filePathAbsolute = path.join(admitCardsDir, fileName);
        const filePathRelative = `/uploads/admitcards/${fileName}`;

        // Phase C: Caching safeguard - Skip if physical file somehow exists despite DB missing it
        if (fs.existsSync(filePathAbsolute)) {
           candidate.admitCardFile = filePathRelative;
           await candidate.save();
           continue; 
        }

        // ── PAGE 1: Admit Card ─────────────────────────────────────────────────
        const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: true });
        const writeStream = fs.createWriteStream(filePathAbsolute);
      doc.pipe(writeStream);

      // ── Coordinate constants ───────────────────────────────────────────────
      const lm = 30;   // left margin
      const re = 565;  // right edge
      const uw = 535;  // usable width
      const rh = 22;   // standard row height
      const lblW = 140; // label cell width

      // ── Helper: format date as DD/MM/YYYY ─────────────────────────────────
      const fmtDate = (d) => {
        const dt = new Date(d);
        return `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}/${dt.getFullYear()}`;
      };

      // ── Helper: normalize dummy-upload email displayed on admit card
      const normalizeAdmitCardEmail = (email) => {
        if (!email || typeof email !== 'string') return '';
        const [local, domain] = email.split('@');
        if (!domain) return email;
        return `${local.replace(/\+[a-z0-9]{4}$/, '')}@${domain}`;
      };

      // ── Helper: draw a label cell (gray fill) then value text ─────────────
      const drawRow = (x, y, w, h, label, value, opts = {}) => {
        // label cell
        doc.rect(x, y, lblW, h).fillAndStroke('#E8E8E8', '#000000');
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
           .text(label, x + 3, y + (h - 8) / 2 + 1, { width: lblW - 6, lineBreak: false });
        // value cell
        doc.rect(x + lblW, y, w - lblW, h).stroke();
        const vFont = opts.bold ? 'Helvetica-Bold' : 'Helvetica';
        const vSize = opts.size || 9;
        const vColor = opts.color || '#000000';
        doc.fillColor(vColor).font(vFont).fontSize(vSize)
           .text(String(value ?? ''), x + lblW + 3, y + (h - vSize) / 2 + 1, { width: w - lblW - 6, lineBreak: false });
        doc.fillColor('#000000');
      };

      // ── Helper: gray photo placeholder ────────────────────────────────────
      const drawPhotoPlaceholder = (x, y, w, h) => {
        doc.rect(x + (w - 80) / 2, y + 5, 80, 70).fill('#D0D0D0').stroke();
        doc.fillColor('#000000').font('Helvetica').fontSize(8)
           .text('No Photo', x, y + 35, { width: w, align: 'center' });
      };

      // ── SECTION 1: Header (y=20, h=90) ────────────────────────────────────
      let yPos = 20;
      const hdrH = 90;
      const colLW = 80;   // left logo col width
      const colCW = 375;  // centre col width
      const colRW = 80;   // right logo col width

      // Centre column — dark navy fill
      doc.rect(lm + colLW, yPos, colCW, hdrH).fill('#1F4E78');
      // Bottom white strip inside centre col (30pt)
      doc.rect(lm + colLW, yPos + hdrH - 30, colCW, 30).fill('#FFFFFF');

      // Centre top: exam name
      doc.fillColor('#00CCFF').font('Helvetica-Bold').fontSize(16)
         .text(config.examName || 'EXAMINATION', lm + colLW + 5, yPos + 10, {
           width: colCW - 10, height: hdrH - 30, align: 'center', valign: 'center'
         });

      // Centre bottom strip: "e-ADMIT CARD"
      const eacY = yPos + hdrH - 28;
      doc.fillColor('#CC0000').font('Helvetica-Bold').fontSize(12)
         .text('e-ADMIT CARD', lm + colLW + 5, eacY + 6, { width: colCW - 10, align: 'center' });
      // underline
      const eacTextW = 90;
      const eacTextX = lm + colLW + (colCW - eacTextW) / 2;
      doc.moveTo(eacTextX, eacY + 20).lineTo(eacTextX + eacTextW, eacY + 20).strokeColor('#CC0000').stroke();
      doc.strokeColor('#000000');

      // Left logo
      try {
        const logo1Path = path.join(__dirname, '..', '..', 'client', 'public', 'logo.png');
        if (fs.existsSync(logo1Path)) {
          doc.image(logo1Path, lm + 5, yPos + 10, { fit: [70, 70] });
        }
      } catch (e) { /* silent fail */ }

      // Right logo (logo2.png — silent fail, no fallback)
      try {
        const logo2Path = path.join(__dirname, '..', '..', 'client', 'public', 'logo2.png');
        if (fs.existsSync(logo2Path)) {
          doc.image(logo2Path, lm + colLW + colCW + 5, yPos + 10, { fit: [70, 70] });
        }
      } catch (e) { /* silent fail */ }

      // Outer header border
      doc.rect(lm, yPos, uw, hdrH).stroke();
      // Inner vertical dividers
      doc.moveTo(lm + colLW, yPos).lineTo(lm + colLW, yPos + hdrH).stroke();
      doc.moveTo(lm + colLW + colCW, yPos).lineTo(lm + colLW + colCW, yPos + hdrH).stroke();

      yPos += hdrH; // yPos = 110

      // ── SECTION 2: Candidate Info Table ───────────────────────────────────
      // Row 1: Appl Reg No. | Hall Ticket No. (split 50/50)
      const halfW = uw / 2;
      doc.rect(lm, yPos, halfW, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Appl Reg No.', lm + 3, yPos + 7, { width: 65, lineBreak: false });
      doc.rect(lm + 65, yPos, halfW - 65, rh).stroke();
      doc.font('Helvetica').fontSize(8)
         .text(String(candidate.registrationId ?? ''), lm + 68, yPos + 7, { width: halfW - 68, lineBreak: false });
      // right half
      const rhx = lm + halfW;
      doc.rect(rhx, yPos, 65, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Hall Ticket No.', rhx + 3, yPos + 7, { width: 62, lineBreak: false });
      doc.rect(rhx + 65, yPos, halfW - 65, rh).stroke();
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#000000')
         .text(String(candidate.rollNumber ?? ''), rhx + 68, yPos + 5, { width: halfW - 68, lineBreak: false });
      yPos += rh;

      // Row 2: Candidate's Name
      drawRow(lm, yPos, uw, rh, "Candidate's Name",
        `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
        { bold: true, size: 10, color: '#CC0000' });
      yPos += rh;

      // Row 3: Father's Name
      drawRow(lm, yPos, uw, rh, "Father's Name", candidate.fatherName || '—');
      yPos += rh;

      // Row 4: Mother's Name
      drawRow(lm, yPos, uw, rh, "Mother's Name", candidate.motherName || '—');
      yPos += rh;

      // Row 5: Email ID
      drawRow(lm, yPos, uw, rh, 'Email ID', normalizeAdmitCardEmail(candidate.email || ''));
      yPos += rh;

      // Row 6: Aadhaar | DOB | Gender (three equal sections)
      const thirdW = uw / 3;
      const sections6 = [
        { label: 'Aadhaar No.', value: candidate.aadhaar || '' },
        { label: 'Date of Birth', value: candidate.dob ? fmtDate(candidate.dob) : '' },
        { label: 'Gender', value: candidate.gender || '' }
      ];
      sections6.forEach((sec, i) => {
        const sx = lm + i * thirdW;
        doc.rect(sx, yPos, 65, rh).fillAndStroke('#E8E8E8', '#000000');
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
           .text(sec.label, sx + 3, yPos + 7, { width: 62, lineBreak: false });
        doc.rect(sx + 65, yPos, thirdW - 65, rh).stroke();
        doc.fillColor('#000000').font('Helvetica').fontSize(9)
           .text(String(sec.value), sx + 68, yPos + 7, { width: thirdW - 70, lineBreak: false });
      });
      yPos += rh;

      // Row 7: Stream Applied (blank value)
      drawRow(lm, yPos, uw, rh, 'Stream Applied', '');
      yPos += rh; // yPos = 264

      // ── SECTION 3: Photo Section (h=130) ──────────────────────────────────
      const photoH = 130;
      const pw1 = 180, pw2 = 180, pw3 = 175;

      // Box 1: Live Photo
      doc.rect(lm, yPos, pw1, photoH).stroke();
      if (candidate.livePhoto) {
        try {
          const lp = path.join(__dirname, '..', candidate.livePhoto);
          if (fs.existsSync(lp)) {
            doc.image(lp, lm + (pw1 - 120) / 2, yPos + 5, { fit: [120, 110] });
          } else {
            drawPhotoPlaceholder(lm, yPos, pw1, photoH);
          }
        } catch (e) { drawPhotoPlaceholder(lm, yPos, pw1, photoH); }
      } else {
        drawPhotoPlaceholder(lm, yPos, pw1, photoH);
      }
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text('(Captured Image)', lm, yPos + photoH - 14, { width: pw1, align: 'center' });

      // Box 2: Uploaded Photograph
      doc.rect(lm + pw1, yPos, pw2, photoH).stroke();
      if (candidate.photograph) {
        try {
          const pp = path.join(__dirname, '..', candidate.photograph);
          if (fs.existsSync(pp)) {
            doc.image(pp, lm + pw1 + (pw2 - 120) / 2, yPos + 5, { fit: [120, 110] });
          } else {
            drawPhotoPlaceholder(lm + pw1, yPos, pw2, photoH);
          }
        } catch (e) { drawPhotoPlaceholder(lm + pw1, yPos, pw2, photoH); }
      } else {
        drawPhotoPlaceholder(lm + pw1, yPos, pw2, photoH);
      }
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text('(Uploaded Image)', lm + pw1, yPos + photoH - 14, { width: pw2, align: 'center' });

      // Box 3: Instruction text
      doc.rect(lm + pw1 + pw2, yPos, pw3, photoH).stroke();
      const instrText = 'Candidate to affix\nphotograph that was\nuploaded during filling\nonline application\n(to be pasted in front\nof Invigilator at Exam\nCentre)';
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text(instrText, lm + pw1 + pw2 + 5, yPos + 20, { width: pw3 - 10, align: 'center', lineGap: 2 });

      yPos += photoH; // yPos = 394

      // ── SECTION 4: Examination Details ────────────────────────────────────
      // Dark header bar
      doc.rect(lm, yPos, uw, rh).fill('#1F4E78');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11)
         .text('EXAMINATION DETAILS', lm, yPos + 6, { width: uw, align: 'center' });
      doc.fillColor('#000000');
      yPos += rh; // yPos = 416

      // 3-column row: Date | Shift | Reporting Time
      const examColW = Math.floor(uw / 3);
      const examCols = [
        { label: 'Date of Exam', value: fmtDate(candidate.examDate) },
        { label: 'Shift', value: getShiftCode(candidate.allocatedShift.shiftName) },
        { label: 'Reporting Time', value: candidate.allocatedShift.reportingTime }
      ];
      examCols.forEach((col, i) => {
        const cx = lm + i * examColW;
        const cw = (i === 2) ? uw - 2 * examColW : examColW;
        doc.rect(cx, yPos, 70, rh).fillAndStroke('#E8E8E8', '#000000');
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
           .text(col.label, cx + 3, yPos + 7, { width: 67, lineBreak: false });
        doc.rect(cx + 70, yPos, cw - 70, rh).stroke();
        doc.fillColor('#000000').font('Helvetica').fontSize(9)
           .text(col.value, cx + 73, yPos + 7, { width: cw - 73, lineBreak: false });
      });
      yPos += rh; // yPos = 438

      // Exam Centre Address row (60pt tall)
      const addrH = 60;
      const ac = candidate.allocatedCenter;
      let addrLines = [`CC:${ac.centerCode || ''}, ${ac.centerName || ''}`];
      addrLines.push(`${ac.address || ''}, ${ac.city || ''}`);
      if (ac.landmark) addrLines.push(`Landmark: ${ac.landmark}`);
      if (ac.googleUrl) addrLines.push(`Geo Location: ${ac.googleUrl}`);
      const addrText = addrLines.join('\n');

      doc.rect(lm, yPos, lblW, addrH).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Exam Centre Address', lm + 3, yPos + (addrH - 16) / 2, { width: lblW - 6 });
      doc.rect(lm + lblW, yPos, uw - lblW, addrH).stroke();
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text(addrText, lm + lblW + 3, yPos + 5, { width: uw - lblW - 6, lineGap: 2 });
      yPos += addrH; // yPos = 498

      // ── SECTION 5: Fill-in Section ────────────────────────────────────────
      const bannerH = 18;
      doc.rect(lm, yPos, uw, bannerH).fill('#FFF8F8').stroke();
      doc.fillColor('#CC0000').font('Helvetica-Oblique').fontSize(8)
         .text('Below details are to be filled and signed on the Date of Exam in front of Staff at Exam Centre',
           lm + 3, yPos + 4, { width: uw - 6, align: 'center', lineBreak: false });
      doc.fillColor('#000000');
      yPos += bannerH; // yPos = 516

      // Lab No. | Date row
      const fillHalf = uw / 2;
      doc.rect(lm, yPos, 60, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Lab No.', lm + 3, yPos + 7, { width: 57, lineBreak: false });
      doc.rect(lm + 60, yPos, fillHalf - 60, rh).stroke();
      doc.rect(lm + fillHalf, yPos, 45, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Date', lm + fillHalf + 3, yPos + 7, { width: 42, lineBreak: false });
      doc.rect(lm + fillHalf + 45, yPos, fillHalf - 45, rh).stroke();
      yPos += rh; // yPos = 538

      // Seat No. | Place / Candidate's Signature row
      doc.rect(lm, yPos, 60, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Seat No.', lm + 3, yPos + 7, { width: 57, lineBreak: false });
      doc.rect(lm + 60, yPos, fillHalf - 60, rh).stroke();
      doc.rect(lm + fillHalf, yPos, 45, rh).fillAndStroke('#E8E8E8', '#000000');
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8)
         .text('Place', lm + fillHalf + 3, yPos + 7, { width: 42, lineBreak: false });
      const sigCellW = fillHalf - 45;
      doc.rect(lm + fillHalf + 45, yPos, sigCellW, rh).stroke();
      doc.fillColor('#555555').font('Helvetica').fontSize(7)
         .text("Candidate's Signature", lm + fillHalf + 45, yPos + 7,
           { width: sigCellW - 4, align: 'right', lineBreak: false });
      doc.fillColor('#000000');
      yPos += rh; // yPos = 560

      // ── SECTION 6: Examination Centre Use ────────────────────────────────
      doc.rect(lm, yPos, uw, rh).fill('#1F4E78');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10)
         .text('For the use of Examination Centre Only', lm, yPos + 6, { width: uw, align: 'center' });
      doc.fillColor('#000000');
      yPos += rh; // yPos = 582

      const sigH = 55;
      const sigColW = Math.floor(uw / 3);
      const sigLabels = [
        'Signature of Observer',
        'Signature of Biometric Staff',
        'Signature of Invigilator'
      ];
      sigLabels.forEach((lbl, i) => {
        const sx = lm + i * sigColW;
        const sw = (i === 2) ? uw - 2 * sigColW : sigColW;
        doc.rect(sx, yPos, sw, sigH).stroke();
        doc.fillColor('#000000').font('Helvetica').fontSize(7)
           .text(lbl, sx + 3, yPos + sigH - 15, { width: sw - 6, align: 'center' });
      });
      yPos += sigH; // yPos = 637

      // ── SECTION 7: Mandatory Instructions ────────────────────────────────
      const miH = 30;
      doc.rect(lm, yPos, uw, miH).stroke();
      doc.fillColor('#1F4E78').font('Helvetica-Bold').fontSize(8)
         .text('MANDATORY INSTRUCTIONS FOR CANDIDATES (PRINTED ON THE REVERSE)',
           lm + 3, yPos + 4, { width: uw - 6, align: 'center', underline: true });
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text('Please present a back-to-back colour printout of this Admit Card at the Exam Centre',
           lm + 3, yPos + 16, { width: uw - 6, align: 'center' });
      yPos += miH; // yPos = 667

      // ── SECTION 8: Note (outside main box) ────────────────────────────────
      yPos += 6;
      doc.fillColor('#000000').font('Helvetica').fontSize(8)
         .text('Note: This Admit Card is issued on the basis of information given by candidate while applying online. Any discrepancy found in information given by you in online application with that mentioned in the original certificates shall render you ineligible to appear for the test. Errors, if any, in the Admit Card are to be brought to the notice of Exam Centre in-charge before exam. Request for change of venue (Exam Centre) or date will not be entertained.',
           lm, yPos, { width: uw, lineGap: 1 });

      // ── PAGE 2: Instructions to Candidates ───────────────────────────────
      doc.addPage();
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(11)
         .text('INSTRUCTIONS TO THE CANDIDATES', 50, 40, { width: 495, align: 'center', underline: true });
      doc.moveDown(0.5);

      // Item 1 + sub-items
      doc.font('Helvetica').fontSize(10)
         .text('1.    The Phase-I Selection Test will be an online computer based exam. Marking pattern for online exam is as appended below:-', 50, doc.y, { width: 495 });
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10).text('1.1.   One Mark for every correct answer.', 80, doc.y, { width: 465 });
      doc.font('Helvetica').fontSize(10).text('1.2.   Nil (0) Mark for unattempted question.', 80, doc.y, { width: 465 });
      doc.font('Helvetica').fontSize(10).text('1.3.   0.25 marks shall be deducted for each wrong answer.', 80, doc.y, { width: 465 });
      doc.moveDown(0.5);

      // Item 2
      doc.font('Helvetica').fontSize(10)
         .text('2.    A plain sheet would be provided for rough work to the candidates. Candidates must write their name and Hall Ticket number at the top of the rough sheet. On culmination of the exam, while leaving the examination hall, candidates must drop the rough sheet in the drop boxes after displaying to the staff available next to the drop box. If any candidate misses to drop the rough sheet in the drop box, action (which also includes disqualification from the exam) would be taken against him/her.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 3
      doc.font('Helvetica').fontSize(10)
         .text('3.    All candidates who have submitted Aadhaar number (as displayed on their admit card) are to bring their Aadhaar Card as proof of Identity. Candidates are also to bring two copies of passport size photographs (same as uploaded while filling the online application form). Candidates only from J&K, Ladakh, Assam & Meghalaya are permitted to carry any other valid ID proof while reporting for the Phase-I exam, if Aadhaar Card is not available.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 4
      doc.font('Helvetica').fontSize(10)
         .text('4.    Communication/ electronic/ digital/ wireless devices like calculators, docupen, electronic watches with facilities of calculator, cellular phone, memory card / memory stick, bluetooth device, pager, organizer, personal digital assistant (PDA), concealed microphone or camera, radio, headset, walkman, recorder, translator etc. and other personal items (wrist band, head gear, scarf, goggles, jacket, food, drinks etc.) are NOT (R) NOT permitted inside the examination hall.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 5
      doc.font('Helvetica').fontSize(10)
         .text('5.    In any case candidate will not be allowed to enter the Exam Centre after 15 minutes of reporting time mentioned in the admit card. They are to report at the designated Exam Centre on scheduled date / time without fail. They have to cater for any contingencies including late running of trains while planning their move.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 6 — partial bold+underline
      doc.font('Helvetica').fontSize(10)
         .text('6.    Candidates are to occupy only the seat assigned to them. In the event of any candidate resorting to the use of unfair means during exam or indulging in any other act of indiscipline or arguing with invigilators/exam staff etc., will be withdrawn from the examination. ', 50, doc.y, { width: 495, continued: true });
      doc.font('Helvetica-Bold').fontSize(10)
         .text('Candidates found indulging in unfair means during the examination shall be debarred permanently.', { underline: true, continued: false });
      doc.moveDown(0.5);

      // Item 7
      doc.font('Helvetica').fontSize(10)
         .text('7.    No original or photocopies of your educational certificates are required while appearing for Phase-I test. Do not bring any certificate with you. The entry will be strictly based on production of this admit card & valid ID proof only as per Para 4 above.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 8
      doc.font('Helvetica').fontSize(10)
         .text('8.    Please carry one transparent blue/black ball pen for signature and rough work.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // Item 9 — partial bold+underline
      doc.font('Helvetica').fontSize(10)
         .text('9.    If any candidate is not able to complete his/her examination due to technical error or any other reason during his/her shift of examination, he/she is to attempt all the subjects afresh ', 50, doc.y, { width: 495, continued: true });
      doc.font('Helvetica-Bold').fontSize(10)
         .text('in the new shift allotted to him/her irrespective of subjects he/she has already attempted in the previous shift.', { underline: true, continued: false });
      doc.moveDown(0.5);

      // Item 10 — plain
      doc.font('Helvetica').fontSize(10)
         .text('10.   If any candidate is not able to complete his/her examination due to technical error or any other reason during his/her shift of examination, he/she is to attempt all the subjects afresh in the new shift allotted to him/her irrespective of subjects he/she has already attempted in the previous shift.', 50, doc.y, { width: 495 });
      doc.moveDown(0.5);

      // ── PAGE 3: Examination Guidelines ────────────────────────────────────
      doc.addPage();
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(11)
         .text('Examination Guidelines', 50, 40, { width: 495, align: 'center', underline: true });
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').fontSize(10).text('Exam Dress Code: -', 50, doc.y);
      doc.font('Helvetica').fontSize(10)
         .text('Electronic items such as bluetooth, microphone, headphone are not allowed.', 50, doc.y, { width: 495 });
      doc.moveDown(0.6);

      doc.font('Helvetica-Bold').fontSize(10).text('1.    Permitted Dress Code', 50, doc.y);
      doc.moveDown(0.3);
      [
        '1.1.   Slippers / sandals with flat heels.',
        '1.2.   Plain and simple clothing with half sleeves and small buttons comprising of Shirts/ Tshirts/ Kurtas without pockets and trousers / lowers.',
        '1.3.   Turban for Sikh candidates without any brooch / metal / buttons.',
        '1.4.   Women candidates may wear appropriate simple clothing with half sleeves without pockets, elaborate embroidery, frills, buttons, etc. and plain hairstyle (plaits for long hair).',
        '1.5.   Candidates wearing a specific attire for religious purpose should be prepared for enhanced frisking.'
      ].forEach(item => {
        doc.font('Helvetica').fontSize(10).text(item, 80, doc.y, { width: 465 });
        doc.moveDown(0.2);
      });

      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(10).text('2.    Dresses / Accessories Prohibited', 50, doc.y);
      doc.moveDown(0.3);
      [
        '1.1.   Closed footwear like shoes.',
        '1.2.   Full sleeves / long sleeves clothing.',
        '1.3.   Coats and jackets.',
        '1.4.   Clothing with large buttons.',
        '1.5.   Shirts/ T-shirts / Kurtas with pockets.',
        '1.6.   Ornaments like rings, brooch, flowers, bangles, jewellery including studs / earrings, necklace, chain, hairpin, nose-pin, hair bands etc.'
      ].forEach(item => {
        doc.font('Helvetica').fontSize(10).text(item, 80, doc.y, { width: 465 });
        doc.moveDown(0.2);
      });

      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(10).text('3.    Examination Centre Etiquettes: -', 50, doc.y);
      doc.moveDown(0.3);
      [
        '2.1.   Electronic items such as bluetooth, microphone, headphone are not allowed.',
        '2.2.   Candidates are not allowed to wear wristwatch, bracelets, ornaments, caps, wallets, handbags etc.',
        '2.3.   Digital or textual material is not allowed inside the examination hall.',
        '2.4.   Only admit card will be allowed inside the exam hall. Legal action will be taken if a candidate is found with fake admit card.',
        '2.5.   Candidates will also be allowed to carry a transparent ballpoint pen.',
        '2.6.   Any kind of stationery item such as pencil box/ geometry box, calculator, scanner etc. is not allowed. A transparent pouch without any prohibited items may be carried inside the examination hall.',
        '2.7.   Blank paper for rough work will be provided in the examination hall. Candidates must write their name and hall ticket number at the top of their sheet. This sheet needs to be returned to the invigilator before leaving the examination hall.'
      ].forEach(item => {
        doc.font('Helvetica').fontSize(10).text(item, 80, doc.y, { width: 465 });
        doc.moveDown(0.2);
      });

      doc.end();

      // Wait for the stream to fully finish writing the file to disk
      await new Promise((resolve, reject) => {
        writeStream.on('finish', resolve);
        writeStream.on('error', reject);
      });

      candidate.admitCardFile = filePathRelative;
      await candidate.save();
      generatedCount++;
    }

    console.log(`[Background Task] Successfully generated ${generatedCount} PDF Admit Cards.`);
    
    // Send completion email
    try {
      const { sendEmail } = require('../utils/sendEmail');
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@starparth.com';
      await sendEmail(adminEmail, 'Admit Card Generation Complete', `The background task has successfully generated ${generatedCount} PDF Admit Cards.`);
    } catch (emailErr) {
      console.error('[Background Task] Failed to send completion email:', emailErr);
    }
  })();
  
  } catch (err) { next(err); }
};

exports.releaseAdmitCards = async (req, res, next) => {
  try {
    const { type } = req.params;
    const Model = getModel(type);

    // Fetch candidates who are about to be updated
    const candidatesToRelease = await Model.find({ admitCardFile: { $exists: true }, admitCardReleased: false });

    // Perform bulk update efficiently
    const result = await Model.updateMany(
      { admitCardFile: { $exists: true }, admitCardReleased: false },
      { $set: { admitCardReleased: true, status: 'admit-card-issued' } }
    );

    // Respond immediately to the frontend to avoid hanging
    res.json({ success: true, message: `Successfully released admit cards for ${result.modifiedCount} candidates.` });

    // Dispatch emails asynchronously in the background
    if (candidatesToRelease.length > 0) {
      Promise.allSettled(
        candidatesToRelease.map(candidate => {
          if (candidate.email) {
            return sendEmail(
              candidate.email,
              'Admit Card Released — Starparth Portal',
              admitCardEmailHtml(`${candidate.firstName} ${candidate.lastName}`.trim() || 'Candidate')
            );
          }
          return Promise.resolve();
        })
      ).then(results => {
        const failed = results.filter(r => r.status === 'rejected');
        if (failed.length > 0) {
          console.error(`[Email Notification] Failed to send admit card emails for ${failed.length} candidates.`);
        } else {
          console.log(`[Email Notification] Successfully sent admit card emails to ${candidatesToRelease.length} candidates.`);
        }
      });
    }
  } catch (err) { next(err); }
};

exports.getCityCandidateCount = async (req, res, next) => {
  try {
    const { type } = req.params;
    const Model = getModel(type);
    const [city1, city2, city3] = await Promise.all([
      Model.aggregate([{ $match: { examCity1: { $exists: true, $ne: null, $ne: '' } } }, { $group: { _id: '$examCity1', count: { $sum: 1 } } }]),
      Model.aggregate([{ $match: { examCity2: { $exists: true, $ne: null, $ne: '' } } }, { $group: { _id: '$examCity2', count: { $sum: 1 } } }]),
      Model.aggregate([{ $match: { examCity3: { $exists: true, $ne: null, $ne: '' } } }, { $group: { _id: '$examCity3', count: { $sum: 1 } } }])
    ]);
    const cityMap = {};
    [...city1, ...city2, ...city3].forEach(({ _id, count }) => { if (_id) cityMap[_id] = (cityMap[_id] || 0) + count; });
    const sortedCities = Object.entries(cityMap).map(([city, total]) => ({ city, total })).sort((a, b) => b.total - a.total);
    res.json({ success: true, data: sortedCities });
  } catch (err) { next(err); }
};

exports.getCenterShiftCandidates = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { centerCode, shiftName } = req.query;
    if (!centerCode || !shiftName)
      return res.status(400).json({ success: false, message: 'centerCode and shiftName are required' });
    const center = await ExamCenter.findOne({ portalType: type, centerCode });
    if (!center) return res.status(404).json({ success: false, message: `No center found with code: ${centerCode}` });
    const Model = getModel(type);
    const validStatuses = type === 'exam' ? ['fee-paid', 'admit-card-issued'] : ['approved', 'admit-card-issued'];
    const candidates = await Model.find({
      allocatedCenter: center._id,
      'allocatedShift.shiftName': shiftName,
      status: { $in: validStatuses }
    }).select('rollNumber registrationId firstName lastName name dob email gender photograph livePhoto');
    const formatDate = (d) => {
      if (!d) return 'N/A';
      const dt = new Date(d);
      return `${String(dt.getDate()).padStart(2, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${dt.getFullYear()}`;
    };
    const normalized = candidates.map(c => ({
      ...c.toObject(),
      name: c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim(),
      regNo: c.registrationId || 'N/A',
      dob: formatDate(c.dob)
    }));
    res.json({ success: true, data: normalized });
  } catch (err) { next(err); }
};

exports.downloadCenterShiftZip = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { centerCode, shiftName } = req.query;
    if (!centerCode || !shiftName)
      return res.status(400).json({ success: false, message: 'centerCode and shiftName are required' });
    const Model = getModel(type);
    const center = await ExamCenter.findOne({ portalType: type, centerCode });
    if (!center) return res.status(404).json({ success: false, message: `No center found with code: ${centerCode}` });
    const validStatuses = type === 'exam' ? ['fee-paid', 'admit-card-issued'] : ['approved', 'admit-card-issued'];
    const candidates = await Model.find({
      allocatedCenter: center._id,
      'allocatedShift.shiftName': shiftName,
      status: { $in: validStatuses }
    });
    if (candidates.length === 0)
      return res.status(404).json({ success: false, message: 'No candidates found for this center and shift.' });
    const getInitials = (n) => n ? n.trim().split(/\s+/).map(w => w[0]?.toUpperCase() || '').join('') : '';
    const shiftMatch = shiftName.match(/(\d+)/);
    const shiftCode = shiftMatch ? `S${shiftMatch[1]}` : 'S1';
    const centerInitials = getInitials(center.centerName);
    const fileName = `${centerCode}${shiftCode}${centerInitials}`;
    const archive = archiver('zip', { zlib: { level: 9 } });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}.zip`);
    archive.pipe(res);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Candidates');
    worksheet.columns = [
      { header: 'S.No.', key: 'sno', width: 8 },
      { header: 'Shift', key: 'shift', width: 10 },
      { header: 'Hall Ticket No.', key: 'hallTicket', width: 20 },
      { header: 'Registration No.', key: 'regNo', width: 20 },
      { header: 'Student Name', key: 'name', width: 25 },
      { header: 'Date of Birth', key: 'dob', width: 15 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Gender', key: 'gender', width: 12 }
    ];
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    const formatDate = (d) => {
      if (!d) return 'N/A';
      const dt = new Date(d);
      return `${String(dt.getDate()).padStart(2, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${dt.getFullYear()}`;
    };
    candidates.forEach((cand, index) => {
      const candName = cand.name || `${cand.firstName || ''} ${cand.lastName || ''}`.trim();
      worksheet.addRow({
        sno: index + 1, shift: getShiftCode(cand.allocatedShift?.shiftName || shiftName),
        hallTicket: cand.rollNumber || 'N/A', regNo: cand.registrationId || 'N/A',
        name: candName || 'N/A', dob: formatDate(cand.dob), email: cand.email || 'N/A', gender: cand.gender || 'N/A'
      });
      const photoPath = cand.photograph || cand.candidatePhoto;
      if (photoPath) { const absPath = path.join(__dirname, '..', photoPath); if (fs.existsSync(absPath)) { const ext = path.extname(absPath) || '.jpg'; archive.file(absPath, { name: `${cand.rollNumber}${ext}` }); } }
      if (cand.livePhoto) { const absPath = path.join(__dirname, '..', cand.livePhoto); if (fs.existsSync(absPath)) { const ext = path.extname(absPath) || '.jpg'; archive.file(absPath, { name: `${cand.rollNumber}_pic${ext}` }); } }
    });
    const excelBuffer = await workbook.xlsx.writeBuffer();
    archive.append(excelBuffer, { name: `${fileName}.xlsx` });
    await archive.finalize();
  } catch (err) {
    if (!res.headersSent) next(err);
    else console.error('Error generating ZIP:', err);
  }
};

exports.generateAttendanceSheet = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { centerCode, shiftName } = req.query;
    if (!centerCode || !shiftName)
      return res.status(400).json({ success: false, message: 'centerCode and shiftName are required' });

    // ── 1. Fetch data ────────────────────────────────────────────────────────
    const center = await ExamCenter.findOne({ portalType: type, centerCode });
    if (!center) return res.status(404).json({ success: false, message: `No center found with code: ${centerCode}` });

    const config = await ExamConfig.findOne({ portalType: type });
    if (!config) return res.status(404).json({ success: false, message: 'Exam config not found' });

    const candidates = await ExamUser.find(
      {
        allocatedCenter: center._id,
        'allocatedShift.shiftName': shiftName,
        status: { $in: ['fee-paid', 'admit-card-issued'] }
      },
      'rollNumber firstName lastName gender livePhoto'
    ).sort({ rollNumber: 1 }).lean();

    // ── 2. Derived values ────────────────────────────────────────────────────
    const shiftCode = getShiftCode(shiftName);
    const shiftObj = config.shifts.find(s => s.shiftName === shiftName) || {};
    // Use the shift's own date (multi-day support), fall back to config.examDate for backward compat
    const examDateObj = shiftObj.date ? new Date(shiftObj.date) : (config.examDate ? new Date(config.examDate) : new Date());
    const examDateFmt = `${String(examDateObj.getDate()).padStart(2, '0')} ${examDateObj.toLocaleString('en-IN', { month: 'short' })}, ${examDateObj.getFullYear()}`;
    const totalCount = candidates.length;
    const totalPages = 1 + Math.ceil(totalCount / 6);
    const timeStr = `${shiftObj.reportingTime || ''} to ${shiftObj.examStartTime || ''}`;

    // ── 3. Stream headers ────────────────────────────────────────────────────
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=AttendanceSheet_${centerCode}_${shiftCode}.pdf`);

    const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: false });
    doc.pipe(res);

    // ── Layout constants ─────────────────────────────────────────────────────
    const ML = 30;
    const PW = 535;          // usable width (595 - 30 - 30)
    const LEFT = ML;
    const RIGHT = ML + PW;   // 565

    // Candidate table column widths and x-positions (total = 535pt)
    const COL_W = [30, 100, 110, 85, 65, 50, 50, 45];
    const COL_X = COL_W.reduce((acc, w, i) => {
      acc.push(i === 0 ? LEFT : acc[i - 1] + COL_W[i - 1]);
      return acc;
    }, []);
    const CANDIDATE_ROW_H = 110;
    const COL_HDR_H = 28;
    const SPAN_HDR_H = 18;

    // ── Helper: draw a full-width bordered info box with internal vertical dividers
    // sections: [{ text, w }]
    const drawInfoBox = (sections, y, h) => {
      let x = LEFT;
      sections.forEach(sec => {
        doc.rect(x, y, sec.w, h).lineWidth(0.5).stroke();
        doc.font('Helvetica').fontSize(8).fillColor('black')
          .text(sec.text, x + 3, y + (h / 2) - 5, { width: sec.w - 6, align: 'left', lineBreak: false });
        x += sec.w;
      });
      return y + h;
    };

    // ════════════════════════════════════════════════════════════════════════
    // PAGE 1 — SUMMARY
    // ════════════════════════════════════════════════════════════════════════
    doc.addPage();
    let y = 30;

    // Title
    doc.font('Helvetica-Bold').fontSize(13).fillColor('black')
      .text(`${config.examName} - Attendance Sheet of Centre Code ${centerCode}`, LEFT, y, { width: PW, align: 'center' });
    y += 22;

    // Info Box 1: Exam Date | Exam Group | Time | Slot
    y = drawInfoBox([
      { text: `Exam Date:- ${examDateFmt}`, w: 140 },
      { text: `Exam Group:-`, w: 100 },
      { text: `Time:- ${timeStr}`, w: 175 },
      { text: `Slot:- ${shiftCode}(${shiftName})`, w: 120 }
    ], y, 20);

    // Info Box 2: Centre Name | City  (summary page uses Centre Name, not CC & Name)
    y = drawInfoBox([
      { text: `Centre Name:- ${center.centerName}`, w: 380 },
      { text: `City:- ${center.city}`, w: 155 }
    ], y, 18);

    // Info Box 3: Centre Address
    y = drawInfoBox([
      { text: `Centre Address:- ${center.address || 'N/A'}`, w: PW }
    ], y, 18);

    y += 12;

    // "Attendance Summary" heading — centered, underlined
    doc.font('Helvetica-Bold').fontSize(11).fillColor('black')
      .text('Attendance Summary', LEFT, y, { width: PW, align: 'center', underline: true });
    y += 18;

    // Summary Table header row
    const sumW = [40, 150, 115, 115, 115];
    const sumHdrs = [
      'Sr.No.',
      'Exam Category',
      'Total Candidates\nPresent\n(Combining All Pages)',
      'Total Candidates\nAbsent\n(Combining All Pages)',
      'Total Candidates\nAllocated'
    ];
    const sumHdrH = 38;
    let sx = LEFT;
    sumW.forEach((w, i) => {
      doc.rect(sx, y, w, sumHdrH).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(7).fillColor('black')
        .text(sumHdrs[i], sx + 2, y + 3, { width: w - 4, align: 'center' });
      sx += w;
    });
    y += sumHdrH;

    // Summary Table data row
    const sumRowH = 22;
    const sumVals = ['1.', '', '', '', String(totalCount)];
    sx = LEFT;
    sumW.forEach((w, i) => {
      doc.rect(sx, y, w, sumRowH).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(9).fillColor('black')
        .text(sumVals[i], sx + 2, y + 6, { width: w - 4, align: 'center' });
      sx += w;
    });
    y += sumRowH + 14;

    // Remarks note
    doc.font('Helvetica-Bold').fontSize(8).fillColor('black')
      .text('Please note that Remark is Mandatory in case of relogin of candidate or any other issue.', LEFT, y, { width: PW });
    y += 14;

    // Remarks table header
    const remW = [40, 150, 150, 195];
    const remHdrs = ['Sr.', 'Hall Ticket Number', 'Candidate Name', 'Remarks'];
    const remHdrH = 18;
    let rx = LEFT;
    remW.forEach((w, i) => {
      doc.rect(rx, y, w, remHdrH).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(8).fillColor('black')
        .text(remHdrs[i], rx + 2, y + 4, { width: w - 4, align: 'left' });
      rx += w;
    });
    y += remHdrH;

    // Remarks table — 11 pre-numbered blank rows
    const remRowH = 16;
    for (let r = 1; r <= 11; r++) {
      rx = LEFT;
      remW.forEach((w, i) => {
        doc.rect(rx, y, w, remRowH).lineWidth(0.5).stroke();
        if (i === 0) {
          doc.font('Helvetica').fontSize(8).fillColor('black')
            .text(`${r})`, rx + 3, y + 3, { width: w - 6 });
        }
        rx += w;
      });
      y += remRowH;
    }

    y += 20;

    // Footer — Invigilator line (with blanks)
    doc.font('Helvetica-Bold').fontSize(9).fillColor('black').text('Invigilator:', LEFT, y);
    doc.font('Helvetica').text('________________', LEFT + 75, y);
    doc.font('Helvetica-Bold').text('Aadhaar Number:', LEFT + 205, y);
    doc.font('Helvetica').text('_____________', LEFT + 308, y);
    doc.font('Helvetica-Bold').text('Signature:', LEFT + 405, y);
    doc.font('Helvetica').text('______________', LEFT + 455, y);
    y += 18;

    // Footer — System Support line (with blanks)
    doc.font('Helvetica-Bold').fontSize(9).text('System Support:', LEFT, y);
    doc.font('Helvetica').text('________________', LEFT + 100, y);
    doc.font('Helvetica-Bold').text('Aadhaar Number:', LEFT + 230, y);
    doc.font('Helvetica').text('_____________', LEFT + 333, y);
    doc.font('Helvetica-Bold').text('Signature:', LEFT + 430, y);
    doc.font('Helvetica').text('______________', LEFT + 478, y);
    y += 14;

    // Footer — "Staff" on its own line, no blanks
    doc.font('Helvetica-Bold').fontSize(9).text('Staff', LEFT, y);

    // ════════════════════════════════════════════════════════════════════════
    // PAGES 2+ — CANDIDATE PAGES
    // ════════════════════════════════════════════════════════════════════════

    const drawCandidateHeader = () => {
      let py = 25;

      // Title
      doc.font('Helvetica-Bold').fontSize(12).fillColor('black')
        .text(`${config.examName} - Attendance Sheet of Centre Code ${centerCode}`, LEFT, py, { width: PW, align: 'center' });
      py += 18;

      // Info Box 1
      py = drawInfoBox([
        { text: `Exam Date:- ${examDateFmt}`, w: 140 },
        { text: `Exam Group:-`, w: 100 },
        { text: `Time:- ${timeStr}`, w: 175 },
        { text: `Slot:- ${shiftCode}(${shiftName})`, w: 120 }
      ], py, 18);

      // Info Box 2
      py = drawInfoBox([
        { text: `CC & Name:- ${centerCode} - ${center.centerName}`, w: 380 },
        { text: `City:- ${center.city}`, w: 155 }
      ], py, 18);

      // Thin separator
      doc.moveTo(LEFT, py + 4).lineTo(RIGHT, py + 4).lineWidth(0.5).stroke();
      py += 10;

      // Spanning sub-header: "At Front Desk" (cols 1–4=325pt) | "At Exam Hall" (cols 5–8=210pt)
      const frontDeskW = COL_W[0] + COL_W[1] + COL_W[2] + COL_W[3]; // 35+120+90+80 = 325
      const examHallW  = COL_W[4] + COL_W[5] + COL_W[6] + COL_W[7]; // 65+50+50+45  = 210
      doc.rect(LEFT, py, frontDeskW, SPAN_HDR_H).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(9).fillColor('black')
        .text('At Front Desk', LEFT + 2, py + 4, { width: frontDeskW - 4, align: 'center' });
      doc.rect(LEFT + frontDeskW, py, examHallW, SPAN_HDR_H).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(9)
        .text('At Exam Hall', LEFT + frontDeskW + 2, py + 4, { width: examHallW - 4, align: 'center' });
      py += SPAN_HDR_H;

      // Column headers
      const colHdrs = ['Sr.No.', 'Candidate\nDetails', 'Photo as\nuploaded', 'Photo to be\nAffixed', 'Thumb\nImpression', 'Sign', 'Session\nID', 'Sign'];
      COL_W.forEach((w, i) => {
        doc.rect(COL_X[i], py, w, COL_HDR_H).lineWidth(0.5).stroke();
        doc.font('Helvetica-Bold').fontSize(6.5).fillColor('black')
          .text(colHdrs[i], COL_X[i] + 1, py + 5, { width: w - 2, align: 'center' });
      });
      py += COL_HDR_H;

      return py;
    };

    let pageNum = 1;
    for (let i = 0; i < totalCount; i += 6) {
      pageNum++;
      const batch = candidates.slice(i, i + 6);
      doc.addPage();
      let py = drawCandidateHeader();

      batch.forEach((cand, batchIdx) => {
        const globalIdx = i + batchIdx + 1;
        const ry = py;

        // Draw full bordered rect for all 8 columns
        COL_W.forEach((w, ci) => {
          doc.rect(COL_X[ci], ry, w, CANDIDATE_ROW_H).lineWidth(0.5).stroke();
        });

        // Col 0 — Sr.No.
        doc.font('Helvetica').fontSize(9).fillColor('black')
          .text(String(globalIdx), COL_X[0] + 1, ry + (CANDIDATE_ROW_H / 2) - 6, { width: COL_W[0] - 2, align: 'center' });

        // Col 1 — Candidate Details (roll / name / gender, top-aligned)
        const detX = COL_X[1] + 3;
        let dy = ry + 6;
        // Roll Number (bold)
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor('black')
          .text(cand.rollNumber || 'N/A', detX, dy, { width: COL_W[1] - 6, align: 'left' });
        dy += 13;
        // Separator between roll number and name only
        doc.moveTo(COL_X[1], dy).lineTo(COL_X[1] + COL_W[1], dy).lineWidth(0.3).stroke();
        dy += 3;
        // Full Name
        const fullName = `${cand.firstName || ''} ${cand.lastName || ''}`.trim() || 'N/A';
        doc.font('Helvetica').fontSize(8).fillColor('black')
          .text(fullName, detX, dy, { width: COL_W[1] - 6, align: 'center' });
        dy += 13;
        // Separator between name and gender
        doc.moveTo(COL_X[1], dy).lineTo(COL_X[1] + COL_W[1], dy).lineWidth(0.3).stroke();
        dy += 3;
        // Gender — no separator after this, remaining space is empty white
        doc.font('Helvetica').fontSize(8).fillColor('black')
          .text(cand.gender || 'N/A', detX, dy, { width: COL_W[1] - 6, align: 'left' });

        // Col 2 — Photo as uploaded (clipped to cell boundary)
        const px2 = COL_X[2];
        const pw2 = COL_W[2];
        if (cand.livePhoto) {
          try {
            const photoAbs = path.join(__dirname, '..', cand.livePhoto);
            if (fs.existsSync(photoAbs)) {
              doc.save();
              doc.rect(px2, ry, pw2, CANDIDATE_ROW_H).clip();
              doc.image(photoAbs, px2, ry, { width: pw2, height: CANDIDATE_ROW_H, cover: [pw2, CANDIDATE_ROW_H] });
              doc.restore();
            } else {
              doc.font('Helvetica').fontSize(7).fillColor('#555')
                .text('No Photo', px2 + 2, ry + (CANDIDATE_ROW_H / 2) - 5, { width: pw2 - 4, align: 'center' });
              doc.fillColor('black');
            }
          } catch (_) {
            doc.font('Helvetica').fontSize(7).fillColor('#555')
              .text('No Photo', px2 + 2, ry + (CANDIDATE_ROW_H / 2) - 5, { width: pw2 - 4, align: 'center' });
            doc.fillColor('black');
          }
        } else {
          doc.font('Helvetica').fontSize(7).fillColor('#555')
            .text('No Photo', px2 + 2, ry + (CANDIDATE_ROW_H / 2) - 5, { width: pw2 - 4, align: 'center' });
          doc.fillColor('black');
        }

        // Cols 3–7 are blank bordered boxes (already drawn above)

        py += CANDIDATE_ROW_H;
      });

      // Page footer
      const footerY = py + 6;
      doc.font('Helvetica').fontSize(8).fillColor('black')
        .text('Invigilator : _________________________   Signature : _______________________', LEFT, footerY, { width: PW * 0.72 });
      doc.font('Helvetica').fontSize(8)
        .text(`Page ${pageNum} of ${totalPages}`, LEFT, footerY, { width: PW, align: 'right' });
    }

    doc.end();
  } catch (err) {
    if (!res.headersSent) next(err);
    else console.error('Error generating Attendance Sheet:', err);
  }
};
