import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { Loader2 } from 'lucide-react';
import { BrandIcon } from '../components/common/brand-logo';

export function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <BrandIcon theme="dark" className="w-12 h-12 animate-pulse" />
        <p className="text-xs text-muted-foreground animate-pulse font-medium">
          Verifying UniSmart security clearance...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role authorization if restricted
  if (allowedRoles.length > 0) {
    const userRoles = user.roles || [];
    const hasPermission = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasPermission) {
      // Redirect to their default authorized portal
      if (userRoles.includes('super_admin')) {
        return <Navigate to="/admin" replace />;
      }
      if (userRoles.includes('department_admin')) {
        return <Navigate to="/dept-admin" replace />;
      }
      if (userRoles.includes('teacher')) {
        return <Navigate to="/teacher" replace />;
      }
      if (userRoles.includes('student')) {
        return <Navigate to="/student" replace />;
      }
      return <Navigate to="/login" replace />;
    }
  }

  return children;
}
