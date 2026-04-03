import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { getSlip } from '../api/candidateApi';
import Spinner from '../components/Spinner';
import InternshipApplicationForm from '../components/InternshipApplicationForm';
import RegistrationSlip from '../components/RegistrationSlip';
import { updateInternshipApplication } from '../api/candidateApi';

// ── SVG Icons ─────────────────────────────────────────────────────────────────

const IconGrid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
  </svg>
);
const IconDoc = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
  </svg>
);
const IconFolder = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
  </svg>
);
const IconPhone = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.61 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l.94-.94a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
);

// ── Status Pill ───────────────────────────────────────────────────────────────

const StatusPill = ({ status }) => {
  const map = {
    approved: { bg: '#D1FAE5', color: '#065F46', label: 'Approved' },
    rejected:  { bg: '#FEE2E2', color: '#991B1B', label: 'Rejected' },
    pending:   { bg: '#FEF3C7', color: '#92400E', label: 'Pending' },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{ background: s.bg, color: s.color, borderRadius: '20px', padding: '3px 12px', fontSize: '11.5px', fontWeight: '700', letterSpacing: '0.04em' }}>
      {s.label}
    </span>
  );
};

// ── InternshipDashboard ───────────────────────────────────────────────────────

const InternshipDashboard = () => {
  const { user, logout } = useAuth();
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [editMode, setEditMode]   = useState(false);
  const [showSlip, setShowSlip]   = useState(false);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await getSlip();
      setData(res.data.data);
    } catch (err) {
      toast.error('Failed to load internship data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F3F4F6' }}>
        <Spinner size="lg" color="navy" />
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F3F4F6' }}>
        <div style={{ background: '#FFF', padding: '40px', borderRadius: '16px', textAlign: 'center', maxWidth: '380px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Profile Not Found</h2>
          <p style={{ color: '#6B7280', marginBottom: '24px', fontSize: '14px' }}>Could not retrieve your internship details. Please login again.</p>
          <button onClick={logout} style={{ background: '#0F172A', color: '#FFF', padding: '12px 24px', borderRadius: '10px', border: 'none', fontWeight: '700', cursor: 'pointer', width: '100%' }}>
            Logout & Login Again
          </button>
        </div>
      </div>
    );
  }

  // ── Edit window logic ──────────────────────────────────────────────────────
  const now = new Date();
  const isEditOpen = data.editWindowStart && data.editWindowEnd
    && now >= new Date(data.editWindowStart)
    && now <= new Date(data.editWindowEnd)
    && !data.isEditLocked;

  // ── Nav Item ───────────────────────────────────────────────────────────────
  const NavItem = ({ id, icon, label }) => {
    const active = activeTab === id;
    return (
      <button
        onClick={() => { setActiveTab(id); setEditMode(false); }}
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
        {icon}
        <span>{label}</span>
      </button>
    );
  };

  // ── Page title map ─────────────────────────────────────────────────────────
  const titleMap = {
    dashboard:   'Dashboard',
    application: 'My Application',
    contact:     'Contact HR'
  };

  const API_BASE = 'http://127.0.0.1:5005';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F3F4F6', fontFamily: 'inherit' }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside style={{ width: '240px', minWidth: '240px', background: '#0F172A', display: 'flex', flexDirection: 'column', zIndex: 10 }}>

        {/* Brand block */}
        <div style={{ padding: '24px 20px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <h1 style={{ color: '#FFFFFF', fontSize: '17px', fontWeight: '700', margin: '0 0 4px', lineHeight: 1.3 }}>
            Starparth Technologies
          </h1>
          <p style={{ color: '#B91C1C', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.12em', margin: 0, fontWeight: '600' }}>
            Internship Portal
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
          <NavItem id="dashboard"   icon={<IconGrid />}   label="Dashboard" />
          <NavItem id="application" icon={<IconDoc />}    label="Application" />
          <NavItem id="contact"     icon={<IconPhone />}  label="Contact HR" />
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
        <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E5E7EB', height: '58px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', flexShrink: 0 }}>
          <span style={{ fontWeight: '600', fontSize: '16px', color: '#111827' }}>{titleMap[activeTab]}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <StatusPill status={data.status} />
          </div>
        </header>

        {/* Scrollable content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>

          {/* ── DASHBOARD TAB ────────────────────────────────────────────────── */}
          {activeTab === 'dashboard' && (
            <div>
              {/* Alert banner — only if application NOT filled */}
              {!data.hasFilledApplication && (
                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '18px 22px', marginBottom: '22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '22px' }}>⚠️</span>
                    <div>
                      <p style={{ fontWeight: '700', color: '#92400E', margin: '0 0 3px', fontSize: '14px' }}>Application Incomplete!</p>
                      <p style={{ color: '#B45309', fontSize: '13px', margin: 0 }}>
                        Your account is created but your internship application is not yet submitted.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('application')}
                    style={{ background: '#D97706', color: '#FFF', border: 'none', borderRadius: '8px', padding: '9px 20px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    Complete Now →
                  </button>
                </div>
              )}

              {/* 3 stat cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '22px' }}>
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #B91C1C' }}>
                  <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Status</p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0, textTransform: 'capitalize' }}>{data.status || 'Pending'}</p>
                </div>
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #D97706' }}>
                  <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Technology</p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0 }}>{data.technology || '—'}</p>
                </div>
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #059669' }}>
                  <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Duration</p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0 }}>{data.duration || '—'}</p>
                </div>
              </div>

              {/* Application Summary card — only if submitted */}
              {data.hasFilledApplication && (
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', marginBottom: '22px', overflow: 'hidden' }}>
                  <div style={{ padding: '18px 22px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: '700', fontSize: '15px', color: '#111827' }}>Application Summary</span>
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
                  <div style={{ padding: '18px 22px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
                      {[
                        { label: 'Technology', value: data.technology },
                        { label: 'Duration',   value: data.duration },
                        { label: 'Status',     value: data.status },
                        { label: 'Branch',     value: data.branch },
                        { label: 'Specialization', value: data.specialization },
                        { label: 'CGPA / %',   value: data.percentage },
                      ].map(({ label, value }) => (
                        <div key={label} style={{ background: '#F3F4F6', borderRadius: '7px', padding: '11px 13px' }}>
                          <p style={{ fontSize: '11px', color: '#6B7280', fontWeight: '600', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
                          <p style={{ fontSize: '13.5px', fontWeight: '600', color: '#111827', margin: 0 }}>{value || '—'}</p>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      {data.hasFilledApplication && (
                        <button
                          onClick={() => setShowSlip(true)}
                          style={{ background: '#B91C1C', color: '#FFF', padding: '8px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', textDecoration: 'none', border: 'none', cursor: 'pointer' }}
                        >
                          📄 Application PDF / Slip
                        </button>
                      )}
                      {isEditOpen && (
                        <button
                          onClick={() => { setActiveTab('application'); setEditMode(true); }}
                          style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', borderRadius: '8px', padding: '8px 18px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                        >
                          ✏️ Edit window is open — Edit now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Two-column: My Profile + Timeline */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>

                {/* My Profile */}
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '20px' }}>
                  <p style={{ fontWeight: '700', fontSize: '14px', color: '#111827', marginBottom: '14px' }}>My Profile</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ width: '44px', height: '44px', background: '#B91C1C', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontWeight: '700', fontSize: '18px' }}>
                      {data.firstName?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <p style={{ fontWeight: '600', fontSize: '14px', margin: '0 0 2px' }}>{data.firstName} {data.lastName}</p>
                      <p style={{ color: '#6B7280', fontSize: '12px', margin: 0 }}>{data.email}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {[
                      { k: 'Branch', v: data.branch },
                      { k: 'Specialization', v: data.specialization },
                      { k: 'CGPA / %', v: data.percentage },
                      { k: 'Technology', v: data.technology },
                    ].map(({ k, v }) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                        <span style={{ color: '#6B7280' }}>{k}</span>
                        <span style={{ fontWeight: '600', color: '#111827' }}>{v || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Application Timeline */}
                <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '20px' }}>
                  <p style={{ fontWeight: '700', fontSize: '14px', color: '#111827', marginBottom: '16px' }}>Application Timeline</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {[
                      { label: 'Account Created',       done: true },
                      { label: 'Application Submitted', done: !!data.hasFilledApplication },
                      { label: 'Under Review',          done: false, current: !!data.hasFilledApplication && data.status === 'pending' },
                      { label: 'Approved',              done: data.status === 'approved' },
                      { label: 'Offer Letter',          done: false },
                    ].map((step, i, arr) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <div style={{
                            width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0,
                            background: step.done ? '#B91C1C' : step.current ? '#F59E0B' : '#E5E7EB',
                            border: step.done ? '2px solid #B91C1C' : step.current ? '2px solid #F59E0B' : '2px solid #D1D5DB',
                            marginTop: '2px'
                          }} />
                          {i < arr.length - 1 && (
                            <div style={{ width: '2px', height: '28px', background: step.done ? '#B91C1C' : '#E5E7EB' }} />
                          )}
                        </div>
                        <p style={{ fontSize: '13px', color: step.done ? '#111827' : '#9CA3AF', fontWeight: step.done ? '600' : '400', margin: '0 0 0', paddingBottom: i < arr.length - 1 ? '16px' : '0' }}>
                          {step.label} {step.done && '✓'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── APPLICATION TAB ──────────────────────────────────────────────── */}
          {activeTab === 'application' && (
            <div>
              {/* If NOT submitted — show form */}
              {!data.hasFilledApplication && (
                <InternshipApplicationForm
                  initialData={data}
                  onComplete={async () => {
                    await fetchProfile();
                    setActiveTab('dashboard');
                    toast.success('Awesome! Your application is now complete.');
                  }}
                />
              )}

              {/* If submitted — show read-only + edit option */}
              {data.hasFilledApplication && !editMode && (
                <div>
                  {/* Edit button */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                    <button
                      onClick={() => { if (isEditOpen) setEditMode(true); }}
                      disabled={!isEditOpen}
                      title={!isEditOpen ? 'Edit window is closed' : 'Edit your application'}
                      style={{
                        background: isEditOpen ? '#B91C1C' : '#E5E7EB',
                        color: isEditOpen ? '#FFF' : '#9CA3AF',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '9px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: isEditOpen ? 'pointer' : 'not-allowed'
                      }}
                    >
                      ✏️ Edit Application
                    </button>
                  </div>

                  <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '20px' }}>
                    Application Preview
                  </h2>

                  {/* Read-only cards */}
                  {[
                    {
                      title: 'Personal Details',
                      rows: [
                        { label: 'Full Name', value: `${data.firstName || ''} ${data.lastName || ''}`.trim() },
                        { label: 'Mobile', value: data.mobile },
                        { label: "Father's Name", value: data.fatherName },
                        { label: 'Gender', value: data.gender },
                        { label: 'Date of Birth', value: data.dob ? new Date(data.dob).toLocaleDateString() : '—' },
                      ]
                    },
                    {
                      title: 'Qualification',
                      rows: [
                        { label: 'Branch', value: data.branch },
                        { label: 'Specialization', value: data.specialization },
                        { label: 'Passout', value: data.isPassout ? 'Yes' : 'No' },
                        { label: data.isPassout ? 'Passing Year' : 'Semester', value: data.isPassout ? data.passingYear : data.semester },
                        { label: 'CGPA / %', value: data.percentage },
                      ]
                    },
                    {
                      title: 'Internship Preferences',
                      rows: [
                        { label: 'Technology', value: data.technology },
                        { label: 'Duration', value: data.duration },
                      ]
                    },
                  ].map(section => (
                    <div key={section.title} style={{ background: '#FFF', border: '1px solid #D1D5DB', borderRadius: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', marginBottom: '20px', overflow: 'hidden' }}>
                      <div style={{ padding: '20px 28px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#B91C1C', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                          {section.title}
                        </div>
                      </div>
                      <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
                      <div style={{ padding: '22px 28px 28px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                          {section.rows.map(({ label, value }) => (
                            <div key={label}>
                              <p style={{ fontSize: '11px', color: '#6B7280', fontWeight: '600', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
                              <p style={{ fontSize: '14px', color: '#111827', fontWeight: '500', margin: 0 }}>{value || '—'}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Resume card */}
                  <div style={{ background: '#FFF', border: '1px solid #D1D5DB', borderRadius: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden', marginBottom: '20px' }}>
                    <div style={{ padding: '20px 28px 16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: '#B91C1C', letterSpacing: '0.07em', textTransform: 'uppercase' }}>Resume</div>
                    </div>
                    <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
                    <div style={{ padding: '22px 28px 28px' }}>
                      {data.resume ? (
                        <a href={`${API_BASE}${data.resume}`} target="_blank" rel="noreferrer" style={{ color: '#2563EB', textDecoration: 'underline', fontSize: '13px' }}>
                          View Resume PDF
                        </a>
                      ) : (
                        <span style={{ color: '#9CA3AF', fontSize: '13px' }}>No resume uploaded</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Edit mode — show form with edit route */}
              {data.hasFilledApplication && editMode && (
                <div>
                  <button
                    onClick={() => setEditMode(false)}
                    style={{ background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '16px' }}
                  >
                    ← Back to Preview
                  </button>
                  <InternshipApplicationForm
                    initialData={data}
                    onComplete={async () => {
                      await fetchProfile();
                      setEditMode(false);
                      toast.success('Application updated successfully!');
                    }}
                  />
                </div>
              )}
            </div>
          )}


          {/* ── CONTACT HR TAB ───────────────────────────────────────────────── */}
          {activeTab === 'contact' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', maxWidth: '700px' }}>
              {[
                { icon: '📧', label: 'Email', value: 'hr@starparth.in' },
                { icon: '📞', label: 'Phone', value: '+91-XXXXXXXXXX' },
                { icon: '⏰', label: 'Working Hours', value: 'Mon–Sat, 9:00 AM – 6:00 PM' },
                { icon: '📍', label: 'Office', value: 'Starparth Technologies Pvt. Ltd., India' },
              ].map(({ icon, label, value }) => (
                <div key={label} style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '9px', padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <span style={{ fontSize: '22px' }}>{icon}</span>
                  <div>
                    <p style={{ fontSize: '11px', color: '#6B7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 3px' }}>{label}</p>
                    <p style={{ fontSize: '13.5px', fontWeight: '600', color: '#111827', margin: 0 }}>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

        </main>
      </div>

      {/* Slip Registration Modal wrapper */}
      {showSlip && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <button 
              onClick={() => setShowSlip(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: '#FEE2E2', color: '#B91C1C', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontWeight: 'bold', fontSize: '18px', zIndex: 1000 }}
            >
              ✕
            </button>
            <div style={{ padding: '24px' }}>
              <RegistrationSlip data={data} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default InternshipDashboard;
