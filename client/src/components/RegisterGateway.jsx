import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { passwordSchema } from '../utils/validators';
import PasswordInput from './PasswordInput';
import CaptchaBox from './CaptchaBox';
import { sendOtp, verifyOtp, registerExamAccount } from '../api/authApi';

const LoaderSpinner = () => (
  <svg className="animate-spin h-5 w-5 text-white inline-block" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
  </svg>
);

const RegisterGateway = () => {
  const navigate = useNavigate();

  // Step 1: 1 (Details), 2 (OTP), 3 (Password), 4 (Success)
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // User input state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [generatedId, setGeneratedId] = useState('');

  // OTP State
  const [otp, setOtp] = useState(new Array(6).fill(''));
  const otpRefs = useRef([]);
  const captchaRef = useRef(null);
  const [countdown, setCountdown] = useState(60);

  // Hook form for step 3 password
  const methods = useForm({
    resolver: yupResolver(passwordSchema),
    mode: 'onChange',
  });

  // Timer for Resend OTP
  useEffect(() => {
    let timer;
    if (step === 2 && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || phone.length !== 10) {
      return setError('Please fill all details correctly.');
    }

    setLoading(true);
    try {
      await sendOtp(email, phone);
      setStep(2);
      setCountdown(60);
      setOtp(new Array(6).fill(''));
      toast.success('OTP sent to your email');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (e, index) => {
    const value = e.target.value;
    if (isNaN(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-focus next box
    if (value && index < 5 && otpRefs.current[index + 1]) {
      otpRefs.current[index + 1].focus();
    }

    // Auto-submit logic if 6th digit is entered
    if (value && index === 5 && newOtp.every((v) => v !== '')) {
      verifyOTP(newOtp.join(''));
    }
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0 && otpRefs.current[index - 1]) {
      otpRefs.current[index - 1].focus();
    }
  };

  const handleManualVerify = () => {
    if (otp.some(v => v === '')) {
      setError('Please enter the 6-digit OTP');
      return;
    }
    verifyOTP(otp.join(''));
  };

  const verifyOTP = async (otpString) => {
    setError('');
    setLoading(true);
    try {
      await verifyOtp(email, otpString);
      toast.success('Email verified successfully!');
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePassword = async (data) => {
    const generatedCaptcha = captchaRef.current?.getCode();
    if (data.captchaInput !== generatedCaptcha) {
      toast.error('Invalid Captcha Code!');
      captchaRef.current?.refresh();
      methods.setValue('captchaInput', '');
      return;
    }

    // Generate the Registration ID here so we can show it to the user right away
    const year = new Date().getFullYear();
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let suffix = '';
    for (let i = 0; i < 8; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const finalRegId = `STARPARTH-EXM-${year}-${suffix}`;
    setGeneratedId(finalRegId);

    // Save to database right away
    setLoading(true);
    try {
      await registerExamAccount({
        firstName: fullName.split(' ')[0],
        lastName: fullName.split(' ').slice(1).join(' '),
        mobile: phone,
        email,
        password: data.password,
        registrationId: finalRegId
      });
      setStep(4);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const proceedToApplication = () => {
    navigate('/register/exam', {
      state: {
        authData: {
          fullName,
          phone,
          email,
          password: methods.getValues('password'),
          registrationId: generatedId
        }
      }
    });
  };

  return (
    <div className="w-full text-center">

      {/* Top Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Registration</h2>
        <p className="text-sm text-gray-500 mt-1">
          {step === 1 && "Start your exam application"}
          {step === 2 && "Email Verification Code"}
          {step === 3 && "Create Secure Password"}
          {step === 4 && "Preparing Application..."}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 font-medium border border-red-100">
          {error}
        </div>
      )}

      {/* STEP 1: Details */}
      {step === 1 && (
        <form onSubmit={handleSendOTP} className="space-y-4 text-left">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value.replace(/[^a-zA-Z\s.]/g, ''))}
              placeholder="e.g. Rahul Sharma"
              className="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-red-500 outline-none transition-all placeholder:text-gray-400"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number *</label>
            <div className="flex border border-gray-300 rounded focus-within:ring-2 focus-within:ring-red-500 focus-within:border-red-500 transition-all overflow-hidden bg-white">
              <span className="bg-gray-100 px-3 py-2.5 text-gray-600 font-medium border-r border-gray-300">
                +91
              </span>
              <input
                type="tel"
                maxLength="10"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit number"
                className="w-full p-2.5 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-red-500 outline-none transition-all placeholder:text-gray-400"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || phone.length !== 10 || !fullName.trim() || !email.trim()}
            className="w-full py-3 bg-red-700 hover:bg-red-800 text-white rounded-lg font-bold transition-all shadow-lg active:scale-[0.98] disabled:bg-gray-400 disabled:shadow-none flex justify-center items-center gap-2 mt-4"
          >
            {loading ? <LoaderSpinner /> : 'Send OTP'}
          </button>
        </form>
      )}

      {/* STEP 2: OTP */}
      {step === 2 && (
        <div className="space-y-6">
          <p className="text-sm text-gray-600">
            Verify the 6-digit code sent to <br />
            <span className="font-bold text-gray-900">{email}</span>
          </p>

          <div className="flex justify-center gap-2">
            {otp.map((data, index) => (
              <input
                key={index}
                type="text"
                maxLength="1"
                ref={(el) => (otpRefs.current[index] = el)}
                value={data}
                onChange={(e) => handleOtpChange(e, index)}
                onKeyDown={(e) => handleOtpKeyDown(e, index)}
                className="w-10 h-12 text-center text-xl font-bold border-2 border-gray-200 rounded focus:border-red-500 focus:ring-2 focus:ring-red-100 outline-none transition-all"
              />
            ))}
          </div>

          <div className="pt-2">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-2">
                <LoaderSpinner />
                <span className="text-xs text-gray-500 mt-2">Authenticating...</span>
              </div>
            ) : (
              <button
                onClick={handleManualVerify}
                className="w-full py-3 bg-red-700 text-white rounded-lg font-bold hover:bg-red-800 transition-all shadow-lg"
              >
                Verify & Continue
              </button>
            )}

            <div className="text-sm text-gray-500 mt-4">
              {countdown > 0 ? (
                <p>Resend code in <span className="font-bold text-red-600">{countdown}s</span></p>
              ) : (
                <button
                  onClick={() => handleSendOTP()}
                  className="font-bold text-red-600 hover:text-red-800 transition-all underline"
                  disabled={loading}
                >
                  Resend OTP Now
                </button>
              )}
            </div>
          </div>

          <button
            onClick={() => setStep(1)}
            className="text-xs text-gray-400 hover:text-gray-700 font-bold uppercase mt-4"
          >
            &larr; Change Details
          </button>
        </div>
      )}

      {/* STEP 3: Password */}
      {step === 3 && (
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(handleCreatePassword)} className="space-y-4 text-left">
            {/* Note: User specifically requested removal of the instruction box here */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 mb-6">
              <PasswordInput
                name="password"
                label="Create Password"
                showStrength={true}
              />

              <div className="mt-4">
                <PasswordInput
                  name="confirmPassword"
                  label="Confirm Password"
                />
              </div>
            </div>

            <CaptchaBox
              name="captchaInput"
              error={methods.formState.errors.captchaInput}
              ref={captchaRef}
              variant="standard"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold transition-all shadow-lg active:scale-[0.98] text-lg disabled:bg-gray-400 disabled:shadow-none flex justify-center items-center gap-2"
            >
              {loading ? <LoaderSpinner /> : 'Create Account & Continue'}
            </button>
          </form>
        </FormProvider>
      )}

      {/* STEP 4: SUCCESS Handoff */}
      {step === 4 && (
        <div className="py-2 text-center animate-fade-in text-gray-800">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-6 shadow-md shadow-red-200">
            <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-3xl font-black mb-1 tracking-tight uppercase">Account Created!</h2>
          <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-8">Welcome to Starparth Technologies</p>

          <div className="bg-red-50 border border-red-100 rounded-3xl p-6 mb-4 shadow-sm">
            <p className="text-[10px] text-red-600 uppercase font-black tracking-widest mb-3">Your Final Registration ID</p>
            <p className="text-xl font-mono font-black tracking-widest select-all text-red-800">{generatedId}</p>
          </div>

          <div className="bg-amber-50 text-amber-800 border border-amber-100 rounded-2xl p-4 mb-6">
            <p className="text-xs font-bold uppercase tracking-widest">Next: Proceed to complete your application.</p>
          </div>

          <button
            onClick={proceedToApplication}
            className="w-full bg-red-700 text-white py-5 rounded-2xl font-black text-lg hover:bg-red-800 transition-all shadow-xl hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-3 uppercase"
          >
            Fill Application &rarr;
          </button>
        </div>
      )}
    </div>
  );
};

export default RegisterGateway;
