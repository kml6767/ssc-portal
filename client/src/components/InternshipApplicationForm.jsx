import React, { useState, useRef } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import CaptchaBox from './CaptchaBox';
import Spinner from './Spinner';
import { submitInternshipApplication } from '../api/candidateApi';
import * as yup from 'yup';

const internshipAppSchema = yup.object().shape({
  firstName: yup.string().required('First Name is required'),
  lastName: yup.string().required('Last Name is required'),
  mobile: yup.string().required('Mobile is required').matches(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile'),
  fatherName: yup.string().required('Father Name is required'),
  dob: yup.date().required('Date of Birth is required'),
  gender: yup.string().required('Gender is required'),
  branch: yup.string().required('Branch is required'),
  specialization: yup.string().required('Specialization is required'),
  isPassout: yup.boolean(),
  semester: yup.string().when('isPassout', {
    is: (v) => v === false || v === undefined,
    then: (s) => s.required('Semester is required'),
    otherwise: (s) => s.optional()
  }),
  passingYear: yup.string().when('isPassout', {
    is: true,
    then: (s) => s.required('Passing Year is required'),
    otherwise: (s) => s.optional()
  }),
  percentage: yup.string().required('CGPA/Percentage is required'),
  technology: yup.string().required('Technology is required'),
  duration: yup.string().required('Duration is required'),
  captchaInput: yup.string().required('Captcha is required'),
});

// ── Style Constants ───────────────────────────────────────────────────────────

const cardStyle = {
  background: '#FFFFFF',
  border: '1px solid #D1D5DB',
  borderRadius: '14px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  marginBottom: '20px',
  overflow: 'hidden'
};

const sectionHeadingStyle = {
  fontSize: '13px',
  fontWeight: '700',
  color: '#B91C1C',
  letterSpacing: '0.07em',
  textTransform: 'uppercase'
};

const hrStyle = { border: 'none', borderTop: '1px solid #E5E7EB', margin: '0' };

const cardBodyStyle = { padding: '22px 28px 28px 28px' };

const labelStyle = {
  fontSize: '13.5px',
  fontWeight: '500',
  color: '#111827',
  marginBottom: '7px',
  display: 'block'
};

const inputBase = {
  width: '100%',
  height: '46px',
  padding: '0 14px',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  fontSize: '14px',
  color: '#111827',
  background: '#F9FAFB',
  outline: 'none',
  appearance: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box'
};

const inputReadOnly = {
  ...inputBase,
  background: '#F3F4F6',
  color: '#6B7280',
  cursor: 'not-allowed'
};

const gridTwo = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '22px' };

// ── Component ─────────────────────────────────────────────────────────────────

