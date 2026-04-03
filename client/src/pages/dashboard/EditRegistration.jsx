import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { updateProfile } from '../../api/candidateApi';
import Spinner from '../../components/Spinner';

const EditRegistration = ({ data, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    firstName: data.firstName || '',
    lastName: data.lastName || '',
    fatherName: data.fatherName || '',
    motherName: data.motherName || '',
    gender: data.gender || '',
    category: data.category || '',
    nationality: data.nationality || '',
    mobile: data.mobile || '',
    
    permanentAddress: data.permanentAddress || '',
    state: data.state || '',
    district: data.district || '',
    pincode: data.pincode || '',

    correspondenceAddress: data.correspondenceAddress || '',
    correspondenceState: data.correspondenceState || '',
    correspondenceDistrict: data.correspondenceDistrict || '',
    correspondencePincode: data.correspondencePincode || '',

    examState: data.examState || '',
    examCity1: data.examCity1 || '',
    examCity2: data.examCity2 || '',
    examCity3: data.examCity3 || '',

    highestQualification: data.highestQualification || '',
    board10: data.board10 || '',
    roll10: data.roll10 || '',
    year10: data.year10 || '',
    percentage10: data.percentage10 || '',

    board12: data.board12 || '',
    roll12: data.roll12 || '',
    year12: data.year12 || '',
    percentage12: data.percentage12 || '',

    streamGrad: data.streamGrad || '',
    universityGrad: data.universityGrad || '',
    yearGrad: data.yearGrad || '',
    percentageGrad: data.percentageGrad || '',

    streamPG: data.streamPG || '',
    universityPG: data.universityPG || '',
    yearPG: data.yearPG || '',
    percentagePG: data.percentagePG || '',
    otherQualificationDetails: data.otherQualificationDetails || '',

    idType: data.idType || '',
    idNumber: data.idNumber || ''
  });

  const { isEditLocked, editWindowStart, editWindowEnd } = data;

  const now = new Date();
  const start = editWindowStart ? new Date(editWindowStart) : null;
  const end = editWindowEnd ? new Date(editWindowEnd) : null;

  const isWindowOpen = start && end && now >= start && now <= end;
  const isCurrentlyLocked = isEditLocked || !isWindowOpen;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await updateProfile(formData);
      toast.success(res.data.message || 'Profile updated successfully!');
      if (onUpdate) onUpdate(res.data.data); // Update parent state
      setEditMode(false); // Switch back to preview mode
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const sections = [
    {
      title: '1. Personal Details',
      rows: [
        { label: 'Full Name', value: `${data.firstName || ''} ${data.lastName || ''}`.trim() },
        { label: 'Mobile', value: data.mobile },
        { label: 'Father\'s Name', value: data.fatherName },
        { label: 'Mother\'s Name', value: data.motherName },
        { label: 'Gender', value: data.gender },
        { label: 'Category', value: data.category },
        { label: 'Nationality', value: data.nationality },
        { label: 'Date of Birth', value: data.dob ? new Date(data.dob).toLocaleDateString('en-IN') : '—' },
        { label: 'Aadhaar Number', value: data.aadhaar },
        { label: 'Identity Proof', value: data.idType ? `${data.idType}: ${data.idNumber}` : '—' },
      ]
    },
    {
      title: '2. Communication Address',
      rows: [
        { label: 'Permanent Address', value: data.permanentAddress },
        { label: 'State', value: data.state },
        { label: 'District', value: data.district },
        { label: 'Pincode', value: data.pincode },
        { label: 'Correspondence Address', value: data.correspondenceAddress },
        { label: 'Corr. State', value: data.correspondenceState },
        { label: 'Corr. District', value: data.correspondenceDistrict },
        { label: 'Corr. Pincode', value: data.correspondencePincode },
      ]
    },
    {
      title: '3. Education Details',
      rows: [
        { label: 'Highest Qualification', value: data.highestQualification },
        { label: '10th Board Name', value: data.board10 },
        { label: '10th Roll Number', value: data.roll10 },
        { label: '10th Passing Year', value: data.year10 },
        { label: '10th Percentage', value: data.percentage10 ? `${data.percentage10}%` : '—' },
        
        ...(data.highestQualification !== '10th' ? [
          { label: '12th Board Name', value: data.board12 },
          { label: '12th Roll Number', value: data.roll12 },
          { label: '12th Passing Year', value: data.year12 },
          { label: '12th Percentage', value: data.percentage12 ? `${data.percentage12}%` : '—' },
        ] : []),

        ...(data.highestQualification === 'Graduate' || data.highestQualification === 'Post-Graduate' || data.highestQualification === 'Ph.D' ? [
          { label: 'Graduation Stream', value: data.streamGrad },
          { label: 'Graduation University', value: data.universityGrad },
          { label: 'Graduation Year', value: data.yearGrad },
          { label: 'Graduation % / CGPA', value: data.percentageGrad },
        ] : []),

        ...(data.highestQualification === 'Post-Graduate' || data.highestQualification === 'Ph.D' ? [
          { label: 'PG Stream', value: data.streamPG },
          { label: 'PG University', value: data.universityPG },
          { label: 'PG Year', value: data.yearPG },
          { label: 'PG % / CGPA', value: data.percentagePG },
        ] : []),

        ...(data.highestQualification === 'Ph.D' ? [
          { label: 'Ph.D Description', value: data.otherQualificationDetails },
        ] : [])
      ]
    },
    {
      title: '4. Exam Preferences',
      rows: [
        { label: 'Preferred State for Centre', value: data.examState },
        { label: 'First Choice City', value: data.examCity1 },
        { label: 'Second Choice City', value: data.examCity2 },
        { label: 'Third Choice City', value: data.examCity3 },
      ]
    }
  ];

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    return photo.startsWith('http') ? photo : `http://127.0.0.1:5005${photo}`;
  };

  return (
    <div className="animate-fadeIn max-w-4xl mx-auto space-y-6" style={{ fontFamily: 'inherit' }}>
      
      {/* Modification Window Banner */}
      <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontWeight: '700', color: '#1E3A8A', margin: '0 0 4px', fontSize: '15px' }}>Modification Window Status</h3>
            <p style={{ margin: 0 }}>
              {isCurrentlyLocked ? (
                <span style={{ color: '#DC2626', fontWeight: '700', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>🔒 Currently Locked (Edits disabled)</span>
              ) : (
                <span style={{ color: '#059669', fontWeight: '700', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>🔓 Open for Editing</span>
              )}
            </p>
          </div>
          <div style={{ textAlign: 'right', background: '#FFFFFF', padding: '10px 14px', borderRadius: '8px', border: '1px solid #DBEAFE', fontSize: '12px', color: '#1E3A8A' }}>
            <p style={{ margin: '0 0 4px' }}><span style={{ fontWeight: '700' }}>Opens:</span> {start ? start.toLocaleString('en-IN') : 'Not Scheduled'}</p>
            <p style={{ margin: 0 }}><span style={{ fontWeight: '700' }}>Closes:</span> {end ? end.toLocaleString('en-IN') : 'Not Scheduled'}</p>
          </div>
        </div>
      </div>

      {!editMode ? (
        /* ──── PREVIEW MODE ──── */
        <div>
          {/* Edit Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
            <button
              onClick={() => { if (!isCurrentlyLocked) setEditMode(true); }}
              disabled={isCurrentlyLocked}
              title={isCurrentlyLocked ? 'Edit window is closed' : 'Edit your registration data'}
              style={{
                background: !isCurrentlyLocked ? '#B91C1C' : '#E5E7EB',
                color: !isCurrentlyLocked ? '#FFF' : '#9CA3AF',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 22px',
                fontSize: '14px',
                fontWeight: '700',
                cursor: !isCurrentlyLocked ? 'pointer' : 'not-allowed',
                boxShadow: !isCurrentlyLocked ? '0 4px 6px rgba(185, 28, 28, 0.2)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              ✏️ Edit Registration
            </button>
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#111827', marginBottom: '24px' }}>
            Application Preview
          </h2>

          {/* Cards */}
          {sections.map(section => (
            <div key={section.title} style={{ background: '#FFF', border: '1px solid #D1D5DB', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: '24px', overflow: 'hidden' }}>
              <div style={{ padding: '18px 24px 14px' }}>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#B91C1C', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  {section.title}
                </div>
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                  {section.rows.map(({ label, value }) => (
                    <div key={label}>
                      <p style={{ fontSize: '11px', color: '#6B7280', fontWeight: '700', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</p>
                      <p style={{ fontSize: '15px', color: '#111827', fontWeight: '600', margin: 0 }}>{value || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {/* Documents Card */}
          <div style={{ background: '#FFF', border: '1px solid #D1D5DB', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: '24px', overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px 14px' }}>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#B91C1C', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Uploaded Documents</div>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: 0 }} />
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                {[
                  { label: "Candidate Photo", doc: data.livePhoto || data.photograph },
                  { label: "Signature", doc: data.signature },
                  { label: "ID Proof", doc: data.idProofDoc },
                  { label: "10th Certificate", doc: data.cert10th },
                  { label: "Highest Qual. Doc", doc: data.highestQualificationDoc },
                  { label: "Category Certificate", doc: data.categoryCert },
                ].map((item, idx) => item.doc ? (
                  <a key={idx} href={getPhotoUrl(item.doc)} target="_blank" rel="noreferrer" 
                     style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '16px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '10px', textDecoration: 'none', cursor: 'pointer' }}>
                    <span style={{ fontSize: '24px' }}>📄</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#1F2937', textAlign: 'center' }}>{item.label}</span>
                    <span style={{ fontSize: '11px', color: '#2563EB', textDecoration: 'underline' }}>View Details</span>
                  </a>
                ) : null)}
              </div>
            </div>
          </div>
        </div>

      ) : (
        /* ──── EDIT FORM MODE ──── */
        <div>
          <button
            onClick={() => setEditMode(false)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '8px', padding: '10px 18px', fontSize: '14px', fontWeight: '700', color: '#374151', cursor: 'pointer', marginBottom: '24px', transition: 'all 0.2s' }}
          >
            ← Back to Preview
          </button>

          <form onSubmit={handleSubmit} style={{ background: '#FFF', border: '1px solid #D1D5DB', borderRadius: '14px', padding: '32px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>Edit Application Details</h2>
            <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '32px' }}>Update your information below. Locked fields like Aadhaar and Mobile cannot be changed.</p>

            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#B91C1C', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '2px solid #F3F4F6', paddingBottom: '8px', marginBottom: '20px' }}>1. Personal Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>First Name</label>
                <input name="firstName" type="text" value={formData.firstName} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Last Name</label>
                <input name="lastName" type="text" value={formData.lastName} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Father's Name</label>
                <input name="fatherName" type="text" value={formData.fatherName} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Mother's Name</label>
                <input name="motherName" type="text" value={formData.motherName} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Gender</label>
                <select name="gender" value={formData.gender} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Category</label>
                <select name="category" value={formData.category} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }}>
                  <option value="">Select Category</option>
                  <option value="General-UR">General-UR</option>
                  <option value="General-EWS">General-EWS</option>
                  <option value="OBC">OBC</option>
                  <option value="OBC-NCL">OBC-NCL</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Nationality</label>
                <input name="nationality" type="text" value={formData.nationality} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Mobile Number</label>
                <input name="mobile" type="text" value={formData.mobile} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#E5E7EB', color: '#6B7280' }} readOnly />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>ID Proof Type</label>
                <select name="idType" value={formData.idType} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }}>
                  <option value="">Select ID Proof</option>
                  <option value="Aadhaar Card">Aadhaar Card</option>
                  <option value="PAN Card">PAN Card</option>
                  <option value="Voter ID">Voter ID</option>
                  <option value="Driving License">Driving License</option>
                  <option value="Passport">Passport</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>ID Proof Number</label>
                <input name="idNumber" type="text" value={formData.idNumber} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
            </div>

            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#B91C1C', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '2px solid #F3F4F6', paddingBottom: '8px', marginBottom: '20px' }}>2. Communication Address</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Permanent Address</label>
                <textarea name="permanentAddress" rows="2" value={formData.permanentAddress} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB', resize: 'vertical' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>State</label>
                <input name="state" type="text" value={formData.state} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>District</label>
                <input name="district" type="text" value={formData.district} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Pincode</label>
                <input name="pincode" type="text" value={formData.pincode} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>

              <div style={{ gridColumn: 'span 2', marginTop: '12px', borderTop: '1px dashed #D1D5DB', paddingTop: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Correspondence Address</label>
                <textarea name="correspondenceAddress" rows="2" value={formData.correspondenceAddress} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB', resize: 'vertical' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Corr. State</label>
                <input name="correspondenceState" type="text" value={formData.correspondenceState} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Corr. District</label>
                <input name="correspondenceDistrict" type="text" value={formData.correspondenceDistrict} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Corr. Pincode</label>
                <input name="correspondencePincode" type="text" value={formData.correspondencePincode} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
            </div>

            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#B91C1C', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '2px solid #F3F4F6', paddingBottom: '8px', marginBottom: '20px' }}>3. Education Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Highest Qualification</label>
                <select name="highestQualification" value={formData.highestQualification} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }}>
                  <option value="">Select Qualification</option>
                  <option value="10th">10th</option>
                  <option value="10+2">10+2</option>
                  <option value="Graduate">Graduate</option>
                  <option value="Post-Graduate">Post-Graduate</option>
                  <option value="Ph.D">Ph.D</option>
                </select>
              </div>
            </div>

            <div style={{ background: '#F9FAFB', border: '1px dashed #D1D5DB', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase' }}>10th Standard</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Board Name</label><input name="board10" type="text" value={formData.board10} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Roll Number</label><input name="roll10" type="text" value={formData.roll10} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Passing Year</label><input name="year10" type="text" value={formData.year10} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Percentage</label><input name="percentage10" type="text" value={formData.percentage10} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
              </div>
            </div>

            {formData.highestQualification !== '10th' && formData.highestQualification !== '' && (
              <div style={{ background: '#F9FAFB', border: '1px dashed #D1D5DB', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase' }}>12th Standard</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Board Name</label><input name="board12" type="text" value={formData.board12} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Roll Number</label><input name="roll12" type="text" value={formData.roll12} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Passing Year</label><input name="year12" type="text" value={formData.year12} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Percentage</label><input name="percentage12" type="text" value={formData.percentage12} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                </div>
              </div>
            )}

            {(formData.highestQualification === 'Graduate' || formData.highestQualification === 'Post-Graduate' || formData.highestQualification === 'Ph.D') && (
              <div style={{ background: '#F9FAFB', border: '1px dashed #D1D5DB', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase' }}>Graduation</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Stream / Degree</label><input name="streamGrad" type="text" value={formData.streamGrad} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>University</label><input name="universityGrad" type="text" value={formData.universityGrad} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Passing Year</label><input name="yearGrad" type="text" value={formData.yearGrad} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Percentage / CGPA</label><input name="percentageGrad" type="text" value={formData.percentageGrad} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                </div>
              </div>
            )}

            {(formData.highestQualification === 'Post-Graduate' || formData.highestQualification === 'Ph.D') && (
              <div style={{ background: '#F9FAFB', border: '1px dashed #D1D5DB', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase' }}>Post-Graduation</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Stream / Degree</label><input name="streamPG" type="text" value={formData.streamPG} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>University</label><input name="universityPG" type="text" value={formData.universityPG} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Passing Year</label><input name="yearPG" type="text" value={formData.yearPG} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                  <div><label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Percentage / CGPA</label><input name="percentagePG" type="text" value={formData.percentagePG} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required /></div>
                </div>
              </div>
            )}

            {(formData.highestQualification === 'Ph.D') && (
              <div style={{ background: '#F9FAFB', border: '1px dashed #D1D5DB', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase' }}>Ph.D Details</p>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#374151', marginBottom: '4px' }}>Specialization / Description</label>
                  <input name="otherQualificationDetails" type="text" value={formData.otherQualificationDetails} onChange={handleChange} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px' }} required />
                </div>
              </div>
            )}

            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#B91C1C', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '2px solid #F3F4F6', paddingBottom: '8px', marginBottom: '20px', marginTop: '32px' }}>4. Exam Preferences</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Preferred State for Centre</label>
                <input name="examState" type="text" value={formData.examState} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>First Choice City</label>
                <input name="examCity1" type="text" value={formData.examCity1} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Second Choice City</label>
                <input name="examCity2" type="text" value={formData.examCity2} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '6px' }}>Third Choice City</label>
                <input name="examCity3" type="text" value={formData.examCity3} onChange={handleChange} required style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', outline: 'none', fontSize: '14px', background: '#F9FAFB' }} />
              </div>
            </div>

            <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                type="button"
                onClick={() => setEditMode(false)}
                style={{ background: '#FFF', color: '#374151', border: '1px solid #D1D5DB', padding: '12px 24px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2563EB', color: '#FFF', border: 'none', padding: '12px 32px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 6px rgba(37, 99, 235, 0.2)', transition: 'all 0.2s' }}
              >
                {loading ? <Spinner size="sm" /> : 'Save Registration details'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default EditRegistration;
