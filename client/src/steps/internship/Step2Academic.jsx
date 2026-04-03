import React from 'react';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';

const Step2Academic = () => {
  return (
    <div className="animate-fadeIn">
      <StepWrapper title="2. Academic Details">
        <div className="bg-blue-50 p-4 rounded mb-6 border border-blue-100">
          <p className="text-sm text-blue-800 font-medium">
            Please enter your highest qualification details below. Ensure it matches your original certificates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <FormField 
            name="qualification" 
            label="Highest Qualification" 
            type="select" 
            options={['Graduation', 'Post Graduation', 'Ph.D', 'Diploma', 'Others']} 
          />
          
          {/* Generate years from current year down to 1990 */}
          <FormField 
            name="passingYear" 
            label="Year of Passing" 
            type="select" 
            options={Array.from({ length: 36 }, (_, i) => new Date().getFullYear() - i)} 
          />
          
          <FormField name="stream" label="Stream / Subject" placeholder="e.g. Computer Science" />
          
          <FormField name="percentage" label="Percentage / CGPA" type="number" placeholder="e.g. 85.5 or 8.5" />
          
          <div className="md:col-span-2">
            <FormField name="institute" label="Name of Institute / University" placeholder="Full name of your college or university" />
          </div>
        </div>
      </StepWrapper>
    </div>
  );
};

export default Step2Academic;
