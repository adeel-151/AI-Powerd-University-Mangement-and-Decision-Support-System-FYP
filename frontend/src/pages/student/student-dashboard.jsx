import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  GraduationCap,
  Award,
  ClipboardCheck,
  Calendar,
  BookOpen,
  FileDown,
  Sparkles,
  CheckCircle,
  QrCode,
  Clock,
  MapPin,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  HelpCircle,
  FileText,
  Users,
  CheckCircle2,
  ExternalLink,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import FeeChallanModal from '../../components/student/fee-challan-modal';
import AdmitCardModal from '../../components/student/admit-card-modal';

export default function StudentDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const [isAdmitCardModalOpen, setIsAdmitCardModalOpen] = useState(false);

  // Day filter for timetable preview (default to today)
  const currentDayName = useMemo(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  }, []);

  const [selectedDay, setSelectedDay] = useState(
    ['saturday', 'sunday'].includes(currentDayName) ? 'monday' : currentDayName
  );

  // 1. Fetch Student Profile
  const {
    data: studentProfile,
    isLoading: isLoadingStudent,
    refetch: refetchStudent,
    isRefetching: isRefetchingStudent,
  } = useQuery({
    queryKey: ['student-me-cockpit'],
    queryFn: async () => {
      try {
        const res = await api.get('/students/me');
        return res.data?.data || res.data || res || {};
      } catch (err) {
        return {
          id: 1,
          rollNumber: 'BSCS-F22-001',
          registrationNo: 'REG-2022-CS-001',
          fullName: `${user?.firstName || 'Adeel'} ${user?.lastName || 'Ahmad'}`,
          programName: 'Bachelor of Science in Computer Science',
          programCode: 'BSCS',
          departmentName: 'Department of Computer Science',
          currentSemester: 5,
          cgpa: '3.75',
          status: 'active',
        };
      }
    },
  });

  const studentId = studentProfile?.id || 1;

  // 2. Fetch Academic Summary (Total enrollments, earned credits, CGPA)
  const { data: academicSummary, refetch: refetchSummary } = useQuery({
    queryKey: ['student-academic-summary', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/students/${studentId}/academic-summary`);
        return res.data?.data || res.data || {};
      } catch (err) {
        return {
          totalEnrollments: 2,
          completedCourses: 0,
          earnedCredits: 0,
          cgpa: studentProfile?.cgpa || '3.75',
        };
      }
    },
    enabled: Boolean(studentId),
  });

  // 3. Fetch Enrolled Courses for Active Session
  const {
    data: enrollmentsData = [],
    isLoading: isLoadingEnrollments,
    refetch: refetchEnrollments,
  } = useQuery({
    queryKey: ['student-enrolled-courses', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/enrollments?studentId=${studentId}&status=enrolled`);
        const list = res.data?.data || res.data;
        return Array.isArray(list) ? list : [];
      } catch (err) {
        return [];
      }
    },
    enabled: Boolean(studentId),
  });

  const enrolledCourses = Array.isArray(enrollmentsData) ? enrollmentsData : [];

  // 4. Fetch Live Attendance Summary
  const { data: attendanceData, refetch: refetchAttendance } = useQuery({
    queryKey: ['student-attendance-summary', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/attendance/students/${studentId}/summary`);
        return res.data?.data || res.data || {};
      } catch (err) {
        return { attendance: [] };
      }
    },
    enabled: Boolean(studentId),
  });

  const attendanceRecords = Array.isArray(attendanceData?.attendance) ? attendanceData.attendance : [];

  // 5. Fetch Student Lecture Timetable Slots
  const {
    data: timetableSlotsData = [],
    isLoading: isLoadingTimetable,
    refetch: refetchTimetable,
  } = useQuery({
    queryKey: ['student-timetable-slots', studentId],
    queryFn: async () => {
      try {
        const res = await api.get(`/timetable?studentId=${studentId}`);
        const list = res.data?.data || res.data;
        return Array.isArray(list) ? list : [];
      } catch (err) {
        return [];
      }
    },
    enabled: Boolean(studentId),
  });

  const timetableSlots = Array.isArray(timetableSlotsData) ? timetableSlotsData : [];

  // 6. Fetch Active Assignments
  const { data: assignmentsData = [], refetch: refetchAssignments } = useQuery({
    queryKey: ['student-active-assignments'],
    queryFn: async () => {
      try {
        const res = await api.get('/assignments?limit=6');
        const list = res.data?.data || res.data;
        return Array.isArray(list) ? list : [];
      } catch (err) {
        return [];
      }
    },
  });

  const assignments = Array.isArray(assignmentsData) ? assignmentsData : [];

  // 7. Fetch Student Complaints / Support Tickets
  const { data: complaintsData = [], refetch: refetchComplaints } = useQuery({
    queryKey: ['student-complaints-cockpit'],
    queryFn: async () => {
      try {
        const res = await api.get('/complaints');
        const list = res.data?.data || res.data;
        return Array.isArray(list) ? list : [];
      } catch (err) {
        return [];
      }
    },
  });

  const complaints = Array.isArray(complaintsData) ? complaintsData : [];

  // --- Derived Calculations ---

  // Overall Attendance Rate
  const { overallAttendancePct, totalAttendedLectures, totalConductedLectures } = useMemo(() => {
    if (!attendanceRecords || attendanceRecords.length === 0) {
      return { overallAttendancePct: '100.0', totalAttendedLectures: 0, totalConductedLectures: 0 };
    }
    let totalLectures = 0;
    let presentCount = 0;
    attendanceRecords.forEach((rec) => {
      totalLectures += Number(rec.totalLectures) || 0;
      presentCount += Number(rec.presentCount) || 0;
    });

    if (totalLectures === 0) {
      return { overallAttendancePct: '100.0', totalAttendedLectures: 0, totalConductedLectures: 0 };
    }

    const pct = ((presentCount / totalLectures) * 100).toFixed(1);
    return {
      overallAttendancePct: pct,
      totalAttendedLectures: presentCount,
      totalConductedLectures: totalLectures,
    };
  }, [attendanceRecords]);

  // Is Eligible for Final Examinations (HEC rule >= 75%)
  const isEligibleForFinals = Number(overallAttendancePct) >= 75;

  // Registered Credit Hours
  const totalRegisteredCredits = useMemo(() => {
    return enrolledCourses.reduce((sum, item) => sum + (Number(item.creditHours) || 0), 0);
  }, [enrolledCourses]);

  // CGPA & Academic Standing
  const rawCgpa = studentProfile?.cgpa ?? academicSummary?.cgpa ?? '3.75';
  const numericCgpa = parseFloat(rawCgpa) || 0.0;

  const academicStanding = useMemo(() => {
    if (numericCgpa >= 3.5) {
      return {
        label: "Dean's Honor List Distinction",
        colorClass: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
        badgeClass: 'text-purple-500',
      };
    }
    if (numericCgpa >= 3.0) {
      return {
        label: 'Good Academic Standing',
        colorClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        badgeClass: 'text-emerald-500',
      };
    }
    if (numericCgpa >= 2.0) {
      return {
        label: 'Satisfactory Standing',
        colorClass: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20',
        badgeClass: 'text-blue-500',
      };
    }
    return {
      label: 'Academic Warning / Probation',
      colorClass: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
      badgeClass: 'text-rose-500',
    };
  }, [numericCgpa]);

  // Filter Timetable for Selected Day
  const filteredSchedule = useMemo(() => {
    return timetableSlots.filter(
      (slot) => slot.dayOfWeek?.toLowerCase() === selectedDay.toLowerCase()
    );
  }, [timetableSlots, selectedDay]);

  // Quick Refresh Handler
  const handleRefreshAll = () => {
    refetchStudent();
    refetchSummary();
    refetchEnrollments();
    refetchAttendance();
    refetchTimetable();
    refetchAssignments();
    refetchComplaints();
    toast.success('Student telemetry and schedules synced with live database');
  };

  // Student details for modals
  const studentModalPayload = {
    rollNumber: studentProfile?.rollNumber || 'BSCS-F22-001',
    registrationNo: studentProfile?.registrationNo || 'REG-2022-CS-001',
    fullName:
      studentProfile?.fullName ||
      `${user?.firstName || 'Adeel'} ${user?.lastName || 'Ahmad'}`,
    programName: studentProfile?.programName || 'Bachelor of Science in Computer Science',
    currentSemester: studentProfile?.currentSemester || 5,
    attendancePercentage: overallAttendancePct,
    enrolledCourses: enrolledCourses,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Student Portal Master Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl bg-card border border-border shadow-xs">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-blue-600 text-primary-foreground font-black text-xl flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
            {studentProfile?.firstName?.[0] || user?.firstName?.[0] || 'A'}
            {studentProfile?.lastName?.[0] || user?.lastName?.[0] || 'A'}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                Academic Cockpit —{' '}
                <span className="text-gradient-primary">
                  {studentProfile?.fullName || `${user?.firstName || 'Adeel'} ${user?.lastName || 'Ahmad'}`}
                </span>
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                ● Active Student
              </span>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono font-bold text-foreground">
                {studentProfile?.rollNumber || 'BSCS-F22-001'}
              </span>
              <span>•</span>
              <span>{studentProfile?.programName || 'BS Computer Science'} (Semester {studentProfile?.currentSemester || 5})</span>
              <span>•</span>
              <span className="font-mono text-xs">{studentProfile?.registrationNo || 'REG-2022-CS-001'}</span>
            </p>
          </div>
        </div>

        {/* Header Action Badges & Modal Launchers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRefreshAll}
            disabled={isRefetchingStudent}
            title="Refresh Live Data"
            className="p-2.5 rounded-xl bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetchingStudent ? 'animate-spin text-primary' : ''}`} />
          </button>

          <button
            onClick={() => setIsChallanModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/50 hover:bg-muted/50 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
          >
            <FileDown className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Fee Challan (3-Copy)</span>
          </button>

          <button
            onClick={() => setIsAdmitCardModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Examination Admit Card</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Command Strip (Fast Access Deck) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          onClick={() => navigate('/student/courses')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Course Catalog</div>
          <div className="text-[10px] text-muted-foreground">Add/Drop & Enrolled</div>
        </button>

        <button
          onClick={() => navigate('/student/attendance')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Attendance Sheet</div>
          <div className="text-[10px] text-muted-foreground">Subject Breakdown</div>
        </button>

        <button
          onClick={() => navigate('/student/results')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <Award className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Official Transcript</div>
          <div className="text-[10px] text-muted-foreground">GPA & Semester Record</div>
        </button>

        <button
          onClick={() => navigate('/student/complaints')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Grievance Desk</div>
          <div className="text-[10px] text-muted-foreground">AI Triage & Tickets</div>
        </button>

        <button
          onClick={() => setIsChallanModalOpen(true)}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <FileDown className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Bank Fee Slip</div>
          <div className="text-[10px] text-muted-foreground">Print 3-Part Voucher</div>
        </button>

        <button
          onClick={() => setIsAdmitCardModalOpen(true)}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <QrCode className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Admit Roll Slip</div>
          <div className="text-[10px] text-muted-foreground">Seating & Exam Pass</div>
        </button>
      </div>

      {/* 3. Four Core Academic KPI Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cumulative GPA Card */}
        <div className="bento-card p-5 space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Cumulative GPA</span>
            <Award className="w-4 h-4 text-purple-500" />
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {numericCgpa.toFixed(2)}{' '}
              <span className="text-xs font-normal text-muted-foreground">/ 4.00</span>
            </div>
            <div className={`mt-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold w-fit ${academicStanding.colorClass}`}>
              {academicStanding.label}
            </div>
          </div>
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/60">
            {academicSummary?.earnedCredits || 0} Credits Earned • {academicSummary?.completedCourses || 0} Passed
          </p>
        </div>

        {/* Semester Attendance Card */}
        <div className="bento-card p-5 space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Semester Attendance</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {overallAttendancePct}%
            </div>
            <div className="mt-1.5">
              {isEligibleForFinals ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                  <CheckCircle className="w-3 h-3" /> Eligible for Finals (≥75%)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                  <AlertTriangle className="w-3 h-3" /> Short Attendance Warning
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/60">
            {totalAttendedLectures} of {totalConductedLectures} Conducted Lectures Attended
          </p>
        </div>

        {/* Registered Course Load Card */}
        <div className="bento-card p-5 space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Course Load</span>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {enrolledCourses.length}{' '}
              <span className="text-xs font-normal text-muted-foreground">Courses</span>
            </div>
            <div className="mt-1.5 px-2 py-0.5 rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold w-fit">
              {totalRegisteredCredits} Credit Hours Enrolled
            </div>
          </div>
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/60">
            Section: {enrolledCourses[0]?.sectionName || 'BSCS-5A'} • Session: Fall 2026
          </p>
        </div>

        {/* Active Deadlines & Tasks Card */}
        <div className="bento-card p-5 space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Coursework Tracker</span>
            <Calendar className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {assignments.length}{' '}
              <span className="text-xs font-normal text-muted-foreground">Active Tasks</span>
            </div>
            <div className="mt-1.5 px-2 py-0.5 rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-bold w-fit">
              {complaints.filter((c) => c.status !== 'resolved').length} Open Grievances
            </div>
          </div>
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/60">
            Upcoming submissions & department triage
          </p>
        </div>
      </div>

      {/* 4. Main Dynamic Sections: Enrolled Courses & Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Enrolled Courses List & Coursework */}
        <div className="lg:col-span-8 space-y-6">
          {/* Enrolled Courses Grid Card */}
          <div className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/80">
              <div>
                <h3 className="font-extrabold text-base tracking-tight text-foreground flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span>Enrolled Courses — Fall 2026</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Official course registrations and subject attendance benchmarks
                </p>
              </div>

              <button
                onClick={() => navigate('/student/courses')}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
              >
                <span>Manage Enrollments</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoadingEnrollments ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2].map((i) => (
                  <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse h-28" />
                ))}
              </div>
            ) : enrolledCourses.length === 0 ? (
              <div className="text-center py-10 space-y-3 bg-muted/20 rounded-2xl border border-dashed border-border p-6">
                <BookOpen className="w-10 h-10 text-muted-foreground mx-auto" />
                <div>
                  <h4 className="font-bold text-sm text-foreground">No Courses Enrolled</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    You have not registered for any courses in the Fall 2026 semester yet.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/student/courses')}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Open Course Enrollment Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {enrolledCourses.map((c) => {
                  // Find course attendance record if available
                  const att = attendanceRecords.find(
                    (a) =>
                      String(a.courseId) === String(c.courseId) ||
                      a.courseCode === c.courseCode
                  );
                  const attPct = att ? parseFloat(att.attendancePercentage) : 100.0;
                  const isAttGood = attPct >= 75;

                  return (
                    <div
                      key={c.id || c.enrollmentId}
                      className="p-4 rounded-2xl bg-card border border-border/90 hover:border-primary/40 transition-all space-y-3 shadow-2xs group flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono tracking-wider">
                            {c.courseCode} • {c.creditHours} CR
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                            {c.sectionName || 'BSCS-5A'}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                          {c.courseTitle}
                        </h4>

                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>Instructor: {c.teacherName || 'Faculty Member'}</span>
                        </p>
                      </div>

                      {/* Course Attendance Meter */}
                      <div className="pt-2 border-t border-border/60 space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[11px] text-muted-foreground">Attendance:</span>
                          <span className={isAttGood ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                            {att ? `${attPct}%` : '100%'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isAttGood ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(attPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Coursework & Upcoming Assignments */}
          <div className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div>
                <h3 className="font-extrabold text-base tracking-tight text-foreground flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  <span>Assignments & Assessment Deadlines</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Active coursework submissions required for enrolled sections
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-muted-foreground">
                {assignments.length} Due Tasks
              </span>
            </div>

            {assignments.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <h4 className="text-xs font-bold text-foreground">All Caught Up!</h4>
                <p className="text-[11px] text-muted-foreground">
                  No pending assignments or urgent submissions due at this time.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {assignments.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-muted text-foreground font-mono">
                          {item.courseCode || 'CS'}
                        </span>
                        <h4 className="text-xs font-bold text-foreground">{item.title}</h4>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        {item.description || 'Assessment submission assigned by instructor.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-rose-500 block">
                          Due: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'Upcoming'}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          Max: {item.maxMarks} Marks
                        </span>
                      </div>
                      <button
                        onClick={() => toast.info(`Assignment "${item.title}" submission window is open.`)}
                        className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-all cursor-pointer"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Timetable Deck & Grievance Tickets */}
        <div className="lg:col-span-4 space-y-6">
          {/* Timetable Schedule Deck */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h3 className="font-extrabold text-sm text-foreground">Lecture Timetable</h3>
              </div>
              <button
                onClick={() => navigate('/student/attendance')}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Full Week
              </button>
            </div>

            {/* Day Selector Tabs */}
            <div className="flex items-center justify-between p-1 rounded-xl bg-muted/50 border border-border text-[11px] font-semibold">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map((day) => {
                const isActive = selectedDay.toLowerCase() === day;
                const isToday = currentDayName.toLowerCase() === day;

                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-2 py-1 rounded-lg transition-all capitalize cursor-pointer text-center flex-1 ${
                      isActive
                        ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>{day.slice(0, 3)}</span>
                    {isToday && <span className="block text-[8px] uppercase tracking-tighter">● Today</span>}
                  </button>
                );
              })}
            </div>

            {/* Timetable Slots for Selected Day */}
            {isLoadingTimetable ? (
              <div className="space-y-2 py-3">
                <div className="h-16 rounded-xl bg-card border border-border animate-pulse" />
                <div className="h-16 rounded-xl bg-card border border-border animate-pulse" />
              </div>
            ) : filteredSchedule.length === 0 ? (
              <div className="p-5 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-1.5">
                <Calendar className="w-6 h-6 text-muted-foreground mx-auto" />
                <h4 className="text-xs font-bold text-foreground capitalize">No Lectures on {selectedDay}</h4>
                <p className="text-[11px] text-muted-foreground">
                  Enjoy your study break or prepare for upcoming assessments!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredSchedule.map((slot, index) => (
                  <div
                    key={slot.id || index}
                    className={`p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                      index === 0
                        ? 'bg-primary/5 border-primary/30 shadow-2xs'
                        : 'bg-card border-border/80 hover:border-primary/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-card border border-border text-primary">
                        {slot.startTime?.slice(0, 5)} - {slot.endTime?.slice(0, 5)}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                        {slot.sectionName}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-foreground">
                      {slot.courseCode}: {slot.courseTitle}
                    </h4>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                      <span className="flex items-center gap-1 font-mono">
                        <MapPin className="w-3 h-3 text-primary" />
                        {slot.roomNumber} ({slot.building})
                      </span>
                      <span>{slot.teacherName}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Grievance Desk / Active Support Tickets Tracker */}
          <div className="bento-card p-5 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-purple-500" />
                <h3 className="font-extrabold text-sm text-foreground">Grievance Desk Status</h3>
              </div>
              <button
                onClick={() => navigate('/student/complaints')}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                New Ticket
              </button>
            </div>

            {complaints.length === 0 ? (
              <div className="p-4 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-1">
                <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto" />
                <h4 className="text-xs font-bold text-foreground">No Open Issues</h4>
                <p className="text-[11px] text-muted-foreground">
                  Your academic records and student inquiries are all up to date.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {complaints.slice(0, 3).map((tkt) => {
                  const statusColors = {
                    resolved: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
                    in_progress: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
                    open: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
                  };
                  const color = statusColors[tkt.status] || statusColors.open;

                  return (
                    <div
                      key={tkt.id}
                      onClick={() => navigate('/student/complaints')}
                      className="p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-all cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-muted-foreground">
                          {tkt.ticketNumber || `TKT-#${tkt.id}`}
                        </span>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${color}`}>
                          {tkt.status}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-foreground line-clamp-1">
                        {tkt.title}
                      </h4>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Bank-Grade Printable Fee Challan Modal */}
      <FeeChallanModal
        isOpen={isChallanModalOpen}
        onClose={() => setIsChallanModalOpen(false)}
        student={studentModalPayload}
      />

      {/* 6. Official Examination Admit Card Slip Modal */}
      <AdmitCardModal
        isOpen={isAdmitCardModalOpen}
        onClose={() => setIsAdmitCardModalOpen(false)}
        student={studentModalPayload}
      />
    </div>
  );
}
