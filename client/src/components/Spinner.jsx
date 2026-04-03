import React from 'react';

export const Spinner = ({ size = 'md', color = 'white' }) => {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-4'
  };

  const colors = {
    white: 'border-white border-t-transparent',
    navy: 'border-starparth-navy border-t-transparent',
    gold: 'border-starparth-gold border-t-transparent',
  };

  return (
    <div className={`${sizes[size]} rounded-full animate-spin ${colors[color]}`}></div>
  );
};

export const FullPageSpinner = () => (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-xl flex flex-col items-center">
      <Spinner size="lg" color="navy" />
      <p className="mt-4 text-starparth-navy font-semibold">Processing Request...</p>
    </div>
  </div>
);

export default Spinner;
