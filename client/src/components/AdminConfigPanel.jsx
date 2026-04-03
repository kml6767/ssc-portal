import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { 
  getExamConfig, updateExamConfig, getExamCenters, uploadExamCenters, 
  allocateCenters, reallocateCenters, generateBulkAdmitCards, releaseAdmitCards,
  getCenterCandidates, downloadCenterZip, getCityCount,
  setGlobalEditWindow, getUnallocatedCandidates, downloadUnallocatedExcel,
  downloadAttendanceSheet
} from '../api/adminApi';
import Spinner from './Spinner';

const AdminConfigPanel = ({ portalType }) => {
  const [config, setConfig] = useState({ examName: '', examDate: '', shifts: [] });
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form states for new/edit shift (exam only)
  const [newShiftName, setNewShiftName] = useState('Shift 1');
  const [newReportingTime, setNewReportingTime] = useState('');
  const [newExamTime, setNewExamTime] = useState('');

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

  // Allocation result state (exam only)
  // null = no allocation run this session. Set after allocate or page-load check.
  // Shape: { allocatedCount, unallocatedCount, unallocatedCandidates: [] }
  const [allocationResult, setAllocationResult] = useState(null);

  // Global edit window state (internship only)
  const [globalWindowStart, setGlobalWindowStart] = useState('');
  const [globalWindowEnd, setGlobalWindowEnd] = useState('');
  const [globalLocked, setGlobalLocked] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);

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
        setConfig({ ...configRes.data.data, examDate: formattedDate });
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
    if (!newShiftName || !newReportingTime || !newExamTime) {
      return toast.error('Fill all shift details');
    }

    // Check if shift already exists (for editing)
    const existingIndex = config.shifts.findIndex(s => s.shiftName === newShiftName);
    const newShifts = [...config.shifts];

    if (existingIndex !== -1) {
      // Edit existing shift
      newShifts[existingIndex] = { shiftName: newShiftName, reportingTime: newReportingTime, examStartTime: newExamTime };
      toast.success(`${newShiftName} updated! Remember to click Save Exam Config.`);
    } else {
      // Enforce sequential addition (must add Shift 1 before Shift 2)
      if (newShiftName === 'Shift 2' && !newShifts.some(s => s.shiftName === 'Shift 1')) {
        return toast.error('You must add Shift 1 before adding Shift 2');
      }
      if (newShiftName === 'Shift 3' && (!newShifts.some(s => s.shiftName === 'Shift 1') || !newShifts.some(s => s.shiftName === 'Shift 2'))) {
        return toast.error('You must add Shift 1 and Shift 2 before adding Shift 3');
      }
      // Add new shift
      newShifts.push({ shiftName: newShiftName, reportingTime: newReportingTime, examStartTime: newExamTime });
      
      // Auto-increment the dropdown for the next shift if possible
      if (newShiftName === 'Shift 1') setNewShiftName('Shift 2');
      else if (newShiftName === 'Shift 2') setNewShiftName('Shift 3');
    }

    // Sort shifts so they always appear as Shift 1, Shift 2, Shift 3
    newShifts.sort((a, b) => a.shiftName.localeCompare(b.shiftName));
    
    setConfig({ ...config, shifts: newShifts });
    setNewReportingTime(''); 
    setNewExamTime('');
  };

  const editShiftPlaceholder = (shift) => {
    setNewShiftName(shift.shiftName);
    setNewReportingTime(shift.reportingTime);
    setNewExamTime(shift.examStartTime);
  };

  const removeShift = (index) => {
    const shiftToRemove = config.shifts[index];
    const totalShifts = config.shifts.length;

    // Strict sequential deletion validation
    if (totalShifts === 3 && shiftToRemove.shiftName !== 'Shift 3') {
      return toast.error('Please delete Shift 3 first before deleting other shifts.');
    }
    if (totalShifts === 2 && shiftToRemove.shiftName !== 'Shift 2') {
      return toast.error('Please delete Shift 2 first before deleting Shift 1.');
    }

    const newShifts = [...config.shifts];
    newShifts.splice(index, 1);
    setConfig({ ...config, shifts: newShifts });
    
    // Auto-reset dropdown to the highest available next shift
    if (shiftToRemove.shiftName === 'Shift 3') setNewShiftName('Shift 3');
    else if (shiftToRemove.shiftName === 'Shift 2') setNewShiftName('Shift 2');
    else setNewShiftName('Shift 1');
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

  const handleAction = async (actionFn, successMsg) => {
    if(!window.confirm(`Are you sure you want to execute this action?`)) return;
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
    if (!window.confirm('Are you sure? This will RESET ALL existing allocations and roll numbers for every candidate.')) return;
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
      await setGlobalEditWindow({
        editWindowStart: globalWindowStart ? new Date(globalWindowStart).toISOString() : null,
        editWindowEnd:   globalWindowEnd   ? new Date(globalWindowEnd).toISOString()   : null,
        isEditLocked:    globalLocked
      });
      toast.success('Global edit window applied to all internship students!');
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

        {/* Global Edit Window Section */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-2">
            🕐 Global Edit Window — All Internship Students
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Set a global edit window that applies to <strong>all</strong> internship students at once. 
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
                {globalLoading ? <Spinner size="sm" /> : 'Apply to All Students'}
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
      
      {/* City Demand Stats Card */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center justify-between border-b pb-4 mb-4">
          <h2 className="text-xl font-bold text-gray-800">🏙️ City-wise Candidate Demand</h2>
          <button 
            onClick={loadCityStats} 
            disabled={cityStatsLoading}
            className="text-sm bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1 rounded hover:bg-blue-100 font-semibold transition-colors disabled:opacity-50"
          >
            {cityStatsLoading ? <Spinner size="sm"/> : '↻ Refresh'}
          </button>
        </div>
        {cityStatsLoading ? (
          <div className="flex justify-center py-6"><Spinner size="lg" color="navy"/></div>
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
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Exam Name</label>
            <input 
              type="text" 
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              value={config.examName} 
              onChange={e => setConfig({...config, examName: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Exam Date</label>
            <input 
              type="date" 
              className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              value={config.examDate} 
              onChange={e => setConfig({...config, examDate: e.target.value})}
            />
          </div>
        </div>

        <div className="mt-8">
          <h3 className="text-md font-bold text-gray-700 mb-4">Shifts</h3>
          <div className="space-y-3 mb-4">
            {config.shifts.map((shift, i) => (
              <div key={i} className="flex justify-between items-center bg-gray-50 p-3 rounded border hover:bg-gray-100 transition-colors">
                <div className="flex-1 cursor-pointer" onClick={() => editShiftPlaceholder(shift)} title="Click to edit timings">
                  <span className="font-bold text-blue-800">{shift.shiftName}</span>
                  <span className="text-sm text-gray-600 ml-4">Report: {shift.reportingTime} | Start: {shift.examStartTime}</span>
                  <span className="text-xs text-blue-500 ml-4 italic">(Click to edit)</span>
                </div>
                <button onClick={() => removeShift(i)} className="text-red-500 hover:text-red-700 font-bold px-2 py-1 bg-red-50 hover:bg-red-100 rounded" title="Delete Shift">Delete</button>
              </div>
            ))}
            {config.shifts.length === 0 && <p className="text-sm text-gray-500 italic">No shifts added yet.</p>}
          </div>
          
          <div className="flex gap-2 items-end bg-blue-50 p-4 rounded border border-blue-100">
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-600 mb-1">Shift Name</label>
              <select 
                value={newShiftName} 
                onChange={e=>setNewShiftName(e.target.value)} 
                className="w-full border p-2 text-sm rounded bg-white outline-none cursor-pointer"
              >
                <option value="Shift 1">Shift 1</option>
                <option value="Shift 2">Shift 2</option>
                <option value="Shift 3">Shift 3</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-600 mb-1">Reporting Time</label>
              <input type="time" value={newReportingTime} onChange={e=>setNewReportingTime(e.target.value)} className="w-full border p-2 text-sm rounded" />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-600 mb-1">Exam Start</label>
              <input type="time" value={newExamTime} onChange={e=>setNewExamTime(e.target.value)} className="w-full border p-2 text-sm rounded" />
            </div>
            <button onClick={addShift} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 font-bold transition-colors">
              {config.shifts.some(s => s.shiftName === newShiftName) ? 'Update' : 'Add'}
            </button>
          </div>
        </div>
        
        <div className="mt-6 flex justify-end">
          <button onClick={saveConfig} className="bg-green-600 text-white px-6 py-2 rounded font-bold hover:bg-green-700 shadow-sm transition-colors">
            {loading ? <Spinner size="sm" /> : 'Save Exam Config'}
          </button>
        </div>
      </section>

      {/* Centers Upload Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">🏢 Exam Centers Management</h2>
        
        <form onSubmit={handleCsvUpload} className="flex gap-4 items-center mb-6 bg-gray-50 p-4 rounded border">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Centers CSV</label>
            <input 
              type="file" 
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files[0])}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
            <p className="text-xs text-gray-500 mt-1">Columns needed: centerName, centerCode, city, address, capacity</p>
          </div>
          <button type="submit" disabled={!csvFile || loading} className="bg-gray-800 text-white px-6 py-2 h-10 rounded text-sm hover:bg-black font-bold disabled:opacity-50 mt-6">
            Upload CSV
          </button>
        </form>

        <div className="max-h-60 overflow-y-auto border rounded text-sm">
          <table className="w-full text-left">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="p-3 font-semibold text-gray-700">Code</th>
                <th className="p-3 font-semibold text-gray-700">Center Name</th>
                <th className="p-3 font-semibold text-gray-700">City</th>
                <th className="p-3 font-semibold text-gray-700">Capacity</th>
                <th className="p-3 font-semibold text-gray-700">Allocated</th>
              </tr>
            </thead>
            <tbody>
              {centers.length === 0 ? (
                <tr><td colSpan="5" className="p-4 text-center text-gray-500">No centers found.</td></tr>
              ) : (
                centers.map(c => (
                  <tr key={c._id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-mono text-xs">{c.centerCode}</td>
                    <td className="p-3">{c.centerName}</td>
                    <td className="p-3">{c.city}</td>
                    <td className="p-3">{c.capacity}</td>
                    <td className="p-3 font-bold text-blue-600">{c.allocatedCount || 0}</td>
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
        let fullyEmpty = 0, fullyFull = 0, partial = 0;
        for (const center of centers) {
          const swc = center.shiftWiseCount || {};
          const shiftsForCenter = config.shifts.length > 0 ? config.shifts : [];
          const allEmpty = shiftsForCenter.every(s => (swc[s.shiftName] ?? 0) === 0);
          const allFull  = shiftsForCenter.every(s => (swc[s.shiftName] ?? 0) >= center.capacity);
          if (allEmpty) fullyEmpty++;
          else if (allFull) fullyFull++;
          else partial++;
          for (const shift of shiftsForCenter) {
            const allocated = swc[shift.shiftName] ?? 0;
            const remaining = Math.max(0, center.capacity - allocated);
            let status = 'Empty', statusColor = 'bg-gray-100 text-gray-600';
            if (allocated >= center.capacity) { status = 'Full'; statusColor = 'bg-red-100 text-red-700'; }
            else if (allocated > 0) { status = 'Partial'; statusColor = 'bg-yellow-100 text-yellow-700'; }
            rows.push({ center, shiftName: shift.shiftName, allocated, remaining, status, statusColor });
          }
        }
        return (
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="border-b pb-4 mb-4">
              <h2 className="text-xl font-bold text-gray-800">📊 Center Occupancy Report</h2>
              <p className="text-sm text-gray-500 mt-1">
                <span className="inline-block bg-gray-100 text-gray-600 font-semibold px-2 py-0.5 rounded mr-2">{fullyEmpty} Empty</span>
                <span className="inline-block bg-yellow-100 text-yellow-700 font-semibold px-2 py-0.5 rounded mr-2">{partial} Partial</span>
                <span className="inline-block bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded">{fullyFull} Full</span>
              </p>
            </div>
            {rows.length === 0 ? (
              <p className="text-sm text-gray-500 italic text-center py-4">No centers or shifts configured.</p>
            ) : (
              <div className="max-h-96 overflow-y-auto border rounded text-sm">
                <table className="w-full text-left">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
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
                      <tr key={`${row.center._id}-${row.shiftName}`} className="border-t hover:bg-gray-50">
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

      {/* Center-wise Candidate Output Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">📍 Center-wise Candidate List (Excel + Photos ZIP)</h2>
        
        <form onSubmit={handleLookupCandidates} className="flex gap-4 items-end mb-6 bg-gray-50 p-4 rounded border">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Center Code</label>
            <input 
              type="text" 
              placeholder="e.g. CTR001"
              value={lookupCenterCode}
              onChange={e => setLookupCenterCode(e.target.value.toUpperCase())}
              className="w-full border p-2 text-sm rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Shift</label>
            <select 
              value={lookupShift}
              onChange={e => setLookupShift(e.target.value)}
              className="w-full border p-2 text-sm rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">-- Select Shift --</option>
              {config.shifts.map((s, i) => (
                <option key={i} value={s.shiftName}>{s.shiftName}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={lookupLoading} className="bg-blue-600 text-white px-6 py-2 h-10 rounded text-sm hover:bg-blue-700 font-bold disabled:opacity-50">
            {lookupLoading ? <Spinner size="sm"/> : 'View / 👁️'}
          </button>
        </form>

        {lookupSearched && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-700">Candidates Found: {lookupCandidates.length}</h3>
              {lookupCandidates.length > 0 && (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleDownloadZip}
                    disabled={lookupLoading}
                    className="bg-gray-800 hover:bg-black text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
                  >
                    ↓ Download ZIP (Excel + Photos)
                  </button>
                  <button
                    onClick={handleDownloadAttendanceSheet}
                    disabled={lookupLoading}
                    className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
                  >
                    📋 Download Attendance Sheet
                  </button>
                </div>
              )}
            </div>
            
            <div className="max-h-80 overflow-y-auto border rounded text-sm">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="p-3 font-semibold text-gray-700">S.No.</th>
                    <th className="p-3 font-semibold text-gray-700">Hall Ticket No.</th>
                    <th className="p-3 font-semibold text-gray-700">Reg. No.</th>
                    <th className="p-3 font-semibold text-gray-700">Student Name</th>
                    <th className="p-3 font-semibold text-gray-700">Date of Birth</th>
                    <th className="p-3 font-semibold text-gray-700">Email</th>
                    <th className="p-3 font-semibold text-gray-700">Gender</th>
                  </tr>
                </thead>
                <tbody>
                  {lookupCandidates.length === 0 ? (
                    <tr><td colSpan="7" className="p-4 text-center text-gray-500">No candidates found for this Shift &amp; Center.</td></tr>
                  ) : (
                    lookupCandidates.map((c, idx) => (
                      <tr key={c._id} className="border-t hover:bg-gray-50">
                        <td className="p-3 text-gray-500">{idx + 1}</td>
                        <td className="p-3 font-mono font-bold text-blue-700">{c.rollNumber || 'N/A'}</td>
                        <td className="p-3 font-mono text-gray-600">{c.regNo || 'N/A'}</td>
                        <td className="p-3">{c.name}</td>
                        <td className="p-3">{c.dob || 'N/A'}</td>
                        <td className="p-3">{c.email}</td>
                        <td className="p-3">{c.gender || 'N/A'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

    </div>
  );
};

export default AdminConfigPanel;
