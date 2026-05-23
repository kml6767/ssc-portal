# SSC Portal — Multi-Day Exam Feature Implementation

## Overview

You are working on a full-stack SSC exam portal. The task is to extend the existing single-day exam system to support **up to 3 exam days**, each with **up to 3 shifts**, giving a maximum of **9 slots total**.

**Stack:**
- Backend: Node.js + Express + MongoDB (Mongoose)
- Frontend: React + Vite + Tailwind CSS

**Please read the entire codebase before making any changes.** Key files to focus on are listed below.

---

## Files to Modify

1. `server/models/ExamConfig.js`
2. `server/controllers/examConfig.controller.js`
3. `client/src/components/AdminConfigPanel.jsx`

**Do NOT modify** `ExamUser.js` or `ExamCenter.js` — they stay the same.

---

## Current State (understand this first)

### `server/models/ExamConfig.js` — current
```js
const shiftSchema = new mongoose.Schema({
  shiftName:     { type: String, required: true }, // "Shift 1", "Shift 2", "Shift 3"
  reportingTime: { type: String, required: true },
  examStartTime: { type: String, required: true }
});

const examConfigSchema = new mongoose.Schema({
  portalType: { type: String, required: true, enum: ['exam', 'internship'], unique: true },
  examName:   { type: String, required: true },
  examDate:   { type: Date, required: true },   // single date — needs to change
  shifts:     [shiftSchema]
});
```

### `server/models/ExamCenter.js` — DO NOT MODIFY
```js
capacity:       { type: Number }           // per-shift capacity (e.g. 10 means 10 candidates per shift)
allocatedCount: { type: Number, default: 0 }
shiftWiseCount: { type: Map, of: Number, default: {} }  // key: shiftName → count
```

### `server/models/ExamUser.js` — DO NOT MODIFY
```js
allocatedCenter: ObjectId ref ExamCenter
allocatedShift: { shiftName, reportingTime, examStartTime }
examDate:   Date   // candidate's specific exam date
rollNumber: String
```

### Current `allocateCenters` algorithm — understand this deeply

The current algorithm (in `examConfig.controller.js`) works as follows:

1. Load config, all centers, all `fee-paid` candidates without rollNumber
2. Build `cityMap`: normalized city name → array of centers (shuffled)
3. Build `tracker`: `tracker[centerId][shiftName] = currentCount`
4. Build `seqMap`: `"stateCode-shiftName" → last sequence number` (for roll number generation)
5. Shuffle candidates randomly
6. **Main allocation loop**: For each candidate, try examCity1 → examCity2 → examCity3. For each preferred city, try each center → each shift. If `tracker[centerId][shiftName] < center.capacity` → assign. Roll number format: `{stateCode}{yy}{mm}{examInitials}{shiftCode}{seqNum}` where `yy` and `mm` come from `config.examDate`.
7. **Swap phase** (max 10 passes): For each unallocated candidate U — try to find an allocated candidate C in U's preferred city, move C to C's alt city if a seat is available there, then give C's freed seat (which is in U's preferred city) to U. **U only gets C's seat if that seat is in U's preferred city** — this is the key constraint.
8. Bulk write candidates + update center shiftWiseCount and allocatedCount.

---

## What Needs to Change

### CHANGE 1 — `server/models/ExamConfig.js`

Add `date` field to `shiftSchema`. Remove `required: true` from `examDate` (keep the field for backward compat):

```js
const shiftSchema = new mongoose.Schema({
  shiftName:     { type: String, required: true },
  date:          { type: Date,   required: true },  // ← NEW: which day this shift belongs to
  reportingTime: { type: String, required: true },
  examStartTime: { type: String, required: true }
});

const examConfigSchema = new mongoose.Schema({
  portalType: { type: String, required: true, enum: ['exam', 'internship'], unique: true },
  examName:   { type: String, required: true },
  examDate:   { type: Date },   // keep but now optional, for backward compat only
  shifts:     [shiftSchema]
});
```

**Business rules for shifts:**
- Maximum 3 unique dates (days) across all shifts
- Maximum 3 shifts per day
- Total maximum: 9 shifts
- Within the same day, `examStartTime` of each shift must be at least 1 hour after the previous shift's `examStartTime`

---

### CHANGE 2 — `server/controllers/examConfig.controller.js`

#### 2a. `updateConfig` function
Update to handle shift dates properly. No major change needed, just make sure `shifts` array (with `date` field) is saved correctly.

#### 2b. `allocateCenters` function — THE MAIN CHANGE

**The algorithm logic stays the same.** The only structural change is:

