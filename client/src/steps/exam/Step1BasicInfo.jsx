import React from 'react';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';

const Step1BasicInfo = () => {
  return (
    <div className="animate-fadeIn">
      <StepWrapper title="1. Personal Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <FormField name="firstName" label="First Name" placeholder="e.g. Rahul" />
          <FormField name="lastName" label="Last Name" placeholder="e.g. Sharma" />

          <FormField name="fatherName" label="Father's Name" placeholder="e.g. Ramesh Sharma" />
          <FormField name="motherName" label="Mother's Name" placeholder="e.g. Sunita Sharma" />
          <FormField name="dob" label="Date of Birth" type="date" />

          <FormField
            name="nationality"
            label="Nationality"
            type="select"
            options={['Indian', 'Nepal']}
          />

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
            options={[
              { isHeader: true, label: 'General' },
              { value: 'General-UR', label: 'General (UR - Unreserved)' },
              { value: 'General-EWS', label: 'EWS - Economically Weaker Section' },
              { isHeader: true, label: 'OBC' },
              { value: 'OBC', label: 'OBC - Other Backward Class' },
              { value: 'OBC-NCL', label: 'OBC-NCL - Non Creamy Layer' },
              { isHeader: true, label: 'SC / ST' },
              { value: 'SC', label: 'SC - Scheduled Caste' },
              { value: 'ST', label: 'ST - Scheduled Tribe' },
              { isHeader: true, label: 'Persons with Disability (PwD)' },
              { value: 'PwD-LD', label: 'PwD - Locomotor Disability (LD)' },
              { value: 'PwD-VI', label: 'PwD - Visual Impairment (VI)' },
              { value: 'PwD-HH', label: 'PwD - Hearing Impairment (HH)' },
              { value: 'PwD-OD', label: 'PwD - Other Disability (OD)' },
              { isHeader: true, label: 'Other' },
              { value: 'Ex-SM', label: 'Ex-Servicemen (Ex-SM)' },
              { value: 'Dependent-Ex-SM', label: 'Dependent of Ex-Servicemen' }
            ]}
          />

          <FormField name="aadhaar" label="Aadhaar Number" placeholder="12-digit Aadhaar Number" />
          <FormField name="mobile" label="Mobile Number" placeholder="10-digit Mobile Number" readOnly={true} />

          {/* Email Address */}
          <div className="md:col-span-2 mt-2">
            <FormField name="email" label="Email Address" type="email" placeholder="name@example.com" readOnly={true} />
          </div>
        </div>
      </StepWrapper>
    </div>
  );
};

export default Step1BasicInfo;
