import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { ProtectedRoute } from './protected-route';
import DashboardLayout from '../layouts/dashboard-layout';

// Pages
import LoginPage from '../pages/auth/login-page';
import AdminDashboard from '../pages/super-admin/admin-dashboard';
import StudentsPage from '../pages/super-admin/students-page';
import StudentDetailPage from '../pages/super-admin/student-detail-page';
import TeachersPage from '../pages/super-admin/teachers-page';
import AcademicsPage from '../pages/super-admin/academics-page';
import TimetablePage from '../pages/super-admin/timetable-page';
import AiAnalyticsPage from '../pages/super-admin/ai-analytics-page';
import SystemPage from '../pages/super-admin/system-page';
import AuditLogsPage from '../pages/super-admin/audit-logs-page';
import TeacherDashboard from '../pages/teacher/teacher-dashboard';
import TeacherClassesPage from '../pages/teacher/teacher-classes-page';
import TeacherAttendancePage from '../pages/teacher/teacher-attendance-page';
import TeacherAssessmentsPage from '../pages/teacher/teacher-assessments-page';
import TeacherQuestionsPage from '../pages/teacher/teacher-questions-page';
import StudentDashboard from '../pages/student/student-dashboard';
import StudentCoursesPage from '../pages/student/student-courses-page';
import StudentAttendancePage from '../pages/student/student-attendance-page';
import StudentTimetablePage from '../pages/student/student-timetable-page';
import StudentResultsPage from '../pages/student/student-results-page';
import StudentAssessmentsPage from '../pages/student/student-assessments-page';
import StudentComplaintsPage from '../pages/student/student-complaints-page';
import ProfileSettingsPage from '../pages/common/profile-settings-page';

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
        <Route path="students/:id" element={<StudentDetailPage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="academics" element={<AcademicsPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="ai-analytics" element={<AiAnalyticsPage />} />
        <Route path="system" element={<SystemPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="profile" element={<ProfileSettingsPage />} />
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
        <Route path="classes" element={<TeacherClassesPage />} />
        <Route path="attendance" element={<TeacherAttendancePage />} />
        <Route path="assessments" element={<TeacherAssessmentsPage />} />
        <Route path="questions" element={<TeacherQuestionsPage />} />
        <Route path="profile" element={<ProfileSettingsPage />} />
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
        <Route path="timetable" element={<StudentTimetablePage />} />
        <Route path="courses" element={<StudentCoursesPage />} />
        <Route path="attendance" element={<StudentAttendancePage />} />
        <Route path="assessments" element={<StudentAssessmentsPage />} />
        <Route path="results" element={<StudentResultsPage />} />
        <Route path="complaints" element={<StudentComplaintsPage />} />
        <Route path="profile" element={<ProfileSettingsPage />} />
      </Route>

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
