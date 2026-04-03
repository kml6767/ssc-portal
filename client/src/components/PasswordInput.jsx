import React, { useState } from 'react';
import { useFormContext } from 'react-hook-form';

const PasswordInput = ({ name, label, placeholder, showStrength = false, variant = 'standard', className, rules }) => {
  const { register, watch, formState: { errors } } = useFormContext();
  const [showPassword, setShowPassword] = useState(false);
  
  const value = watch(name) || '';
  const error = errors[name];

  const getStrength = (val) => {
    if (!val) return 0;
    let strength = 0;
    if (val.length >= 8) strength++;
    if (/[A-Z]/.test(val)) strength++;
    if (/[a-z]/.test(val)) strength++;
    if (/[0-9]/.test(val)) strength++;
    if (/[^A-Za-z0-9]/.test(val)) strength++;
    return strength;
  };

  const strength = getStrength(value);
  const strengthColors = ['bg-gray-200', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500'];
  const strengthLabels = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];

  if (variant === 'naked') {
    return (
      <div className="relative w-full flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-red-500 focus-within:border-red-500 transition-all">
        <input
          id={name}
          type={showPassword ? 'text' : 'password'}
          placeholder={placeholder}
          {...register(name, rules)}
          className={className || "w-full p-2.5 bg-transparent outline-none text-gray-800 placeholder:text-gray-400"}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="pr-3 text-gray-400 hover:text-red-600 transition-colors"
          tabIndex="-1"
        >
          {showPassword ? '👁️' : '🙈'}
        </button>
      </div>
    );
  }

  const isInternship = variant === 'internship';
  const ringColor = isInternship ? 'focus:ring-blue-500 focus:border-blue-500' : 'focus:ring-red-500 focus:border-red-500';

  // Standard/Internship Variant
  return (
    <div className="flex flex-col mb-4">
      {label && (
        <label htmlFor={name} className="block text-sm font-semibold text-gray-700 mb-1">
          {label} <span className="text-red-500">*</span>
        </label>
      )}
      
      <div className="relative">
        <input
          id={name}
          type={showPassword ? 'text' : 'password'}
          placeholder={placeholder || 'Enter your password'}
          {...register(name, rules)}
          className={`w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 ${ringColor} outline-none transition-all pr-10 placeholder:text-gray-400 ${error ? 'border-red-500 bg-red-50' : ''}`}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
          tabIndex="-1"
        >
          {showPassword ? '👁️' : '🙈'}
        </button>
      </div>

      {showStrength && value && (
        <div className="mt-2">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-medium text-gray-500">Strength: {strengthLabels[strength]}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5 flex gap-0.5">
            {[1, 2, 3, 4, 5].map((level) => (
              <div 
                key={level}
                className={`flex-1 h-full rounded-full transition-all duration-500 ${level <= strength ? strengthColors[strength] : 'bg-gray-200'}`}
              ></div>
            ))}
          </div>
        </div>
      )}

      {error && <span className="text-red-600 text-xs mt-1 font-medium">{error.message}</span>}
    </div>
  );
};

export default PasswordInput;
