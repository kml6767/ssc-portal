import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Internship dashboard path -> redirect to internship login
    const isInternshipPath = location.pathname.startsWith('/dashboard/internship');
    const loginPath = isInternshipPath ? '/internship/login' : '/login';
    return <Navigate to={loginPath} replace />;
  }

  // If specific roles are required (e.g., ['admin'])
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />; // Or an unauthorized page
  }

  return <Outlet />;
};

export default ProtectedRoute;