**Tracker key changes from:**
```js
tracker[centerId][shiftName] = count
// e.g. tracker["abc123"]["Shift 1"] = 5
```

**To:**
```js
const slotKey = `${shift.date.toISOString().split('T')[0]}|${shift.shiftName}`;
tracker[centerId][slotKey] = count
// e.g. tracker["abc123"]["2025-06-01|Shift 1"] = 5
```

**seqMap key changes from:**
```js
`${stateCode}-${shift.shiftName}`
```
**To:**
```js
`${stateCode}-${slotKey}`
// e.g. "UP-2025-06-01|Shift 1"
```

**Roll number `yy` and `mm` — use shift's own date:**
```js
// OLD:
const examDate = config.examDate ? new Date(config.examDate) : new Date();
const yy = String(examDate.getFullYear()).slice(-2);
const mm = String(examDate.getMonth() + 1).padStart(2, '0');

// NEW (inside assignCandidate helper, use shift.date):
const shiftDate = new Date(shift.date);
const yy = String(shiftDate.getFullYear()).slice(-2);
const mm = String(shiftDate.getMonth() + 1).padStart(2, '0');
```

**examDate assigned to candidate — use shift's date:**
```js
// In the $set inside assignCandidate:
examDate: shift.date,   // was: config.examDate
```

**Day-sequential allocation — THIS IS THE KEY LOGIC CHANGE:**

Before the main allocation loop, **group shifts by day** and run the algorithm day by day:

```
Day 1 shifts → run full current algorithm (main loop + swap phase) on ALL candidates
  → some candidates get allocated in Day 1
  → remaining unallocated candidates carry forward

Day 2 shifts → run same full algorithm on remaining unallocated candidates
  → more get allocated
  → remaining carry forward

Day 3 shifts → same
  → final unallocated list
```

Implementation approach:
```js
// Sort shifts by date ascending, then group by date
const sortedShifts = [...config.shifts].sort((a, b) => new Date(a.date) - new Date(b.date));
const dayGroups = [];
const seen = {};
for (const shift of sortedShifts) {
  const dateKey = new Date(shift.date).toISOString().split('T')[0];
  if (!seen[dateKey]) { seen[dateKey] = true; dayGroups.push({ dateKey, shifts: [] }); }
  dayGroups[dayGroups.length - 1].shifts.push(shift);
}

// Shuffle candidates ONCE before day loop
shuffle(candidates);
let remainingCandidates = [...candidates];

for (const day of dayGroups) {
  // ⚠️ CRITICAL: Build a FRESH tracker using ONLY this day's shifts.
  // Day 2 has NO knowledge of Day 3 shifts. Each day is completely independent.
  const dayTracker = {};
  for (const center of centers) {
    const cid = center._id.toString();
    dayTracker[cid] = {};
    for (const shift of day.shifts) {  // ONLY this day's shifts
      const slotKey = `${day.dateKey}|${shift.shiftName}`;
      const existing = center.shiftWiseCount?.[slotKey] || 0;
      dayTracker[cid][slotKey] = existing;
    }
  }

  // Run the FULL current algorithm (main loop + swap phase) using:
  //   - remainingCandidates  (unallocated from previous day, or all candidates for Day 1)
  //   - day.shifts           (ONLY this day's shifts)
  //   - dayTracker           (fresh tracker, ONLY this day)
  //   - Same city preference logic: examCity1 → examCity2 → examCity3
  //   - Same swap phase logic: U gets C's seat only if it's in U's preferred city
  //
  // After this day's full run completes:
  //   - Candidates who got allocated → added to candidateBulkOpsMap
  //   - Candidates still unallocated → stay in remainingCandidates → fed into next day
}
// After all days: remainingCandidates = final unallocatedList
```

**⚠️ CRITICAL RULE — Each day is fully independent:**
- Day 1 runs complete algo (main loop + swap) on ALL candidates → some allocated, rest unallocated
- ONLY unallocated from Day 1 go to Day 2
- Day 2 runs complete algo on those remaining with ONLY Day 2 shifts (fresh tracker)
- ONLY unallocated from Day 2 go to Day 3
- Day 3 same → final unallocated list returned in response

**Center shiftWiseCount in DB** — the key stored in MongoDB must also use the new composite key format `"YYYY-MM-DD|ShiftName"`. Update the bulk write section:
```js
setDoc[`shiftWiseCount.${slotKey}`] = tracker[cid][slotKey];
// slotKey = "2025-06-01|Shift 1"
```

#### 2c. `generateAttendanceSheet` function

Currently uses `config.examDate` for the date shown in the attendance sheet header. Change it to use the **shift's own date**:

