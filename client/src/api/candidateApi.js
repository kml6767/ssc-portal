import api from './axiosInstance';

export const getProfile = () => api.get('/candidate/profile');
export const updateProfile = (data) => api.put('/candidate/profile', data);
export const getSlip = () => api.get('/candidate/slip');
export const getAdmitCard = () => api.get('/candidate/admit-card');
export const getStatus = () => api.get('/candidate/status');

export const submitInternshipApplication = (formData) =>
  api.post('/candidate/internship/application', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

export const updateInternshipApplication = (formData) =>
  api.put('/candidate/internship/application', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

