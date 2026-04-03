import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';

const RegistrationSlip = ({ data, onEditSection }) => {
  const componentRef = useRef(null);
  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: data ? `STARPARTH_${data.registrationId}_Slip` : 'Registration_Slip',
    onAfterPrint: () => {
      console.log('Registration slip print process completed/cancelled.');
    },
    onPrintError: (error) => {
      console.error('Registration slip print failed:', error);
    }
  });

  if (!data) return null;

  const {
    registrationId, firstName, lastName, fatherName, motherName, dob, gender, category, nationality,
    aadhaar, mobile, email,
    qualification, passingYear, stream, percentage, institute,
    board10, roll10, year10, percentage10,
    highestQualification, board12, roll12, year12, percentage12,
    streamGrad, universityGrad, yearGrad, percentageGrad,
    streamPG, universityPG, yearPG, percentagePG,
    permanentAddress, state, district, pincode, examCity,
    department, duration, availableFrom,
    examination, medium, examState, examCity1, examCity2,
    idType, idNumber,
    portalType, status, livePhoto, signature,
    // Internship specific fields
    branch, specialization, semester, isPassout, technology
  } = data;

  const isInternship = portalType === 'internship';
  const fullName = `${firstName} ${lastName}`;

  // Formatting helpers
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    if (photo instanceof File || photo instanceof Blob) {
      return URL.createObjectURL(photo);
    }
    if (typeof photo === 'string') {
      // Handle both local and absolute URLs
      return photo.startsWith('http') ? photo : `http://127.0.0.1:5005${photo}`;
    }
    return null;
  };

  return (
    <div className="w-full">
      {/* Print Controls (Hidden when printing via CSS) */}
      <div className="mb-6 flex justify-end print:hidden">
        <button
          onClick={() => handlePrint()}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded shadow-md font-bold flex items-center gap-2 transition-transform hover:-translate-y-1"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Download PDF / Print Slip
        </button>
      </div>

      {/* The Printable Slip */}
      <div
        ref={componentRef}
        className="bg-white p-8 max-w-4xl mx-auto border-2 border-gray-400 print:border-none print:shadow-none shadow-xl"
        style={{ fontFamily: "'Arial', sans-serif" }}
      >
        {/* Header */}
        <div className={`text-center border-b-4 ${isInternship ? 'border-starparth-navy' : 'border-red-800'} pb-4 mb-6`}>
          <h1 className={`text-2xl font-bold uppercase tracking-widest ${isInternship ? 'text-starparth-navy' : 'text-red-800'}`}>Starparth Technologies Pvt. Ltd.</h1>
          <div className="mt-4 bg-gray-100 py-2 inline-block px-8 border border-gray-300 rounded shadow-sm">
            <h3 className={`text-xl font-bold ${isInternship ? 'text-starparth-navy' : 'text-red-700'}`}>
              {isInternship ? 'Internship Registration Slip' : 'Examination Registration Slip'}
            </h3>
          </div>
        </div>

        {/* Primary Info Box */}
        <div className={`flex justify-between items-center bg-gray-50 border p-4 mb-8 rounded shadow-sm ${isInternship ? 'border-blue-200' : 'border-red-200'}`}>
          <div className="flex-1">
            <p className="text-sm text-gray-600 font-semibold mb-1">
              {isInternship ? 'Registered User ID (Email/Mobile)' : 'Registration ID'}
            </p>
            <p className={`text-2xl font-bold tracking-wider mb-2 ${isInternship ? 'text-starparth-navy' : 'text-red-800'}`}>{registrationId}</p>
            {!isInternship && (
              <div className="text-xs text-gray-500 uppercase font-bold">
                ID Proof Details: <span className="text-gray-900">{idType} - {idNumber}</span>
              </div>
            )}
          </div>

          {!isInternship && (
            <div className="flex gap-4">
              {/* Candidate Photo */}
              <div className="bg-white p-1 border-2 border-dashed border-gray-400 w-32 h-32 flex flex-col items-center justify-center overflow-hidden">
                {livePhoto ? (
                  <img src={getPhotoUrl(livePhoto)} alt="Candidate Photo" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] text-gray-400 font-bold uppercase text-center px-1">Candidate Photo</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Status Badge */}
        <div className="mb-6">
          <span className="font-bold mr-2 text-gray-700">Application Status:</span>
          <span className={`px-3 py-1 font-bold text-sm uppercase rounded ${status === 'approved' || status === 'fee-paid' ? 'bg-green-100 text-green-800 border border-green-300' :
              status === 'rejected' ? 'bg-red-100 text-red-800 border border-red-300' :
                'bg-yellow-100 text-yellow-800 border border-yellow-300'
            }`}>
            {status}
          </span>
        </div>

        {/* Section Wrapper Helper */}
        <Section title="1. Personal Details" onEdit={onEditSection ? () => onEditSection(1) : null}>
          <Row label="Candidate Name" value={fullName} />
          <Row label="Father's Name" value={fatherName} />
          {motherName && <Row label="Mother's Name" value={motherName} />}
          <Row label="Date of Birth (DD/MM/YYYY)" value={formatDate(dob)} />
          <Row label="Gender" value={gender} />
          {category && !isInternship && <Row label="Category" value={category} />}
          {nationality && !isInternship && <Row label="Nationality" value={nationality} />}
          {!isInternship && <Row label="Identity Proof" value={idType ? `${idType}: ${idNumber}` : (aadhaar || 'N/A')} />}
          <Row label="Mobile Number" value={mobile} />
          <Row label="Email ID" value={email} />
        </Section>

        {isInternship ? (
          <Section title="2. Academic Details">
            <Row label="Highest Qualification" value={qualification || 'Graduation / Ongoing'} />
            <Row label="Branch" value={branch} />
            <Row label="Specialization" value={specialization} />
            <Row label="Semester" value={isPassout ? 'Passout' : semester} />
            <Row label="Year of Passing" value={isPassout ? passingYear : 'Pursuing'} />
            {!isInternship && <Row label="Name of Institute/Board" value={institute} />}
            <Row label="Percentage/CGPA" value={percentage ? `${percentage}%` : '-'} />
          </Section>
        ) : (
          <>
            <Section title="2. Address Details" onEdit={onEditSection ? () => onEditSection(2) : null}>
              <Row label="Permanent Address" value={permanentAddress} />
              <Row label="State" value={state} />
              <Row label="District" value={district} />
              <Row label="Pincode" value={pincode} />
            </Section>

            <Section title="3. Academic Details (10th Standard)" onEdit={onEditSection ? () => onEditSection(4) : null}>
              <Row label="Board" value={board10} />
              <Row label="Roll Number" value={roll10} />
              <Row label="Passing Year" value={year10} />
              <Row label="Percentage" value={`${percentage10}%`} />
            </Section>

            {highestQualification && highestQualification !== 'Other' && (
              <Section title={`4. Academic Details (${highestQualification})`} onEdit={onEditSection ? () => onEditSection(4) : null}>
                {highestQualification === '10+2' && (
                  <>
                    <Row label="Board" value={board12} />
                    <Row label="Roll Number" value={roll12} />
                    <Row label="Passing Year" value={year12} />
                    <Row label="Percentage" value={`${percentage12}%`} />
                  </>
                )}
                {highestQualification === 'Graduate' && (
                  <>
                    <Row label="Stream" value={streamGrad} />
                    <Row label="University" value={universityGrad} />
                    <Row label="Passing Year" value={yearGrad} />
                    <Row label="Percentage/CGPA" value={percentageGrad} />
                  </>
                )}
                {highestQualification === 'Post-Graduate' && (
                  <>
                    <Row label="Stream" value={streamPG} />
                    <Row label="University" value={universityPG} />
                    <Row label="Passing Year" value={yearPG} />
                    <Row label="Percentage/CGPA" value={percentagePG} />
                  </>
                )}
              </Section>
            )}
          </>
        )}

        <Section title={`${isInternship ? '3.' : (highestQualification ? '5.' : '4.')} ${isInternship ? 'Internship Preferences' : 'Examination Preferences'}`} onEdit={onEditSection ? () => onEditSection(3) : null}>
          {isInternship ? (
            <>
              <Row label="Selected Technology" value={technology} />
              <Row label="Duration" value={duration} />
              <Row label="Available From" value={formatDate(availableFrom)} />
            </>
          ) : (
            <>
              <Row label="Opted Examination" value={examination || 'Multi-Tasking (Non-Technical) Staff'} />
              <Row label="Preferred State for Centre" value={examState} />
              <Row label="First Choice City" value={examCity1} />
              <Row label="Second Choice City" value={examCity2} />
            </>
          )}
        </Section>

        {/* Declaration */}
        <div className="mt-12 text-sm text-justify text-gray-700 mb-20 border border-gray-300 p-4 bg-gray-50">
          <p className="font-bold mb-2">Declaration:</p>
          <p>
            I hereby declare that all statements made in this application are true, complete and correct to the best of my knowledge and belief. I understand that in the event of any information being found suppressed/false or incorrect or ineligibility being detected before or after the examination/internship selection, my candidature/appointment is liable to be cancelled.
          </p>
        </div>

        {/* Signatures */}
        <div className="flex justify-between items-end mt-16 px-4">
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-500 mb-8 border-t border-dashed border-gray-400 pt-2 w-48 mx-auto">Date: {formatDate(new Date())}</p>
          </div>

          {!isInternship && (
            <div className="text-center">
              <div className="h-16 flex items-end justify-center mb-2">
                {signature && (
                  <img src={getPhotoUrl(signature)} alt="Candidate Signature" className="h-full object-contain" />
                )}
              </div>
              <p className="text-sm font-semibold text-gray-800 border-t border-black pt-2 w-64 mx-auto">Signature of Candidate</p>
            </div>
          )}
        </div>

        <div className="mt-12 text-center text-xs text-gray-400 italic">
          --- This is a computer generated slip. No physical signature is required for system verification. ---
        </div>
      </div>
    </div>
  );
};

// Sub-components for clean table layout
const Section = ({ title, children, onEdit }) => (
  <div className="mb-6 relative group">
    <div className="bg-gray-200 border border-gray-300 px-3 py-1 font-bold text-gray-800 text-sm mb-2 flex justify-between items-center">
      <span>{title}</span>
      {onEdit && (
        <button 
          onClick={(e) => { e.preventDefault(); onEdit(); }}
          className="print:hidden text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded shadow-sm opacity-90 transition-opacity hover:opacity-100 flex items-center gap-1"
        >
          ✏️ Edit
        </button>
      )}
    </div>
    <div className="border-l border-r border-t border-gray-300 text-sm">
      {children}
    </div>
  </div>
);

const Row = ({ label, value }) => (
  <div className="flex border-b border-gray-300">
    <div className="w-1/3 bg-gray-50 p-2 font-semibold text-gray-700 border-r border-gray-300">{label}</div>
    <div className="w-2/3 p-2 font-medium text-gray-900">{value || '-'}</div>
  </div>
);

export default RegistrationSlip;
