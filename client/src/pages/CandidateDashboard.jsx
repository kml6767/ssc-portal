import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { getSlip } from '../api/candidateApi';
import Spinner from '../components/Spinner';

// Dashboard Sub-components
import DashboardOverview from './dashboard/DashboardOverview';
import MyProfile from './dashboard/MyProfile';
import EditRegistration from './dashboard/EditRegistration';
import ApplicationStatus from './dashboard/ApplicationStatus';
import AdmitCard from './dashboard/AdmitCard';

const CandidateDashboard = () => {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getSlip();
        setData(res.data.data);

        if (res.data.data.admitCardReleased && !sessionStorage.getItem('admitCardNotified')) {
          toast('🎉 Your Admit Card has been released!', { icon: '🎓', duration: 5000 });
          sessionStorage.setItem('admitCardNotified', 'true');
        }
      } catch (err) {
        toast.error('Failed to load portal data');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = (updatedData) => {
    setData(prev => ({ ...prev, ...updatedData }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spinner size="lg" color="red" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <div className="p-8 bg-red-50 text-red-800 rounded shadow-md border border-red-200">
          <h2 className="text-xl font-bold mb-4">Error Loading Profile</h2>
          <p>We couldn't retrieve your registration details. Please login again.</p>
          <button onClick={logout} className="mt-4 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">Logout</button>
        </div>
      </div>
    );
  }

  const NavItem = ({ id, icon, label }) => {
    const active = activeTab === id;
    return (
      <button
        onClick={() => setActiveTab(id)}
        style={{
          width: '100%',
          textAlign: 'left',
          padding: '9px 12px',
          borderRadius: '7px',
          fontSize: '13px',
          fontWeight: '500',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: active ? '#B91C1C' : 'transparent',
          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
          transition: 'all 0.15s'
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#FFF'; }}
        onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; } }}
      >
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F3F4F6', fontFamily: 'inherit' }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside style={{ width: '240px', minWidth: '240px', background: '#0F172A', display: 'flex', flexDirection: 'column', zIndex: 10 }} className="print:hidden">

        {/* Brand block */}
        <div style={{ padding: '24px 20px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <h1 style={{ color: '#FFFFFF', fontSize: '17px', fontWeight: '700', margin: '0 0 4px', lineHeight: 1.3 }}>
            Starparth Technologies
          </h1>
          <p style={{ color: '#B91C1C', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.12em', margin: 0, fontWeight: '600' }}>
            Candidate Dashboard
          </p>
        </div>

        {/* User block */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', minWidth: '36px', background: '#B91C1C', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontWeight: '700', fontSize: '15px' }}>
            {data.firstName?.charAt(0) || 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{ color: '#FFFFFF', fontSize: '13px', fontWeight: '600', margin: '0 0 2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>
              {data.firstName} {data.lastName}
            </p>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '11px', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>
              {data.email}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
          <NavItem id="overview" icon="🏠" label="Dashboard Overview" />
          <NavItem id="profile" icon="👤" label="My Profile & Slip" />
          <NavItem id="edit" icon="✏️" label="Edit Registration" />
          <NavItem id="status" icon="📋" label="Application Status" />
          <NavItem id="admitcard" icon="🎓" label="Admit Card" />
        </nav>

        {/* Logout */}
        <div style={{ padding: '16px 10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            onClick={logout}
            style={{ width: '100%', padding: '9px 12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '7px', color: 'rgba(255,255,255,0.6)', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#B91C1C'; e.currentTarget.style.color = '#FFF'; e.currentTarget.style.borderColor = '#B91C1C'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.6)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
          >
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Top bar */}
        <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E5E7EB', height: '58px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', flexShrink: 0 }} className="print:hidden">
          <span style={{ fontWeight: '600', fontSize: '16px', color: '#111827' }}>
            {activeTab === 'overview' && 'Dashboard Overview'}
            {activeTab === 'profile' && 'My Profile & Slip'}
            {activeTab === 'edit' && 'Edit Registration'}
            {activeTab === 'status' && 'Application Status'}
            {activeTab === 'admitcard' && 'Admit Card'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ background: data.status === 'rejected' ? '#FEE2E2' : data.status === 'pending' || data.status === 'fee-pending' ? '#FEF3C7' : '#D1FAE5', color: data.status === 'rejected' ? '#991B1B' : data.status === 'pending' || data.status === 'fee-pending' ? '#92400E' : '#065F46', borderRadius: '20px', padding: '3px 12px', fontSize: '11.5px', fontWeight: '700', letterSpacing: '0.04em' }}>
              {data.status ? data.status.replace(/-/g, ' ').toUpperCase() : 'PENDING'}
            </span>
          </div>
        </header>

        {/* Scrollable content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
          {activeTab === 'overview' && <DashboardOverview data={data} setActiveTab={setActiveTab} />}
          {activeTab === 'profile' && <MyProfile data={data} />}
          {activeTab === 'edit' && <EditRegistration data={data} onUpdate={handleUpdate} />}
          {activeTab === 'status' && <ApplicationStatus />}
          {activeTab === 'admitcard' && <AdmitCard />}
        </main>
      </div>
    </div>
  );
};

export default CandidateDashboard;