const InternshipApplicationForm = ({ initialData, onComplete }) => {
  const [loading, setLoading] = useState(false);
  const captchaRef = useRef(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [focusedField, setFocusedField] = useState(null);

  const methods = useForm({
    resolver: yupResolver(internshipAppSchema),
    defaultValues: {
      firstName: initialData?.firstName || '',
      lastName: initialData?.lastName || '',
      mobile: initialData?.mobile || '',
      fatherName: initialData?.fatherName || '',
      dob: initialData?.dob ? new Date(initialData.dob).toISOString().split('T')[0] : '',
      gender: initialData?.gender || '',
      branch: initialData?.branch || '',
      specialization: initialData?.specialization || '',
      isPassout: initialData?.isPassout || false,
      semester: initialData?.semester || '',
      passingYear: initialData?.passingYear ? String(initialData.passingYear) : '',
      percentage: initialData?.percentage ? String(initialData.percentage) : '',
      technology: initialData?.technology || '',
      duration: initialData?.duration || '',
    }
  });

  const { handleSubmit, register, watch, formState: { errors } } = methods;

  const isPassoutValue = watch('isPassout');

  const getInputStyle = (name) => ({
    ...inputBase,
    ...(focusedField === name ? {
      border: '1px solid #B91C1C',
      boxShadow: '0 0 0 3px rgba(185,28,28,0.08)',
      background: '#FFFFFF'
    } : {})
  });

  const onSubmit = async (data) => {
    const generatedCaptcha = captchaRef.current?.getCode();
    if (data.captchaInput !== generatedCaptcha) {
      toast.error('Invalid Captcha!');
      captchaRef.current?.refresh();
      return;
    }

    if (!resumeFile && !initialData?.resume) {
      toast.error('Please upload your resume');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (data[key] !== undefined && data[key] !== null && key !== 'captchaInput') {
          formData.append(key, data[key]);
        }
      });
      if (resumeFile) formData.append('resume', resumeFile);

      await submitInternshipApplication(formData);
      toast.success('Application submitted successfully!');
      if (onComplete) onComplete();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const passingYears = [];
  for (let y = 2026; y >= 2018; y--) passingYears.push(String(y));

  const Req = () => <span style={{ color: '#B91C1C' }}>*</span>;

  const renderError = (name) =>
    errors[name] ? <p style={{ color: '#B91C1C', fontSize: '12px', marginTop: '4px' }}>{errors[name].message}</p> : null;

  return (
    <FormProvider {...methods}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '20px' }}>
          Fill Application
        </h2>

        <form onSubmit={handleSubmit(onSubmit)}>

          {/* ── PERSONAL DETAILS ───────────────────────────────────────────────── */}
          <div style={cardStyle}>
            <div style={{ padding: '20px 28px 16px 28px' }}>
              <div style={sectionHeadingStyle}>Personal Details</div>
            </div>
            <hr style={hrStyle} />
            <div style={cardBodyStyle}>
              <div style={gridTwo}>
                {/* First Name */}
                <div>
                  <label style={labelStyle}>First Name <Req /></label>
                  <input
                    type="text"
                    placeholder="First name"
                    {...register('firstName')}
                    style={getInputStyle('firstName')}
                    onFocus={() => setFocusedField('firstName')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('firstName')}
                </div>

                {/* Last Name */}
                <div>
                  <label style={labelStyle}>Last Name <Req /></label>
                  <input
                    type="text"
                    placeholder="Last name"
                    {...register('lastName')}
                    style={getInputStyle('lastName')}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('lastName')}
                </div>

                {/* Mobile */}
                <div>
                  <label style={labelStyle}>Mobile Number <Req /></label>
                  <input
                    type="text"
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    {...register('mobile')}
                    style={getInputStyle('mobile')}
                    onFocus={() => setFocusedField('mobile')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('mobile')}
                </div>

                {/* Father Name */}
                <div>
                  <label style={labelStyle}>Father's Name <Req /></label>
                  <input
                    type="text"
                    placeholder="Father's full name"
                    {...register('fatherName')}
                    style={getInputStyle('fatherName')}
                    onFocus={() => setFocusedField('fatherName')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('fatherName')}
                </div>

                {/* Gender */}
                <div>
                  <label style={labelStyle}>Gender <Req /></label>
                  <select
                    {...register('gender')}
                    style={getInputStyle('gender')}
                    onFocus={() => setFocusedField('gender')}
                    onBlur={() => setFocusedField(null)}
                  >
                    <option value="">Select gender</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                  {renderError('gender')}
                </div>

                {/* Date of Birth */}
                <div>
                  <label style={labelStyle}>Date of Birth <Req /></label>
                  <input
                    type="date"
                    {...register('dob')}
                    style={getInputStyle('dob')}
                    onFocus={() => setFocusedField('dob')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('dob')}
                </div>
              </div>
            </div>
          </div>

          {/* ── QUALIFICATION ──────────────────────────────────────────────────── */}
          <div style={cardStyle}>
            <div style={{ padding: '20px 28px 16px 28px' }}>
              <div style={sectionHeadingStyle}>Qualification</div>
            </div>
            <hr style={hrStyle} />
            <div style={cardBodyStyle}>
              <div style={gridTwo}>
                {/* Branch */}
                <div>
                  <label style={labelStyle}>Branch <Req /></label>
                  <select
                    {...register('branch')}
                    style={getInputStyle('branch')}
                    onFocus={() => setFocusedField('branch')}
                    onBlur={() => setFocusedField(null)}
                  >
                    <option value="">Select branch</option>
                    <option>Computer Science</option>
                    <option>Bachloer of Technology</option>
                    <option>Bachloer of Computer Application</option>
                    <option>Master of Computer Application</option>
                    <option>BSc Computer Science</option>
                    <option>MSc Computer Science</option>
                  </select>
                  {renderError('branch')}
                </div>

                {/* Specialization */}
                <div>
                  <label style={labelStyle}>Specialization <Req /></label>
                  <select
                    {...register('specialization')}
                    style={getInputStyle('specialization')}
                    onFocus={() => setFocusedField('specialization')}
                    onBlur={() => setFocusedField(null)}
                  >
                    <option value="">Select specialization</option>
                    <option>Web Development</option>
                    <option>App Development</option>
                    <option>Artificial Intelligence and Machine Learning</option>
                    <option>Cyber Security</option>
                    <option>Data Science</option>
                    <option>Cloud Computing</option>
                  </select>
                  {renderError('specialization')}
                </div>
              </div>

              {/* Passout Checkbox */}
              <div style={{ margin: '18px 0 16px', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                <input
                  type="checkbox"
                  id="isPassout"
                  {...register('isPassout')}
                  style={{ width: '16px', height: '16px', accentColor: '#B91C1C' }}
                />
                <label htmlFor="isPassout" style={{ fontSize: '13.5px', fontWeight: '500', color: '#374151', cursor: 'pointer' }}>
                  I am a passout (completed graduation)
                </label>
              </div>

              <div style={gridTwo}>
                {/* Semester OR Passing Year */}
                <div>
                  {!isPassoutValue ? (
                    <>
                      <label style={labelStyle}>Semester <Req /></label>
                      <select
                        {...register('semester')}
                        style={getInputStyle('semester')}
                        onFocus={() => setFocusedField('semester')}
                        onBlur={() => setFocusedField(null)}
                      >
                        <option value="">Select semester</option>
                        <option>1st Semester</option>
                        <option>2nd Semester</option>
                        <option>3rd Semester</option>
                        <option>4th Semester</option>
                        <option>5th Semester</option>
                        <option>6th Semester</option>
                        <option>7th Semester</option>
                        <option>8th Semester</option>
                      </select>
                      {renderError('semester')}
                    </>
                  ) : (
                    <>
                      <label style={labelStyle}>Passing Year <Req /></label>
                      <select
                        {...register('passingYear')}
                        style={getInputStyle('passingYear')}
                        onFocus={() => setFocusedField('passingYear')}
                        onBlur={() => setFocusedField(null)}
                      >
                        <option value="">Select year</option>
                        {passingYears.map(y => <option key={y}>{y}</option>)}
                      </select>
                      {renderError('passingYear')}
                    </>
                  )}
                </div>

                {/* CGPA / Percentage */}
                <div>
                  <label style={labelStyle}>CGPA / Percentage <Req /></label>
                  <input
                    type="text"
                    placeholder="e.g. 8.5 or 85%"
                    {...register('percentage')}
                    style={getInputStyle('percentage')}
                    onFocus={() => setFocusedField('percentage')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {renderError('percentage')}
                </div>
              </div>
            </div>
          </div>

          {/* ── INTERNSHIP PREFERENCES ─────────────────────────────────────────── */}
          <div style={cardStyle}>
            <div style={{ padding: '20px 28px 16px 28px' }}>
              <div style={sectionHeadingStyle}>Internship Preferences</div>
            </div>
            <hr style={hrStyle} />
            <div style={cardBodyStyle}>
              <div style={gridTwo}>
                {/* Technology */}
                <div>
                  <label style={labelStyle}>Technology <Req /></label>
                  <select
                    {...register('technology')}
                    style={getInputStyle('technology')}
                    onFocus={() => setFocusedField('technology')}
                    onBlur={() => setFocusedField(null)}
                  >
                    <option value="">Select technology</option>
                    <option>Java Development</option>
                    <option>Python Development</option>
                    <option>MERN Stack</option>
                    <option>React Native</option>
                    <option>AI ML</option>
                    <option>DevOps</option>
                    <option>Data Science</option>
                    <option>Android Development</option>
                    <option>Cloud Computing</option>
                    <option>Flutter</option>
                  </select>
                  {renderError('technology')}
                </div>

                {/* Duration */}
                <div>
                  <label style={labelStyle}>Duration <Req /></label>
                  <select
                    {...register('duration')}
                    style={getInputStyle('duration')}
                    onFocus={() => setFocusedField('duration')}
                    onBlur={() => setFocusedField(null)}
                  >
                    <option value="">Select duration</option>
                    <option>2 Months</option>
                    <option>3 Months</option>
                    <option>4 Months</option>
                    <option>6 Months</option>
                  </select>
                  {renderError('duration')}
                </div>
              </div>
            </div>
          </div>

          {/* ── RESUME UPLOAD ──────────────────────────────────────────────────── */}
          <div style={cardStyle}>
            <div style={{ padding: '20px 28px 16px 28px' }}>
              <div style={sectionHeadingStyle}>Resume Upload</div>
            </div>
            <hr style={hrStyle} />
            <div style={cardBodyStyle}>
              <label style={labelStyle}>Resume (PDF only) <Req /></label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px', border: '2px dashed #E5E7EB', borderRadius: '10px', background: '#F9FAFB' }}>
                <input
                  type="file"
                  accept=".pdf"
                  id="resume-upload"
                  style={{ display: 'none' }}
                  onChange={(e) => setResumeFile(e.target.files[0])}
                />
                <label
                  htmlFor="resume-upload"
                  style={{ cursor: 'pointer', padding: '8px 20px', background: '#FEE2E2', color: '#B91C1C', borderRadius: '8px', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' }}
                >
                  Choose File
                </label>
                <p style={{ fontSize: '13.5px', color: '#374151', margin: 0 }}>
                  {resumeFile
                    ? resumeFile.name
                    : initialData?.resume
                      ? '✅ Resume already uploaded'
                      : 'No file chosen — PDF only, max 2MB'}
                </p>
              </div>
            </div>
          </div>

          {/* ── CONFIRM & SUBMIT ───────────────────────────────────────────────── */}
          <div style={cardStyle}>
            <div style={{ padding: '20px 28px 16px 28px' }}>
              <div style={sectionHeadingStyle}>Confirm &amp; Submit</div>
            </div>
            <hr style={hrStyle} />
            <div style={{ ...cardBodyStyle, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
              <p style={{ fontSize: '13px', color: '#6B7280', textAlign: 'center' }}>
                Please solve the captcha below to confirm your submission.
              </p>
              <CaptchaBox
                name="captchaInput"
                error={errors.captchaInput}
                register={register}
                ref={captchaRef}
              />
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  maxWidth: '400px',
                  height: '50px',
                  background: loading ? '#9CA3AF' : '#B91C1C',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '700',
                  letterSpacing: '0.06em',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                {loading ? <Spinner size="sm" /> : 'Submit Application'}
              </button>
            </div>
          </div>

        </form>
      </div>
    </FormProvider>
  );
};

export default InternshipApplicationForm;
