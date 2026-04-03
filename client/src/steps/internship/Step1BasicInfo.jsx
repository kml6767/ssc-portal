import React from 'react';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';
import OtpVerify from '../../components/OtpVerify';

const Step1BasicInfo = () => {
  return (
    <div className="animate-fadeIn">
      <StepWrapper title="1. Personal Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <FormField name="firstName" label="First Name" placeholder="e.g. Rahul" />
          <FormField name="lastName" label="Last Name" placeholder="e.g. Sharma" />
          
          <FormField name="fatherName" label="Father's Name" placeholder="e.g. Ramesh Sharma" />
          <FormField name="dob" label="Date of Birth" type="date" />
          
          <FormField 
            name="gender" 
            label="Gender" 
            type="select" 
            options={[
              { value: 'Male', label: 'Male' },
              { value: 'Female', label: 'Female' },
              { value: 'Other', label: 'Other' }
            ]} 
          />
          
          <FormField 
            name="category" 
            label="Category" 
            type="select" 
            options={['General', 'OBC', 'SC', 'ST', 'EWS']} 
          />
          
          <FormField name="aadhaar" label="Aadhaar Number" placeholder="12-digit Aadhaar Number" />
          <FormField name="mobile" label="Mobile Number" placeholder="10-digit Mobile Number" />
        </div>
        
        {/* Email Verification Section */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <OtpVerify emailFieldName="email" />
        </div>
      </StepWrapper>
    </div>
  );
};

export default Step1BasicInfo;
