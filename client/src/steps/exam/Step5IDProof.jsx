import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useFormContext } from 'react-hook-form';
import StepWrapper from '../../components/StepWrapper';
import FormField from '../../components/FormField';
import toast from 'react-hot-toast';

const LiveCameraBox = ({ name, label, hideLabel = false }) => {
  const { setValue, watch, formState: { errors }, clearErrors } = useFormContext();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  
  const capturedPhoto = watch(name);
  const isCaptured = !!capturedPhoto;
  const error = errors[name];

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false 
      });
      streamRef.current = mediaStream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 100);
    } catch (err) {
      console.error("Camera access error:", err);
      toast.error("Could not access camera. Please ensure permissions are granted.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "live-capture.jpg", { type: "image/jpeg" });
        setValue(name, file, { shouldValidate: true });
        clearErrors(name);
        stopCamera();
      }
    }, 'image/jpeg', 0.8);
  };

  const retakePhoto = () => {
    setValue(name, null);
    startCamera();
  };

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col h-full w-full">
      {!hideLabel && (
        <label className="text-xs font-bold text-gray-700 uppercase mb-2">
          {label} <span className="text-red-500">*</span>
        </label>
      )}

      <div className={`relative border-2 rounded-lg overflow-hidden flex flex-col items-center justify-center w-full h-40 transition-all
        ${isCaptured ? 'border-green-500 bg-white' : isCameraOpen ? 'border-transparent bg-black' : error ? 'border-dashed border-red-500 bg-red-50' : 'border-dashed border-gray-200 bg-[#f8f9fa] hover:border-[#1b263b] hover:bg-gray-50 cursor-pointer'}`}>
        
        {!isCaptured && !isCameraOpen ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center text-gray-500 w-full">
            <svg className="w-12 h-12 text-gray-400 mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd"></path>
            </svg>
            <p className="mb-6 font-medium">Camera will open here</p>
            <button
               type="button"
               onClick={startCamera}
               className="bg-[#1b263b] text-white px-6 py-2.5 rounded-lg font-bold shadow hover:bg-opacity-90 transition flex items-center gap-2"
            >
               📷 Open Camera
            </button>
          </div>
        ) : !isCaptured && isCameraOpen ? (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
              <button
                type="button"
                onClick={capturePhoto}
                className="bg-green-600 text-white px-6 py-2 rounded font-bold shadow-lg hover:bg-green-700 transition-all flex items-center gap-2"
              >
                ✓ Capture
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="bg-white text-gray-800 px-6 py-2 rounded font-bold shadow-lg hover:bg-gray-100 border border-gray-300 transition-all flex items-center gap-2"
              >
                ✕ Cancel
              </button>
            </div>
            <div className="absolute top-2 left-0 right-0 flex justify-center">
              <div className="bg-white/90 text-green-700 px-3 py-1 rounded-full text-xs font-bold shadow flex items-center border border-green-200">
                <span className="w-2.5 h-2.5 inline-block bg-green-500 rounded-full mr-2 animate-pulse"></span>
                Camera active — position your face and click Capture
              </div>
            </div>
          </>
        ) : (
          <>
            <img 
              src={capturedPhoto instanceof File || capturedPhoto instanceof Blob ? URL.createObjectURL(capturedPhoto) : (typeof capturedPhoto === 'string' ? capturedPhoto : '')} 
              alt="Capture preview" 
              className="w-full h-full object-cover shadow-sm" 
            />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
              <div className="bg-green-600 text-white px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1 shadow-md">
                ✓ Captured
              </div>
              <button
                type="button"
                onClick={retakePhoto}
                className="bg-gray-800 text-white px-6 py-1.5 rounded text-xs font-bold hover:bg-gray-900 transition-all shadow-md"
              >
                Retake
              </button>
            </div>
          </>
        )}
        
        <canvas ref={canvasRef} className="hidden" />
      </div>
      {error && !hideLabel && <p className="text-red-500 text-[10px] mt-1 font-medium">{error.message}</p>}
    </div>
  );
};

