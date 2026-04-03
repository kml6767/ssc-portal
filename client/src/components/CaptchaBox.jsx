import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useFormContext } from 'react-hook-form';
import { generateCaptcha } from '../utils/captchaGenerator';

const CaptchaBox = forwardRef(({ name, error, variant = 'standard' }, ref) => {
  const { register } = useFormContext();
  const [captchaCode, setCaptchaCode] = useState('');

  const refreshCaptcha = () => {
    setCaptchaCode(generateCaptcha(5));
  };

  useEffect(() => {
    refreshCaptcha();
  }, []);

  useImperativeHandle(ref, () => ({
    getCode: () => captchaCode,
    refresh: refreshCaptcha
  }));

  if (variant === 'naked') {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <div 
            className="flex-1 h-14 bg-gray-50 border-2 border-gray-100 rounded-2xl flex items-center justify-center select-none shadow-inner overflow-hidden relative"
            style={{ 
              fontFamily: "'Courier New', Courier, monospace", 
              letterSpacing: '8px', 
              fontSize: '24px', 
              fontWeight: '900', 
              color: '#1A2744',
              backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #f3f4f6 10px, #f3f4f6 11px)'
            }}
            title="Captcha Code"
            onContextMenu={(e) => e.preventDefault()}
          >
            {captchaCode}
          </div>
          
          <button 
            type="button" 
            onClick={refreshCaptcha}
            className="w-14 h-14 flex items-center justify-center bg-white hover:bg-starparth-navy hover:text-white rounded-2xl border-2 border-gray-100 transition-all shadow-sm active:scale-95"
            title="Refresh Captcha"
          >
            <span className="text-2xl font-black">↻</span>
          </button>
        </div>

        <div className="relative group">
          <input
            id={name}
            type="text"
            placeholder="Type the 5 letters above..."
            {...register(name)}
            className={`w-full p-5 bg-white border-2 rounded-2xl text-center text-xl font-black tracking-widest outline-none transition-all duration-300 ${error ? 'border-red-400 focus:border-red-500' : 'border-gray-100 focus:border-starparth-gold focus:shadow-md'}`}
            autoComplete="off"
            maxLength={5}
          />
          <div className="mt-3 flex justify-center">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                 Case Sensitive
              </span>
          </div>
        </div>
      </div>
    );
  }
    const isInternship = variant === 'internship';
    const ringColor = isInternship ? 'focus:ring-blue-500 focus:border-blue-500' : 'focus:ring-red-500 focus:border-red-500';

    return (
      <div className="mb-4">
        <label className="block text-sm font-bold text-gray-800 mb-1">
          Enter Captcha <span className="text-red-500 font-bold">*</span>
        </label>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center gap-2 border border-gray-300 rounded p-1.5 bg-gray-50/50 w-full sm:w-auto overflow-hidden">
            <span className="font-mono font-bold text-xl tracking-widest px-3 py-1 select-none border-r border-gray-200" 
                  style={{ 
                    backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #e5e7eb 10px, #e5e7eb 11px)',
                    backgroundColor: '#f9fafb'
                  }}>
              {captchaCode}
            </span>
            <button 
              type="button" 
              onClick={refreshCaptcha}
              className={`p-1 px-2 hover:bg-gray-200 rounded transition-colors ${isInternship ? 'text-blue-600' : 'text-red-600'} font-bold text-lg`}
              title="Refresh Captcha"
            >
              ↻
            </button>
          </div>
          <input 
            {...register(name)}
            placeholder="Type text shown above..."
            className={`flex-1 w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 ${ringColor} outline-none transition-all placeholder:text-gray-400`}
            autoComplete="off"
          />
        </div>
      <p className="text-[11px] text-gray-500 mt-1 italic">Letters are case-sensitive.</p>
      {error && <p className="text-xs text-red-600 mt-1 font-medium">{error.message}</p>}
    </div>
  );
});

export default CaptchaBox;