```js
// OLD:
const examDateObj = config.examDate ? new Date(config.examDate) : new Date();

// NEW: find the date from the specific shift being queried
const shiftObj = config.shifts.find(s => s.shiftName === shiftName) || {};
const examDateObj = shiftObj.date ? new Date(shiftObj.date) : new Date();
```

#### 2d. `generateBulkAdmitCards` function

No change needed here — it already uses `candidate.examDate` for the "Date of Exam" field on the PDF. Since we now correctly set `candidate.examDate = shift.date` during allocation, admit cards will automatically show the correct date.

---

### CHANGE 3 — `client/src/components/AdminConfigPanel.jsx`

#### 3a. State — add `newShiftDate`
```js
const [newShiftDate, setNewShiftDate] = useState('');
```

#### 3b. Shift form UI — add a date picker
In the shift add/edit form, add a date input field alongside the existing shiftName dropdown, reportingTime, and examStartTime fields.

Label: **"Exam Date"** — `<input type="date" value={newShiftDate} onChange={e => setNewShiftDate(e.target.value)} />`

#### 3c. `addShift` function — update validations

Current validations to REMOVE:
- Sequential shift name check (must add Shift 1 before Shift 2 etc.) — this no longer applies the same way since same shift name can appear on different days

New validations to ADD:

```js
const addShift = () => {
  if (!newShiftName || !newReportingTime || !newExamTime || !newShiftDate) {
    return toast.error('Fill all shift details including date');
  }

  // Validation 1: Max 3 unique days
  const existingDates = [...new Set(config.shifts.map(s => s.date))];
  const isNewDate = !existingDates.includes(newShiftDate);
  if (isNewDate && existingDates.length >= 3) {
    return toast.error('Maximum 3 exam days allowed');
  }

  // Validation 2: Max 3 shifts per day
  const shiftsOnThisDay = config.shifts.filter(s => s.date === newShiftDate);
  const isEditing = shiftsOnThisDay.some(s => s.shiftName === newShiftName);
  if (!isEditing && shiftsOnThisDay.length >= 3) {
    return toast.error('Maximum 3 shifts per day allowed');
  }

  // Validation 3: 1-hour minimum gap between shifts on same day
  // Parse examStartTime (format "HH:MM AM/PM" or "HH:MM") to minutes
  // Check that this shift's examStartTime is at least 60 minutes after all other shifts on same day
  // and at least 60 minutes before all other shifts on same day
  const toMinutes = (timeStr) => {
    // handle both "09:00 AM" and "09:00" formats
    // return total minutes from midnight
  };
  const newTimeMinutes = toMinutes(newExamTime);
  for (const existing of shiftsOnThisDay) {
    if (existing.shiftName === newShiftName) continue; // skip self when editing
    const existingMinutes = toMinutes(existing.examStartTime);
    if (Math.abs(newTimeMinutes - existingMinutes) < 60) {
      return toast.error('Minimum 1 hour gap required between shifts on same day');
    }
  }

  // Build updated shift object
  const shiftObj = {
    shiftName: newShiftName,
    date: newShiftDate,
    reportingTime: newReportingTime,
    examStartTime: newExamTime
  };

  const existingIndex = config.shifts.findIndex(
    s => s.shiftName === newShiftName && s.date === newShiftDate
  );
  const newShifts = [...config.shifts];
  if (existingIndex !== -1) {
    newShifts[existingIndex] = shiftObj;
  } else {
    newShifts.push(shiftObj);
  }

  // Sort: by date first, then by examStartTime within same day
  newShifts.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return toMinutes(a.examStartTime) - toMinutes(b.examStartTime);
  });

  setConfig({ ...config, shifts: newShifts });
  setNewReportingTime('');
  setNewExamTime('');
  setNewShiftDate('');
};
```

#### 3d. `removeShift` function — update

Current validation (delete Shift 3 before Shift 2 etc.) needs to change. New rule: **Any shift can be deleted at any time** — no sequential constraint. Just remove the shift from the array.

```js
const removeShift = (index) => {
  const newShifts = [...config.shifts];
  newShifts.splice(index, 1);
  setConfig({ ...config, shifts: newShifts });
};
```

#### 3e. `editShiftPlaceholder` — update
```js
const editShiftPlaceholder = (shift) => {
  setNewShiftName(shift.shiftName);
  setNewShiftDate(shift.date || '');
  setNewReportingTime(shift.reportingTime);
  setNewExamTime(shift.examStartTime);
};
```

#### 3f. Shifts display table — update

