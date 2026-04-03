import React, { useState, useRef } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { loginSchema, internshipAccountSchema } from '../utils/validators';
import useAuth from '../hooks/useAuth';
import { login as loginApi, registerInternshipAccount, sendOtp } from '../api/authApi';
import useMultiStep from '../hooks/useMultiStep';

import PasswordInput from '../components/PasswordInput';
import CaptchaBox from '../components/CaptchaBox';
import Spinner from '../components/Spinner';

// Internship Steps
import Step1AccountInfo from '../steps/internship/Step1AccountInfo';
import Step2Verification from '../steps/internship/Step2Verification';
import Step3Password from '../steps/internship/Step3Password';
import Step5Success from '../steps/internship/Step5Success';

import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth } from '../firebase';
import * as yup from 'yup';

const InputWrapper = ({ children, error, label, asterisk = true }) => (
  <div className="mb-4">
    <label className="block text-sm font-bold text-gray-800 mb-1">
      {label} {asterisk && <span className="text-red-500 font-bold">*</span>}
    </label>
    <div className="relative">
      {children}
    </div>
    {error && (
      <p className="text-xs text-red-600 mt-1 font-medium">
        {error.message}
      </p>
    )}
  </div>
);

const InternshipLogin = () => {
  const navigate = useNavigate();
  const { login: setAuthUser } = useAuth();
  const captchaRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('login');

  // --- Registration State ---
  const { currentStep, nextStep, prevStep, isFirst, isLast, resetSteps } = useMultiStep(4);
  const [otpSent, setOtpSent] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [successData, setSuccessData] = useState(null);
  const recaptchaRef = useRef(null);

  const registrationValidation = [
    internshipAccountSchema,
    yup.object({ isVerified: yup.boolean().oneOf([true], 'Required') }),
    yup.object({
      password: yup.string().min(8, 'Min 8 chars').required('Required'),
      confirmPassword: yup.string().oneOf([yup.ref('password')], 'Mismatch').required('Required'),
      captchaInput: yup.string().required('Captcha required')
    }),
    yup.object()
  ];

  const currentSchema = activeSubTab === 'login' ? loginSchema : (registrationValidation[currentStep - 1] || yup.object());

  const methods = useForm({
    resolver: yupResolver(currentSchema),
    mode: 'onChange',
    defaultValues: {
      registrationNumber: '',
      password: '',
      captchaInput: '',
      fullName: '',
      identifier: '',
      isVerified: false,
      confirmPassword: ''
    }
  });

  const { handleSubmit, formState: { isValid }, trigger, getValues, setValue } = methods;

  const handleSubTabChange = (tab) => {
    if (tab === activeSubTab) return;
    setActiveSubTab(tab);
    if (tab === 'login') {
      resetSteps();
    }
  };

  const handleRegisterNext = async () => {
    const isStepValid = await trigger();
    if (!isStepValid) return;

    if (currentStep === 1) {
      const { identifier } = getValues();
      const trimmedId = identifier.trim();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedId);
      
      setValue('identifier', trimmedId);

      try {
        setLoading(true);
        if (isEmail) {
          await sendOtp(identifier);
          setOtpSent(true);
          toast.success('OTP sent to your email!');
        } else {
          if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
          }
          const confirmation = await signInWithPhoneNumber(auth, '+91' + identifier, window.recaptchaVerifier);
          setConfirmationResult(confirmation);
          setOtpSent(true);
          toast.success('OTP sent to your mobile!');
        }
        nextStep();
      } catch (err) {
        console.error('OTP Send Error:', err);
        toast.error(err.response?.data?.message || err.message || 'Failed to send OTP');
      } finally {
        setLoading(false);
      }
    } else {
      nextStep();
    }
  };

  const onRegisterSubmit = async (data) => {
    const generatedCaptcha = captchaRef.current?.getCode();
    if (data.captchaInput !== generatedCaptcha) {
      toast.error('Invalid Captcha!');
      captchaRef.current?.refresh();
      setValue('captchaInput', '');
      return;
    }

    try {
      setLoading(true);
      const nameParts = data.fullName.trim().split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '.';
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.identifier);

      const res = await registerInternshipAccount({
        firstName,
        lastName,
        email: isEmail ? data.identifier : undefined,
        mobile: !isEmail ? data.identifier : undefined,
        password: data.password
      });

      setAuthUser(
        { registrationId: res.data.registrationId, role: 'candidate', type: 'internship' },
        res.data.token
      );

      setSuccessData({
        registrationId: res.data.registrationId,
        firstName,
        lastName,
        portalType: 'internship'
      });

      toast.success('Account created successfully!');
      nextStep();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    const generatedCaptcha = captchaRef.current?.getCode();
    if (data.captchaInput !== generatedCaptcha) {
      toast.error('Invalid Captcha Code!');
      captchaRef.current?.refresh();
      methods.setValue('captchaInput', '');
      return;
    }

    try {
      setLoading(true);
      const res = await loginApi({
        registrationNumber: data.registrationNumber,
        password: data.password,
        portalType: 'internship'
      });

      toast.success('Login Successful!');
      setAuthUser(
        { registrationId: res.data.registrationId, role: 'candidate', type: 'internship' },
        res.data.token
      );
      navigate('/dashboard/internship');

    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
      captchaRef.current?.refresh();
      methods.setValue('captchaInput', '');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 py-12" style={{ background: 'rgb(237, 234, 228)' }}>

      {/* Back to Portal Selection */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm mb-6 transition-colors self-start max-w-lg w-full mx-auto"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Portal Selection
      </button>

      <div className="w-full max-w-lg bg-white rounded-[3rem] shadow-[0_30px_90px_rgba(15,23,42,0.12)] overflow-hidden border-2 border-gray-100 relative">
        {/* Navy Header Bar */}
        <div className="bg-starparth-navy text-white text-center py-4 border-b-4 border-starparth-gold">
           <h2 className="text-xl font-black uppercase tracking-[0.2em]">Internship Portal</h2>
           <p className="text-[9px] opacity-60 uppercase tracking-widest mt-1 font-bold">Starparth Technologies — Official Portal</p>
        </div>

        <div className="p-8 md:p-12">
           <div className="text-center mb-10">
             <h1 className="text-4xl font-black text-starparth-navy mb-2 tracking-tight">Internship Login</h1>
           </div>

           <div className="flex p-1 bg-gray-100/80 rounded-lg max-w-[400px] mx-auto mb-10 border border-gray-200">
             <button 
               onClick={() => handleSubTabChange('login')}
               className={`flex-1 py-3 rounded-md text-sm font-bold transition-all ${
                 activeSubTab === 'login' ? 'bg-starparth-navy text-white shadow-md' : 'text-gray-500 hover:text-gray-700'
               }`}
             >
               Login
             </button>
             <button 
               onClick={() => handleSubTabChange('register')}
               className={`flex-1 py-3 rounded-md text-sm font-bold transition-all ${
                 activeSubTab === 'register' ? 'bg-starparth-navy text-white shadow-md' : 'text-gray-500 hover:text-gray-700'
               }`}
             >
               Register Now
             </button>
           </div>

           <div id="recaptcha-container" ref={recaptchaRef}></div>

           <FormProvider {...methods}>
             {activeSubTab === 'login' ? (
               <form onSubmit={handleSubmit(onSubmit)} className="animate-fadeInRight space-y-2">
                 <InputWrapper 
                   label="Email / Phone" 
                   error={methods.formState.errors.registrationNumber}
                 >
                    <input 
                      {...methods.register('registrationNumber')}
                      placeholder="Enter Email or Phone"
                      className="w-full p-2.5 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400"
                    />
                 </InputWrapper>

                 <InputWrapper 
                   label="Password" 
                   error={methods.formState.errors.password}
                 >
                  <PasswordInput name="password" placeholder="Enter your password" variant="internship" />
                 </InputWrapper>

                 <div className="text-right mb-6">
                   <Link to="/forgot-password" disabled className="text-blue-600 hover:text-blue-800 text-xs font-bold transition-colors">
                     Forgot Password?
                   </Link>
                 </div>

                <CaptchaBox 
                  name="captchaInput"
                  error={methods.formState.errors.captchaInput}
                  ref={captchaRef}
                  variant="internship"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-starparth-navy hover:opacity-90 text-white rounded font-bold transition-all shadow-md active:scale-[0.98] mt-4"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            ) : (
              <div className="animate-fadeInRight space-y-4">
                 {currentStep === 1 && <Step1AccountInfo />}
                 {currentStep === 2 && (
                   <Step2Verification 
                     otpSent={otpSent} 
                     confirmationResult={confirmationResult} 
                     setOtpSent={setOtpSent}
                     setConfirmationResult={setConfirmationResult}
                   />
                 )}
                 {currentStep === 3 && <Step3Password captchaRef={captchaRef} />}
                 {currentStep === 4 && <Step5Success data={successData} />}

                 {currentStep < 4 && (
                    <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-100">
                       <button
                         type="button"
                         onClick={prevStep}
                         className={`px-6 py-2 rounded-lg font-bold text-sm ${
                           isFirst ? 'opacity-0 pointer-events-none' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                         }`}
                       >
                         &larr; Back
                       </button>

                       {currentStep < 3 ? (
                          <button
                            type="button"
                            onClick={handleRegisterNext}
                            disabled={loading}
                            className="px-10 py-3 bg-starparth-navy text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2"
                          >
                             {loading ? '...' : "CONTINUE \u2192"}
                          </button>
                       ) : (
                          <button
                            type="button"
                            onClick={handleSubmit(onRegisterSubmit)}
                            disabled={loading}
                            className="px-10 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all"
                          >
                             {loading ? '...' : "REGISTER"}
                          </button>
                       )}
                    </div>
                 )}
              </div>
            )}
           </FormProvider>
        </div>
      </div>
    </div>
  );
};

export default InternshipLogin;