const FileUploadBox = ({ name, label, maxSize = 5120, accept = ".jpg,.jpeg,.png", required = true, hideLabel = false, customIcon = null, customText = null, customSubtext = null, previewClass = "max-h-[100px]" }) => {
  const { register, watch, setValue, formState: { errors } } = useFormContext();
  const file = watch(name);
  const error = errors[name];

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const fileSizeMB = (selectedFile.size / (1024 * 1024)).toFixed(2);
      if (selectedFile.size > maxSize * 1024) {
        toast.error(`${label || 'File'} size (${fileSizeMB}MB) exceeds the ${Math.round(maxSize/1024)}MB limit`);
        e.target.value = ''; // Reset input
        return;
      }
      setValue(name, selectedFile, { shouldValidate: true });
    }
  };

  return (
    <div className="flex flex-col w-full">
      {!hideLabel && (
        <label className="text-xs font-bold text-gray-700 uppercase mb-2">
          {label} {required && <span className="text-red-500">*</span>}
          <span className="text-gray-400 font-normal ml-1">(MAX {Math.round(maxSize/1024)}MB)</span>
        </label>
      )}
      
      <div className={`relative border-2 border-dashed rounded-lg transition-colors flex flex-col items-center justify-center w-full h-40 gap-2
        ${file ? 'border-green-500 bg-green-50 border-solid' : error ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-white hover:border-[#1b263b] hover:bg-gray-50 cursor-pointer'}`}>
        
        <input
          type="file"
          accept={accept}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          onChange={handleFileChange}
        />
        
        {file ? (
          <div className="flex flex-col items-center justify-center text-center w-full h-full p-2 overflow-hidden">
            {file.type && file.type.startsWith('image/') ? (
              <img 
                src={URL.createObjectURL(file)} 
                alt="File preview" 
                className="w-auto h-20 object-contain rounded mb-2 shadow-sm border border-gray-200" 
              />
            ) : (
              <svg className="w-10 h-10 text-green-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            )}
            <div className="text-green-600 font-bold text-sm mb-0.5">✓ Uploaded</div>
            <p className="text-[11px] text-gray-500 truncate w-full px-2">{file.name}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-1">
            {customIcon ? customIcon : (
              <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
            <p className="text-sm font-medium text-gray-600">{customText || "Click to upload"}</p>
            <p className="text-xs text-gray-400 uppercase">
              {customSubtext || accept.replace(/\./g, '').split(',').join(', ')}
            </p>
          </div>
        )}
      </div>
      {error && !hideLabel && <p className="text-red-500 text-[10px] mt-1 font-medium">{error.message}</p>}
    </div>
  );
};

const CandidatePhotographBox = () => {
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' or 'live'
  const { watch, formState: { errors } } = useFormContext();
  
  const photograph = watch('photograph');
  const livePhoto = watch('livePhoto');
  
  const photoError = errors['photograph'];
  const liveError = errors['livePhoto'];

  return (
    <div className="flex flex-col col-span-1 h-full">
      <label className="text-sm font-bold text-starparth-navy uppercase tracking-wider mb-2 block">
        Candidate Photograph <span className="text-red-500">*</span>
      </label>
      
      {/* Tabs */}
      <div className="flex gap-2 mb-2">
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`px-3 py-1.5 text-sm rounded transition-all flex items-center gap-2 ${
            activeTab === 'upload' 
              ? 'bg-[#1b263b] text-white' 
              : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          📁 Upload Photo
          {photograph && <span className="ml-1 text-green-400">✓</span>}
        </button>
        
        <button
          type="button"
          onClick={() => setActiveTab('live')}
          className={`px-3 py-1.5 text-sm rounded transition-all flex items-center gap-2 ${
            activeTab === 'live' 
              ? 'bg-[#1b263b] text-white' 
              : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          📷 Take Live Photo
          {livePhoto && <span className="ml-1 text-green-400">✓</span>}
        </button>
      </div>
      
      {/* Tab Content */}
      <div className="w-full transition-all">
        {activeTab === 'upload' ? (
          <div className="w-full h-40 mx-auto flex flex-col justify-center relative">
             <FileUploadBox 
                name="photograph" 
                label="" 
                maxSize={5120} 
                accept=".jpg,.jpeg,.png"
                required={true}
                hideLabel={true}
                customIcon={<div className="text-gray-400"><svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"></path></svg></div>}
                customText="Click to upload Photo"
                customSubtext="JPG, PNG • Passport size • Max 5MB"
              />
              {photoError && <p className="text-red-500 text-xs mt-2 font-medium text-center">{photoError.message}</p>}
          </div>
        ) : (
          <div className="w-full h-40 mx-auto flex flex-col justify-center relative">
             <LiveCameraBox name="livePhoto" label="" hideLabel={true} />
             {liveError && <p className="text-red-500 text-xs mt-2 font-medium text-center">{liveError.message}</p>}
          </div>
        )}
      </div>
      {(!photograph || !livePhoto) && (
        <p className="text-gray-500 text-xs mt-3 font-medium flex items-center gap-2">
          <span className="text-red-500">ℹ</span> You must provide BOTH an Uploaded Photo and a Live Photo capture.
        </p>
      )}
    </div>
  );
};

const Step4IDProof = () => {
  const { watch, setValue } = useFormContext();
  const idType = watch('idType');
  const aadhaarValue = watch('aadhaar');
  const category = watch('category');
  const previousIdType = useRef(idType);

  useEffect(() => {
    if (idType === 'Aadhaar Card') {
      setValue('idNumber', aadhaarValue || '', { shouldValidate: true, shouldDirty: true });
    } else if (previousIdType.current === 'Aadhaar Card') {
      setValue('idNumber', '', { shouldValidate: true, shouldDirty: true });
    }
    previousIdType.current = idType;
  }, [idType, aadhaarValue, setValue]);

  const idOptions = ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Driving License', 'Passport'];

  return (
    <div className="animate-fadeIn">
      <StepWrapper title="5. ID Proof & Documents">
        <div className="space-y-8">
          
          {/* Section 1: ID Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            <FormField 
              name="idType" 
              label="ID TYPE" 
              type="select" 
              options={idOptions} 
            />
            <FormField 
              name="idNumber" 
              label="ID NUMBER" 
              placeholder="Enter your ID number" 
              readOnly={idType === 'Aadhaar Card'}
            />
          </div>

          <hr className="border-gray-100" />

          {/* New Candidate Photograph Tabs and Highest Qualification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <CandidatePhotographBox />
            
            <div className="flex flex-col">
              <label className="text-sm font-bold text-starparth-navy uppercase tracking-wider mb-2 block">
                Highest Qualification <span className="text-red-500">*</span>
              </label>
              {/* Empty space to align with toggle buttons above */}
              <div className="h-[34px] mb-[8px]"></div>
              <div>
                <FileUploadBox 
                  name="highestQualificationDoc" 
                  label="" 
                  maxSize={5120} 
                  accept=".jpg,.jpeg,.png,.pdf"
                  required={true}
                  hideLabel={true}
                  customIcon={<div className="text-gray-400"><svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"></path></svg></div>}
                  customText="Upload Highest Qualification"
                  customSubtext="JPG, PNG, PDF • Max 5MB"
                />
              </div>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Section 3: Extra Uploads */}
          <div className="mt-8">
            <div className="bg-red-700 text-white text-sm font-bold px-4 py-2 rounded-t-md flex items-center gap-2">
              <span className="w-4 h-4 flex items-center justify-center rounded-full border border-white text-[10px] font-black">i</span>
              OTHER DOCUMENTS
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 border-b pb-6">
              <FileUploadBox 
                name="signature" 
                label="Signature" 
                maxSize={5120} 
                accept=".jpg,.jpeg,.png"
                required={true}
              />
              <FileUploadBox 
                name="idProofDoc" 
                label="ID Proof Document" 
                maxSize={5120} 
                accept=".jpg,.jpeg,.png,.pdf"
                required={true}
              />
              <FileUploadBox 
                name="cert10th" 
                label="10th Certificate" 
                maxSize={5120} 
                accept=".jpg,.jpeg,.png,.pdf"
                required={true}
              />
              {category !== 'General-UR' && (
                <FileUploadBox 
                  name="categoryCert" 
                  label="Category Certificate" 
                  maxSize={5120} 
                  accept=".jpg,.jpeg,.png,.pdf"
                  required={true}
                />
              )}
            </div>
          </div>

        </div>
      </StepWrapper>
    </div>
  );
};

export default Step4IDProof;