In the UI where shifts are listed (the table/list that shows existing shifts), add a **"Date"** column showing each shift's date formatted as DD/MM/YYYY.

#### 3g. `loadData` function — update

Currently formats `config.examDate` for the date input. Keep that as is (for backward compat). But also make sure shift dates are preserved when loading config from API.

---

## Capacity Math (for your understanding — no code change needed)

- `center.capacity` = seats per shift (unchanged)
- If a center has capacity 10 and there are 3 shifts on Day 1 → 30 seats on Day 1
- If there are also 3 shifts on Day 2 → 30 more seats on Day 2
- Total = 60 seats across 2 days for that center
- This naturally falls out of the tracker logic — no special handling needed

---

### CHANGE 4 — Card 2: Center Occupancy Report (in `AdminConfigPanel.jsx`)

After allocation runs, **Card 2** shows center-wise shift-wise occupancy. Currently it reads:

```js
// Building rows:
for (const shift of shiftsForCenter) {
  const allocated = swc[shift.shiftName] ?? 0;  // ← OLD KEY
  rows.push({ center, shiftName: shift.shiftName, allocated, ... });
}

// Table row renders:
<td>{row.shiftName}</td>   // shows "Shift 1"
```

**Update this section** to use the new composite key and show date:

```js
// Building rows — NEW:
for (const shift of shiftsForCenter) {
  const dateKey = shift.date ? new Date(shift.date).toISOString().split('T')[0] : '';
  const slotKey = `${dateKey}|${shift.shiftName}`;
  const allocated = swc[slotKey] ?? 0;          // ← NEW KEY
  const remaining = Math.max(0, center.capacity - allocated);
  let status = 'Empty', statusColor = 'bg-gray-100 text-gray-600';
  if (allocated >= center.capacity) { status = 'Full'; statusColor = 'bg-red-100 text-red-700'; }
  else if (allocated > 0) { status = 'Partial'; statusColor = 'bg-yellow-100 text-yellow-700'; }
  rows.push({ center, dateKey, shiftName: shift.shiftName, slotKey, allocated, remaining, status, statusColor });
}
```

**Table header** — add Date column:
```jsx
<th>Date</th>
<th>Center Code</th>
<th>Center Name</th>
<th>City</th>
<th>Shift</th>
<th>Allocated</th>
<th>Capacity</th>
<th>Remaining</th>
<th>Status</th>
```

**Table row** — add Date cell and update key:
```jsx
<tr key={`${row.center._id}-${row.slotKey}`}>
  <td>{row.dateKey ? new Date(row.dateKey).toLocaleDateString('en-IN') : '—'}</td>
  <td>{row.center.centerCode}</td>
  <td>{row.center.centerName}</td>
  <td>{row.center.city}</td>
  <td>{row.shiftName}</td>
  <td>{row.allocated}</td>
  <td>{row.center.capacity}</td>
  <td>{row.remaining}</td>
  <td><span className={row.statusColor}>{row.status}</span></td>
</tr>
```

**Also update the `allEmpty` / `allFull` / `partial` checks:**
```js
const allEmpty = shiftsForCenter.every(s => {
  const dk = s.date ? new Date(s.date).toISOString().split('T')[0] : '';
  return (swc[`${dk}|${s.shiftName}`] ?? 0) === 0;
});
const allFull = shiftsForCenter.every(s => {
  const dk = s.date ? new Date(s.date).toISOString().split('T')[0] : '';
  return (swc[`${dk}|${s.shiftName}`] ?? 0) >= center.capacity;
});
```

---

## What Does NOT Change

- `ExamUser.js` — no changes
- `ExamCenter.js` — no changes
- Admit card PDF generation logic — no changes (already uses `candidate.examDate`)
- City preference logic — no changes
- Swap phase logic — no changes (same city constraint is preserved)
- Roll number format — same format, just `yy/mm` now comes from `shift.date` instead of `config.examDate`
- All other controllers (auth, candidate, admin) — no changes

---

## Summary of All Changes

| File | What Changes |
|------|-------------|
| `ExamConfig.js` | Add `date: Date` to shiftSchema |
| `examConfig.controller.js` → `allocateCenters` | Tracker key: `"YYYY-MM-DD|ShiftName"`, seqMap key same pattern, roll number yy/mm from shift.date, candidate.examDate = shift.date, run algo day-by-day sequentially |
| `examConfig.controller.js` → `generateAttendanceSheet` | Use shift's own date instead of config.examDate |
| `AdminConfigPanel.jsx` | Add date picker to shift form, update validations (max 3 days, max 3 shifts/day, 1hr gap), update add/remove/edit shift functions, show date in shifts table |
