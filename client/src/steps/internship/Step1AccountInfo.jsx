import React from 'react';
import { useFormContext } from 'react-hook-form';

const InputWrapper = ({ children, error, label }) => (
  <div className="mb-6 text-left">
    <label className="block text-sm font-bold text-gray-800 mb-1 pl-1">
      {label} <span className="text-red-500 font-bold">*</span>
    </label>
    <div className="relative">
      {children}
    </div>
    {error && (
      <p className="text-xs text-red-600 mt-1 font-medium pl-1">
        {error.message}
      </p>
    )}
  </div>
);

const Step1AccountInfo = () => {
  const { register, formState: { errors } } = useFormContext();

  return (
    <div className="animate-fadeIn">
      <div className="mb-10 text-center">
        <h2 className="text-4xl font-black text-starparth-navy tracking-tight">Create Account</h2>
      </div>

      <div className="space-y-4">
        <InputWrapper label="Full Name" error={errors.fullName}>
          <input 
            {...register('fullName')}
            placeholder="e.g. Rahul Sharma"
            className="w-full p-3 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400 font-medium"
          />
        </InputWrapper>

        <InputWrapper label="Email or Mobile Number" error={errors.identifier}>
          <input 
            {...register('identifier')}
            placeholder="email@example.com or 10-digit mobile"
            className="w-full p-3 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400 font-medium"
          />
        </InputWrapper>
      </div>
    </div>
  );
};

export default Step1AccountInfo;
