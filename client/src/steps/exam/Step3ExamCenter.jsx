import React, { useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';
import { indiaData } from '../../utils/indiaData';

const Step3ExamCenter = () => {
  const { watch, setValue, formState: { errors } } = useFormContext();
  const selectedState = watch('examState');
  const examCity1 = watch('examCity1');
  const [cities, setCities] = useState(() => {
    return (selectedState && indiaData[selectedState]) ? indiaData[selectedState].sort() : [];
  });

  // Get all states for the state dropdown
  const states = Object.keys(indiaData).sort();

  // Update cities when state changes
  useEffect(() => {
    if (selectedState && indiaData[selectedState]) {
      setCities(indiaData[selectedState].sort());
    } else {
      setCities([]);
    }
  }, [selectedState]);

  return (
    <div className="animate-fadeIn">
      <StepWrapper title="3. Exam Center Selection">
        <div className="space-y-6">
          <p className="text-sm text-gray-600 mb-4 italic">
            Please pick a state filter to look up and select up to three different preferred exam cities.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
            {/* Preferred State */}
            <div className="md:col-span-2">
              <FormField 
                name="examState" 
                label="PREFERRED STATE FOR EXAM" 
                type="select" 
                options={states} 
              />
              <p className="text-xs text-blue-600 mt-1 font-medium">
                * Change state to see other cities
              </p>
            </div>

            {/* City Choice 1 */}
            <FormField 
              name="examCity1" 
              label="FIRST CHOICE CITY" 
              type="select" 
              options={cities} 
              disabled={!selectedState}
            />

            {/* City Choice 2 */}
            <FormField 
              name="examCity2" 
              label="SECOND CHOICE CITY" 
              type="select" 
              options={cities} 
              disabled={!selectedState}
            />

            {/* City Choice 3 */}
            <FormField 
              name="examCity3" 
              label="THIRD CHOICE CITY" 
              type="select" 
              options={cities} 
              disabled={!selectedState}
            />
          </div>

        </div>
      </StepWrapper>
    </div>
  );
};

export default Step3ExamCenter;
