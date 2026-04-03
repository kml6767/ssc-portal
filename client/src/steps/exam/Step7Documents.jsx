import React from 'react';
import { Link } from 'react-router-dom';
import RegistrationSlip from '../../components/RegistrationSlip';

const Step6Documents = ({ data, onEditSection }) => {
  if (!data) return null;

  return (
    <div className="animate-fadeInIn max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-xl overflow-hidden border border-green-200 text-center mb-8">
        
        <div className="bg-green-600 text-white p-6">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold font-serif">Registration Successful!</h2>
          <p className="text-green-100 mt-2">Your application has been {data.status === 'pending' || data.updated ? 'saved/updated' : 'submitted'} successfully.</p>
        </div>

        <div className="p-8">
          <p className="text-gray-600 mb-6">
            A confirmation email has been sent to <strong>{data.email}</strong>. 
            Please save your Registration ID below for future logins.
          </p>

          <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-6 mb-8 inline-block w-full max-w-md">
            <p className="text-sm text-gray-500 uppercase font-bold tracking-widest mb-2">Registration ID</p>
            <p className="text-3xl font-mono font-bold text-starparth-navy tracking-wider select-all">
              {data.registrationId}
            </p>
          </div>

          <div>
            <Link 
              to="/login"
              className="inline-block bg-starparth-navy text-white px-8 py-3 rounded-lg font-bold hover:bg-slate-800 transition-colors shadow-lg hover:shadow-xl hover:-translate-y-1"
            >
              Go to Login Page &rarr;
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-starparth-navy" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Your Registration Slip (Preview)
        </h3>
        <RegistrationSlip data={data} onEditSection={onEditSection} />
      </div>
    </div>
  );
};

export default Step6Documents;
