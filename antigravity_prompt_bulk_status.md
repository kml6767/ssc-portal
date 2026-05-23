# Admin Dashboard — Bulk Status Management Fix

## Context

This is a full-stack SSC exam portal (Node.js + Express + MongoDB backend, React + Tailwind frontend).
The admin dashboard has a candidate list page where admin manages exam applicants.

**Relevant files:**
- `server/controllers/admin.controller.js`
- `server/routes/admin.routes.js`
- `client/src/api/adminApi.js`
- `client/src/pages/AdminDashboard.jsx`

---

## Problems To Fix

### 🔴 P0 — Bug 1: Bulk Approve is broken

**Current code (broken) in `AdminDashboard.jsx`:**
```js
// handleBulkAction — fires 1997 individual HTTP requests simultaneously
await Promise.all(selectedIds.map(id =>
  updateExamStatus(id, newStatus)  // 1 HTTP request per candidate
));
```

With 1997 candidates this fires 1997 simultaneous HTTP requests.
Browser allows only 6-8 connections at a time — rest are queued, many timeout silently.
Admin has to repeat the action 6-7 times to approve everyone.

**Fix:** One single backend endpoint using MongoDB `updateMany` → one DB query for all candidates.

---

### 🔴 P0 — Bug 2: Status filter is wrong

**Current code in `AdminDashboard.jsx`:**
```jsx
<option value="approved">Approved/Paid</option>   // ← WRONG: merges 2 different statuses
```

Exam portal has **5 distinct statuses** in MongoDB:
`registered` → `fee-pending` → `fee-paid` → `admit-card-issued` → `rejected`

The current "Approved/Paid" combined option does not filter correctly because `approved` is not a valid exam status — it is an internship status. So filtering returns wrong/empty results.

---

### 🟠 P1 — Missing: Bulk action only has Approve/Reject buttons

Currently only 2 hardcoded buttons appear for bulk action. Admin cannot bulk-change to other statuses like `fee-pending → fee-paid` or `registered → rejected`.

---

### 🟠 P1 — Missing: No "Select All Pages" (Gmail-style)

Selecting all on the current page only selects the loaded candidates.
There is no way to say "select ALL 1997 candidates in the database matching this filter".

---

### 🟠 P1 — Missing: No "Select Top N" option

Admin sometimes wants to approve only a batch (e.g., top 500 out of 1997).
There is no input to select a specific number of candidates.

---

## What To Build

### 1. Backend — New Bulk Status Endpoint

**Add to `server/controllers/admin.controller.js`:**

```js
exports.bulkUpdateStatus = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { ids, status, selectAll, statusFilter } = req.body;

    const Model = type === 'exam' ? ExamUser : InternshipUser;

    // Validate status value
    const examStatuses = ['registered', 'fee-pending', 'fee-paid', 'admit-card-issued', 'rejected'];
    const internshipStatuses = ['pending', 'approved', 'rejected'];
    const allowed = type === 'exam' ? examStatuses : internshipStatuses;
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status: ${status}` });
    }

    let query = {};

    if (selectAll) {
      // Update ALL candidates matching current filter — no IDs needed
      if (statusFilter) query.status = statusFilter;
      // query = {} means update everyone if no filter
    } else {
      // Update only the provided IDs
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'No candidate IDs provided.' });
      }
      query._id = { $in: ids };
    }

    // Count how many were already in target status (will be skipped by MongoDB)
    const alreadyInStatus = await Model.countDocuments({ ...query, status });

    const result = await Model.updateMany(query, { $set: { status } });

    res.json({
      success: true,
      updatedCount: result.modifiedCount,
      skippedCount: alreadyInStatus,
      message: `Updated ${result.modifiedCount} candidate(s) to "${status}". ${alreadyInStatus} were already in this status.`
    });
  } catch (err) {
    next(err);
  }
};
```

**Add to `server/routes/admin.routes.js`:**
```js
router.patch('/:type/bulk-status', adminMiddleware, bulkUpdateStatus);
```
Make sure this route is placed BEFORE `router.patch('/:type/:id/...')` routes to avoid route conflicts.

---

### 2. Frontend API — `client/src/api/adminApi.js`

Add this function:
```js
export const bulkUpdateStatus = (type, payload) =>
  api.patch(`/admin/${type}/bulk-status`, payload);
