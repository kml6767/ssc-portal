import React from 'react';
import RegistrationSlip from '../../components/RegistrationSlip';

const MyProfile = ({ data }) => {
  return (
    <div className="animate-fadeIn">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">My Profile & Registration Slip</h2>
          <p className="text-gray-500 text-sm mt-1">View your submitted application details and print your acknowledgment slip.</p>
        </div>
      </div>
      
      {/* The Printable Slip Component */}
      <div className="bg-white shadow border border-gray-200 overflow-hidden">
        <RegistrationSlip data={data} />
      </div>
    </div>
  );
};

export default MyProfile;
