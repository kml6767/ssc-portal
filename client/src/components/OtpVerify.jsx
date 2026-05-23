import React, { useState, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { sendOtp, verifyOtp, forgotPassword } from '../api/authApi';

const OtpVerify = ({ emailFieldName = 'email', isForgotPassword = false }) => {
  const { register, watch, formState: { errors }, setValue, getValues } = useFormContext();
  const emailValue = watch(emailFieldName);
  const emailError = errors[emailFieldName];

  const [otpSent, setOtpSent] = useState(false);
  // Initialize verified state from form context (e.g. from draft or previous step)
  const [isVerified, setIsVerified] = useState(() => getValues('isEmailVerified') === 'true');
  const [otpInput, setOtpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  // Sync verification state with parent form
  useEffect(() => {
    setValue('isEmailVerified', isVerified ? 'true' : '');
  }, [isVerified, setValue]);

  // Timer logic for 10 minutes (600 seconds)
  useEffect(() => {
    let timer;
    if (timeLeft > 0 && !isVerified) {
      timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && otpSent && !isVerified) {
      setOtpSent(false); // Expired
      toast.error('OTP expired. Please request a new one.');
    }
    return () => clearInterval(timer);
  }, [timeLeft, isVerified, otpSent]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSendOtp = async () => {
    if (!emailValue) return toast.error('Please enter an email first');
    if (emailError) return toast.error('Please enter a valid email');

    try {
      setLoading(true);
      if (isForgotPassword) {
        await forgotPassword({ email: emailValue });
      } else {
        await sendOtp(emailValue);
      }
      setOtpSent(true);
      setTimeLeft(600); // 10 minutes
      toast.success('OTP sent to your email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpInput || otpInput.length !== 6) return toast.error('Enter valid 6-digit OTP');

    try {
      setLoading(true);
      const res = await verifyOtp(emailValue, otpInput);
      if (res.data.verified) {
        setIsVerified(true);
        toast.success('Email verified successfully!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-4">
      <label htmlFor={emailFieldName} className="block text-sm font-semibold text-gray-700 mb-1">
        Email Address <span className="text-red-500">*</span>
      </label>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            id={emailFieldName}
            type="email"
            placeholder="candidate@example.com"
            {...register(emailFieldName)}
            readOnly={isVerified}
            className={`w-full p-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-starparth-gold 
              ${emailError ? 'border-red-500 bg-red-50' : 'border-gray-300'} 
              ${isVerified ? 'bg-green-50 text-green-800 focus:ring-green-500 border-green-300 border-2' : ''}
            `}
          />
          {isVerified && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-600 font-bold">
              ✅
            </span>
          )}
        </div>

        {!isVerified && (
          <button
            type="button"
            onClick={handleSendOtp}
            disabled={loading || timeLeft > 0}
            className={`whitespace-nowrap px-4 py-2 rounded text-sm font-bold text-white transition-colors shadow-md
              ${(loading || timeLeft > 0) ? 'bg-gray-400 cursor-not-allowed shadow-none' : 'bg-red-700 hover:bg-red-800'}`}
          >
            {loading && !otpSent ? 'Sending...' : timeLeft > 0 ? `Resend in ${formatTime(timeLeft)}` : 'Verify Email'}
          </button>
        )}
      </div>

      {emailError && !isVerified && <span className="text-red-600 text-xs mt-1 block font-medium">{emailError.message}</span>}

      {/* OTP Input Section (collapsible) */}
      {otpSent && !isVerified && (
        <div className="mt-3 p-3 bg-amber-50 rounded border border-amber-200">
          <label className="block text-sm font-semibold text-amber-900 mb-1">Enter 6-Digit Verification OTP</label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-32 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 text-center tracking-widest font-bold"
            />
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={loading || otpInput.length !== 6}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-semibold transition-colors disabled:bg-gray-400"
            >
              {loading ? 'Verifying...' : 'Submit OTP'}
            </button>
          </div>
          <p className="text-xs text-amber-700 mt-2">
            OTP is valid for {formatTime(timeLeft)}. Check spam folder if not found.
          </p>
        </div>
      )}

      {/* Hidden input to pass strict Yup validation if needed, or rely strictly on disabled buttons */}
      <input type="hidden" value={isVerified ? 'true' : ''} {...register('isEmailVerified')} />
      {/* Hidden input to pass the actual OTP string to parent forms that need it for reset */}
      <input type="hidden" value={isVerified ? otpInput : ''} {...register('otpToken')} />
    </div>
  );
};

export default OtpVerify;
