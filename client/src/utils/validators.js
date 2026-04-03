import * as yup from 'yup';

const phoneRegex = /^[6-9]\d{9}$/;
const aadhaarRegex = /^\d{12}$/;

// ── Shared Base Validations ───────────────────────────────────────────────

export const step1BasicSchema = yup.object().shape({
  firstName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('First Name is required').trim(),
  lastName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Last Name is required').trim(),
  fatherName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Father Name is required').trim(),
  dob: yup.date().required('Date of Birth is required').max(new Date(new Date().setFullYear(new Date().getFullYear() - 16)), 'Must be at least 16 years old'),
  gender: yup.string().required('Gender is required'),
  category: yup.string().required('Category is required'),
  aadhaar: yup.string().matches(aadhaarRegex, 'Aadhaar must be exactly 12 digits').required('Aadhaar is required'),
  mobile: yup.string().matches(phoneRegex, 'Invalid mobile number').required('Mobile is required'),
  email: yup.string().email('Invalid email address').required('Email is required'),
});

export const internshipAccountSchema = yup.object().shape({
  fullName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Full Name is required').trim(),
  identifier: yup.string()
    .required('Email or Mobile number is required')
    .test('is-email-or-phone', 'Enter a valid Email or 10-digit Mobile number', (value) => {
      if (!value) return false;
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      const isPhone = phoneRegex.test(value);
      return isEmail || isPhone;
    }),
});

export const examStep1Schema = yup.object().shape({
  firstName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('First Name is required').trim(),
  lastName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Last Name is required').trim(),
  fatherName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Father Name is required').trim(),
  motherName: yup.string().matches(/^[a-zA-Z\s.]*$/, 'Only alphabets are allowed').required('Mother Name is required').trim(),
  dob: yup.date().required('Date of Birth is required').max(new Date(new Date().setFullYear(new Date().getFullYear() - 16)), 'Must be at least 16 years old'),
  nationality: yup.string().required('Nationality is required'),
  gender: yup.string().required('Gender is required'),
  category: yup.string().required('Category is required'),
  aadhaar: yup.string().matches(aadhaarRegex, 'Aadhaar must be exactly 12 digits').required('Aadhaar is required'),
  mobile: yup.string().matches(phoneRegex, 'Invalid mobile number').required('Mobile is required'),
  email: yup.string().email('Invalid email address').required('Email is required'),
});

export const examStep2Schema = yup.object().shape({
  permanentAddress: yup.string().required('Permanent Address is required').min(10, 'Address is too short'),
  state: yup.string().required('State is required'),
  district: yup.string().required('District is required'),
  pincode: yup.string()
    .matches(/^\d{6}$/, 'Pincode must be exactly 6 digits')
    .required('Pincode is required'),
});

export const examStep3CenterSchema = yup.object().shape({
  examState: yup.string().required('Preferred State is required'),
  examCity1: yup.string().required('First Choice City is required'),
  examCity2: yup.string()
    .required('Second Choice City is required')
    .notOneOf([yup.ref('examCity1')], 'Second choice must be different from first choice'),
  examCity3: yup.string()
    .required('Third Choice City is required')
    .notOneOf([yup.ref('examCity1'), yup.ref('examCity2')], 'Third choice must be different from previous choices')
});

