import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { 
  getCenterCandidates, downloadCenterZip, downloadAttendanceSheet, getExamCenters, getExamConfig 
} from '../api/centerAdminApi';
import Spinner from '../components/Spinner';

const CenterAdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // centerCode comes from JWT (auto-filled, read-only)
  const centerCode = user?.centerCode || '';

  const [lookupShift, setLookupShift] = useState('');
  const [lookupCandidates, setLookupCandidates] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);
  const [shifts, setShifts] = useState([]);
  const [centerInfo, setCenterInfo] = useState(null);
  const [centersLoading, setCentersLoading] = useState(true);

  // Load shifts and center info on mount
  useEffect(() => {
    const loadShifts = async () => {
      try {
        setCentersLoading(true);
        // Fetch config to get shifts
        const configRes = await getExamConfig('exam');
        setShifts(configRes.data.data?.shifts || []);

        // Find center info
        const centersRes = await getExamCenters('exam');
        const centers = centersRes.data.data || [];
        const found = centers.find(c => c.centerCode === centerCode);
        setCenterInfo(found || null);
      } catch (err) {
        toast.error('Failed to load configuration');
      } finally {
        setCentersLoading(false);
      }
    };
    if (centerCode) loadShifts();
  }, [centerCode]);

  const handleLookupCandidates = async (e) => {
    e.preventDefault();
    if (!lookupShift) return toast.error('Please select a shift');

    try {
      setLookupLoading(true);
      const res = await getCenterCandidates('exam', centerCode, lookupShift);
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
    if (!lookupShift || lookupCandidates.length === 0) return;
    try {
      setLookupLoading(true);
      const toastId = toast.loading('Generating ZIP file... This may take a moment.');

      const response = await downloadCenterZip('exam', centerCode, lookupShift);

      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      const getInitials = (n) => n ? n.trim().split(/\s+/).map(w => w[0]?.toUpperCase() || '').join('') : '';
      const centerInitials = getInitials(centerInfo?.centerName);
      const shiftMatch = lookupShift.match(/(\d+)/);
      const shiftCode = shiftMatch ? `S${shiftMatch[1]}` : 'S1';
      const fileName = `${centerCode}${shiftCode}${centerInitials}.zip`;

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
    if (!lookupShift || lookupCandidates.length === 0) return;
    try {
      setLookupLoading(true);
      const toastId = toast.loading('Generating Attendance Sheet PDF...');
      const response = await downloadAttendanceSheet('exam', centerCode, lookupShift);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const shiftMatch = lookupShift.match(/(\d+)/);
      const shiftCode = shiftMatch ? `S${shiftMatch[1]}` : 'S1';
      link.setAttribute('download', `AttendanceSheet_${centerCode}_${shiftCode}.pdf`);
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

  const handleLogout = () => {
    logout();
    navigate('/center-admin');
  };

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Top Nav */}
      <nav className="bg-gray-800 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-xl">🏫</span>
          <div>
            <h1 className="font-bold text-lg leading-none">Center Admin Dashboard</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Welcome, <span className="text-blue-300 font-semibold">{user?.username}</span>
              {centerInfo && (
                <span className="ml-2 text-gray-300">| {centerInfo.centerName}</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-gray-400">Center Code</p>
            <p className="font-mono font-bold text-blue-300 text-sm">{centerCode}</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white text-sm px-4 py-2 rounded-lg font-semibold transition-colors"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

        {/* Center Info Card */}
        {centersLoading ? (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 flex justify-center">
            <Spinner size="lg" color="navy" />
          </div>
        ) : centerInfo ? (
          <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4">📍 Your Exam Center</h2>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-500 font-medium">Center Code</p>
                <p className="font-mono font-bold text-blue-700 mt-1">{centerInfo.centerCode}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Center Name</p>
                <p className="font-semibold text-gray-800 mt-1">{centerInfo.centerName}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">City</p>
                <p className="font-semibold text-gray-800 mt-1">{centerInfo.city}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Total Capacity</p>
                <p className="font-bold text-gray-800 mt-1">{centerInfo.capacity}</p>
              </div>
              {centerInfo.address && (
                <div className="sm:col-span-2 md:col-span-4">
                  <p className="text-gray-500 font-medium">Address</p>
                  <p className="font-semibold text-gray-800 mt-1">{centerInfo.address}</p>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 shadow-sm">
            <p className="text-yellow-800 font-semibold">⚠️ Center information not found for code: <span className="font-mono">{centerCode}</span></p>
            <p className="text-yellow-600 text-sm mt-1">Please contact the Administrator.</p>
          </section>
        )}

        {/* Candidate Lookup Card */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 border-b pb-4 mb-4">
            📋 Center-wise Candidate List (Excel + Photos ZIP)
          </h2>

          {/* Lookup Form */}
          <form onSubmit={handleLookupCandidates} className="flex gap-4 items-end mb-6 bg-gray-50 p-4 rounded border">

            {/* Center Code — read-only */}
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Center Code</label>
              <input
                type="text"
                value={centerCode}
                readOnly
                className="w-full border p-2 text-sm rounded bg-gray-100 text-gray-500 font-mono cursor-not-allowed outline-none"
              />
            </div>

            {/* Shift selector */}
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Shift</label>
              {centersLoading ? (
                <div className="w-full border p-2 text-sm rounded bg-gray-100 text-gray-400">Loading shifts...</div>
              ) : (
                <select
                  value={lookupShift}
                  onChange={e => setLookupShift(e.target.value)}
                  className="w-full border p-2 text-sm rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                >
                  <option value="">-- Select Shift --</option>
                  {shifts.map((s, i) => (
                    <option key={i} value={s.shiftName}>{s.shiftName}</option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={lookupLoading || centersLoading}
              className="bg-blue-600 text-white px-6 py-2 h-10 rounded text-sm hover:bg-blue-700 font-bold disabled:opacity-50 transition-colors"
            >
              {lookupLoading ? <Spinner size="sm" /> : 'View / 👁️'}
            </button>
          </form>

          {/* Results */}
          {lookupSearched && (
            <div className="mt-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-700">
                  Candidates Found: <span className="text-blue-700">{lookupCandidates.length}</span>
                </h3>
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

              <div className="max-h-96 overflow-y-auto border rounded text-sm">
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
                      <tr>
                        <td colSpan="7" className="p-4 text-center text-gray-500">
                          No candidates found for this Shift &amp; Center.
                        </td>
                      </tr>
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
    </div>
  );
};

export default CenterAdminDashboard;
