import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import {
  getAdminStats,
  getInternshipApplicants,
  getExamApplicants,
  updateInternshipStatus,
  updateExamStatus,
  deleteInternshipApplicant,
  deleteExamApplicant,
  getInternshipDetails,
  getExamDetails,
  setEditWindow,
  bulkUpdateStatus
} from '../api/adminApi';
import Spinner from '../components/Spinner';
import AdminConfigPanel from '../components/AdminConfigPanel';
import DummyDataUpload from '../components/DummyDataUpload';

const API_BASE_URL = 'http://127.0.0.1:5005';

const AdminDashboard = () => {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState('internship'); // 'internship' | 'exam' | 'setup_exam' | 'setup_internship'

  // Sidebar dropdown states
  const [isInternshipOpen, setIsInternshipOpen] = useState(true);
  const [isExamOpen, setIsExamOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination / Search state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Detail Modal State
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Bulk operation tracking
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectAllPages, setSelectAllPages] = useState(false); // Gmail-style select all across DB
  const [selectTopN, setSelectTopN] = useState('');            // "Select top N" input value
  const [bulkTargetStatus, setBulkTargetStatus] = useState(''); // status chosen from dropdown

  const loadData = async () => {
    try {
      setLoading(true);
      const statsRes = await getAdminStats();
      setStats(statsRes.data.data);

      const params = { page: 1, limit: 10000, search, status: statusFilter };
      let listRes;

      if (activeTab === 'internship') {
        listRes = await getInternshipApplicants(params);
      } else {
        listRes = await getExamApplicants(params);
      }

      setApplicants(listRes.data.data);
      setTotalPages(listRes.data.totalPages);
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-expand sidebar sections based on activeTab
    if (activeTab === 'internship' || activeTab === 'setup_internship') setIsInternshipOpen(true);
    if (activeTab === 'exam' || activeTab === 'setup_exam') setIsExamOpen(true);

    if (activeTab.startsWith('setup')) return;
    setSelectedIds([]); // reset selection when context changes
    setSelectAllPages(false);
    setSelectTopN('');
    setBulkTargetStatus('');
    loadData();
  }, [activeTab, page, statusFilter]); // re-fetch when tab, page, or filter changes

  // Trigger search on form submit
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1); // reset to page 1
    loadData();
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      if (activeTab === 'internship') {
        await updateInternshipStatus(id, newStatus);
      } else {
        await updateExamStatus(id, newStatus);
      }
      toast.success(`Status updated to ${newStatus}`);
      loadData(); // refresh list and stats
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this applicant? This will also delete all associated files.')) return;

    try {
      if (activeTab === 'internship') {
        await deleteInternshipApplicant(id);
      } else {
        await deleteExamApplicant(id);
      }
      toast.success('Applicant deleted successfully');
      // If deleted applicant was selected, remove them from memory
      setSelectedIds(prev => prev.filter(selId => selId !== id));
      loadData();
    } catch (err) {
      toast.error('Failed to delete applicant');
    }
  };

  const handleBulkDelete = async () => {
    if (!selectAllPages && selectedIds.length === 0) return toast.error('No candidates selected.');
    
    const displayCount = selectAllPages ? 'ALL matching candidates' : `${selectedIds.length} candidates`;
    if (!window.confirm(`Delete ${displayCount}? This will also delete all associated files. This cannot be undone.`)) return;

    try {
      setLoading(true);
      
      // Delete each selected candidate
      if (selectAllPages) {
        // For "select all", we need to delete all visible applicants
        await Promise.all(applicants.map(app => 
          activeTab === 'internship' 
            ? deleteInternshipApplicant(app._id)
            : deleteExamApplicant(app._id)
        ));
      } else {
        // Delete individual selected candidates
        await Promise.all(selectedIds.map(id => 
          activeTab === 'internship' 
            ? deleteInternshipApplicant(id)
            : deleteExamApplicant(id)
        ));
      }
      
      toast.success(`✅ Deleted ${selectAllPages ? applicants.length : selectedIds.length} candidate(s)`);
      setSelectedIds([]);
      setSelectAllPages(false);
      loadData();
    } catch (err) {
      toast.error('Bulk delete failed. Please try again.');
      loadData();
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAction = async (overrideStatus = null) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : bulkTargetStatus;
    const type = activeTab === 'internship' ? 'internship' : 'exam';
    if (!targetStatus) return toast.error('Please select a target status first.');
    if (!selectAllPages && selectedIds.length === 0) return toast.error('No candidates selected.');

    const displayCount = selectAllPages ? 'ALL matching candidates' : `${selectedIds.length} candidates`;
    if (!window.confirm(`Change status of ${displayCount} to "${targetStatus}"?`)) return;

    try {
      setLoading(true);
      const payload = selectAllPages
        ? { status: targetStatus, selectAll: true, statusFilter }
        : { status: targetStatus, ids: selectedIds };

      const res = await bulkUpdateStatus(type, payload);
      const { updatedCount, skippedCount } = res.data;
      toast.success(`✅ ${updatedCount} updated${skippedCount ? ` · ⚠️ ${skippedCount} already in that status` : ''}`);

      setSelectedIds([]);
      setSelectAllPages(false);
      setBulkTargetStatus('');

      loadData();
    } catch (err) {
      toast.error('Bulk update failed. Please try again.');
      loadData(); // To sync updated vs failed
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTopN = () => {
    const n = parseInt(selectTopN);
    if (!n || n <= 0) return toast.error('Enter a valid number');
    const topN = applicants.slice(0, n).map(a => a._id);
    setSelectedIds(topN);
    setSelectAllPages(false);
    toast.success(`Selected top ${topN.length} candidates`);
  };

  const handleViewDetails = async (id) => {
    try {
      setLoading(true);
      let res;
      if (activeTab === 'internship') {
        res = await getInternshipDetails(id);
      } else {
        res = await getExamDetails(id);
      }
      setSelectedApplicant(res.data.data);
      setShowModal(true);
    } catch (err) {
      toast.error('Failed to load details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEditWindow = async (e) => {
    e.preventDefault();
    if (!selectedApplicant) return;
    try {
      setLoading(true);
      const start = e.target.start.value;
      const end = e.target.end.value;
      const locked = e.target.locked.checked;
      const type = activeTab === 'internship' ? 'internship' : 'exam';

      const res = await setEditWindow(type, selectedApplicant._id, {
        editWindowStart: start ? new Date(start).toISOString() : null,
        editWindowEnd: end ? new Date(end).toISOString() : null,
        isEditLocked: locked
      });
      toast.success('Edit window updated!');
      setSelectedApplicant(res.data.data); // Update modal data
    } catch (err) {
      toast.error('Failed to update edit window');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    let headers = ['Candidate Name', 'Mobile', 'Email'];
    if (activeTab === 'internship') headers.push('Technology');
    headers.push('Date', 'Status');

    const rows = applicants.map(app => {
      let row = [
        `"${app.firstName} ${app.lastName}"`,
        `"${app.mobile || ''}"`,
        `"${app.email || ''}"`
      ];
      if (activeTab === 'internship') {
        row.push(`"${app.technology || ''}"`);
      }
      row.push(`"${new Date(app.createdAt).toLocaleDateString()}"`);
      row.push(`"${app.status}"`);
      return row.join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(',') + '\n'
      + rows.join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${activeTab}_applications.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const StatCard = ({ title, value, color }) => (
    <div className={`bg-white p-6 rounded-xl shadow-sm border-l-4 ${color}`}>
      <p className="text-gray-500 text-sm font-semibold uppercase">{title}</p>
      <h3 className="text-3xl font-bold text-gray-800 mt-2">{value ?? <Spinner size="sm" color="navy" />}</h3>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-xl font-bold text-starparth-gold">STARPARTH ADMIN</h2>
          <p className="text-xs text-gray-400 mt-1">Master Control Panel</p>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto">

          {/* ── INTERNSHIP SECTION ─────────────────────────────────────────── */}
          <div className="flex flex-col">
            <button
              onClick={() => {
                setIsInternshipOpen(!isInternshipOpen);
                if (!isInternshipOpen) { setActiveTab('internship'); setPage(1); }
              }}
              className={`text-left px-4 py-3 rounded-lg transition-all font-medium flex justify-between items-center ${activeTab === 'internship' ? 'bg-blue-600 shadow-md' : 'hover:bg-gray-800'}`}
            >
              <div className="flex items-center gap-2">
                <span>📋 Internship Apps</span>
              </div>
              <span className="text-xs opacity-50 font-mono">
                {isInternshipOpen ? 'v' : '>'}
              </span>
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isInternshipOpen ? 'max-h-40 mt-1' : 'max-h-0'}`}>
              <div className="ml-4 pl-4 border-l border-gray-700 flex flex-col gap-1 py-1">
                <button
                  onClick={() => { setActiveTab('internship'); setPage(1); }}
                  className={`text-left px-4 py-2 rounded-md text-sm transition-colors ${activeTab === 'internship' ? 'text-white font-bold bg-gray-800' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                  View All Apps
                </button>
                <button
                  onClick={() => setActiveTab('setup_internship')}
                  className={`text-left px-4 py-2 rounded-md transition-colors font-medium text-sm ${activeTab === 'setup_internship' ? 'bg-gray-800 text-purple-400 font-bold' : 'text-purple-200/60 hover:text-purple-200 hover:bg-gray-800'}`}
                >
                  ⚙️ Setup Internship
                </button>
              </div>
            </div>
          </div>

          {/* ── EXAM SECTION ───────────────────────────────────────────────── */}
          <div className="flex flex-col mt-2">
            <button
              onClick={() => {
                setIsExamOpen(!isExamOpen);
                if (!isExamOpen) { setActiveTab('exam'); setPage(1); }
              }}
              className={`text-left px-4 py-3 rounded-lg transition-all font-medium flex justify-between items-center ${activeTab === 'exam' ? 'bg-blue-600 shadow-md' : 'hover:bg-gray-800'}`}
            >
              <div className="flex items-center gap-2">
                <span>📝 Exam Apps (OTR)</span>
              </div>
              <span className="text-xs opacity-50 font-mono">
                {isExamOpen ? 'v' : '>'}
              </span>
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExamOpen ? 'max-h-40 mt-1' : 'max-h-0'}`}>
              <div className="ml-4 pl-4 border-l border-gray-700 flex flex-col gap-1 py-1">
                <button
                  onClick={() => { setActiveTab('exam'); setPage(1); }}
                  className={`text-left px-4 py-2 rounded-md text-sm transition-colors ${activeTab === 'exam' ? 'text-white font-bold bg-gray-800' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                  View All Apps
                </button>
                <button
                  onClick={() => setActiveTab('setup_exam')}
                  className={`text-left px-4 py-2 rounded-md transition-colors font-medium text-sm ${activeTab === 'setup_exam' ? 'bg-gray-800 text-purple-400 font-bold' : 'text-purple-200/60 hover:text-purple-200 hover:bg-gray-800'}`}
                >
                  ⚙️ Setup Exam
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 my-4"></div>

          <button
            onClick={() => setActiveTab('dummy_upload')}
            className={`text-left px-4 py-3 rounded-lg transition-colors font-medium text-sm ${activeTab === 'dummy_upload' ? 'bg-orange-800 text-orange-200' : 'text-orange-200/70 hover:bg-gray-800 hover:text-orange-200'}`}
          >
            ⚠️ Upload Dummy Data (Test)
          </button>
        </nav>
        <div className="p-4 border-t border-gray-800">
          <button onClick={logout} className="w-full py-2 bg-red-600 hover:bg-red-700 rounded font-bold transition-colors">
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Topbar (Mobile Nav + Search) */}
        <header className="bg-white shadow-sm px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              placeholder="Search Reg ID, Email, Name"
              className="border p-2 rounded w-64 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded text-sm hover:bg-black">Search</button>
          </form>
        </header>

        {/* Scrollable Content */}
        <div className="p-8 overflow-y-auto flex-1">

          {activeTab === 'dummy_upload' ? (
            <DummyDataUpload />
          ) : activeTab.startsWith('setup_') ? (
            <AdminConfigPanel portalType={activeTab.split('_')[1]} />
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {activeTab === 'internship' ? (
                  <>
                    <StatCard title="Total Interns" value={stats?.totalInternship} color="border-purple-500" />
                    <StatCard title="Approved Interns" value={stats?.approvedInternship} color="border-blue-500" />
                    <StatCard title="Pending Review" value={stats?.pendingInternship} color="border-yellow-500" />
                    <StatCard title="Today's Apps" value={stats?.todayInternship} color="border-green-500" />
                  </>
                ) : (
                  <>
                    <StatCard title="Total Candidates" value={stats?.totalExam} color="border-blue-500" />
                    <StatCard title="Approved / Paid" value={stats?.approvedExam} color="border-purple-500" />
                    <StatCard title="Pending Review" value={stats?.pendingExam} color="border-yellow-500" />
                    <StatCard title="Today's Regs" value={stats?.todayExam} color="border-green-500" />
                  </>
                )}
              </div>

              {/* Table Area */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50 flex-wrap gap-4">
                  <h2 className="text-lg font-bold text-gray-800">
                    {activeTab === 'internship' ? 'Internship Applications' : 'Examination Applications'}
                  </h2>
                  <div className="flex items-center gap-3">
                    {(selectedIds.length > 0 || selectAllPages) && (
                      <div className="flex items-center gap-2 mr-2 border-r border-gray-300 pr-4">
                        <span className="text-sm text-gray-600 font-medium whitespace-nowrap hidden lg:inline-block">
                          {selectAllPages ? 'ALL matching' : selectedIds.length} selected
                        </span>

                        <button
                          onClick={() => handleBulkAction(activeTab === 'internship' ? 'approved' : 'fee-paid')}
                          className="bg-green-100 hover:bg-green-200 text-green-800 px-3 py-1.5 rounded text-sm font-bold shadow-sm transition-colors flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Approve ✓</span>
                        </button>
                        <button
                          onClick={() => handleBulkAction('rejected')}
                          className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1.5 rounded text-sm font-bold shadow-sm transition-colors flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Reject ✗</span>
                        </button>

                        <button
                          onClick={handleBulkDelete}
                          className="bg-gray-100 hover:bg-red-600 hover:text-white text-gray-800 px-3 py-1.5 rounded text-sm font-bold shadow-sm transition-colors flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>🗑️ Delete</span>
                        </button>

                        <div className="w-px h-6 bg-gray-300 mx-1"></div>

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
                              <option value="rejected">Rejected</option>
                            </>
                          )}
                        </select>

                        <button
                          onClick={() => handleBulkAction()}
                          disabled={!bulkTargetStatus}
                          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-bold transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2 mr-2 border-r border-gray-300 pr-4">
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

                    <button
                      onClick={exportToCSV}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm font-bold shadow-sm transition-colors whitespace-nowrap"
                    >
                      Export CSV
                    </button>
                    <select
                      className="border border-gray-300 rounded px-3 py-2 text-sm max-w-[150px]"
                      value={statusFilter}
                      onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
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
                  </div>
                </div>

                <div className="overflow-x-auto">
                  {applicants.length > 0 && selectedIds.length === applicants.length && !selectAllPages && (
                    <div className="bg-blue-50 border-b border-blue-200 text-blue-800 text-sm px-4 py-2 text-center">
                      All {selectedIds.length} candidates on this page are selected.{' '}
                      <button
                        className="font-bold underline hover:text-blue-900"
                        onClick={() => setSelectAllPages(true)}
                      >
                        Select all candidates matching current filter
                      </button>
                    </div>
                  )}
                  {selectAllPages && (
                    <div className="bg-yellow-50 border-b border-yellow-300 text-yellow-800 text-sm px-4 py-2 text-center font-semibold">
                      ⚠️ ALL candidates matching current filter are selected.{' '}
                      <button
                        className="underline hover:text-yellow-900"
                        onClick={() => { setSelectAllPages(false); setSelectedIds([]); }}
                      >
                        Clear selection
                      </button>
                    </div>
                  )}
                  {loading ? (
                    <div className="p-12 flex justify-center"><Spinner size="lg" color="navy" /></div>
                  ) : applicants.length === 0 ? (
                    <div className="p-12 text-center text-gray-500">No applicants found matching your criteria.</div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[1300px]">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500 font-semibold tracking-wider">
                          <th className="p-4 w-10">
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                              checked={applicants.length > 0 && selectedIds.length === applicants.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedIds(applicants.map(app => app._id));
                                } else {
                                  setSelectedIds([]);
                                  setSelectAllPages(false);
                                }
                              }}
                            />
                          </th>
                          {activeTab !== 'internship' && <th className="p-4 whitespace-nowrap">Reg ID</th>}
                          <th className="p-4 whitespace-nowrap">Candidate Name</th>
                          <th className="p-4 whitespace-nowrap">Mobile</th>
                          <th className="p-4 whitespace-nowrap">Email</th>
                          {activeTab === 'internship' && <th className="p-4 whitespace-nowrap">Technology</th>}
                          {activeTab !== 'internship' && (
                            <>
                              <th className="p-4 whitespace-nowrap">Pref City 1</th>
                              <th className="p-4 whitespace-nowrap">Pref City 2</th>
                              <th className="p-4 whitespace-nowrap">Pref City 3</th>
                            </>
                          )}
                          <th className="p-4 whitespace-nowrap">Date</th>
                          {/* Sticky Columns headers */}
                          <th className="p-4 sticky right-[140px] bg-gray-50 z-20 w-[120px] border-l border-gray-200 drop-shadow-[-4px_0_4px_rgba(0,0,0,0.02)]">Status</th>
                          <th className="p-4 text-center sticky right-0 bg-gray-50 z-20 w-[140px] drop-shadow-[-4px_0_4px_rgba(0,0,0,0.02)]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {applicants.map(app => (
                          <tr key={app._id} className="border-b border-gray-100 group transition-colors hover:bg-blue-50">
                            <td className="p-4">
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                                checked={selectedIds.includes(app._id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedIds([...selectedIds, app._id]);
                                  else setSelectedIds(selectedIds.filter(id => id !== app._id));
                                }}
                              />
                            </td>
                            {activeTab !== 'internship' && (
                              <td className="p-4 font-mono font-bold text-blue-800">
                                {app.registrationId}
                              </td>
                            )}
                            <td className="p-4 font-medium">{app.firstName} {app.lastName}</td>
                            <td className="p-4 text-gray-800">{app.mobile}</td>
                            <td className="p-4 text-gray-500">{app.email}</td>
                            {activeTab === 'internship' && (
                              <td className="p-4 text-gray-700 text-sm whitespace-nowrap">{app.technology || '—'}</td>
                            )}
                            {activeTab !== 'internship' && (
                              <>
                                <td className="p-4 text-gray-700 whitespace-nowrap">{app.examCity1 || '—'}</td>
                                <td className="p-4 text-gray-700 whitespace-nowrap">{app.examCity2 || '—'}</td>
                                <td className="p-4 text-gray-700 whitespace-nowrap">{app.examCity3 || '—'}</td>
                              </>
                            )}
                            <td className="p-4 text-gray-600 whitespace-nowrap">{new Date(app.createdAt).toLocaleDateString()}</td>

                            {/* Sticky Cells - ensure background hides scrolled content */}
                            <td className="p-4 sticky right-[140px] bg-white group-hover:bg-blue-50 z-10 border-l border-gray-100 transition-colors w-[120px] drop-shadow-[-4px_0_4px_rgba(0,0,0,0.02)]">
                              <span className={`px-2 py-1 text-[10px] sm:text-xs font-bold uppercase rounded block text-center ${app.status === 'approved' || app.status === 'fee-paid' ? 'bg-green-100 text-green-800' :
                                  app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                    'bg-yellow-100 text-yellow-800'
                                }`}>
                                {app.status}
                              </span>
                            </td>
                            <td className="p-4 text-center sticky right-0 bg-white group-hover:bg-blue-50 z-10 transition-colors w-[140px] drop-shadow-[-4px_0_4px_rgba(0,0,0,0.02)]">
                              <div className="flex justify-center gap-2">
                                <button
                                  onClick={() => handleViewDetails(app._id)}
                                  className="bg-blue-100 text-blue-700 hover:bg-blue-200 p-2 rounded transition-colors"
                                  title="View Details"
                                >
                                  👁️
                                </button>

                                {(app.status === 'pending' || app.status === 'fee-pending') && (
                                  <>
                                    <button
                                      onClick={() => handleStatusChange(app._id, activeTab === 'internship' ? 'approved' : 'fee-paid')}
                                      className="bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1 rounded text-xs font-bold transition-colors"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => handleStatusChange(app._id, 'rejected')}
                                      className="bg-red-100 text-red-700 hover:bg-red-200 px-3 py-1 rounded text-xs font-bold transition-colors"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}

                                <button
                                  onClick={() => handleDelete(app._id)}
                                  className="bg-gray-100 text-gray-700 hover:bg-red-100 hover:text-red-700 p-2 rounded transition-colors"
                                  title="Delete Item"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>



              </div>
            </>
          )}

        </div>
      </main>

      {/* Detail Modal */}
      {showModal && selectedApplicant && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
              <div>
                <h3 className="text-xl font-bold text-gray-800">Application Details</h3>
                <p className="text-sm text-gray-500 font-mono">
                  {activeTab === 'internship' ? (selectedApplicant.email || selectedApplicant.mobile) : selectedApplicant.registrationId}
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </div>

            <div className="overflow-y-auto p-8 flex-1 bg-gray-50/30">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Personal Info */}
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h4 className="text-blue-700 font-bold border-b pb-2 mb-4 uppercase text-xs tracking-wider">Personal Information</h4>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <span className="text-gray-500">Full Name:</span>
                    <span className="font-semibold text-gray-800">{selectedApplicant.firstName} {selectedApplicant.lastName}</span>

                    <span className="text-gray-500">Father's Name:</span>
                    <span className="font-semibold text-gray-800">{selectedApplicant.fatherName}</span>

                    {selectedApplicant.motherName && (
                      <>
                        <span className="text-gray-500">Mother's Name:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.motherName}</span>
                      </>
                    )}

                    <span className="text-gray-500">DOB:</span>
                    <span className="font-semibold text-gray-800">{new Date(selectedApplicant.dob).toLocaleDateString()}</span>

                    <span className="text-gray-500">Category:</span>
                    <span className="font-semibold text-gray-800">{selectedApplicant.category}</span>

                    <span className="text-gray-500">Mobile:</span>
                    <span className="font-semibold text-gray-800">{selectedApplicant.mobile}</span>

                    <span className="text-gray-500">Email:</span>
                    <span className="font-semibold text-gray-800 truncate">{selectedApplicant.email}</span>
                  </div>
                </section>

                {/* Qualification & Preferences (Internship) OR Identification & Education (Exam) */}
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  {activeTab === 'internship' ? (
                    <>
                      <h4 className="text-blue-700 font-bold border-b pb-2 mb-4 uppercase text-xs tracking-wider">Qualification & Preferences</h4>
                      <div className="grid grid-cols-2 gap-y-3 text-sm">
                        <span className="text-gray-500">Branch:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.branch || '—'}</span>
                        <span className="text-gray-500">Specialization:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.specialization || '—'}</span>
                        <span className="text-gray-500">Is Passout:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.isPassout ? 'Yes' : 'No'}</span>
                        <span className="text-gray-500">{selectedApplicant.isPassout ? 'Passing Year' : 'Semester'}:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.isPassout ? selectedApplicant.passingYear : selectedApplicant.semester || '—'}</span>
                        <span className="text-gray-500">CGPA / %:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.percentage || '—'}</span>
                        <span className="text-gray-500">Technology:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.technology || '—'}</span>
                        <span className="text-gray-500">Duration:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.duration || '—'}</span>
                      </div>
                      {/* Resume */}
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-xs text-gray-500 font-bold mb-2 uppercase tracking-wide">Resume</p>
                        {selectedApplicant.resume ? (
                          <a href={`${API_BASE_URL}${selectedApplicant.resume}`} target="_blank" rel="noreferrer"
                            className="text-blue-600 underline text-sm">
                            View Resume PDF
                          </a>
                        ) : (
                          <span className="text-gray-400 text-sm italic">No resume uploaded</span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <h4 className="text-blue-700 font-bold border-b pb-2 mb-4 uppercase text-xs tracking-wider">Identification & Education</h4>
                      <div className="grid grid-cols-2 gap-y-3 text-sm">
                        <span className="text-gray-500">ID Type:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.idType || 'Aadhaar (Default)'}</span>
                        <span className="text-gray-500">ID Number:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.idNumber || selectedApplicant.aadhaar}</span>
                        <span className="text-gray-500">High Qual:</span>
                        <span className="font-semibold text-gray-800">{selectedApplicant.highestQualification || selectedApplicant.qualification}</span>
                        {selectedApplicant.percentage && (
                          <>
                            <span className="text-gray-500">Percentage:</span>
                            <span className="font-semibold text-gray-800">{selectedApplicant.percentage}%</span>
                          </>
                        )}
                      </div>
                      <div className="mt-6 flex gap-4">
                        {selectedApplicant.livePhoto && (
                          <div className="text-center">
                            <p className="text-[10px] text-gray-400 font-bold mb-1">PHOTO</p>
                            <img src={selectedApplicant.livePhoto.startsWith('http') ? selectedApplicant.livePhoto : `http://127.0.0.1:5005${selectedApplicant.livePhoto}`} className="w-16 h-16 object-cover border-2 border-gray-200 rounded" alt="Live Photo" />
                          </div>
                        )}
                        {selectedApplicant.signature && (
                          <div className="text-center">
                            <p className="text-[10px] text-gray-400 font-bold mb-1">SIGNATURE</p>
                            <img src={selectedApplicant.signature.startsWith('http') ? selectedApplicant.signature : `http://127.0.0.1:5005${selectedApplicant.signature}`} className="w-24 h-16 object-contain border-2 border-gray-200 rounded p-1" alt="Signature" />
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </section>

                {/* Status & Edit Window Management */}
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
                  <h4 className="text-blue-700 font-bold border-b pb-2 mb-4 uppercase text-xs tracking-wider">Status & Edit Window Mgmt</h4>

                  <form onSubmit={handleSaveEditWindow} className="bg-orange-50 p-4 border border-orange-200 rounded">
                    <p className="text-xs text-orange-800 font-bold mb-3 uppercase tracking-wide border-b border-orange-200 pb-1">Edit Window Controls</p>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Start Date/Time</label>
                        <input
                          name="start"
                          type="datetime-local"
                          defaultValue={selectedApplicant.editWindowStart ? new Date(selectedApplicant.editWindowStart).toISOString().slice(0, 16) : ''}
                          className="w-full text-sm border p-1 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">End Date/Time</label>
                        <input
                          name="end"
                          type="datetime-local"
                          defaultValue={selectedApplicant.editWindowEnd ? new Date(selectedApplicant.editWindowEnd).toISOString().slice(0, 16) : ''}
                          className="w-full text-sm border p-1 rounded"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mb-3">
                      <input name="locked" type="checkbox" id="lockCheck" defaultChecked={selectedApplicant.isEditLocked} />
                      <label htmlFor="lockCheck" className="text-sm font-semibold text-red-700">Manually Force Lock (Overrides dates)</label>
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-orange-600 text-white font-bold py-1.5 rounded text-sm hover:bg-orange-700">
                      {loading ? 'Saving...' : 'Save Edit Window Preferences'}
                    </button>
                  </form>

                  {/* Admit Card Status — exam only */}
                  {activeTab === 'exam' && (
                    <div className="mt-6 border-t pt-4">
                      <p className="text-xs text-gray-500 font-bold mb-2 uppercase tracking-wide">Candidate Admit Card Status</p>
                      <ul className="text-sm space-y-1">
                        <li><strong>Roll No:</strong> {selectedApplicant.rollNumber || <span className="text-gray-400 italic">Not generated</span>}</li>
                        <li><strong>Released:</strong> {selectedApplicant.admitCardReleased ? <span className="text-green-600 font-bold">YES</span> : <span className="text-red-500 font-bold">NO</span>}</li>
                        <li><strong>PDF Link:</strong> {selectedApplicant.admitCardFile ? <a href={`http://127.0.0.1:5005${selectedApplicant.admitCardFile}`} target="_blank" className="text-blue-600 underline" rel="noreferrer">View PDF</a> : <span className="text-gray-400 italic">Not generated</span>}</li>
                      </ul>
                    </div>
                  )}
                </section>

              </div>
            </div>

            <div className="p-6 bg-gray-50 border-t flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg font-bold hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
