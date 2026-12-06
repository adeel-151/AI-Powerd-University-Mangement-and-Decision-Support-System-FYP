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
