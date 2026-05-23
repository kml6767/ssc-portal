import api from './axiosInstance';

export const adminLogin = (data) => api.post('/admin/login', data);
export const getAdminStats = () => api.get('/admin/stats');
export const getInternshipApplicants = (params) => api.get('/admin/internship-applicants', { params });
export const getExamApplicants = (params) => api.get('/admin/exam-applicants', { params });
export const updateInternshipStatus = (id, status) => api.patch(`/admin/internship/${id}/status`, { status });
export const updateExamStatus = (id, status) => api.patch(`/admin/exam/${id}/status`, { status });
export const getInternshipDetails = (id) => api.get(`/admin/internship/${id}`);
export const getExamDetails = (id) => api.get(`/admin/exam/${id}`);
export const bulkUpdateStatus = (type, payload) => api.patch(`/admin/${type}/bulk-status`, payload);
export const deleteInternshipApplicant = (id) => api.delete(`/admin/internship/${id}`);
export const deleteExamApplicant = (id) => api.delete(`/admin/exam/${id}`);
export const setEditWindow = (type, id, data) => api.patch(`/admin/${type}/${id}/edit-window`, data);
export const getExamConfig = (type) => api.get(`/admin/config/${type}`);
export const updateExamConfig = (type, data) => api.put(`/admin/config/${type}`, data);
export const getExamCenters = (type) => api.get(`/admin/centers/${type}`);
export const uploadExamCenters = (type, formData) => api.post(`/admin/centers/${type}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateExamCenter = (type, centerId, data) => api.patch(`/admin/centers/${type}/${centerId}`, data);
export const deleteExamCenter = (type, centerId) => api.delete(`/admin/centers/${type}/${centerId}`);
export const allocateCenters = (type) => api.post(`/admin/allocate/${type}`);
export const reallocateCenters = (type) => api.post(`/admin/reallocate/${type}`);
export const generateBulkAdmitCards = (type) => api.post(`/admin/generate-pdfs/${type}`);
export const releaseAdmitCards = (type) => api.post(`/admin/release-admit-cards/${type}`);
export const getCenterCandidates = (type, centerCode, shiftName) =>
  api.get(`/admin/center-candidates/${type}`, { params: { centerCode, shiftName } });
export const downloadCenterZip = (type, centerCode, shiftName) =>
  api.get(`/admin/center-zip/${type}`, { params: { centerCode, shiftName }, responseType: 'blob' });
export const getCityCount = (type) => api.get(`/admin/city-count/${type}`);
export const setGlobalEditWindow = (type, data) => api.post(`/admin/${type}/global-edit-window`, data);
export const getUnallocatedCandidates = (type) => api.get(`/admin/unallocated/${type}`);
export const downloadUnallocatedExcel = (type) =>
  api.get(`/admin/unallocated/${type}`, { params: { download: true }, responseType: 'blob' });

export const downloadAttendanceSheet = (type, centerCode, shiftName) =>
  api.get(`/admin/attendance-sheet/${type}`, {
    params: { centerCode, shiftName },
    responseType: 'blob'
  });

export const uploadCenterAdminsCSV = (formData) =>
  api.post('/admin/upload-center-admins', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

export const uploadDummyData = (data) => api.post('/admin/upload-dummy', data);

export const deleteDummyData = (type) => api.delete(`/admin/dummy/${type}`);
