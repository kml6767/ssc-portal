import { useState } from 'react';

const useMultiStep = (stepsCount) => {
  const [currentStep, setCurrentStep] = useState(1);

  const nextStep = () => {
    if (currentStep < stepsCount) setCurrentStep((prev) => prev + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep((prev) => prev - 1);
  };

  const goToStep = (step) => {
    if (step >= 1 && step <= stepsCount) setCurrentStep(step);
  };

  const resetSteps = () => setCurrentStep(1);

  return {
    currentStep,
    nextStep,
    prevStep,
    goToStep,
    resetSteps,
    isFirst: currentStep === 1,
    isLast: currentStep === stepsCount,
  };
};

export default useMultiStep;
