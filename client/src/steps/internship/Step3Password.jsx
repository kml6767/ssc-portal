import React from 'react';
import PasswordInput from '../../components/PasswordInput';
import CaptchaBox from '../../components/CaptchaBox';
import { useFormContext } from 'react-hook-form';

const Step3Password = ({ captchaRef }) => {
  const { formState: { errors } } = useFormContext();

  return (
    <div className="animate-fadeIn">
      <div className="mb-8 text-center md:text-left">
        <h2 className="text-3xl font-black text-starparth-navy tracking-tight">Security Setup</h2>
        <p className="text-gray-400 font-bold uppercase tracking-[0.2em] text-[10px] mt-2 ml-1">Create Secure Password</p>
      </div>

      <div className="animate-fadeInRight py-4">
      <div className="bg-yellow-50 border border-yellow-200 p-4 rounded mb-6 text-xs text-yellow-800">
         <p className="font-bold mb-2">Password Requirements:</p>
         <ul className="list-disc pl-4 space-y-1">
           <li>At least 8 characters long</li>
           <li>Must include an uppercase letter</li>
           <li>Must include a number or special character</li>
         </ul>
      </div>

        <div className="space-y-4">
          <PasswordInput 
            name="password" 
            label="Create Password"
            placeholder="Enter new password" 
            variant="internship"
          />

          <PasswordInput 
            name="confirmPassword" 
            label="Confirm Password"
            placeholder="Re-enter password" 
            variant="internship"
          />

          <CaptchaBox 
             name="captchaInput" 
             error={errors.captchaInput} 
             ref={captchaRef} 
             variant="internship"
          />
        </div>
    </div>
    </div>
  );
};

export default Step3Password;