```

---

### 3. Frontend Dashboard — `client/src/pages/AdminDashboard.jsx`

#### 3a. Add new state variables
```js
const [selectAllPages, setSelectAllPages] = useState(false); // Gmail-style select all across DB
const [selectTopN, setSelectTopN] = useState('');            // "Select top N" input value
const [bulkTargetStatus, setBulkTargetStatus] = useState(''); // status chosen from dropdown
```

#### 3b. Reset on tab/filter change
```js
setSelectedIds([]);
setSelectAllPages(false);
setSelectTopN('');
setBulkTargetStatus('');
```

#### 3c. Replace handleBulkAction — one API call
```js
const handleBulkAction = async () => {
  const type = activeTab === 'internship' ? 'internship' : 'exam';
  if (!bulkTargetStatus) return toast.error('Please select a target status first.');
  if (!selectAllPages && selectedIds.length === 0) return toast.error('No candidates selected.');

  const displayCount = selectAllPages ? 'ALL matching candidates' : `${selectedIds.length} candidates`;
  if (!window.confirm(`Change status of ${displayCount} to "${bulkTargetStatus}"?`)) return;

  try {
    setLoading(true);
    const payload = selectAllPages
      ? { status: bulkTargetStatus, selectAll: true, statusFilter }
      : { status: bulkTargetStatus, ids: selectedIds };

    const res = await bulkUpdateStatus(type, payload);
    const { updatedCount, skippedCount } = res.data;
    toast.success(`✅ ${updatedCount} updated${skippedCount ? ` · ⚠️ ${skippedCount} already in that status` : ''}`);

    setSelectedIds([]);
    setSelectAllPages(false);
    setBulkTargetStatus('');
    loadData();
  } catch (err) {
    toast.error('Bulk update failed. Please try again.');
    loadData();
  } finally {
    setLoading(false);
  }
};
```

#### 3d. "Select Top N" logic
```js
const handleSelectTopN = () => {
  const n = parseInt(selectTopN);
  if (!n || n <= 0) return toast.error('Enter a valid number');
  const topN = applicants.slice(0, n).map(a => a._id);
  setSelectedIds(topN);
  setSelectAllPages(false);
  toast.success(`Selected top ${topN.length} candidates`);
};
```

#### 3e. Fix Select All checkbox onChange
```js
onChange={(e) => {
  if (e.target.checked) {
    setSelectedIds(applicants.map(app => app._id));
  } else {
    setSelectedIds([]);
    setSelectAllPages(false);
  }
}}
```

#### 3f. Add Gmail-style "Select All Pages" banner
Show this banner BETWEEN the table header and the filter bar, only when all page candidates are selected:

```jsx
{selectedIds.length === applicants.length && applicants.length > 0 && !selectAllPages && (
  <div className="bg-blue-50 border border-blue-200 text-blue-800 text-sm px-4 py-2 text-center">
    All {selectedIds.length} candidates on this page are selected.{' '}
    <button
      className="font-bold underline hover:text-blue-900"
      onClick={() => setSelectAllPages(true)}
    >
      Select all {/* total count from API */} candidates matching current filter
    </button>
  </div>
)}
{selectAllPages && (
  <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm px-4 py-2 text-center font-semibold">
    ⚠️ ALL candidates matching current filter are selected.{' '}
    <button
      className="underline hover:text-yellow-900"
      onClick={() => { setSelectAllPages(false); setSelectedIds([]); }}
    >
      Clear selection
    </button>
  </div>
)}
```

#### 3g. Replace Approve/Reject buttons with Status Dropdown + Apply

Replace current bulk action buttons with:

```jsx
{(selectedIds.length > 0 || selectAllPages) && (
  <div className="flex items-center gap-2 mr-2 border-r border-gray-300 pr-4">
    <span className="text-sm text-gray-600 font-medium">
      {selectAllPages ? 'ALL matching' : selectedIds.length} selected
    </span>

    {/* Status dropdown — shows all valid statuses for current portal type */}
    <select
      value={bulkTargetStatus}
      onChange={e => setBulkTargetStatus(e.target.value)}
      className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="">Change status to...</option>
      {activeTab === 'internship' ? (
        <>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </>
      ) : (
        <>
          <option value="registered">Registered</option>
          <option value="fee-pending">Fee Pending</option>
          <option value="fee-paid">Fee Paid</option>
          <option value="admit-card-issued">Admit Card Issued</option>
          <option value="rejected">Rejected</option>
        </>
      )}
    </select>

    <button
      onClick={handleBulkAction}
      disabled={!bulkTargetStatus}
      className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-bold transition-colors"
    >
      Apply
    </button>
  </div>
)}
```

#### 3h. Add "Select Top N" controls near the select-all checkbox area

```jsx
<div className="flex items-center gap-2">
  <input
    type="number"
    placeholder="Select top N"
    value={selectTopN}
    onChange={e => setSelectTopN(e.target.value)}
    className="border border-gray-300 rounded px-2 py-1 text-sm w-28 focus:outline-none focus:ring-1 focus:ring-blue-500"
    min="1"
  />
  <button
    onClick={handleSelectTopN}
    className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded border border-gray-300"
  >
    Select
  </button>
</div>
```

#### 3i. Fix Status Filter dropdown for Exam portal

Replace the current broken filter options with:

```jsx
<select
  value={statusFilter}
  onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
  className="border border-gray-300 rounded px-3 py-2 text-sm"
>
  <option value="">All Statuses</option>
  {activeTab === 'internship' ? (
    <>
      <option value="pending">Pending</option>
      <option value="approved">Approved</option>
      <option value="rejected">Rejected</option>
    </>
  ) : (
    <>
      <option value="registered">Registered</option>
      <option value="fee-pending">Fee Pending</option>
      <option value="fee-paid">Fee Paid</option>
      <option value="admit-card-issued">Admit Card Issued</option>
      <option value="rejected">Rejected</option>
    </>
  )}
</select>
```

---

## Expected Behavior After Fix

| Action | Before | After |
|--------|--------|-------|
| Approve 1997 candidates | 1997 HTTP requests, fails, repeat 6-7x | 1 HTTP request, done in <1 sec |
| Filter by "Fee Paid" | Returns wrong results | Returns exact fee-paid candidates |
| Bulk status change | Only Approve/Reject | Any status via dropdown |
| Select all in DB | Impossible | Gmail-style banner + selectAll flag |
| Select top 500 | Impossible | Type 500 → click Select |
| Bulk result feedback | Silent | "✅ 1850 updated · ⚠️ 147 already in that status" |

---

## Important Notes For Implementation

1. Route order matters — `PATCH /:type/bulk-status` must be registered BEFORE `PATCH /:type/:id/status` in routes file, otherwise Express will try to match "bulk-status" as an `:id` parameter.

2. The `selectAll: true` mode with no `statusFilter` means update ALL candidates in the collection — add a double confirmation in this case.

3. Import `bulkUpdateStatus` in `AdminDashboard.jsx` from `adminApi.js`.

4. After bulk action, call both `loadData()` (refresh list) and stats refresh so the stat cards update too.
