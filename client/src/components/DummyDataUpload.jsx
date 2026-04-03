import React, { useState } from 'react';
import toast from 'react-hot-toast';
import axiosInstance from '../api/axiosInstance';
import Spinner from './Spinner';

const DummyDataUpload = () => {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [portalType, setPortalType] = useState('exam');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a JSON file first');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        setLoading(true);
        const jsonData = JSON.parse(e.target.result);
        
        if (!Array.isArray(jsonData)) {
          toast.error('JSON file must contain an array of objects');
          return;
        }

        const res = await axiosInstance.post('/admin/upload-dummy', {
          portalType,
          data: jsonData
        });

        toast.success(`Successfully uploaded ${res.data.count} dummy records`);
        setFile(null);
      } catch (err) {
        toast.error(err.response?.data?.message || err.message || 'Failed to upload dummy data');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-orange-200">
      <div className="mb-6 mb-8 bg-orange-50 border-l-4 border-orange-500 p-4">
        <h3 className="text-orange-800 font-bold text-lg mb-1">⚠️ Temporary Testing Page</h3>
        <p className="text-sm text-orange-700">
          This page is used for uploading dummy candidate data to test features like center allocation. 
          It will be removed later. Please upload a valid JSON array matching the DB schema.
        </p>
      </div>

      <div className="space-y-6 max-w-lg">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Portal Type</label>
          <select 
            value={portalType} 
            onChange={(e) => setPortalType(e.target.value)}
            className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
          >
            <option value="exam">Examination Portal (ExamUser)</option>
            <option value="internship">Internship Portal (InternshipUser)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Upload JSON File</label>
          <input 
            type="file" 
            accept=".json"
            onChange={handleFileChange}
            className="w-full p-2 border border-gray-300 rounded-lg outline-none"
          />
        </div>

        <button 
          onClick={handleUpload}
          disabled={loading || !file}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md transition-colors disabled:bg-gray-400"
        >
          {loading ? <Spinner size="sm" color="white" /> : 'Upload Dummy Data'}
        </button>
      </div>
      
      <div className="mt-8 text-xs text-gray-400">
        <p>Expected JSON format example:</p>
        <pre className="bg-gray-100 p-4 rounded mt-2 text-gray-600 overflow-x-auto">
{`[
  {
    "registrationId": "DUMMY-001",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "mobile": "9999999990",
    "password": "hashedpasswordhere",
    "status": "fee-paid",
    "dob": "1998-05-15",
    "gender": "Male",
    "examCity1": "Jaipur",
    "examCity2": "Jodhpur",
    "examCity3": "Udaipur"
  }
]`}
        </pre>
      </div>
    </div>
  );
};

export default DummyDataUpload;
