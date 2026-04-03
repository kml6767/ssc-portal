import api from './axiosInstance';

export const sendOtp = (email, mobile) => api.post('/auth/send-otp', { email, mobile });
export const verifyOtp = (email, otp) => api.post('/auth/verify-otp', { email, otp });
export const registerInternshipAccount = (data) => api.post('/auth/register/internship/account', data);
export const registerExamAccount = (data) => api.post('/auth/register/exam/account', data);

export const submitInternshipApplication = (data) => {
  const formData = new FormData();
  Object.keys(data).forEach(key => {
    if (data[key] instanceof File || data[key] instanceof Blob) {
      formData.append(key, data[key]);
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, data[key]);
    }
  });

  return api.post('/candidate/internship/application', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
export const registerExam = (data) => {
  const formData = new FormData();
  Object.keys(data).forEach(key => {
    if (data[key] instanceof File || data[key] instanceof Blob) {
      formData.append(key, data[key], data[key].name || 'livePhoto.jpg');
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, typeof data[key] === 'object' ? JSON.stringify(data[key]) : data[key]);
    }
  });

  return api.post('/auth/register/exam', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
export const login = (data) => api.post('/auth/login', data);
export const forgotPassword = (data) => api.post('/auth/forgot-password', data);
export const resetPassword = (data) => api.post('/auth/reset-password', data);
