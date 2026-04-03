import React, { useState, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { sendOtp, verifyOtp } from '../../api/authApi';
import { signInWithPhoneNumber, RecaptchaVerifier } from 'firebase/auth';
import { auth } from '../../firebase';

const Step2Verification = ({ otpSent, confirmationResult, setOtpSent, setConfirmationResult }) => {
  const { watch, setValue } = useFormContext();
  const identifier = watch('identifier');
  const isVerified = watch('isVerified');

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
  
  const [otpInput, setOtpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(otpSent ? (isEmail ? 600 : 60) : 0);

  useEffect(() => {
    let timer;
    if (timeLeft > 0) {
      timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleResendOtp = async () => {
    try {
      setLoading(true);
      if (isEmail) {
        await sendOtp(identifier);
        setOtpSent(true);
        setTimeLeft(600);
        toast.success('OTP Resent!');
      } else {
        if (!window.recaptchaVerifier) {
          window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
        }
        const confirmation = await signInWithPhoneNumber(auth, '+91' + identifier, window.recaptchaVerifier);
        setConfirmationResult(confirmation);
        setOtpSent(true);
        setTimeLeft(60);
        toast.success('OTP Resent!');
      }
    } catch (err) {
      console.error('Resend Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to resend');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpInput.length !== 6) return toast.error('Enter 6-digit code');
    try {
      setLoading(true);
      if (isEmail) {
        const res = await verifyOtp(identifier, otpInput);
        if (res.data.verified) {
          setValue('isVerified', true);
          toast.success('Verified!');
        }
      } else {
        await confirmationResult.confirm(otpInput);
        setValue('isVerified', true);
        toast.success('Verified!');
      }
    } catch (err) {
      console.error('Verify Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadeIn py-4">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-black text-starparth-navy tracking-tight uppercase">Identity Check</h2>
      </div>

      <div className="space-y-6">
        {/* Verification Target Card - Simplified */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex items-center gap-4">
           <div className="text-2xl opacity-70">
              {isEmail ? '📧' : '📱'}
           </div>
           <div>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">OTP Sent to:</p>
              <p className="text-lg font-mono font-bold text-starparth-navy">{identifier}</p>
           </div>
        </div>

        {!isVerified ? (
          <div className="space-y-6">
            <div>
               <label className="block text-sm font-bold text-gray-800 mb-2 text-center uppercase tracking-wider">
                 Enter 6-Digit OTP <span className="text-red-500 font-bold">*</span>
               </label>
               <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    autoFocus
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-4 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none transition-all text-center text-3xl font-mono font-bold tracking-[0.2em] bg-white"
                    placeholder="000000"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={loading || otpInput.length !== 6}
                    className="w-full py-3.5 bg-starparth-navy text-white rounded font-bold text-sm hover:bg-slate-800 transition-all shadow-md active:scale-95 disabled:bg-gray-300 disabled:shadow-none"
                  >
                    {loading ? "Verifying..." : "Verify Code"}
                  </button>
               </div>
            </div>

            <div className="flex items-center justify-between px-2">
               <div className="text-[11px] font-bold text-gray-500">
                 Expires in: <span className="text-starparth-navy">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
               </div>
               
               <button 
                 type="button" 
                 onClick={handleResendOtp} 
                 disabled={loading || timeLeft > 0}
                 className={`text-[11px] font-bold tracking-wider transition-all uppercase ${timeLeft > 0 ? 'text-gray-300 cursor-not-allowed' : 'text-blue-600 hover:text-blue-800 underline'}`}
               >
                 Resend OTP
               </button>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-emerald-800 flex items-center gap-4 shadow-sm">
             <div className="text-2xl">✅</div>
             <div>
                <p className="font-bold text-sm">Identity Verified Successfully</p>
                <p className="text-[11px] opacity-70">Please continue to the next step.</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Step2Verification;
