import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';

// Real Pages
import Home from './pages/Home';
import Login from './pages/Login';
import InternshipLogin from './pages/InternshipLogin';
import ExamRegister from './pages/ExamRegister';
import CandidateDashboard from './pages/CandidateDashboard';
import InternshipDashboard from './pages/InternshipDashboard';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import PhoneAuth from './components/PhoneAuth';
import CenterAdminLogin from './pages/CenterAdminLogin';
import CenterAdminDashboard from './pages/CenterAdminDashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/internship/login" element={<InternshipLogin />} />
      
      {/* Registration Wizards */}
      <Route path="/verify-phone" element={<div className="min-h-screen bg-starparth-bg py-8 flex items-center justify-center"><PhoneAuth /></div>} />
      <Route path="/register/exam" element={<ExamRegister />} />

      {/* Admin Auth */}
      <Route path="/admin" element={<AdminLogin />} />

      {/* Candidate Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['candidate']} />}>
        <Route path="/dashboard/candidate" element={<CandidateDashboard />} />
        <Route path="/dashboard/internship" element={<InternshipDashboard />} />
      </Route>

      {/* Admin Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin', 'superadmin']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Route>

      {/* Center Admin Auth */}
      <Route path="/center-admin" element={<CenterAdminLogin />} />

      {/* Center Admin Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['center-admin']} />}>
        <Route path="/center-admin/dashboard" element={<CenterAdminDashboard />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
