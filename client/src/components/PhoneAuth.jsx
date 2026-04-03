import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { passwordSchema } from '../utils/validators';
import PasswordInput from './PasswordInput';
import CaptchaBox from './CaptchaBox';
import { auth } from '../firebase';
import toast from 'react-hot-toast';

// Helper Spinner specific for PhoneAuth or app's global spinner
const LoaderSpinner = () => (
  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
  </svg>
);

const PhoneAuth = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const portalType = location.state?.portalType || 'internship';

  const methods = useForm({
    resolver: yupResolver(passwordSchema),
    mode: 'onChange',
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  
  // Steps: 1 ('INPUT_DETAILS'), 2 ('ENTER_OTP'), 3 ('CREATE_PASSWORD'), 4 ('SUCCESS')
  const [step, setStep] = useState(1); 
  
  // OTP state
  const [otp, setOtp] = useState(new Array(6).fill(''));
  const otpRefs = useRef([]);
  const captchaRef = useRef(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(60);
  
  const [confirmationResult, setConfirmationResult] = useState(null);

  // Setup reCAPTCHA
  useEffect(() => {
    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
          callback: (response) => {
            console.log("reCAPTCHA solved");
          },
          'expired-callback': () => {
            setError('reCAPTCHA expired. Please refresh and try again.');
          }
        });
      }
    } catch (err) {
      console.error("reCAPTCHA init error:", err);
      setError("reCAPTCHA failed to initialize. Please refresh the page.");
    }

    return () => {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    };
  }, []);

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

  // Handle Send OTP
  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      return setError('Please enter your full name');
    }
    if (phone.length !== 10) {
      return setError('Please enter a valid 10-digit mobile number');
    }

    setLoading(true);
    const phoneNumber = '+91' + phone;

    try {
      if (!window.recaptchaVerifier) {
        throw new Error("reCAPTCHA not initialized. Please refresh.");
      }
      
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
      setConfirmationResult(confirmation);
      setStep(2);
      setCountdown(60);
      setOtp(new Array(6).fill(''));
    } catch (err) {
      console.error("Firebase Auth Error:", err);
      // Detailed error messages based on Firebase error codes
      if (err.code === 'auth/invalid-phone-number') {
        setError('Invalid phone number format. Please check the number.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. SMS quota might be exceeded or your IP is blocked temporarily.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Phone Authentication is not enabled in Firebase Console. Please enable it.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Network error. Please check your internet connection.');
      } else {
        setError(`Failed to send OTP: ${err.message || 'Unknown error'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP Input Change
  const handleOtpChange = (e, index) => {
    const value = e.target.value;
    if (isNaN(value)) return;

    const newOtp = [...otp];
    // Allow only last character if multiple chars entered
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

  // Handle Backspace for OTP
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
  }

  // Verify OTP
  const verifyOTP = async (otpString) => {
    setError('');
    setLoading(true);
    try {
      const result = await confirmationResult.confirm(otpString);
      setStep(3); // Password Creation Screen
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/invalid-verification-code') {
        setError('Wrong OTP. Please check and try again.');
      } else if (err.code === 'auth/code-expired') {
        setError('OTP has expired. Please request a new one.');
      } else {
        setError('Failed to verify OTP. Try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleHookFormPasswordSubmit = (data) => {
    const generatedCaptcha = captchaRef.current?.getCode();
    if (data.captchaInput !== generatedCaptcha) {
      toast.error('Invalid Captcha Code!');
      captchaRef.current?.refresh();
      methods.setValue('captchaInput', '');
      return;
    }

    setError('');
    setLoading(true);

    // Move to success screen briefly then redirect
    setStep(4);
    
    setTimeout(() => {
      navigate(`/register/${portalType}`, {
        state: { 
          authData: { 
            fullName, 
            phone, 
            password: data.password 
          } 
        }
      });
    }, 2000);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-100">
      <div id="recaptcha-container"></div>
      
      {/* Top Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Registration</h2>
        <p className="text-sm text-gray-500 mt-1">
          {step === 1 && "Create your account profile"}
          {step === 2 && "Verification Code"}
          {step === 3 && "Create Secure Password"}
          {step === 4 && "Verified Successfully!"}
        </p>
      </div>

      {/* Errors */}
      {error && (
        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 text-center font-medium border border-red-100">
          {error}
        </div>
      )}

      {/* STEP 1: Enter Name and Phone */}
      {step === 1 && (
        <form onSubmit={handleSendOTP} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number</label>
            <div className="flex border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-amber-500 focus-within:border-amber-500 transition-all">
              <span className="bg-gray-100 px-4 py-3 text-gray-600 font-medium border-r border-gray-300">
                +91
              </span>
              <input
                type="tel"
                maxLength="10"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} // only numbers
                placeholder="10-digit number"
                className="w-full px-4 py-3 outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || phone.length !== 10 || !fullName.trim()}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 rounded-lg mt-2 transition-all disabled:bg-gray-300 flex justify-center items-center gap-2"
          >
            {loading ? <LoaderSpinner /> : 'Send OTP'}
          </button>
        </form>
      )}

      {/* STEP 2: Verify OTP */}
      {step === 2 && (
        <div className="space-y-6 text-center">
          <p className="text-sm text-gray-600">
            Verify the 6-digit code sent to <br />
            <span className="font-bold text-gray-900">+91 {phone}</span>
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
                className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold border-2 border-gray-200 rounded-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-100 outline-none transition-all"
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
                    className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold mb-4 hover:bg-black transition-all shadow-lg"
                >
                    Verify & Continue
                </button>
            )}

            <div className="text-sm text-gray-500 mt-4">
              {countdown > 0 ? (
                <p>Resend code in <span className="font-bold text-amber-600">{countdown}s</span></p>
              ) : (
                <button 
                  onClick={() => handleSendOTP()} 
                  className="font-bold text-amber-600 hover:text-amber-700 transition-all underline decoration-dotted underline-offset-4"
                  disabled={loading}
                >
                  Resend OTP Now
                </button>
              )}
            </div>
          </div>
          
          <button 
            onClick={() => setStep(1)} 
            className="text-xs text-gray-400 hover:text-gray-700 font-bold uppercase tracking-widest mt-4"
          >
            &larr; Change Number
          </button>
        </div>
      )}

      {/* STEP 3: CREATE PASSWORD */}
      {step === 3 && (
        <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleHookFormPasswordSubmit)} className="space-y-4 text-left">
                
                <div className="bg-amber-50 border border-amber-100 p-4 rounded-lg mb-6 shadow-sm">
                    <h4 className="text-sm font-bold text-gray-800 mb-2">Password Requirements:</h4>
                    <ul className="text-xs space-y-1.5 list-disc pl-5 text-gray-600">
                        <li>Minimum 8 characters long</li>
                        <li>At least 1 uppercase letter (A-Z)</li>
                        <li>At least 1 lowercase letter (a-z)</li>
                        <li>At least 1 number (0-9)</li>
                        <li>At least 1 special character (@, #, $, etc.)</li>
                    </ul>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mb-6">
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
                    className="w-full bg-[#CBD5E1] font-bold text-white py-4 rounded-lg mt-8 text-lg hover:bg-amber-500 transition-colors disabled:bg-gray-400 disabled:shadow-none flex justify-center items-center gap-2"
                >
                    {loading ? <LoaderSpinner /> : 'Create Account & Continue'}
                </button>
            </form>
        </FormProvider>
      )}

      {/* STEP 4: SUCCESS */}
      {step === 4 && (
        <div className="text-center py-6 space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Successfully Verified!</h3>
          <p className="text-gray-500 text-sm pb-4 px-4">
            Welcome <span className="font-semibold text-gray-700">{fullName}</span>, <br/>
            Your profile is ready. Bringing you to the registration portal.
          </p>
          <div className="flex justify-center mt-4">
            <LoaderSpinner />
          </div>
        </div>
      )}
    </div>
  );
};

export default PhoneAuth;
