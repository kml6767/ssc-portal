import React from 'react';
import { Link } from 'react-router-dom';

const Step5Success = ({ data }) => {
  if (!data) return null;

  return (
    <div className="animate-fadeIn w-full">
      <div className="text-center flex flex-col items-center py-6 px-2">
        <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center mb-6 shadow-xl border-4 border-white transform hover:rotate-6 transition-transform">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>

        <h2 className="text-3xl font-black text-starparth-navy mb-2 tracking-tight uppercase">Account Created!</h2>
        <p className="text-gray-400 font-bold uppercase tracking-[0.2em] text-[10px] mb-8">Welcome to Starparth Technologies</p>

        <div className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-3xl p-8 mb-8 relative group">
          <p className="text-[10px] text-starparth-navy/40 uppercase font-black tracking-widest mb-3">Registered User ID (Email/Mobile)</p>
          <div className="relative inline-block">
             <p className="text-xl font-mono font-black text-starparth-navy tracking-widest select-all">
                {data.registrationId}
             </p>
          </div>
        </div>

        <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-100 mb-8 text-xs text-amber-900/60 font-black uppercase tracking-wider leading-relaxed">
          <p>Next: Login to dashboard to complete your application.</p>
        </div>

        <Link 
          to="/dashboard/internship"
          className="w-full bg-starparth-navy text-white py-5 rounded-2xl font-black text-lg hover:bg-slate-800 transition-all shadow-xl hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-3"
        >
          GO TO DASHBOARD &rarr;
        </Link>
      </div>
    </div>
  );
};

export default Step5Success;
