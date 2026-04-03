import React, { useRef, useState, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import StepWrapper from '../../components/StepWrapper';
import CaptchaBox from '../../components/CaptchaBox';

const Step4Password = ({ captchaRef }) => {
  const { register, formState: { errors }, getValues, setValue, watch, trigger } = useFormContext();
  const [showPassword, setShowPassword] = useState(false);

  // We explicitly register the hidden verification field so yup can validate it
  useEffect(() => {
    register('isPasswordVerified');
  }, [register]);

  const isVerified = watch('isPasswordVerified');
  const typedPassword = watch('password');

  const handleVerify = () => {
    const authPass = getValues('authPassword');
    
    if (!typedPassword) {
      toast.error('Please enter a password to verify.');
      return;
    }

    if (typedPassword === authPass) {
      setValue('isPasswordVerified', true, { shouldValidate: true });
      toast.success('Password verified successfully!');
      // Trigger validation for the whole step so Submit enables
      trigger();
    } else {
      setValue('isPasswordVerified', false, { shouldValidate: true });
      toast.error('Incorrect password. Please enter the correct password.');
    }
  };

  return (
    <div className="animate-fadeIn">
      <StepWrapper title="4. Verify Your Password">
        
        <div className="bg-blue-50 border border-blue-200 p-4 rounded mb-6 text-sm text-blue-800">
          <p className="font-semibold mb-1">Security Verification</p>
          <p>Please enter the secure password you created earlier during the phone verification step to confirm and submit your registration.</p>
        </div>

        <div className="mb-6 max-w-xl">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Verify Password <span className="text-red-500">*</span>
          </label>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                disabled={isVerified}
                placeholder="Enter password"
                className={`w-full p-2.5 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-lg tracking-widest ${
                  isVerified 
                    ? 'bg-green-50 border-green-500 text-green-700' 
                    : errors.isPasswordVerified ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                tabIndex="-1"
              >
                {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.917 9.917 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                )}
              </button>
            </div>
            
            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerified}
              className={`px-6 py-2.5 rounded-lg font-bold text-white transition-colors flex-shrink-0 ${
                isVerified 
                  ? 'bg-green-500 cursor-not-allowed' 
                  : 'bg-amber-500 hover:bg-amber-600 shadow-md'
              }`}
            >
              {isVerified ? '✓ Verified' : 'Verify'}
            </button>
          </div>
          
          {errors.isPasswordVerified && !isVerified && (
            <span className="text-red-500 text-sm mt-1 block">{errors.isPasswordVerified.message}</span>
          )}
        </div>

        {isVerified && (
          <div className="mt-8 pt-6 border-t border-gray-200 animate-fadeIn">
            <h4 className="text-sm font-bold text-gray-700 mb-3">Final Security Check</h4>
            <CaptchaBox 
              name="captchaInput" 
              error={errors.captchaInput} 
              register={register} 
              ref={captchaRef} 
            />
          </div>
        )}

      </StepWrapper>
    </div>
  );
};

export default Step4Password;
