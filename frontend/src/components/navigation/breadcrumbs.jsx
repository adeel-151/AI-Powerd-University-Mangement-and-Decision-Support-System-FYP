import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, Home, ArrowLeft } from 'lucide-react';

const ROUTE_LABELS = {
  // Super Admin
  '/admin': 'Executive Cockpit',
  '/admin/students': 'Students Directory',
  '/admin/teachers': 'Faculty Roster',
  '/admin/academics': 'Academic Catalog',
  '/admin/timetable': 'Timetable Studio',
  '/admin/proctoring': 'Live Exam Proctoring',
  '/admin/ai-analytics': 'AI Retention Sentinel',
  '/admin/audit-logs': 'System Audit Stream',
  '/admin/exams': 'Examinations & Grading',
  '/admin/users': 'Users & Role Governance',
  '/admin/system': 'System Infrastructure',

  // Dept Admin
  '/dept-admin': 'Department Cockpit',
  '/dept-admin/sections': 'Section Allocation',
  '/dept-admin/timetable': 'Timetable Matrix',
  '/dept-admin/proctoring': 'Exam Proctoring Sentinel',
  '/dept-admin/courses': 'Department Curriculum',
  '/dept-admin/faculty': 'Faculty Workload',
  '/dept-admin/students': 'Department Students',
  '/dept-admin/complaints': 'Grievance Routing Desk',
  '/dept-admin/exams': 'Department Exams',

  // Teacher
  '/teacher': 'Faculty Cockpit',
  '/teacher/classes': 'My Teaching Sections',
  '/teacher/attendance': 'Lecture Attendance Roll Call',
  '/teacher/assessments': 'Assessments & Grading',
  '/teacher/questions': "Bloom's Revised Taxonomy Question Bank",
  '/teacher/announcements': 'Course Announcements',
  '/teacher/proctoring': 'Live Proctoring Cockpit',

  // Student
  '/student': 'Student Portal',
  '/student/courses': 'Enrolled Courses',
  '/student/attendance': 'Attendance Summary',
  '/student/timetable': 'Classroom Schedule',
  '/student/fees': 'Fee Invoices & Challan',
  '/student/results': 'Academic Transcripts',
  '/student/assessments': 'Assignments & Quizzes',
  '/student/complaints': 'Student Grievance Desk',
  '/student/notifications': 'Notifications & Alerts',

  // Common
  '/profile': 'Profile & Account Settings',
};

export function getRouteTitle(pathname = '') {
  if (ROUTE_LABELS[pathname]) return ROUTE_LABELS[pathname];
  if (/^\/admin\/students\/.+/.test(pathname)) return 'Student Dossier';
  if (/^\/dept-admin\/faculty\/.+/.test(pathname)) return 'Faculty Workload Dossier';
  if (pathname.endsWith('/profile')) return 'Profile & Account Settings';
  if (pathname.endsWith('/ai-analytics')) return 'AI Retention Sentinel';
  return (
    pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Portal'
  );
}

export default function Breadcrumbs({ portalType }) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;

  // Determine root of portal
  const rootPath = `/${portalType}`;
  const isRoot = pathname === rootPath || pathname === `${rootPath}/`;

  const getPortalLabel = () => {
    switch (portalType) {
      case 'admin':
        return 'Institutional Super Admin';
      case 'dept-admin':
        return 'Department Admin';
      case 'teacher':
        return 'Faculty Portal';
      case 'student':
        return 'Student Portal';
      default:
        return 'Portal';
    }
  };

  const currentLabel = getRouteTitle(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
      {/* Back button if not at portal root */}
      {!isRoot && (
        <button
          onClick={() => navigate(-1)}
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer mr-0.5"
          title="Go back"
          aria-label="Go back"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Root Portal Link */}
      <Link
        to={rootPath}
        className={`flex items-center gap-1.5 transition-colors ${
          isRoot
            ? 'font-semibold text-foreground pointer-events-none'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        title={getPortalLabel()}
      >
        <Home className="w-3.5 h-3.5 shrink-0" />
        <span className="capitalize">{portalType === 'dept-admin' ? 'Dept Admin' : portalType}</span>
      </Link>

      {/* Breadcrumb Segments */}
      {!isRoot && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
          <span className="font-semibold text-foreground truncate max-w-[220px] sm:max-w-[340px] capitalize">
            {currentLabel}
          </span>
        </>
      )}
    </nav>
  );
}
