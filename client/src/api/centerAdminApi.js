import api from './axiosInstance';

export const centerAdminLogin = (data) => api.post('/center-admin/login', data);
export const getCenterAdminProfile = () => api.get('/center-admin/profile');

export const getExamConfig = (type) => api.get(`/center-admin/config/${type}`);
export const getExamCenters = (type) => api.get(`/center-admin/centers/${type}`);
export const getCenterCandidates = (type, centerCode, shiftName) => 
  api.get(`/center-admin/center-candidates/${type}`, { params: { centerCode, shiftName } });
export const downloadCenterZip = (type, centerCode, shiftName) => 
  api.get(`/center-admin/center-zip/${type}`, { params: { centerCode, shiftName }, responseType: 'blob' });
export const downloadAttendanceSheet = (type, centerCode, shiftName) =>
  api.get(`/center-admin/attendance-sheet/${type}`, { params: { centerCode, shiftName }, responseType: 'blob' });
