import React, { useState, useRef } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, Link, useLocation, Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { loginSchema, internshipAccountSchema } from '../utils/validators';
import useAuth from '../hooks/useAuth';
import { login as loginApi, registerInternshipAccount, sendOtp, resetPassword } from '../api/authApi';
import useMultiStep from '../hooks/useMultiStep';

import FormField from '../components/FormField';
import PasswordInput from '../components/PasswordInput';
import CaptchaBox from '../components/CaptchaBox';
import Spinner, { FullPageSpinner } from '../components/Spinner';
import RegisterGateway from '../components/RegisterGateway';
import OtpVerify from '../components/OtpVerify';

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

const ForgotPasswordFlow = ({ onGoBack }) => {
  const methods = useForm({
    mode: 'onChange',
    defaultValues: {
      resetEmail: '',
      isEmailVerified: '',
      newPassword: '',
      confirmPassword: ''
    }
  });

  const { handleSubmit, watch, register, formState: { errors } } = methods;
  const isVerified = watch('isEmailVerified') === 'true';
  const resetEmail = watch('resetEmail');

  const onSubmit = async (data) => {
    if (data.newPassword !== data.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    try {
      await resetPassword({ email: resetEmail, newPassword: data.newPassword, otp: data.otpToken });
      toast.success('Password updated successfully!');
      onGoBack();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Reset Password</h2>
          <p className="text-sm text-gray-500 mt-1">Enter your registered email to receive an OTP.</p>
        </div>

        <OtpVerify emailFieldName="resetEmail" isForgotPassword={true} />

        {isVerified && (
          <div className="space-y-4 animate-fadeIn mt-4 p-5 border border-green-200 bg-green-50 shadow-inner rounded-xl">
            <h4 className="font-bold text-green-900 border-b border-green-200 pb-2">Create New Password</h4>

            <PasswordInput
              name="newPassword"
              label="New Password"
              placeholder="Type new password"
              showStrength={true}
              rules={{ required: 'Password is required', minLength: { value: 6, message: 'Min 6 chars' } }}
            />

            <PasswordInput
              name="confirmPassword"
              label="Confirm Password"
              placeholder="Retype password"
              rules={{ required: 'Please confirm password' }}
            />

            <button type="submit" className="w-full py-3 mt-6 bg-red-700 text-white shadow-lg font-bold rounded-lg hover:bg-red-800 transition-all active:scale-[0.98]">
              Update Password
            </button>
          </div>
        )}

        <div className="text-center mt-6 pt-4 border-t border-gray-100">
          <button type="button" onClick={onGoBack} className="text-sm text-gray-500 hover:text-gray-800 font-bold hover:underline transition-colors flex items-center justify-center gap-2 w-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Login
          </button>
        </div>
      </form>
    </FormProvider>
  );
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login: setAuthUser } = useAuth();
  const captchaRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('login');

  const methods = useForm({
    resolver: yupResolver(loginSchema),
    mode: 'onChange',
    defaultValues: {
      registrationNumber: '',
      password: '',
      captchaInput: ''
    }
  });

  const { handleSubmit, formState: { errors } } = methods;

  const handleSubTabChange = (tab) => {
    setActiveSubTab(tab);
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
        portalType: 'exam'
      });

      toast.success('Login Successful!');
      setAuthUser(
        { registrationId: res.data.registrationId, role: 'candidate', type: 'exam' },
        res.data.token
      );
      navigate('/dashboard/candidate');

    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
      captchaRef.current?.refresh();
      methods.setValue('captchaInput', '');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 py-12">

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

      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">

        {/* Exam Portal Header Bar */}
        <div className="bg-red-700 text-white text-center py-4 border-b-4 border-red-900">
          <h2 className="text-xl font-bold uppercase tracking-widest">Examination Portal</h2>
          <p className="text-[10px] opacity-80 uppercase tracking-widest mt-0.5">Starparth Technologies — Official Portal</p>
        </div>

        <div className="p-8 md:p-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">Candidate Login</h1>
            <p className="text-gray-500 text-sm mt-1">Access your examination dashboard</p>
          </div>

          <div className="flex p-1 bg-gray-100 rounded-lg mb-8 border border-gray-200">
            <button
              onClick={() => handleSubTabChange('login')}
              className={`flex-1 py-2.5 rounded-md text-sm font-bold transition-all ${activeSubTab === 'login' ? 'bg-red-700 text-white shadow-md' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              Login
            </button>
            <button
              onClick={() => handleSubTabChange('register')}
              className={`flex-1 py-2.5 rounded-md text-sm font-bold transition-all ${activeSubTab === 'register' ? 'bg-red-700 text-white shadow-md' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              Register Now
            </button>
          </div>

          {activeSubTab === 'login' ? (
            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="space-y-1">
                  <label className="block text-sm font-bold text-gray-700">Email / Reg ID <span className="text-red-500">*</span></label>
                  <input
                    {...methods.register('registrationNumber')}
                    placeholder="Enter Email or Reg ID"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all placeholder:text-gray-400"
                  />
                  {errors.registrationNumber && <p className="text-xs text-red-600 mt-1">{errors.registrationNumber.message}</p>}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="block text-sm font-bold text-gray-700">Password <span className="text-red-500">*</span></label>
                    <button type="button" onClick={() => handleSubTabChange('forgot-password')} className="text-red-600 hover:text-red-800 text-xs font-bold hover:underline transition-colors">Forgot Password?</button>
                  </div>
                  <PasswordInput name="password" placeholder="Enter your password" variant="naked" />
                  {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
                </div>

                <CaptchaBox
                  name="captchaInput"
                  error={errors.captchaInput}
                  ref={captchaRef}
                  variant="standard"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-red-700 hover:bg-red-800 text-white rounded-lg font-bold transition-all shadow-lg active:scale-[0.98]"
                >
                  {loading ? <Spinner size="sm" color="white" /> : 'Login to Account'}
                </button>
              </form>
            </FormProvider>
          ) : activeSubTab === 'forgot-password' ? (
            <ForgotPasswordFlow onGoBack={() => handleSubTabChange('login')} />
          ) : (
            <RegisterGateway />
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
