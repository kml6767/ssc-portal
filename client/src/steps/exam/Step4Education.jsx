import React from 'react';
import { useFormContext } from 'react-hook-form';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';

const Step3Education = () => {
  const { watch } = useFormContext();
  const highestQualification = watch('highestQualification');

  // Generate years for dropdown
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 40 }, (_, i) => String(currentYear - i));

  // Qualification Options
  const qualificationOptions = ['10+2', 'Graduate', 'Post-Graduate', 'Ph.D'];

  // Board Options
  const boardOptions = [
    { isHeader: true, label: 'Central Boards' },
    { value: 'CBSE', label: 'CBSE – Central Board of Secondary Education' },
    { value: 'ICSE', label: 'ICSE – Indian Certificate of Secondary Education (CISCE)' },
    { value: 'NIOS', label: 'NIOS – National Institute of Open Schooling' },
    { value: 'CBSE Kendriya Vidyalaya', label: 'CBSE Kendriya Vidyalaya' },
    { isHeader: true, label: 'State Boards' },
    { value: 'BSEAP', label: 'Andhra Pradesh Board of Secondary Education (BSEAP)' },
    { value: 'SEBA', label: 'Assam Secondary Education Board (SEBA)' },
    { value: 'BSEB', label: 'Bihar School Examination Board (BSEB)' },
    { value: 'CGBSE', label: 'Chhattisgarh Board of Secondary Education (CGBSE)' },
    { value: 'Goa Board', label: 'Goa Board of Secondary & Higher Secondary Education' },
    { value: 'GSEB', label: 'Gujarat Secondary & Higher Secondary Education Board (GSEB)' },
    { value: 'HBSE', label: 'Haryana Board of School Education (HBSE)' },
    { value: 'HPBOSE', label: 'Himachal Pradesh Board of School Education (HPBOSE)' },
    { value: 'JKBOSE', label: 'Jammu & Kashmir State Board of School Education (JKBOSE)' },
    { value: 'JAC', label: 'Jharkhand Academic Council (JAC)' },
    { value: 'KSEEB', label: 'Karnataka Secondary Education Examination Board (KSEEB)' },
    { value: 'SSLC-Kerala', label: 'Kerala Board of Public Examinations (SSLC)' },
    { value: 'MSBSHSE', label: 'Maharashtra State Board (MSBSHSE)' },
    { value: 'BSEM', label: 'Manipur Board of Secondary Education (BSEM)' },
    { value: 'MBOSE', label: 'Meghalaya Board of School Education (MBOSE)' },
    { value: 'MBSE', label: 'Mizoram Board of School Education (MBSE)' },
    { value: 'NBSE', label: 'Nagaland Board of School Education (NBSE)' },
    { value: 'BSE Odisha', label: 'Odisha Board of Secondary Education (BSE Odisha)' },
    { value: 'PSEB', label: 'Punjab School Education Board (PSEB)' },
    { value: 'RBSE', label: 'Rajasthan Board of Secondary Education (RBSE)' },
    { value: 'Sikkim Board', label: 'Sikkim State Board of School Education' },
    { value: 'TNDGE', label: 'Tamil Nadu Board (TNDGE / Samacheer Kalvi)' },
    { value: 'BSET', label: 'Telangana Board of Secondary Education (BSET)' },
    { value: 'TBSE', label: 'Tripura Board of Secondary Education (TBSE)' },
    { value: 'UPMSP', label: 'Uttar Pradesh Madhyamik Shiksha Parishad (UPMSP)' },
    { value: 'UBSE', label: 'Uttarakhand Board of School Education (UBSE)' },
    { value: 'WBBSE', label: 'West Bengal Board of Secondary Education (WBBSE)' },
    { value: 'Delhi Board', label: 'Delhi Board of Secondary Education' },
    { value: 'Other State Board', label: 'Other State Board' }
  ];

  // Stream Options
  const graduateStreams = [
    'Diploma (ITI / Polytechnic)',
    "Bachelor's Degree (B.A. / B.Sc. / B.Com)",
    "Bachelor's Degree (B.Tech / B.E.)",
    "Bachelor's Degree (BCA / BBA / Others)",
    'Professional Degree (MBBS / LLB / CA / CS)',
    'Others'
  ];
  
  const postGraduateStreams = [
    'Post Graduation (M.A. / M.Sc. / M.Com)',
    'Post Graduation (M.Tech / M.E.)',
    'Post Graduation (MBA / MCA / Others)',
    'M.Phil',
    'Ph.D / Doctorate',
    'Post Doctoral',
    'Professional Degree (MBBS / LLB / CA / CS)',
    'Others'
  ];

  return (
    <div className="animate-fadeIn">
      <StepWrapper title="4. Educational Details">
        <div className="space-y-8">

          {/* Section 1: 10th Standard (Fixed) */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="text-sm font-bold text-starparth-navy uppercase tracking-wider mb-4 border-b pb-2">Secondary School (10th) Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <FormField name="board10" label="BOARD (10TH)" type="select" options={boardOptions} />
              <FormField name="roll10" label="ROLL NUMBER (10TH)" placeholder="Enter 10th Roll No" />
              <FormField name="year10" label="PASSING YEAR (10TH)" type="select" options={years} />
              <FormField name="percentage10" label="PERCENTAGE / CGPA (10TH)" placeholder="e.g. 75.5 or 8.5" />
            </div>
          </div>

          {/* Section 2: Highest Qualification Selector */}
          <div className="bg-red-50 p-6 rounded-lg border border-red-100 shadow-sm">
            <FormField
              name="highestQualification"
              label="HIGHEST QUALIFICATION"
              type="select"
              options={qualificationOptions}
            />
          </div>

          {/* Section 3: Dynamic Fields based on Qualification */}
          {highestQualification === '10+2' && (
            <div className="animate-fadeIn bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wider mb-4 border-b pb-2">Senior Secondary (10+2) Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <FormField name="board12" label="BOARD (10+2)" type="select" options={boardOptions} />
                <FormField name="roll12" label="ROLL NUMBER (10+2)" placeholder="Enter 12th Roll No" />
                <FormField name="year12" label="PASSING YEAR (10+2)" type="select" options={years} />
                <FormField name="percentage12" label="PERCENTAGE / CGPA (10+2)" placeholder="e.g. 80.0 or 8.5" />
              </div>
            </div>
          )}

          {highestQualification === 'Graduate' && (
            <div className="animate-fadeIn bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wider mb-4 border-b pb-2">
                Graduation Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <FormField
                  name="streamGrad"
                  label="STREAM / SUBJECT"
                  type="select"
                  options={graduateStreams}
                />
                <FormField name="universityGrad" label="UNIVERSITY / COLLEGE NAME" placeholder="Full name of Univ/College" />
                <FormField name="yearGrad" label="PASSING YEAR" type="select" options={years} />
                <FormField name="percentageGrad" label="PERCENTAGE / CGPA" placeholder="e.g. 8.5 or 85" />
              </div>
            </div>
          )}

          {highestQualification === 'Post-Graduate' && (
            <div className="animate-fadeIn bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wider mb-4 border-b pb-2">
                Post-Graduation Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <FormField
                  name="streamPG"
                  label="STREAM / SUBJECT"
                  type="select"
                  options={postGraduateStreams}
                />
                <FormField name="universityPG" label="UNIVERSITY / COLLEGE NAME" placeholder="Full name of Univ/College" />
                <FormField name="yearPG" label="PASSING YEAR" type="select" options={years} />
                <FormField name="percentagePG" label="PERCENTAGE / CGPA" placeholder="e.g. 9.0 or 90" />
              </div>
            </div>
          )}

          {highestQualification === 'Ph.D' && (
            <div className="animate-fadeIn p-4 border rounded-lg bg-gray-50">
              <p className="text-gray-500 italic text-center text-sm">Please provide details of your Ph.D qualification in the fields below if applicable.</p>
              <FormField name="otherQualificationDetails" label="PH.D DESCRIPTION / SPECIALIZATION" placeholder="Describe your specialization" />
            </div>
          )}

        </div>
      </StepWrapper>
    </div>
  );
};

export default Step3Education;
