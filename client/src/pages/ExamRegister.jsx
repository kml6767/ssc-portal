import React, { useEffect, useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';

import useMultiStep from '../hooks/useMultiStep';
import { registerExam } from '../api/authApi';
import { examStep1Schema, examStep2Schema, examStep3CenterSchema, examStep3Schema, examStep4Schema } from '../utils/validators';

import ProgressBar from '../components/ProgressBar';
import { FullPageSpinner } from '../components/Spinner';

// Exam steps
import Step1BasicInfo from '../steps/exam/Step1BasicInfo';
import Step2Address from '../steps/exam/Step2Address';
import Step3ExamCenter from '../steps/exam/Step3ExamCenter';
import Step4Education from '../steps/exam/Step4Education';
import Step5IDProof from '../steps/exam/Step5IDProof';
import Step7Documents from '../steps/exam/Step7Documents';

import * as yup from 'yup';

const stepsValidation = [
  examStep1Schema,
  examStep2Schema,
  examStep3CenterSchema,
  examStep3Schema,
  examStep4Schema,
  yup.object() // Step 6: Success
];

const ExamRegister = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentStep, nextStep, prevStep, isFirst, isLast, goToStep } = useMultiStep(6);
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);

  // Persistence of authData across refreshes
  const [sessionAuth, setSessionAuth] = useState(() => {
    const fromLocation = location.state?.authData;
    if (fromLocation) {
      sessionStorage.setItem('starparth_auth_session', JSON.stringify(fromLocation));
      return fromLocation;
    }
    const fromSession = sessionStorage.getItem('starparth_auth_session');
    return fromSession ? JSON.parse(fromSession) : {};
  });

  const authData = sessionAuth;
  const names = (authData.fullName || '').split(' ');
  const firstName = names[0] || '';
  const lastName = names.slice(1).join(' ') || '';

  const currentValidationSchema = stepsValidation[currentStep - 1] || yup.object();

  const methods = useForm({
    resolver: (values, context, options) => {
      return yupResolver(currentValidationSchema)(values, { ...context, ...values }, options);
    },
    mode: 'onChange',
    defaultValues: {
      firstName: firstName,
      lastName: lastName,
      email: authData.email || '',
      mobile: authData.phone || '',
      authPassword: authData.password || '', // Store the created password to verify later
      registrationId: authData.registrationId || '', // Store the pre-generated ID to submit
      isEmailVerified: authData.email ? true : '', // Handled strictly by disabled buttons mostly
    }
  });

  const { handleSubmit, formState: { isValid }, trigger, getValues } = methods;

  const draftKey = `starparth_exam_draft_${authData.phone || authData.email || 'guest'}`;

  useEffect(() => {
    const draft = localStorage.getItem(draftKey);
    if (draft) {
      const parsed = JSON.parse(draft);
      Object.keys(parsed).forEach(key => {
        // Don't restore the password verification field or File/Blob data from draft
        // (Serialized File/Blob objects in localStorage become empty objects {})
        const val = parsed[key];
        const isObjectButEmpty = typeof val === 'object' && val !== null && Object.keys(val).length === 0;

        if (key !== 'authPassword' && !isObjectButEmpty) {
          methods.setValue(key, val);
        }
      });
      toast('Draft restored.', {
        id: 'draft-restored', // Unique ID prevents duplicate toasts during development/re-renders
        icon: '📝',
        style: { background: '#FEF3C7', color: '#92400E' }
      });
    }
  }, [draftKey]);

  const saveDraft = () => {
    const { password, confirmPassword, captchaInput, authPassword, ...safeData } = getValues();
    localStorage.setItem(draftKey, JSON.stringify(safeData));
  };

  const handleNext = async () => {
    const isStepValid = await trigger();
    if (isStepValid) {
      saveDraft();
      nextStep();
      window.scrollTo(0, 0);
    }
  };

  const submitForm = async (data) => {
    try {
      setLoading(true);
      // Ensure the generated/saved password is sent to the backend as it was previously gathered in Step 6
      const payload = { ...data, password: data.authPassword };
      const res = await registerExam(payload);
      localStorage.removeItem(draftKey);
      sessionStorage.removeItem('starparth_auth_session');
      setSuccessData({
        ...data,
        registrationId: res.data.registrationId,
        portalType: 'exam',
        status: 'pending'
      });
      toast.success(successData ? 'Registration updated successfully!' : 'Registration successful!');
      nextStep();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-starparth-bg py-8">
      {loading && <FullPageSpinner />}

      <div className="max-w-4xl mx-auto px-4">

        {/* Header - Red theme for exam */}
        <div className="bg-red-700 text-white rounded-lg shadow-md border-b-4 border-red-900 p-6 mb-8 text-center">
          <h1 className="text-2xl font-bold font-serif tracking-wide uppercase">EXAM PORTAL</h1>
          <p className="text-red-100 text-sm mt-1 font-medium tracking-wider">Starparth Technologies Pvt. Ltd. — Official Portal</p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6 md:p-8">

          {currentStep !== 6 && (
            <ProgressBar
              steps={[
                { label: 'Basic Details' },
                { label: 'Address' },
                { label: 'Exam Center' },
                { label: 'Education' },
                { label: 'ID Proof' }
              ]}
              currentStep={currentStep}
              variant="exam"
            />
          )}

          <FormProvider {...methods}>
            <div className="mt-8">
              {currentStep === 1 && <Step1BasicInfo />}
              {currentStep === 2 && <Step2Address />}
              {currentStep === 3 && <Step3ExamCenter />}
              {currentStep === 4 && <Step4Education />}
              {currentStep === 5 && <Step5IDProof />}
              {currentStep === 6 && <Step7Documents data={successData} onEditSection={goToStep} />}
            </div>

            {currentStep < 6 && (
              <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={prevStep}
                  className={`px-6 py-2 rounded font-bold transition-colors ${isFirst ? 'opacity-0 pointer-events-none' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                  &larr; Previous
                </button>

                <div className="flex gap-4 items-center">
                  <span className="text-sm text-gray-500 italic hidden sm:block">Draft auto-saved</span>
                  {currentStep < 5 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!isValid}
                      className="px-6 py-2 bg-red-700 text-white rounded font-bold hover:bg-red-900 transition-colors disabled:bg-gray-400"
                    >
                      Save & Continue &rarr;
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit(submitForm)}
                      disabled={!isValid || loading}
                      className="px-8 py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700 shadow-lg disabled:bg-gray-400"
                    >
                      {successData ? 'Update Details' : 'Submit Registration'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </FormProvider>

        </div>
      </div>
    </div>
  );
};

export default ExamRegister;