export const examStep3Schema = yup.object().shape({
  // 10th Details (Fixed)
  board10: yup.string().required('10th Board is required'),
  roll10: yup.string().matches(/^\d+$/, 'Must contain only numbers').required('10th Roll Number is required'),
  year10: yup.string().matches(/^\d{4}$/, 'Year must be a 4-digit number').required('10th Passing Year is required'),
  percentage10: yup.string().matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid percentage (e.g., 85 or 85.50)').required('10th Percentage is required'),

  // Highest Qualification (Trigger)
  highestQualification: yup.string().required('Highest Qualification is required'),

  // Conditional Fields for 10+2
  board12: yup.string().when('highestQualification', {
    is: '10+2',
    then: (schema) => schema.required('12th Board is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  roll12: yup.string().when('highestQualification', {
    is: '10+2',
    then: (schema) => schema.matches(/^\d+$/, 'Must contain only numbers').required('12th Roll Number is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  year12: yup.string().when('highestQualification', {
    is: '10+2',
    then: (schema) => schema
      .matches(/^\d{4}$/, 'Year must be a 4-digit number')
      .required('12th Passing Year is required')
      .test('is-after-10th', 'Year cannot be earlier than 10th passing year', function(value) {
        const year10 = this.parent.year10;
        if (!value || !year10) return true;
        return parseInt(value) > parseInt(year10);
      }),
    otherwise: (schema) => schema.notRequired(),
  }),
  percentage12: yup.string().when('highestQualification', {
    is: '10+2',
    then: (schema) => schema.matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid percentage').required('12th Percentage is required'),
    otherwise: (schema) => schema.notRequired(),
  }),

  // Conditional Fields for Graduation
  streamGrad: yup.string().when('highestQualification', {
    is: 'Graduate',
    then: (schema) => schema.required('Stream/Subject is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  universityGrad: yup.string().when('highestQualification', {
    is: 'Graduate',
    then: (schema) => schema.required('University/College name is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  yearGrad: yup.string().when('highestQualification', {
    is: 'Graduate',
    then: (schema) => schema
      .matches(/^\d{4}$/, 'Year must be a 4-digit number')
      .required('Passing Year is required')
      .test('is-after-10th', 'Year cannot be earlier than 10th passing year', function(value) {
        const year10 = this.parent.year10;
        if (!value || !year10) return true;
        return parseInt(value) > parseInt(year10);
      }),
    otherwise: (schema) => schema.notRequired(),
  }),
  percentageGrad: yup.string().when('highestQualification', {
    is: 'Graduate',
    then: (schema) => schema.matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid percentage').required('Percentage is required'),
    otherwise: (schema) => schema.notRequired(),
  }),

  // Conditional Fields for Post-Graduation
  streamPG: yup.string().when('highestQualification', {
    is: 'Post-Graduate',
    then: (schema) => schema.required('Stream/Subject is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  universityPG: yup.string().when('highestQualification', {
    is: 'Post-Graduate',
    then: (schema) => schema.required('University/College name is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  yearPG: yup.string().when('highestQualification', {
    is: 'Post-Graduate',
    then: (schema) => schema
      .matches(/^\d{4}$/, 'Year must be a 4-digit number')
      .required('Passing Year is required')
      .test('is-after-10th', 'Year cannot be earlier than 10th passing year', function(value) {
        const year10 = this.parent.year10;
        if (!value || !year10) return true;
        return parseInt(value) > parseInt(year10);
      }),
    otherwise: (schema) => schema.notRequired(),
  }),
  percentagePG: yup.string().when('highestQualification', {
    is: 'Post-Graduate',
    then: (schema) => schema.matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid percentage').required('Percentage is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
});

export const examStep4Schema = yup.object().shape({
  idType: yup.string().required('ID Type is required'),
  idNumber: yup.string()
    .required('ID Number is required')
    .test('match-aadhaar', 'ID Number must match Aadhaar from Step 1', function(value) {
      const { idType } = this.parent;
      // Note: In react-hook-form + yup, context contains all form values
      const aadhaarStep1 = this.options.context?.aadhaar;
      
      if (idType === 'Aadhaar Card' && value !== aadhaarStep1) {
        return false;
      }
      return true;
    }),
  
  // Document Uploads (Required)
  photograph: yup.mixed().required('Photograph is required'),
  signature: yup.mixed().required('Signature is required'),
  idProofDoc: yup.mixed().required('ID Proof Document is required'),
  cert10th: yup.mixed().required('10th Certificate is required'),
  highestQualificationDoc: yup.mixed().required('Highest Qualification Certificate is required'),
  livePhoto: yup.mixed().required('Live Camera Photo is required'),
  
  // Optional / Conditional
  categoryCert: yup.mixed().test('required-if-not-general', 'Category Certificate is required', function(value) {
    const category = this.options.context?.category;
    if (category && category !== 'General-UR') {
      return value != null && value !== ''; // require file if not General-UR
    }
    return true; // otherwise not required
  }),
});

export const passwordSchema = yup.object().shape({
  password: yup.string()
    .min(8, 'Password must be at least 8 characters')
    .matches(/[a-z]/, 'Must contain one lowercase letter')
    .matches(/[A-Z]/, 'Must contain one uppercase letter')
    .matches(/[0-9]/, 'Must contain one number')
    .matches(/[\W]/, 'Must contain one special character')
    .required('Password is required'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Passwords must match')
    .required('Confirm Password is required'),
});

export const loginSchema = yup.object().shape({
  registrationNumber: yup.string().required('Email / Phone / ID is required'),
  password: yup.string().required('Password is required'),
  captchaInput: yup.string().required('Captcha is required')
});
