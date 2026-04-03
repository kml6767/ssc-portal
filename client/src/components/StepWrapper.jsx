import React from 'react';

const StepWrapper = ({ title, children, variant = 'internship' }) => {
  const headerBg = variant === 'internship' ? 'bg-starparth-navy' : 'bg-starparth-red';

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
      <div className={`${headerBg} text-white px-6 py-3 border-b border-gray-200 overflow-hidden`}>
        <h3 className="font-bold text-lg m-0">{title}</h3>
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  );
};

export default StepWrapper;
