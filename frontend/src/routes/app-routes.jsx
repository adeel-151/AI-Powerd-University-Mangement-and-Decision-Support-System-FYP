import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { ProtectedRoute } from './protected-route';
import DashboardLayout from '../layouts/dashboard-layout';

// Pages
import LoginPage from '../pages/auth/login-page';
import AdminDashboard from '../pages/super-admin/admin-dashboard';
import StudentsPage from '../pages/super-admin/students-page';
import TeachersPage from '../pages/super-admin/teachers-page';
import AcademicsPage from '../pages/super-admin/academics-page';
import TimetablePage from '../pages/super-admin/timetable-page';
import AiAnalyticsPage from '../pages/super-admin/ai-analytics-page';
import SystemPage from '../pages/super-admin/system-page';
import TeacherDashboard from '../pages/teacher/teacher-dashboard';
import StudentDashboard from '../pages/student/student-dashboard';

function IndexRedirect() {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const roles = user.roles || [];
  if (roles.includes('super_admin') || roles.includes('department_admin')) {
    return <Navigate to="/admin" replace />;
  }
  if (roles.includes('teacher')) {
    return <Navigate to="/teacher" replace />;
  }
  if (roles.includes('student')) {
    return <Navigate to="/student" replace />;
  }

  return <Navigate to="/login" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Authentication Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Root Smart Redirect */}
      <Route path="/" element={<IndexRedirect />} />

      {/* Super Admin & Department Admin Portal */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['super_admin', 'department_admin']}>
            <DashboardLayout portalType="admin" />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="academics" element={<AcademicsPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="ai-analytics" element={<AiAnalyticsPage />} />
        <Route path="system" element={<SystemPage />} />
      </Route>

      {/* Teacher / Faculty Portal */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <DashboardLayout portalType="teacher" />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="classes" element={<TeacherDashboard />} />
        <Route path="attendance" element={<TeacherDashboard />} />
        <Route path="assessments" element={<TeacherDashboard />} />
        <Route path="questions" element={<TeacherDashboard />} />
      </Route>

      {/* Student Portal */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout portalType="student" />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="courses" element={<StudentDashboard />} />
        <Route path="attendance" element={<StudentDashboard />} />
        <Route path="results" element={<StudentDashboard />} />
        <Route path="complaints" element={<StudentDashboard />} />
      </Route>

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
