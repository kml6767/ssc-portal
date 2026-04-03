import React from 'react';

const PortalTabs = ({ activeTab, onTabChange }) => {
  return (
    <div className="flex border-b border-gray-300 mb-6 bg-gray-50 rounded-t-lg overflow-hidden">
      <button
        onClick={() => onTabChange('internship')}
        className={`flex-1 py-4 px-2 text-center font-bold text-sm md:text-base border-b-4 transition-colors ${
          activeTab === 'internship' 
            ? 'border-starparth-navy text-starparth-navy bg-white' 
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
        }`}
      >
        <span className="inline-block relative">
          Internship Portal
          {activeTab === 'internship' && (
            <span className="absolute -top-3 -right-6 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
            </span>
          )}
        </span>
      </button>

      <button
        onClick={() => onTabChange('exam')}
        className={`flex-1 py-4 px-2 text-center font-bold text-sm md:text-base border-b-4 transition-colors ${
          activeTab === 'exam' 
            ? 'border-starparth-gold text-starparth-gold bg-white' 
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
        }`}
      >
        <span className="inline-block relative">
          Examination Portal
          {activeTab === 'exam' && (
            <span className="absolute -top-3 -right-6 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-starparth-gold"></span>
            </span>
          )}
        </span>
      </button>
    </div>
  );
};

export default PortalTabs;
