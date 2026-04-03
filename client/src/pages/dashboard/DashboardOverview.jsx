import React from 'react';
import toast from 'react-hot-toast';

const DashboardOverview = ({ data, setActiveTab }) => {
  const { registrationId, portalType, status, firstName, lastName, email, admitCardReleased } = data;

  const now = new Date();
  const isEditOpen = data.editWindowStart && data.editWindowEnd
    && now >= new Date(data.editWindowStart)
    && now <= new Date(data.editWindowEnd)
    && !data.isEditLocked;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(registrationId);
    toast.success('Registration ID Copied!');
  };

  return (
    <div className="animate-fadeIn">
      {/* 3 stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '22px' }}>
        <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #B91C1C' }}>
          <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Status</p>
          <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0, textTransform: 'capitalize' }}>{status ? status.replace(/-/g, ' ') : 'Pending'}</p>
        </div>
        <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #D97706' }}>
          <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Registration ID</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '150px' }} title={registrationId}>{registrationId || '—'}</p>
            {registrationId && <button onClick={copyToClipboard} style={{ cursor: 'pointer', background: 'transparent', border: 'none', color: '#6B7280', padding: 0 }} title="Copy">📋</button>}
          </div>
        </div>
        <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '18px 20px', borderLeft: '4px solid #059669' }}>
          <p style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Application Type</p>
          <p style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0 }}>EXAM</p>
        </div>
      </div>

      {/* Application Summary card */}
      <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', marginBottom: '22px', overflow: 'hidden' }}>
        <div style={{ padding: '18px 22px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: '700', fontSize: '15px', color: '#111827' }}>Application Summary</span>
        </div>
        <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
        <div style={{ padding: '18px 22px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
            {[
              { label: 'Exam City 1',  value: data.examCity1 },
              { label: 'Exam City 2',  value: data.examCity2 },
              { label: 'Exam City 3',  value: data.examCity3 },
              { label: 'Category',     value: data.category },
              { label: 'Gender',       value: data.gender },
              { label: 'Status',       value: status ? status.replace(/-/g, ' ').toUpperCase() : 'PENDING' },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: '#F3F4F6', borderRadius: '7px', padding: '11px 13px' }}>
                <p style={{ fontSize: '11px', color: '#6B7280', fontWeight: '600', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
                <p style={{ fontSize: '13.5px', fontWeight: '600', color: '#111827', margin: 0 }}>{value || '—'}</p>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTab('profile')}
              style={{ background: '#B91C1C', color: '#FFF', padding: '8px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', textDecoration: 'none', border: 'none', cursor: 'pointer' }}
            >
              📄 Application Profile / Slip
            </button>
            {isEditOpen && (
              <button
                onClick={() => setActiveTab('edit')}
                style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', borderRadius: '8px', padding: '8px 18px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
              >
                ✏️ Edit window is open — Edit now
              </button>
            )}
            {data.admitCardReleased && (
              <button
                onClick={() => setActiveTab('admitcard')}
                style={{ background: '#065F46', color: '#FFF', border: '1px solid #047857', borderRadius: '8px', padding: '8px 18px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
              >
                🎓 Admit Card Issued — Download
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Two-column: My Profile + Timeline */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '14px' }} className="grid-cols-1 md:grid-cols-2">
        {/* My Profile */}
        <div style={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '20px' }}>
          <p style={{ fontWeight: '700', fontSize: '14px', color: '#111827', marginBottom: '14px' }}>My Profile</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '44px', height: '44px', background: '#B91C1C', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontWeight: '700', fontSize: '18px' }}>
              {firstName?.charAt(0) || 'U'}
            </div>
            <div>
              <p style={{ fontWeight: '600', fontSize: '14px', margin: '0 0 2px' }}>{firstName} {lastName}</p>
              <p style={{ color: '#6B7280', fontSize: '12px', margin: 0 }}>{email}</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { k: 'Mobile', v: data.mobile },
              { k: 'DOB', v: data.dob ? new Date(data.dob).toLocaleDateString() : '—' },
              { k: "Father's Name", v: data.fatherName },
              { k: 'Reg ID', v: data.registrationId },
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
              { label: 'Application Submitted', done: true },
              { label: 'Under Review',          done: status === 'approved' || status === 'fee-paid' || status === 'admit-card-issued', current: status === 'pending' || status === 'fee-pending' },
              { label: 'Approved / Fee Paid',   done: status === 'approved' || status === 'fee-paid' || status === 'admit-card-issued', current: false },
              { label: 'Admit Card Issued',     done: status === 'admit-card-issued' || admitCardReleased, current: false },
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
  );
};

export default DashboardOverview;
