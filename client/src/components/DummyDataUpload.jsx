import React, { useState } from 'react';
import toast from 'react-hot-toast';
import axiosInstance from '../api/axiosInstance';
import Spinner from './Spinner';
import * as XLSX from 'xlsx';

const DummyDataUpload = () => {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [portalType, setPortalType] = useState('exam');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const sanitizeAadhaar = (value) => {
    if (value === undefined || value === null) return '';
    return String(value).replace(/\D/g, '').trim();
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select an Excel file first');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        setLoading(true);
        
        // Read Excel file
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        
        // Get first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON and preserve dates where possible
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          defval: '',
          blankrows: false,
          raw: true,
          dateNF: 'yyyy-mm-dd'
        });

        const cleanedData = jsonData.map((row) => {
          const cleanedRow = { ...row };
          Object.keys(cleanedRow).forEach((key) => {
            const normalizedKey = String(key).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
            if (['aadhaar', 'aadhar', 'aadhaarno', 'aadharno', 'aadhaarnumber', 'aadharnumber'].includes(normalizedKey)) {
              cleanedRow[key] = sanitizeAadhaar(cleanedRow[key]);
            }
          });
          return cleanedRow;
        });
        
        if (!Array.isArray(cleanedData) || cleanedData.length === 0) {
          toast.error('Excel file must contain data rows');
          return;
        }

        // Ensure the parsed data contains at least one valid object row
        const validRows = cleanedData.filter(row => Object.values(row).some(value => value !== '' && value !== null && value !== undefined));
        if (validRows.length === 0) {
          toast.error('Excel file contains no valid candidate rows. Check your headers and row values.');
          return;
        }

        const res = await axiosInstance.post('/admin/upload-dummy', {
          portalType,
          data: validRows
        });

        if (!res.data?.success || res.data.count === 0) {
          toast.error(res.data?.message || 'No dummy records were inserted. Please check the Excel file.');
        } else {
          toast.success(`Successfully uploaded ${res.data.count} dummy records`);
          setFile(null);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || err.message || 'Failed to upload dummy data');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const downloadExcelTemplate = () => {
    const headers = ['registrationId', 'firstName', 'lastName', 'fatherName', 'motherName', 'email', 'mobile', 'aadhaar', 'password', 'status', 'dob', 'gender', 'examCity1', 'examCity2', 'examCity3'];
    const sampleData = [
      ['DUMMY-001', 'John', 'Doe', 'Mr. John Sr.', 'Mrs. Jane Doe', 'john@example.com', '9999999990', '180292309561', 'password123', 'fee-paid', '1998-05-15', 'Male', 'Jaipur', 'Jodhpur', 'Udaipur'],
      ['DUMMY-002', 'Jane', 'Smith', 'Mr. Robert Smith', 'Mrs. Mary Smith', 'jane@example.com', '9999999991', '180292309562', 'password123', 'fee-paid', '1999-03-20', 'Female', 'Delhi', 'Noida', 'Gurgaon'],
      ['DUMMY-003', 'Raj', 'Kumar', 'Mr. Ramesh Kumar', 'Mrs. Priya Kumar', 'raj@example.com', '9999999992', '180292309563', 'password123', 'fee-paid', '1997-07-10', 'Male', 'Mumbai', 'Pune', 'Ahmedabad']
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Candidates');
    XLSX.writeFile(workbook, 'dummy_candidates_template.xlsx');
    toast.success('Excel template downloaded! Fill in your data and upload.');
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-orange-200">
      <div className="mb-6 mb-8 bg-orange-50 border-l-4 border-orange-500 p-4">
        <h3 className="text-orange-800 font-bold text-lg mb-1">⚠️ Temporary Testing Page</h3>
        <p className="text-sm text-orange-700">
          This page is used for uploading dummy candidate data to test features like center allocation. 
          It will be removed later. Please upload a valid Excel file matching the DB schema.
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
          <label className="block text-sm font-bold text-gray-700 mb-2">Upload Excel File</label>
          <div className="flex gap-2">
            <input 
              type="file" 
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="flex-1 p-2 border border-gray-300 rounded-lg outline-none"
            />
            <button 
              type="button"
              onClick={downloadExcelTemplate}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors whitespace-nowrap"
            >
              📥 Template
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={handleUpload}
            disabled={loading || !file}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md transition-colors disabled:bg-gray-400"
          >
            {loading ? <Spinner size="sm" color="white" /> : 'Upload Dummy Data'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DummyDataUpload;

