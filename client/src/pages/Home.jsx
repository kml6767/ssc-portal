import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();

  const handlePortalSelect = (portalType) => {
    if (portalType === 'internship') {
      navigate('/internship/login');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center justify-center p-4 relative overflow-hidden">

      {/* Background subtle grid */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 text-center mb-12">
        <div className="flex items-center justify-center mb-3">
          <img
            src="/logo.png"
            alt="Starparth Technologies Pvt. Ltd."
            className="h-24 object-contain"
          />
        </div>
        <p className="text-gray-400 text-sm tracking-widest uppercase mt-2">
          Official Internship &amp; Examination Registration Portal
        </p>
        <div className="w-24 h-0.5 bg-amber-400 mx-auto mt-4"></div>
      </div>

      {/* Portal Cards */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full">

        {/* Examination Portal Card */}
        <div
          onClick={() => handlePortalSelect('exam')}
          className="group relative bg-[#1a1a1a] border border-[#333] rounded-2xl p-8 cursor-pointer transition-all duration-300 hover:border-red-600 hover:shadow-[0_0_40px_rgba(220,38,38,0.25)] hover:-translate-y-1 overflow-hidden"
        >
          {/* OPEN Badge */}
          <div className="absolute top-4 right-4 bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full tracking-widest uppercase">
            OPEN
          </div>

          {/* Icon */}
          <div className="w-14 h-14 bg-[#2a1a1a] border border-red-900 rounded-xl flex items-center justify-center mb-6 group-hover:bg-red-950 transition-colors">
            <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">Examination Portal</h2>
          <p className="text-gray-400 text-sm mb-6 leading-relaxed">
            Apply for CGL, CHSL, MTS and other competitive examinations. Complete registration with document upload.
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-6">
            {['CGL', 'CHSL', 'MTS', 'Steno'].map(tag => (
              <span key={tag} className="bg-[#2a2a2a] border border-[#3a3a3a] text-gray-400 text-xs px-3 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>

          {/* Feature Pills */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { label: '6-Step', sub: 'Registration' },
              { label: 'Instant', sub: 'Reg. No.' },
              { label: 'PDF', sub: 'Download' },
            ].map(item => (
              <div key={item.label} className="bg-[#222] rounded-lg p-3 text-center border border-[#2e2e2e]">
                <p className="text-white font-bold text-sm">{item.label}</p>
                <p className="text-gray-500 text-xs mt-0.5">{item.sub}</p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <button className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-3 rounded-xl tracking-widest uppercase text-sm transition-all group-hover:shadow-lg group-hover:shadow-red-900">
            Enter Exam Portal →
          </button>
        </div>

        {/* Internship Portal Card */}
        <div
          onClick={() => handlePortalSelect('internship')}
          className="group relative bg-[#1a1a1a] border border-[#333] rounded-2xl p-8 cursor-pointer transition-all duration-300 hover:border-green-600 hover:shadow-[0_0_40px_rgba(22,163,74,0.25)] hover:-translate-y-1 overflow-hidden"
        >
          {/* ACCEPTING Badge */}
          <div className="absolute top-4 right-4 bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full tracking-widest uppercase">
            ACCEPTING
          </div>

          {/* Icon */}
          <div className="w-14 h-14 bg-[#1a2a1a] border border-green-900 rounded-xl flex items-center justify-center mb-6 group-hover:bg-green-950 transition-colors">
            <svg className="w-7 h-7 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">Internship Portal</h2>
          <p className="text-gray-400 text-sm mb-6 leading-relaxed">
            Apply for internship in MERN, AI, ML, Python, Java, DevOps and 15+ technology domains. 3 or 6 months programmes.
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-6">
            {['MERN Stack', 'AI/ML', 'Data Science', 'DevOps'].map(tag => (
              <span key={tag} className="bg-[#2a2a2a] border border-[#3a3a3a] text-gray-400 text-xs px-3 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>

          {/* Feature Pills */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { label: '15+', sub: 'Technologies' },
              { label: '3/6 Mo.', sub: 'Duration' },
              { label: 'Offer', sub: 'Letter' },
            ].map(item => (
              <div key={item.label} className="bg-[#222] rounded-lg p-3 text-center border border-[#2e2e2e]">
                <p className="text-white font-bold text-sm">{item.label}</p>
                <p className="text-gray-500 text-xs mt-0.5">{item.sub}</p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <button className="w-full bg-green-700 hover:bg-green-600 text-white font-bold py-3 rounded-xl tracking-widest uppercase text-sm transition-all group-hover:shadow-lg group-hover:shadow-green-900">
            Enter Internship Portal →
          </button>
        </div>
      </div>

      {/* Footer Note */}
      <p className="relative z-10 mt-10 text-gray-600 text-xs text-center">
        Official Portal — Unauthorized access is prohibited • © 2025 Starparth Technologies Pvt. Ltd.
      </p>
    </div>
  );
};

export default Home;
