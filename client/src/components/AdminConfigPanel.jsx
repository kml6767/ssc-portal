import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  getExamConfig, updateExamConfig, getExamCenters, uploadExamCenters, updateExamCenter, deleteExamCenter,
  allocateCenters, reallocateCenters, generateBulkAdmitCards, releaseAdmitCards,
  getCenterCandidates, downloadCenterZip, getCityCount,
  setGlobalEditWindow, getUnallocatedCandidates, downloadUnallocatedExcel,
  downloadAttendanceSheet, uploadCenterAdminsCSV
} from '../api/adminApi';
import Spinner from './Spinner';

const AdminConfigPanel = ({ portalType }) => {
  const [config, setConfig] = useState({ examName: '', examDate: '', shifts: [] });
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form states for new/edit shift (exam only)
  const [newShiftName, setNewShiftName] = useState('Shift 1');
  const [newShiftDate, setNewShiftDate] = useState('');
  const [newReportingTime, setNewReportingTime] = useState('');
  const [newReportingPeriod, setNewReportingPeriod] = useState('AM');
  const [newExamTime, setNewExamTime] = useState('');
  const [newExamPeriod, setNewExamPeriod] = useState('AM');

  // Center-wise lookup states
  const [lookupCenterCode, setLookupCenterCode] = useState('');
  const [lookupShift, setLookupShift] = useState('');
  const [lookupCandidates, setLookupCandidates] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);

  // City demand stats
  const [cityStats, setCityStats] = useState([]);
  const [cityStatsLoading, setCityStatsLoading] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  const [csvFile, setCsvFile] = useState(null);

  // Copy-shifts-to-day state
  const [copyFromDate, setCopyFromDate] = useState('');
  const [copyToDate, setCopyToDate] = useState('');

  // Center Admin CSV upload state
  const [csvAdminFile, setCsvAdminFile] = useState(null);
  const [adminCsvLoading, setAdminCsvLoading] = useState(false);

  // Allocation result state (exam only)
  // null = no allocation run this session. Set after allocate or page-load check.
  // Shape: { allocatedCount, unallocatedCount, unallocatedCandidates: [] }
  const [allocationResult, setAllocationResult] = useState(null);

  // Global edit window state (internship only)
  const [globalWindowStart, setGlobalWindowStart] = useState('');
  const [globalWindowEnd, setGlobalWindowEnd] = useState('');
  const [globalLocked, setGlobalLocked] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);

  // Center Edit Modal state
  const [editingCenter, setEditingCenter] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      const loadedCenters = await loadData();
      if (portalType === 'exam') {
        loadCityStats();
        // Check if any allocation has been run before by inspecting shiftWiseCount.
        // Use the centers returned directly from loadData() — no second API call needed.
        try {
          const hasAnyAllocation = loadedCenters.some(c => {
            const swc = c.shiftWiseCount || {};
            return Object.values(swc).some(v => v > 0);
          });
          if (hasAnyAllocation) {
            const res = await getUnallocatedCandidates('exam');
            setAllocationResult({
              allocatedCount: null,
              unallocatedCount: res.data.count || 0,
              unallocatedCandidates: res.data.data || []
            });
          }
        } catch (_) {
          // non-critical — silently ignore
        }
      }
    };
    init();
  }, [portalType]);

  const loadCityStats = async () => {
    try {
      setCityStatsLoading(true);
      const res = await getCityCount('exam');
      setCityStats(res.data.data || []);
    } catch (err) {
      // silently fail, non-critical card
    } finally {
      setCityStatsLoading(false);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [configRes, centersRes] = await Promise.all([
        getExamConfig(portalType),
        getExamCenters(portalType)
      ]);
      if (configRes.data.data) {
        const formattedDate = configRes.data.data.examDate
          ? new Date(configRes.data.data.examDate).toISOString().split('T')[0]
          : '';

        const formattedShifts = (configRes.data.data.shifts || []).map(s => ({
          ...s,
          date: s.date ? new Date(s.date).toISOString().split('T')[0] : ''
        }));

        setConfig({ ...configRes.data.data, examDate: formattedDate, shifts: formattedShifts });
      }
      const loadedCenters = centersRes.data.data || [];
      setCenters(loadedCenters);
      return loadedCenters;
    } catch (err) {
      toast.error('Failed to load configuration data');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    try {
      setLoading(true);
      await updateExamConfig(portalType, config);
      toast.success('Configuration saved!');
      loadData();
    } catch (err) {
      toast.error('Failed to save config');
    } finally {
      setLoading(false);
    }
  };

  const addShift = () => {
    if (!newShiftName || !newReportingTime || !newExamTime || !newShiftDate) {
      return toast.error('Fill all shift details including date');
    }

    // Helper: parse "HH:MM" (24h) or "HH:MM AM/PM" -> total minutes from midnight
    const toMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const cleaned = timeStr.trim();
      const ampmMatch = cleaned.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      if (ampmMatch) {
        let hours = parseInt(ampmMatch[1], 10);
        const mins = parseInt(ampmMatch[2], 10);
        const period = ampmMatch[3].toUpperCase();
        if (period === 'AM' && hours === 12) hours = 0;
        if (period === 'PM' && hours !== 12) hours += 12;
        return hours * 60 + mins;
      }
      const simpleMatch = cleaned.match(/(\d{1,2}):(\d{2})/);
      if (simpleMatch) {
        return parseInt(simpleMatch[1], 10) * 60 + parseInt(simpleMatch[2], 10);
      }
      return 0;
    };

    const shiftNumMap = { 'Shift 1': 1, 'Shift 2': 2, 'Shift 3': 3 };
    const newShiftNum = shiftNumMap[newShiftName] || 0;

    // ── Validation 1: Max 3 unique days ────────────────────────────────────
    const existingDates = [...new Set(config.shifts.map(s => s.date))];
    const isNewDate = !existingDates.includes(newShiftDate);
    if (isNewDate && existingDates.length >= 3) {
      return toast.error('Maximum 3 exam days allowed');
    }

    // ── Validation 2: Max 3 shifts per day ─────────────────────────────────
    const shiftsOnThisDay = config.shifts.filter(s => s.date === newShiftDate);
    const isEditing = shiftsOnThisDay.some(s => s.shiftName === newShiftName);
    if (!isEditing && shiftsOnThisDay.length >= 3) {
      return toast.error('Maximum 3 shifts per day allowed');
    }

    const reportingMins = toMinutes(newReportingTime);
    const examMins = toMinutes(newExamTime);

    // Helper: timestamp for a given date + minutes-from-midnight
    const minutesToTimestamp = (dateStr, mins) => {
      const base = new Date(dateStr + 'T00:00:00').getTime();
      return base + (mins || 0) * 60000;
    };

    // ── Validation 4: Exam Start must be at least 15 min AFTER Reporting ───
    if (examMins <= reportingMins) {
      return toast.error('Exam Start time must be AFTER Reporting Time');
    }
    if (examMins - reportingMins < 15) {
      return toast.error('Exam Start must be at least 15 minutes after Reporting Time');
    }

    // Note: prerequisite/ordering/gap validations removed to allow overlapping shifts on same day

    // Build updated shift object with AM/PM appended to times
    const reportingTimeWithPeriod = newReportingTime ? `${newReportingTime} ${newReportingPeriod}` : '';
    const examTimeWithPeriod = newExamTime ? `${newExamTime} ${newExamPeriod}` : '';
    
    const shiftObj = {
      shiftName: newShiftName,
      date: newShiftDate,
      reportingTime: reportingTimeWithPeriod,
      examStartTime: examTimeWithPeriod
    };

    const existingIndex = config.shifts.findIndex(
      s => s.shiftName === newShiftName && s.date === newShiftDate
    );
    const newShifts = [...config.shifts];
    if (existingIndex !== -1) {
      newShifts[existingIndex] = shiftObj;
      toast.success(`${newShiftName} (${newShiftDate}) updated! Remember to click Save Exam Config.`);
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
    setNewReportingPeriod('AM');
    setNewExamTime('');
    setNewExamPeriod('AM');
    setNewShiftDate('');
  };


  // ── COPY SHIFTS TO ANOTHER DAY ─────────────────────────────────────────
  const copyShiftsToDay = () => {
    if (!copyFromDate || !copyToDate) {
      return toast.error('Select both source day and target date');
    }
    if (copyFromDate === copyToDate) {
      return toast.error('Source and target date cannot be the same');
    }

    // Max 3 unique days check
    const existingDates = [...new Set(config.shifts.map(s => s.date))];
    if (!existingDates.includes(copyToDate) && existingDates.length >= 3) {
      return toast.error('Maximum 3 exam days allowed — cannot add another day');
    }
    if (existingDates.includes(copyToDate)) {
      return toast.error('Shifts already exist on that date. Delete them first to overwrite.');
    }

    // Get all shifts from source day
    const sourceShifts = config.shifts.filter(s => s.date === copyFromDate);
    if (sourceShifts.length === 0) {
      return toast.error('No shifts found on the selected source day');
    }

    // Clone with new date
    const cloned = sourceShifts.map(s => ({ ...s, date: copyToDate }));
    const newShifts = [...config.shifts, ...cloned];

    // Sort: by date then by examStartTime
    const toMins = (t = '') => {
      const m = t.match(/(\d{1,2}):(\d{2})/);
      return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : 0;
    };
    newShifts.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return toMins(a.examStartTime) - toMins(b.examStartTime);
    });

    setConfig({ ...config, shifts: newShifts });
    setCopyToDate('');
    toast.success(`${sourceShifts.length} shift(s) copied to ${new Date(copyToDate + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}! Click Save Exam Config.`);
  };

  const editShiftPlaceholder = (shift) => {
    setNewShiftName(shift.shiftName);
    setNewShiftDate(shift.date || '');
    setNewReportingTime(shift.reportingTime);
    setNewExamTime(shift.examStartTime);
  };

  const removeShift = (index) => {
    const newShifts = [...config.shifts];
    newShifts.splice(index, 1);
    setConfig({ ...config, shifts: newShifts });
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) return toast.error('Select a CSV file first');

    const formData = new FormData();
    formData.append('csvFile', csvFile);

    try {
      setLoading(true);
      const res = await uploadExamCenters(portalType, formData);
      toast.success(res.data.message);
      setCsvFile(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'CSV Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const downloadCsvTemplate = () => {
    const headers = ['Centre Code', 'Exam Centre Name', 'Full Address', 'Land Mark', 'Pin Code', 'City', 'State', 'Google URL', 'Centre Max Capacity Without Buffer'];
    const sampleData = [
      ['CTR-001', 'Exam Center Delhi', '123 Main Street', 'Near Mall', '110001', 'Delhi', 'Delhi', 'https://maps.google.com/...', '500'],
      ['CTR-002', 'Exam Center Mumbai', '456 Park Avenue', 'Near Station', '400001', 'Mumbai', 'Maharashtra', 'https://maps.google.com/...', '450'],
      ['CTR-003', 'Exam Center Bangalore', '789 Tech Street', 'Near Airport', '560001', 'Bangalore', 'Karnataka', 'https://maps.google.com/...', '550']
    ];
    
    const csvContent = [
      headers.join(','),
      ...sampleData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'exam_centers_template.csv');
    link.click();
    toast.success('CSV template downloaded! Fill in your data and upload.');
  };

  const handleAction = async (actionFn, successMsg) => {
    if (!window.confirm(`Are you sure you want to execute this action?`)) return;
    try {
      setLoading(true);
      const res = await actionFn(portalType);
      toast.success(res.data.message || successMsg);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  // ── CENTER ADMIN CSV UPLOAD ───────────────────────────────────────────────
  const handleCenterAdminCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvAdminFile) return toast.error('Please select a CSV file first');
    const formData = new FormData();
    formData.append('csvFile', csvAdminFile);
    try {
      setAdminCsvLoading(true);
      const res = await uploadCenterAdminsCSV(formData);
      toast.success(res.data.message);
      setCsvAdminFile(null);
      // Reset file input
      const fileInput = document.getElementById('centerAdminCsvInput');
      if (fileInput) fileInput.value = '';
    } catch (err) {
      toast.error(err.response?.data?.message || 'CSV upload failed');
    } finally {
      setAdminCsvLoading(false);
    }
  };

  // ── CENTER EDIT/DELETE HANDLERS ─────────────────────────────────────────
  const handleEditCenter = (center) => {
    setEditingCenter(center);
    setEditFormData({
      centerName: center.centerName,
      city: center.city,
      capacity: center.capacity,
      address: center.address,
      landmark: center.landmark || '',
      pincode: center.pincode || '',
      state: center.state || '',
      googleUrl: center.googleUrl || ''
    });
    setShowEditModal(true);
  };

  const handleSaveCenter = async () => {
    if (!editingCenter) return;
    try {
      setEditLoading(true);
      await updateExamCenter(portalType, editingCenter._id, editFormData);
      toast.success('Center updated successfully');
      setShowEditModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update center');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteCenter = async (centerId, centerName) => {
    if (!window.confirm(`Delete center "${centerName}"? This cannot be undone.`)) return;
    try {
      setLoading(true);
      await deleteExamCenter(portalType, centerId);
      toast.success('Center deleted successfully');
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete center');
    } finally {
      setLoading(false);
    }
  };

  // ── EXAM-SPECIFIC ALLOCATION HANDLERS ────────────────────────────────────
  const handleAllocate = async () => {
    if (!window.confirm('Are you sure you want to allocate centers? This will assign centers and roll numbers to all pending candidates.')) return;
    try {
      setLoading(true);
      const res = await allocateCenters(portalType);
      toast.success(res.data.message || 'Allocation complete');
      setAllocationResult({
        allocatedCount: res.data.allocatedCount,
        unallocatedCount: res.data.unallocatedCount || 0,
        unallocatedCandidates: res.data.unallocatedCandidates || []
      });
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Allocation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReallocate = async () => {
    const confirmText = window.prompt('WARNING: This will RESET ALL existing allocations and roll numbers for every candidate.\nType "RESET" to confirm:');
    if (confirmText !== 'RESET') {
      if (confirmText !== null) toast.error('Reset cancelled: You must type RESET exactly.');
      return;
    }
    try {
      setLoading(true);
      const res = await reallocateCenters(portalType);
      toast.success(res.data.message || 'Reset complete');
      setAllocationResult(null);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadUnallocated = async () => {
    try {
      setLoading(true);
      const toastId = toast.loading('Generating Excel...');
      const response = await downloadUnallocatedExcel('exam');
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'unallocated_candidates.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded!', { id: toastId });
    } catch (err) {
      toast.error('Download failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGlobalEditWindow = async (e) => {
    e.preventDefault();
    try {
      setGlobalLoading(true);
      await setGlobalEditWindow(portalType, {
        editWindowStart: globalWindowStart ? new Date(globalWindowStart).toISOString() : null,
        editWindowEnd: globalWindowEnd ? new Date(globalWindowEnd).toISOString() : null,
        isEditLocked: globalLocked
      });
      toast.success(`Global edit window applied to all ${portalType} students!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply global edit window');
    } finally {
      setGlobalLoading(false);
    }
  };

  // ── CENTER-WISE LOOKUP & DOWNLOAD ──────────────────────────────────────────
  const handleLookupCandidates = async (e) => {
    e.preventDefault();
    if (!lookupCenterCode || !lookupShift) return toast.error('Enter Center Code and Select Shift');

    try {
      setLookupLoading(true);
      const res = await getCenterCandidates(portalType, lookupCenterCode, lookupShift);
      setLookupCandidates(res.data.data);
      setLookupSearched(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch candidates');
      setLookupCandidates([]);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!lookupCenterCode || !lookupShift || lookupCandidates.length === 0) return;
    try {
      setLookupLoading(true);
      const toastId = toast.loading('Generating ZIP file... This may take a moment.');

      const response = await downloadCenterZip(portalType, lookupCenterCode, lookupShift);

      // Create blob link to download
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const centerObj = centers.find(c => c.centerCode === lookupCenterCode);
      const getInitials = (n) => n ? n.trim().split(/\s+/).map(w => w[0]?.toUpperCase() || '').join('') : '';
      const centerInitials = getInitials(centerObj?.centerName);
      const shiftMatch = lookupShift.match(/(\d+)/);
      const shiftCode = shiftMatch ? `S${shiftMatch[1]}` : 'S1';
      const fileName = `${lookupCenterCode}${shiftCode}${centerInitials}.zip`;

      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('ZIP Downloaded Successfully!', { id: toastId });
    } catch (err) {
      toast.error('Failed to download ZIP. Make sure candidates exist for this shift.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleDownloadAttendanceSheet = async () => {
    if (!lookupCenterCode || !lookupShift || lookupCandidates.length === 0) return;
    try {
      setLookupLoading(true);
      const toastId = toast.loading('Generating Attendance Sheet PDF...');
      const response = await downloadAttendanceSheet(portalType, lookupCenterCode, lookupShift);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const shiftMatch = lookupShift.match(/(\d+)/);
      const shiftCode = shiftMatch ? `S${shiftMatch[1]}` : 'S1';
      link.setAttribute('download', `AttendanceSheet_${lookupCenterCode}_${shiftCode}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Attendance Sheet Downloaded!', { id: toastId });
    } catch (err) {
      toast.error('Failed to generate attendance sheet.');
    } finally {
      setLookupLoading(false);
    }
  };

  if (loading && !config.examName) return <div className="p-12 flex justify-center"><Spinner size="lg" color="navy" /></div>;

  // ── INTERNSHIP CONFIG ──────────────────────────────────────────────────────
  if (portalType === 'internship') {
    return (
      <div className="space-y-8 animate-fadeIn">

        {/* Global Edit Window Section (Unified) */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-2">
            🕐 Global Edit Window — All {portalType === 'exam' ? 'Exam' : 'Internship'} Students
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Set a global edit window that applies to <strong>all</strong> {portalType === 'exam' ? 'exam' : 'internship'} students at once.
            Individual per-student overrides are still available from each student's detail modal.
          </p>
          <form onSubmit={handleGlobalEditWindow}>
            <div className="grid md:grid-cols-2 gap-6 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Edit Window Start</label>
                <input
                  type="datetime-local"
                  className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                  value={globalWindowStart}
                  onChange={e => setGlobalWindowStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Edit Window End</label>
                <input
                  type="datetime-local"
                  className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                  value={globalWindowEnd}
                  onChange={e => setGlobalWindowEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <input
                type="checkbox"
                id="globalLocked"
                checked={globalLocked}
                onChange={e => setGlobalLocked(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <label htmlFor="globalLocked" className="text-sm font-semibold text-red-700">
                Manually Force Lock (overrides date window for all students)
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={globalLoading}
                className="bg-red-600 text-white px-6 py-2 rounded font-bold hover:bg-red-700 shadow-sm transition-colors disabled:opacity-50"
              >
                {globalLoading ? <Spinner size="sm" /> : `Apply to All ${portalType === 'exam' ? 'Exam' : 'Internship'} Students`}
              </button>
            </div>
          </form>
        </section>

        {/* Internship Name Config */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">⚙️ Internship Setup</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Internship Name</label>
              <input
                type="text"
                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                value={config.examName}
                placeholder="e.g. Summer Internship 2025"
                onChange={e => setConfig({ ...config, examName: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button onClick={saveConfig} className="bg-green-600 text-white px-6 py-2 rounded font-bold hover:bg-green-700 shadow-sm transition-colors">
              {loading ? <Spinner size="sm" /> : 'Save Config'}
            </button>
          </div>
        </section>

      </div>
    );
  }

  // ── EXAM CONFIG (unchanged) ────────────────────────────────────────────────
  return (
    <div className="space-y-8 animate-fadeIn">

      {/* Global Edit Window Section (Unified) */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-2">
          🕐 Global Edit Window — All {portalType === 'exam' ? 'Exam' : 'Internship'} Students
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Set a global edit window that applies to <strong>all</strong> {portalType === 'exam' ? 'exam' : 'internship'} students at once.
          Individual per-student overrides are still available from each student's detail modal.
        </p>
        <form onSubmit={handleGlobalEditWindow}>
          <div className="grid md:grid-cols-2 gap-6 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Edit Window Start</label>
              <input
                type="datetime-local"
                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                value={globalWindowStart}
                onChange={e => setGlobalWindowStart(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Edit Window End</label>
              <input
                type="datetime-local"
                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                value={globalWindowEnd}
                onChange={e => setGlobalWindowEnd(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-3 mb-4">
            <input
              type="checkbox"
              id="globalLocked"
              checked={globalLocked}
              onChange={e => setGlobalLocked(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            <label htmlFor="globalLocked" className="text-sm font-semibold text-red-700">
              Manually Force Lock (overrides date window for all students)
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={globalLoading}
              className="bg-red-600 text-white px-6 py-2 rounded font-bold hover:bg-red-700 shadow-sm transition-colors disabled:opacity-50"
            >
              {globalLoading ? <Spinner size="sm" /> : `Apply to All ${portalType === 'exam' ? 'Exam' : 'Internship'} Students`}
            </button>
          </div>
        </form>
      </section>

      {/* City Demand Stats Card */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center justify-between border-b pb-4 mb-4">
          <h2 className="text-xl font-bold text-gray-800">🏙️ City-wise Candidate Demand</h2>
          <button
            onClick={loadCityStats}
            disabled={cityStatsLoading}
            className="text-sm bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1 rounded hover:bg-blue-100 font-semibold transition-colors disabled:opacity-50"
          >
            {cityStatsLoading ? <Spinner size="sm" /> : '↻ Refresh'}
          </button>
        </div>
        {cityStatsLoading ? (
          <div className="flex justify-center py-6"><Spinner size="lg" color="navy" /></div>
        ) : cityStats.length === 0 ? (
          <p className="text-sm text-gray-500 italic text-center py-4">No city preference data found. Candidates may not have registered yet.</p>
        ) : (
          <>
            <input
              type="text"
              placeholder="🔍 Search city..."
              value={citySearch}
              onChange={e => setCitySearch(e.target.value)}
              className="w-full border p-2 text-sm rounded mb-3 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <div className="max-h-64 overflow-y-auto border rounded text-sm">
              <table className="w-full text-left">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="p-3 font-semibold text-gray-700">Rank</th>
                    <th className="p-3 font-semibold text-gray-700">City</th>
                    <th className="p-3 font-semibold text-gray-700">Total Candidates (All Preferences)</th>
                  </tr>
                </thead>
                <tbody>
                  {cityStats
                    .filter(item => item.city.toLowerCase().includes(citySearch.toLowerCase()))
                    .map((item) => (
                      <tr key={item.city} className="border-t hover:bg-gray-50">
                        <td className="p-3 text-gray-500 font-mono">#{cityStats.indexOf(item) + 1}</td>
                        <td className="p-3 font-semibold text-gray-800">{item.city}</td>
                        <td className="p-3">
                          <span className="bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full text-xs">{item.total}</span>
                        </td>
                      </tr>
                    ))}
                  {cityStats.filter(item => item.city.toLowerCase().includes(citySearch.toLowerCase())).length === 0 && (
                    <tr><td colSpan="3" className="p-4 text-center text-gray-500">No city found matching "{citySearch}".</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Configuration Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">⚙️ Exam Setup ({portalType.toUpperCase()})</h2>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Exam Name</label>
          <input
            type="text"
            className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={config.examName}
            onChange={e => setConfig({ ...config, examName: e.target.value })}
          />
          <p className="text-xs text-gray-400 mt-1">Exam date is set per-shift below.</p>
        </div>

        <div className="mt-8">
          <h3 className="text-md font-bold text-gray-700 mb-4">Shifts</h3>
          <div className="space-y-3 mb-4">
            {config.shifts.map((shift, i) => (
              <div key={i} className="flex justify-between items-center bg-gray-50 p-3 rounded border hover:bg-gray-100 transition-colors">
                <div className="flex-1 cursor-pointer" onClick={() => editShiftPlaceholder(shift)} title="Click to edit timings">
                  <span className="font-bold text-blue-800">{shift.shiftName}</span>
                  <span className="text-xs font-semibold text-purple-700 ml-3 bg-purple-50 px-2 py-0.5 rounded">
                    {shift.date ? new Date(shift.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No date'}
                  </span>
                  <span className="text-sm text-gray-600 ml-3">Report: {shift.reportingTime} | Start: {shift.examStartTime}</span>
                  <span className="text-xs text-blue-500 ml-4 italic">(Click to edit)</span>
                </div>
                <button onClick={() => removeShift(i)} className="text-red-500 hover:text-red-700 font-bold px-2 py-1 bg-red-50 hover:bg-red-100 rounded" title="Delete Shift">Delete</button>
              </div>
            ))}
            {config.shifts.length === 0 && <p className="text-sm text-gray-500 italic">No shifts added yet.</p>}
          </div>

          <div className="flex flex-wrap gap-2 items-end bg-blue-50 p-4 rounded border border-blue-100">
            <div className="flex-1 min-w-[120px]">
              <label className="block text-xs font-bold text-gray-600 mb-1">Shift Name</label>
              <select
                value={newShiftName}
                onChange={e => setNewShiftName(e.target.value)}
                className="w-full border p-2 text-sm rounded bg-white outline-none cursor-pointer"
              >
                <option value="Shift 1">Shift 1</option>
                <option value="Shift 2">Shift 2</option>
                <option value="Shift 3">Shift 3</option>
              </select>
            </div>
            <div className="flex-1 min-w-[130px]">
              <label className="block text-xs font-bold text-gray-600 mb-1">Exam Date</label>
              <input type="date" value={newShiftDate} onChange={e => setNewShiftDate(e.target.value)} className="w-full border p-2 text-sm rounded" />
            </div>
            <div className="flex-1 min-w-[160px] flex gap-1 items-end">
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-600 mb-1">Reporting Time</label>
                <input type="time" value={newReportingTime} onChange={e => setNewReportingTime(e.target.value)} className="w-full border p-2 text-sm rounded" />
              </div>
              <select value={newReportingPeriod} onChange={e => setNewReportingPeriod(e.target.value)} className="border p-2 text-sm rounded bg-white outline-none cursor-pointer min-w-[60px]">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <div className="flex-1 min-w-[160px] flex gap-1 items-end">
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-600 mb-1">Exam Start</label>
                <input type="time" value={newExamTime} onChange={e => setNewExamTime(e.target.value)} className="w-full border p-2 text-sm rounded" />
              </div>
              <select value={newExamPeriod} onChange={e => setNewExamPeriod(e.target.value)} className="border p-2 text-sm rounded bg-white outline-none cursor-pointer min-w-[60px]">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <button onClick={addShift} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 font-bold transition-colors">
              {config.shifts.some(s => s.shiftName === newShiftName && s.date === newShiftDate) ? 'Update' : 'Add'}
            </button>
          </div>
        </div>

        {/* ── Copy Shifts to Another Day ─────────────────────────────── */}
        {config.shifts.length > 0 && (() => {
          const uniqueDays = [...new Set(config.shifts.map(s => s.date))].sort();
          return (
            <div className="mt-6 bg-indigo-50 border border-indigo-200 rounded-lg p-4">
              <h4 className="text-sm font-bold text-indigo-800 mb-3">📋 Copy Shifts to Another Day</h4>
              <div className="flex flex-wrap gap-3 items-end">
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Copy From</label>
                  <select
                    value={copyFromDate}
                    onChange={e => setCopyFromDate(e.target.value)}
                    className="w-full border p-2 text-sm rounded bg-white outline-none cursor-pointer"
                  >
                    <option value="">— Select source day —</option>
                    {uniqueDays.map(d => (
                      <option key={d} value={d}>
                        {new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        {' '}({config.shifts.filter(s => s.date === d).length} shift{config.shifts.filter(s => s.date === d).length > 1 ? 's' : ''})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Copy To (New Date)</label>
                  <input
                    type="date"
                    value={copyToDate}
                    onChange={e => setCopyToDate(e.target.value)}
                    className="w-full border p-2 text-sm rounded"
                  />
                </div>
                <button
                  onClick={copyShiftsToDay}
                  disabled={!copyFromDate || !copyToDate}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Copy Shifts
                </button>
              </div>
              <p className="text-xs text-indigo-500 mt-2">Copies all shifts from the selected day to a new date with the same timings.</p>
            </div>
          );
        })()}

        <div className="mt-6 flex justify-end">
          <button onClick={saveConfig} className="bg-green-600 text-white px-6 py-2 rounded font-bold hover:bg-green-700 shadow-sm transition-colors">
            {loading ? <Spinner size="sm" /> : 'Save Exam Config'}
          </button>
        </div>
      </section>

      {/* Centers Upload Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">🏢 Exam Centers Management</h2>

        <form onSubmit={handleCsvUpload} className="mb-6 bg-gray-50 p-4 rounded border">
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Centers CSV</label>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setCsvFile(e.target.files[0])}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                />
              </div>
              <button type="button" onClick={downloadCsvTemplate} className="bg-green-600 text-white px-4 py-2 h-10 rounded text-sm hover:bg-green-700 font-bold transition-colors whitespace-nowrap">
                📥 Download Template
              </button>
              <button type="submit" disabled={!csvFile || loading} className="bg-gray-800 text-white px-6 py-2 h-10 rounded text-sm hover:bg-black font-bold disabled:opacity-50 whitespace-nowrap">
                Upload CSV
              </button>
            </div>
            <p className="text-xs text-gray-600 mt-2 bg-blue-50 p-2 rounded border border-blue-200">
              <strong>Required Columns:</strong> Centre Code • Exam Centre Name • Full Address • Land Mark • Pin Code • City • State • Google URL • Centre Max Capacity Without Buffer
            </p>
          </div>
        </form>

        <div className="max-h-60 overflow-y-auto border rounded text-sm">
          <div className="sticky top-0 bg-gray-100 px-3 py-2 font-bold text-gray-700 border-b">
            📍 {centers.length} Center{centers.length !== 1 ? 's' : ''} Uploaded
          </div>
          <table className="w-full text-left">
            <thead className="bg-gray-100 sticky top-10">
              <tr>
                <th className="p-3 font-semibold text-gray-700">Code</th>
                <th className="p-3 font-semibold text-gray-700">Center Name</th>
                <th className="p-3 font-semibold text-gray-700">City</th>
                <th className="p-3 font-semibold text-gray-700">Capacity</th>
                <th className="p-3 font-semibold text-gray-700">Allocated</th>
                <th className="p-3 font-semibold text-gray-700 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {centers.length === 0 ? (
                <tr><td colSpan="6" className="p-4 text-center text-gray-500">No centers found.</td></tr>
              ) : (
                centers.map(c => (
                  <tr key={c._id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-mono text-xs">{c.centerCode}</td>
                    <td className="p-3">{c.centerName}</td>
                    <td className="p-3">{c.city}</td>
                    <td className="p-3">{c.capacity}</td>
                    <td className="p-3 font-bold text-blue-600">{c.allocatedCount || 0}</td>
                    <td className="p-3 text-center flex justify-center gap-2">
                      <button
                        onClick={() => handleEditCenter(c)}
                        className="text-blue-600 hover:text-blue-800 font-bold text-sm px-2 py-1 bg-blue-50 rounded hover:bg-blue-100 transition-colors"
                        title="Edit center"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDeleteCenter(c._id, c.centerName)}
                        className="text-red-600 hover:text-red-800 font-bold text-sm px-2 py-1 bg-red-50 rounded hover:bg-red-100 transition-colors"
                        title="Delete center"
                      >
                        🗑️ Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Generation & Release Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">🎓 Admit Card Generation & Release</h2>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg text-center shadow-sm">
            <h3 className="font-bold text-blue-800 mb-2">Step 1: Allocate</h3>
            <p className="text-xs text-gray-600 mb-4 h-12">Assigns a center, shift, and unique roll number to all pending paid/approved candidates.</p>
            <div className="flex flex-col gap-2">
              <button
                onClick={handleAllocate}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded font-bold transition-all shadow-sm hover:shadow disabled:opacity-50"
              >
                Allocate Centers
              </button>
              <button
                onClick={handleReallocate}
                disabled={loading}
                className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-1.5 text-xs rounded font-bold transition-all shadow-sm hover:shadow disabled:opacity-50"
                title="Use this to reset and run allocation again if something went wrong"
              >
                🔄 Reallocate (Reset All)
              </button>
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-200 p-6 rounded-lg text-center shadow-sm">
            <h3 className="font-bold text-purple-800 mb-2">Step 2: Generate</h3>
            <p className="text-xs text-gray-600 mb-4 h-12">Creates the physical PDF files for all allocated candidates.</p>
            <button
              onClick={() => handleAction(generateBulkAdmitCards, 'PDFs generated')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded font-bold transition-all shadow-sm hover:shadow"
            >
              Generate PDFs
            </button>
          </div>

          <div className="bg-green-50 border border-green-200 p-6 rounded-lg text-center shadow-sm">
            <h3 className="font-bold text-green-800 mb-2">Step 3: Release</h3>
            <p className="text-xs text-gray-600 mb-4 h-12">Makes the PDF admit cards visible to candidates on their dashboard.</p>
            <button
              onClick={() => handleAction(releaseAdmitCards, 'Admit cards released')}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded font-bold transition-all shadow-sm hover:shadow"
            >
              Release Admit Cards
            </button>
          </div>
        </div>
      </section>

      {/* ── CARD 1: Unallocated Candidates Warning ─────────────────────────── */}
      {allocationResult !== null && allocationResult.unallocatedCount > 0 && (
        <section className="bg-red-50 border border-red-300 p-6 rounded-xl shadow-sm">
          <div className="flex items-center justify-between border-b border-red-200 pb-4 mb-4">
            <div>
              <h2 className="text-xl font-bold text-red-800">
                ⚠️ {allocationResult.unallocatedCount} Candidate{allocationResult.unallocatedCount !== 1 ? 's' : ''} Could Not Be Allocated
              </h2>
              <p className="text-sm text-red-700 mt-1">
                Their 3 preferred cities were all full. Their registration status is <strong>unchanged</strong> — they have not been assigned any center or roll number.
              </p>
            </div>
            <button
              onClick={handleDownloadUnallocated}
              disabled={loading}
              className="flex-shrink-0 ml-4 bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
            >
              ↓ Download Excel
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto border border-red-200 rounded text-sm">
            <table className="w-full text-left">
              <thead className="bg-red-100 sticky top-0">
                <tr>
                  <th className="p-3 font-semibold text-red-800">S.No.</th>
                  <th className="p-3 font-semibold text-red-800">Registration ID</th>
                  <th className="p-3 font-semibold text-red-800">Name</th>
                  <th className="p-3 font-semibold text-red-800">Email</th>
                  <th className="p-3 font-semibold text-red-800">City Pref 1</th>
                  <th className="p-3 font-semibold text-red-800">City Pref 2</th>
                  <th className="p-3 font-semibold text-red-800">City Pref 3</th>
                </tr>
              </thead>
              <tbody>
                {allocationResult.unallocatedCandidates.map((c, idx) => (
                  <tr key={c.registrationId || idx} className="border-t border-red-100 hover:bg-red-100">
                    <td className="p-3 text-gray-500">{idx + 1}</td>
                    <td className="p-3 font-mono text-xs text-gray-800">{c.registrationId || 'N/A'}</td>
                    <td className="p-3 font-semibold text-gray-800">{`${c.firstName || ''} ${c.lastName || ''}`.trim() || 'N/A'}</td>
                    <td className="p-3 text-gray-700">{c.email || 'N/A'}</td>
                    <td className="p-3">{c.examCity1 || '—'}</td>
                    <td className="p-3">{c.examCity2 || '—'}</td>
                    <td className="p-3">{c.examCity3 || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 italic mt-3">
            Note: Candidates with no city preferences filled are also shown here.
          </p>
        </section>
      )}

      {/* ── CARD 2: Center Occupancy Report ────────────────────────────────── */}
      {allocationResult !== null && (() => {
        // Build per-center-per-shift rows
        const rows = [];
        let slotEmptyCount = 0, slotFullCount = 0, slotPartialCount = 0;

        for (const center of centers) {
          const swc = center.shiftWiseCount || {};
          const shiftsForCenter = config.shifts.length > 0 ? config.shifts : [];

          for (const shift of shiftsForCenter) {
            const dateKey = shift.date ? new Date(shift.date).toISOString().split('T')[0] : '';
            const slotKey = `${dateKey}|${shift.shiftName}`;
            const allocated = swc[slotKey] ?? 0;
            const remaining = Math.max(0, center.capacity - allocated);
            let status = 'Empty', statusColor = 'bg-gray-100 text-gray-600';

            if (allocated >= center.capacity) {
              status = 'Full';
              statusColor = 'bg-red-100 text-red-700';
              slotFullCount++;
            } else if (allocated > 0) {
              status = 'Partial';
              statusColor = 'bg-yellow-100 text-yellow-700';
              slotPartialCount++;
            } else {
              status = 'Empty';
              slotEmptyCount++;
            }

            rows.push({ center, dateKey, shiftName: shift.shiftName, slotKey, allocated, remaining, status, statusColor });
          }
        }

        // Sort rows: by Date -> then Shift -> then Center Code
        rows.sort((a, b) => {
          if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
          if (a.shiftName !== b.shiftName) return a.shiftName.localeCompare(b.shiftName);
          return a.center.centerCode.localeCompare(b.center.centerCode);
        });
        return (
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="border-b pb-4 mb-4">
              <h2 className="text-xl font-bold text-gray-800">📊 Center Occupancy Report</h2>
              <p className="text-sm text-gray-500 mt-1">
                <span className="inline-block bg-gray-100 text-gray-600 font-semibold px-2 py-0.5 rounded mr-2">{slotEmptyCount} Empty Slots</span>
                <span className="inline-block bg-yellow-100 text-yellow-700 font-semibold px-2 py-0.5 rounded mr-2">{slotPartialCount} Partial Slots</span>
                <span className="inline-block bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded">{slotFullCount} Full Slots</span>
              </p>
            </div>
            {rows.length === 0 ? (
              <p className="text-sm text-gray-500 italic text-center py-4">No centers or shifts configured.</p>
            ) : (
              <div className="max-h-96 overflow-y-auto border rounded text-sm">
                <table className="w-full text-left">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="p-3 font-semibold text-gray-700">Date</th>
                      <th className="p-3 font-semibold text-gray-700">Center Code</th>
                      <th className="p-3 font-semibold text-gray-700">Center Name</th>
                      <th className="p-3 font-semibold text-gray-700">City</th>
                      <th className="p-3 font-semibold text-gray-700">Shift</th>
                      <th className="p-3 font-semibold text-gray-700">Allocated</th>
                      <th className="p-3 font-semibold text-gray-700">Capacity</th>
                      <th className="p-3 font-semibold text-gray-700">Remaining</th>
                      <th className="p-3 font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr key={`${row.center._id}-${row.slotKey}`} className="border-t hover:bg-gray-50">
                        <td className="p-3 text-gray-700 text-xs font-semibold">{row.dateKey ? new Date(row.dateKey + 'T00:00:00').toLocaleDateString('en-IN') : '—'}</td>
                        <td className="p-3 font-mono text-xs">{row.center.centerCode}</td>
                        <td className="p-3">{row.center.centerName}</td>
                        <td className="p-3">{row.center.city}</td>
                        <td className="p-3 font-semibold text-blue-700">{row.shiftName}</td>
                        <td className="p-3 font-bold text-gray-800">{row.allocated}</td>
                        <td className="p-3 text-gray-600">{row.center.capacity}</td>
                        <td className="p-3 text-gray-600">{row.remaining}</td>
                        <td className="p-3">
                          <span className={`text-xs font-bold px-2 py-1 rounded-full ${row.statusColor}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })()}

      {/* Center Admin Credentials Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">🔐 Center Admin Credentials Upload</h2>

        <p className="text-sm text-gray-600 mb-4">
          Upload a CSV file to create or update Center Admin accounts. Each Center Admin will be able to
          view their center's candidate list, download Excel+Photos ZIP, and download the Attendance Sheet.
        </p>

        {/* Login Path Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-5">
          <p className="text-sm font-semibold text-blue-800 mb-1">📌 Center Admin Login URL</p>
          <p className="font-mono text-blue-700 text-sm select-all">
            {window.location.origin}/center-admin
          </p>
          <p className="text-xs text-blue-600 mt-1">Share this URL with center admins along with their credentials.</p>
        </div>

        {/* CSV Format Hint */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-5">
          <p className="text-sm font-semibold text-gray-700 mb-2">📄 Required CSV Format</p>
          <code className="text-xs bg-white border border-gray-300 rounded px-3 py-2 block font-mono text-gray-800">
            username,password,centerCode<br />
            CTR001_ADMIN,Admin@123,CTR001<br />
            CTR002_ADMIN,Admin@456,CTR002
          </code>
          <p className="text-xs text-gray-500 mt-2">
            ⚠️ Columns must be exactly: <strong>username</strong>, <strong>password</strong>, <strong>centerCode</strong>
          </p>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleCenterAdminCsvUpload} className="flex gap-4 items-center bg-gray-50 p-4 rounded border">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Select CSV File</label>
            <input
              id="centerAdminCsvInput"
              type="file"
              accept=".csv"
              onChange={(e) => setCsvAdminFile(e.target.files[0])}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
          <button
            type="submit"
            disabled={!csvAdminFile || adminCsvLoading}
            className="bg-blue-700 text-white px-6 py-2 h-10 rounded text-sm hover:bg-blue-800 font-bold disabled:opacity-50 mt-6 transition-colors"
          >
            {adminCsvLoading ? <Spinner size="sm" /> : 'Upload CSV'}
          </button>
        </form>

      </section>

    </div>
  );
};

// ── EDIT CENTER MODAL ───────────────────────────────────────────────────────
const EditCenterModal = ({ center, formData, onFormChange, onSave, onClose, loading }) => {
  if (!center) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="bg-blue-600 text-white p-4 rounded-t-lg">
          <h3 className="text-lg font-bold">Edit Center: {center.centerCode}</h3>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Center Name</label>
            <input
              type="text"
              value={formData.centerName}
              onChange={(e) => onFormChange('centerName', e.target.value)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => onFormChange('city', e.target.value)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Capacity</label>
            <input
              type="number"
              min="1"
              value={formData.capacity}
              onChange={(e) => onFormChange('capacity', parseInt(e.target.value) || 0)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Address</label>
            <textarea
              value={formData.address}
              onChange={(e) => onFormChange('address', e.target.value)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              rows="2"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Landmark</label>
            <input
              type="text"
              value={formData.landmark}
              onChange={(e) => onFormChange('landmark', e.target.value)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode</label>
              <input
                type="text"
                value={formData.pincode}
                onChange={(e) => onFormChange('pincode', e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">State</label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => onFormChange('state', e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Google Maps URL</label>
            <input
              type="url"
              value={formData.googleUrl}
              onChange={(e) => onFormChange('googleUrl', e.target.value)}
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="https://maps.google.com/..."
            />
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-4 rounded-b-lg flex gap-3 justify-end">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded font-semibold text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <Spinner size="sm" /> : '✓ Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminConfigPanel;


