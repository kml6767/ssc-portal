import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Determine correct login page based on the path being accessed
    if (location.pathname.startsWith('/dashboard/internship')) {
      return <Navigate to="/internship/login" replace />;
    }
    if (location.pathname.startsWith('/center-admin')) {
      return <Navigate to="/center-admin" replace />;
    }
    if (location.pathname.startsWith('/admin')) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  // If specific roles are required (e.g., ['admin'])
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />; // Or an unauthorized page
  }

  return <Outlet />;
};

export default ProtectedRoute;
