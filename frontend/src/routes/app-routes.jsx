import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { ProtectedRoute } from './protected-route';
import DashboardLayout from '../layouts/dashboard-layout';
import { DashboardSkeleton } from '../components/common/skeleton-loaders';

// Lazy-loaded Route Bundles (Code Splitting for Fast Initial Page Load)
const LoginPage = lazy(() => import('../pages/auth/login-page'));

// Super Admin Portal
const AdminDashboard = lazy(() => import('../pages/super-admin/admin-dashboard'));
const StudentsPage = lazy(() => import('../pages/super-admin/students-page'));
const StudentDetailPage = lazy(() => import('../pages/super-admin/student-detail-page'));
const TeachersPage = lazy(() => import('../pages/super-admin/teachers-page'));
const AcademicsPage = lazy(() => import('../pages/super-admin/academics-page'));
const TimetablePage = lazy(() => import('../pages/super-admin/timetable-page'));
const AiAnalyticsPage = lazy(() => import('../pages/super-admin/ai-analytics-page'));
const SystemPage = lazy(() => import('../pages/super-admin/system-page'));
const UsersPage = lazy(() => import('../pages/super-admin/users-page'));
const AuditLogsPage = lazy(() => import('../pages/super-admin/audit-logs-page'));
const ExamsPage = lazy(() => import('../pages/super-admin/exams-page'));

// Teacher Portal
const TeacherDashboard = lazy(() => import('../pages/teacher/teacher-dashboard'));
const TeacherClassesPage = lazy(() => import('../pages/teacher/teacher-classes-page'));
const TeacherAttendancePage = lazy(() => import('../pages/teacher/teacher-attendance-page'));
const TeacherAssessmentsPage = lazy(() => import('../pages/teacher/teacher-assessments-page'));
const TeacherQuestionsPage = lazy(() => import('../pages/teacher/teacher-questions-page'));
const TeacherAnnouncementsPage = lazy(() => import('../pages/teacher/teacher-announcements-page'));

// Student Portal
const StudentDashboard = lazy(() => import('../pages/student/student-dashboard'));
const StudentCoursesPage = lazy(() => import('../pages/student/student-courses-page'));
const StudentAttendancePage = lazy(() => import('../pages/student/student-attendance-page'));
const StudentTimetablePage = lazy(() => import('../pages/student/student-timetable-page'));
const StudentResultsPage = lazy(() => import('../pages/student/student-results-page'));
const StudentAssessmentsPage = lazy(() => import('../pages/student/student-assessments-page'));
const StudentComplaintsPage = lazy(() => import('../pages/student/student-complaints-page'));
const StudentFeesPage = lazy(() => import('../pages/student/student-fees-page'));
const StudentNotificationsPage = lazy(() => import('../pages/student/student-notifications-page'));

// Shared & Department Admin Portal
const ProfileSettingsPage = lazy(() => import('../pages/common/profile-settings-page'));
const ExamProctoringPage = lazy(() => import('../pages/common/exam-proctoring-page'));
const DeptAdminDashboard = lazy(() => import('../pages/dept-admin/dept-admin-dashboard'));
const DeptCoursesPage = lazy(() => import('../pages/dept-admin/dept-courses-page'));
const DeptSectionsPage = lazy(() => import('../pages/dept-admin/dept-sections-page'));
const DeptFacultyPage = lazy(() => import('../pages/dept-admin/dept-faculty-page'));
const DeptFacultyDetailsPage = lazy(() => import('../pages/dept-admin/dept-faculty-details-page'));
const DeptStudentsPage = lazy(() => import('../pages/dept-admin/dept-students-page'));
const DeptTimetablePage = lazy(() => import('../pages/dept-admin/dept-timetable-page'));
const DeptComplaintsPage = lazy(() => import('../pages/dept-admin/dept-complaints-page'));
const DeptExamsPage = lazy(() => import('../pages/dept-admin/dept-exams-page'));

function RouteSuspenseFallback() {
  return (
    <div className="p-2 sm:p-4">
      <DashboardSkeleton />
    </div>
  );
}

function IndexRedirect() {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const roles = user.roles || [];
  if (roles.includes('super_admin')) {
    return <Navigate to="/admin" replace />;
  }
  if (roles.includes('department_admin')) {
    return <Navigate to="/dept-admin" replace />;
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
    <Suspense fallback={<RouteSuspenseFallback />}>
      <Routes>
        {/* Public Authentication Route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Root Smart Redirect */}
        <Route path="/" element={<IndexRedirect />} />

        {/* Dedicated Department Admin Portal (FYP Sec 11.2) */}
        <Route
          path="/dept-admin"
          element={
            <ProtectedRoute allowedRoles={['department_admin', 'super_admin']}>
              <DashboardLayout portalType="dept-admin" />
            </ProtectedRoute>
          }
        >
          <Route index element={<DeptAdminDashboard />} />
          <Route path="courses" element={<DeptCoursesPage />} />
          <Route path="sections" element={<DeptSectionsPage />} />
          <Route path="faculty" element={<DeptFacultyPage />} />
          <Route path="faculty/:id" element={<DeptFacultyDetailsPage />} />
          <Route path="students" element={<DeptStudentsPage />} />
          <Route path="timetable" element={<DeptTimetablePage />} />
          <Route path="exams" element={<DeptExamsPage />} />
          <Route path="proctoring" element={<ExamProctoringPage />} />
          <Route path="ai-analytics" element={<AiAnalyticsPage />} />
          <Route path="complaints" element={<DeptComplaintsPage />} />
          <Route path="profile" element={<ProfileSettingsPage />} />
        </Route>

        {/* Super Admin Institutional Portal */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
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
          <Route path="exams" element={<ExamsPage />} />
          <Route path="proctoring" element={<ExamProctoringPage />} />
          <Route path="ai-analytics" element={<AiAnalyticsPage />} />
          <Route path="users" element={<UsersPage />} />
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
          <Route path="announcements" element={<TeacherAnnouncementsPage />} />
          <Route path="proctoring" element={<ExamProctoringPage />} />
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
          <Route path="fees" element={<StudentFeesPage />} />
          <Route path="complaints" element={<StudentComplaintsPage />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
          <Route path="profile" element={<ProfileSettingsPage />} />
        </Route>

        {/* Catch-all Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
