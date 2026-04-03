import React from 'react';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';

const ministries = [
  'Ministry of Finance',
  'Ministry of External Affairs',
  'Ministry of Defence',
  'Ministry of Home Affairs',
  'Ministry of Education',
  'Ministry of Health',
  'NITI Aayog',
  'Department of Space'
];

const states = [
  'Delhi', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Uttar Pradesh',
  'Gujarat', 'West Bengal', 'Rajasthan', 'Kerala', 'Telangana'
];

const Step3Preference = () => {
  return (
    <div className="animate-fadeIn">
      <StepWrapper title="3. Internship Preferences">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-6">
          
          <div className="md:col-span-2">
            <FormField 
              name="department" 
              label="Preferred Ministry / Department" 
              type="select" 
              options={ministries} 
            />
          </div>

          <FormField 
            name="state" 
            label="Preferred Location (State)" 
            type="select" 
            options={states} 
          />

          <FormField 
            name="duration" 
            label="Duration Details" 
            type="select" 
            options={['1 Month', '2 Months', '3 Months', '6 Months']} 
          />

          <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-200">
            <FormField name="availableFrom" label="Available to Join From" type="date" />
          </div>

        </div>
      </StepWrapper>
    </div>
  );
};

export default Step3Preference;
