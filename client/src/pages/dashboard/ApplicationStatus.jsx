import React, { useEffect, useState } from 'react';
import { getStatus } from '../../api/candidateApi';
import Spinner from '../../components/Spinner';

const ApplicationStatus = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await getStatus();
        setData(res.data.data);
      } catch (err) {
        console.error('Failed to fetch status data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, []);

  if (loading) return <div className="p-12 flex justify-center"><Spinner size="lg" color="navy" /></div>;
  if (!data) return <p className="text-red-500 font-bold p-6">Failed to load Application Status.</p>;

  const { status, adminMessage, admitCardReleased, createdAt } = data;

  const getStatusColor = () => {
    if (status === 'rejected') return 'bg-red-500';
    if (status === 'approved' || status === 'fee-paid' || status === 'admit-card-issued') return 'bg-green-500';
    return 'bg-yellow-500';
  };

  const getStatusTitle = () => {
    if (status === 'rejected') return '❌ Application Rejected';
    if (status === 'approved' || status === 'fee-paid') return '✅ Application Approved / Fee Paid';
    if (status === 'admit-card-issued') return '🎓 Admit Card Issued';
    return '⏳ Under Review / Pending Processing';
  };

  return (
    <div className="animate-fadeIn max-w-4xl mx-auto space-y-6">
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Application Status</h2>
          <p className="text-gray-500 text-sm mt-1">Track the current processing stage of your submitted application.</p>
        </div>
      </div>

      {/* Main Status Badge */}
      <div className={`text-white p-6 rounded-xl shadow flex items-center gap-4 ${getStatusColor()}`}>
        <div className="bg-white/20 p-4 rounded-full">
           <span className="text-3xl">ℹ️</span>
        </div>
        <div>
          <h3 className="text-2xl font-bold">{getStatusTitle()}</h3>
          <p className="text-white/80 mt-1 font-medium">
            Current Status Code: <span className="uppercase font-mono bg-black/20 px-2 py-0.5 rounded">{status}</span>
          </p>
        </div>
      </div>

      {/* Admin Message / Rejection Reason */}
      {adminMessage && (
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded shadow-sm">
          <h4 className="text-red-800 font-bold uppercase text-xs mb-2 tracking-wider">Message from Administration</h4>
          <p className="text-gray-800 font-medium">{adminMessage}</p>
        </div>
      )}

      {/* Processing Timeline */}
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 mt-6 relative">
        <h4 className="font-bold text-gray-800 border-b pb-4 mb-8">Application Timeline</h4>
        
        {/* Timeline Line */}
        <div className="absolute left-[45px] top-[100px] bottom-10 w-0.5 bg-gray-200"></div>

        <div className="space-y-8 relative z-10">
          
          {/* Step 1: Submission */}
          <div className="flex gap-6 items-start">
            <div className="w-4 h-4 mt-1 rounded-full bg-red-700 border-2 border-red-700 shadow ring-4 ring-white flex-shrink-0"></div>
            <div>
              <h5 className="font-bold text-gray-800">Application Submitted <span className="text-red-700">✓</span></h5>
              <p className="text-sm text-gray-500 mt-1">You successfully submitted your registration form.</p>
              <p className="text-xs text-red-700 font-mono mt-2 bg-red-50 inline-block px-2 py-1 rounded">Date: {new Date(createdAt).toLocaleString()}</p>
            </div>
          </div>

          {/* Step 2: Verification */}
          <div className="flex gap-6 items-start">
            <div className={`w-4 h-4 mt-1 rounded-full border-2 shadow ring-4 ring-white flex-shrink-0 ${status === 'pending' || status === 'fee-pending' ? 'bg-amber-500 border-amber-500 animate-pulse' : (status === 'rejected' ? 'bg-gray-300 border-gray-400' : 'bg-red-700 border-red-700')}`}></div>
            <div>
              <h5 className="font-bold text-gray-800">
                Document & Data Verification {status === 'approved' || status === 'fee-paid' || status === 'admit-card-issued' ? <span className="text-red-700">✓</span> : ''}
              </h5>
              <p className="text-sm text-gray-500 mt-1">
                {status === 'pending' || status === 'fee-pending' 
                  ? 'Your application is currently being verified by the review committee.' 
                  : (status === 'rejected' ? 'Verification failed. Your application was rejected.' : 'Verification successful. Application approved.')}
              </p>
            </div>
          </div>

          {/* Step 3: Admit Card / Finalization */}
          <div className="flex gap-6 items-start">
             <div className={`w-4 h-4 mt-1 rounded-full border-2 shadow ring-4 ring-white flex-shrink-0 ${status === 'rejected' ? 'bg-gray-200 border-gray-300' : (status === 'admit-card-issued' || admitCardReleased ? 'bg-red-700 border-red-700' : 'bg-gray-200 border-gray-300')}`}></div>
            <div>
              <h5 className={`font-bold ${status === 'rejected' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                Admit Card Issuance {(status === 'admit-card-issued' || admitCardReleased) ? <span className="text-red-700">✓</span> : ''}
              </h5>
              <p className="text-sm text-gray-500 mt-1">
                 {status === 'rejected' ? 'Not applicable due to rejection.' : (status === 'admit-card-issued' || admitCardReleased ? 'Admit Card Generated and Available for Download!' : 'Pending Admit Card Generation by Admin.')}
              </p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
};

export default ApplicationStatus;
