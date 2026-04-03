import React, { useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';
import { indiaData } from '../../utils/indiaData';

const Step2Address = () => {
  const { watch, setValue } = useFormContext();
  
  const selectedState = watch('state');
  const selectedCorrState = watch('correspondenceState');
  const permanentAddress = watch('permanentAddress');
  const permanentDistrict = watch('district');
  const permanentPincode = watch('pincode');

  const [districts, setDistricts] = useState([]);
  const [corrDistricts, setCorrDistricts] = useState([]);
  const [isSameAddress, setIsSameAddress] = useState(false);

  // Get all states for the state dropdown
  const states = Object.keys(indiaData).sort();

  // Update districts when permanent state changes
  useEffect(() => {
    if (selectedState && indiaData[selectedState]) {
      setDistricts(indiaData[selectedState].sort());
    } else {
      setDistricts([]);
    }
  }, [selectedState]);

  // Update correspondence districts when corr state changes
  useEffect(() => {
    if (selectedCorrState && indiaData[selectedCorrState]) {
      setCorrDistricts(indiaData[selectedCorrState].sort());
    } else {
      setCorrDistricts([]);
    }
  }, [selectedCorrState]);

  // Sync correspondence address when checkbox is checked
  useEffect(() => {
    if (isSameAddress) {
      setValue('correspondenceAddress', permanentAddress || '', { shouldValidate: true, shouldDirty: true });
      setValue('correspondenceState', selectedState || '', { shouldValidate: true, shouldDirty: true });
      setValue('correspondenceDistrict', permanentDistrict || '', { shouldValidate: true, shouldDirty: true });
      setValue('correspondencePincode', permanentPincode || '', { shouldValidate: true, shouldDirty: true });
    }
  }, [isSameAddress, permanentAddress, selectedState, permanentDistrict, permanentPincode, setValue]);

  return (
    <div className="animate-fadeIn">
      <StepWrapper title="2. Address Details">
        <div className="space-y-6">
          
          {/* Permanent Address */}
          <h3 className="font-bold text-lg text-gray-800 border-b pb-2 mb-4">Permanent Address</h3>
          <FormField 
            name="permanentAddress" 
            label="PERMANENT ADDRESS" 
            type="textarea" 
            placeholder="Vill. Haripura, Losal, sikar" 
            rows={3}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {/* State */}
            <FormField 
              name="state" 
              label="STATE" 
              type="select" 
              options={['-- Select State --', ...states]} 
            />

            {/* District - Dynamically populated */}
            <FormField 
              name="district" 
              label="DISTRICT" 
              type="select" 
              options={['-- Select District --', ...districts]} 
            />

            {/* Pin Code */}
            <FormField 
              name="pincode" 
              label="PIN CODE" 
              placeholder="332025" 
            />
          </div>

          <div className="flex items-center my-6">
            <input 
              type="checkbox" 
              id="sameAddress" 
              checked={isSameAddress}
              onChange={(e) => setIsSameAddress(e.target.checked)}
              className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 cursor-pointer"
            />
            <label htmlFor="sameAddress" className="ml-2 text-sm font-medium text-gray-900 cursor-pointer">
              Correspondence Address is same as Permanent Address
            </label>
          </div>

          {/* Correspondence Address */}
          <h3 className="font-bold text-lg text-gray-800 border-b pb-2 mb-4">Correspondence Address</h3>
          <FormField 
            name="correspondenceAddress" 
            label="CORRESPONDENCE ADDRESS" 
            type="textarea" 
            placeholder="Vill. Haripura, Losal, sikar" 
            rows={3}
            readOnly={isSameAddress}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {/* State */}
            <FormField 
              name="correspondenceState" 
              label="STATE" 
              type="select" 
              options={['-- Select State --', ...states]} 
              readOnly={isSameAddress}
            />

            {/* District - Dynamically populated */}
            <FormField 
              name="correspondenceDistrict" 
              label="DISTRICT" 
              type="select" 
              options={['-- Select District --', ...(isSameAddress ? districts : corrDistricts)]} 
              readOnly={isSameAddress}
            />

            {/* Pin Code */}
            <FormField 
              name="correspondencePincode" 
              label="PIN CODE" 
              placeholder="332025" 
              readOnly={isSameAddress}
            />
          </div>

        </div>
      </StepWrapper>
    </div>
  );
};

export default Step2Address;
