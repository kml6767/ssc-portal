import React, { useEffect, useState } from 'react';
import { getAdmitCard } from '../../api/candidateApi';
import Spinner from '../../components/Spinner';

const AdmitCard = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchAdmitCard = async () => {
      try {
        const res = await getAdmitCard();
        setData(res.data.data);
      } catch (err) {
        console.error('Failed to fetch admit card data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdmitCard();
  }, []);

  if (loading) return <div className="p-12 flex justify-center"><Spinner size="lg" color="navy" /></div>;
  if (!data) return <p className="text-red-500 font-bold p-6">Failed to load Admit Card status.</p>;

  const { admitCardReleased, admitCardFile, rollNumber, allocatedCenter, aadhaar } = data;

  return (
    <div className="animate-fadeIn max-w-4xl mx-auto space-y-6">
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">E-Admit Card</h2>
        <p className="text-gray-500 text-sm mt-1">Download your admit card to know your exact examination venue and shift timings.</p>
      </div>

      {!admitCardReleased ? (
        <div className="bg-yellow-50 border-2 border-yellow-200 p-12 rounded-xl text-center">
          <div className="text-6xl mb-4">⏳</div>
          <h3 className="text-xl font-bold text-yellow-800 mb-2">Admit Card Not Released Yet</h3>
          <p className="text-yellow-700 max-w-md mx-auto">
            Your admit card has not been issued yet. Please check back later or wait for an official announcement on the notification board.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
          <div className="bg-green-50 p-6 border-b border-green-100 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-green-800 flex items-center gap-2">
                ✅ Admit Card Available
              </h3>
              <p className="text-sm text-green-700 mt-1 font-medium">Your Roll Number: <span className="font-mono bg-white px-2 py-0.5 rounded border border-green-200">{rollNumber}</span></p>
              <p className="text-sm text-green-700 mt-1 font-medium">Aadhaar No.: <span className="font-mono bg-white px-2 py-0.5 rounded border border-green-200">{aadhaar || 'Not provided'}</span></p>
            </div>
            
            {admitCardFile && (
               <a 
                 href={`http://127.0.0.1:5005${admitCardFile}`} 
                 target="_blank" 
                 rel="noreferrer"
                 className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg shadow transition-transform hover:scale-105 flex items-center gap-2"
               >
                 📄 Download PDF
               </a>
            )}
          </div>

          <div className="p-8">
            <h4 className="font-bold text-gray-700 uppercase text-xs mb-4 tracking-wider border-b pb-2">Allotted Center Overview</h4>
            
            {allocatedCenter ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded border">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase mb-1">Center Code</p>
                  <p className="font-mono font-bold text-gray-800">{allocatedCenter.centerCode}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase mb-1">City</p>
                  <p className="font-medium text-gray-800">{allocatedCenter.city}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500 font-bold uppercase mb-1">Center Name</p>
                  <p className="font-bold text-blue-800 text-lg">{allocatedCenter.centerName}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500 font-bold uppercase mb-1">Full Address</p>
                  <p className="font-medium text-gray-700 bg-white p-3 rounded border">{allocatedCenter.address}</p>
                </div>
              </div>
            ) : (
               <p className="text-gray-500 italic">Center details will be available on the printed admit card.</p>
            )}

            <div className="mt-8 bg-blue-50 p-4 border border-blue-200 rounded text-sm text-blue-900 font-medium">
              ⚠️ <strong>Mandatory Note:</strong> You must carry a colored printout of your Admit Card along with an original valid Photo ID Proof to the examination center. No entry will be permitted without these documents.
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdmitCard;
