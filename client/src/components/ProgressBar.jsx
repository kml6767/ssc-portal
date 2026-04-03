import React from 'react';

const ProgressBar = ({ steps, currentStep, variant = 'internship' }) => {
  const activeColor = 'bg-yellow-500';
  const completedColor = variant === 'internship' ? 'bg-blue-900' : 'bg-red-700';
  const textColor = variant === 'internship' ? 'text-blue-900' : 'text-red-700';

  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between relative">
        {/* Background Line */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-300 z-0"></div>

        {/* Active/Completed Line Fill */}
        <div
          className={`absolute left-0 top-1/2 -translate-y-1/2 h-1 z-0 transition-all duration-300 ${completedColor}`}
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        ></div>

        {/* Steps */}
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;

          let circleClass = 'bg-gray-300 text-gray-500';
          if (isCompleted) circleClass = `${completedColor} text-white`;
          else if (isActive) circleClass = `${activeColor} text-white ring-4 ring-yellow-500/30`;

          return (
            <div key={index} className="relative z-10 flex flex-col items-center">
              <div
                className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center font-bold text-sm md:text-base transition-colors duration-300 ${circleClass}`}
              >
                {stepNumber}
              </div>
              <div className={`hidden md:block absolute top-12 text-xs font-semibold whitespace-nowrap ${isActive || isCompleted ? textColor : 'text-gray-400'}`}>
                {step.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressBar;
