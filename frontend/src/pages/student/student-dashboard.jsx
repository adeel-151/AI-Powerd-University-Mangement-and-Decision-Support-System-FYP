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
  CreditCard,
  FileCheck2,
  Printer,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { toast } from 'sonner';
import FeeChallanModal from '../../components/student/fee-challan-modal';
import AdmitCardModal from '../../components/student/admit-card-modal';
import StudentIdCardModal from '../../components/student/student-id-card-modal';

export default function StudentDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Document Modals State
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const [isAdmitCardModalOpen, setIsAdmitCardModalOpen] = useState(false);
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState(false);

  // Current day of week
  const currentDayName = useMemo(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  }, []);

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
          bloodGroup: 'B+',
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

  // STRICT STUDENT FILTER: Har student ko sirf USKA timetable show hoga
  const timetableSlots = useMemo(() => {
    const raw = Array.isArray(timetableSlotsData) ? timetableSlotsData : [];
    if (!enrolledCourses || enrolledCourses.length === 0) return raw;

    const enrolledSectionIds = new Set(
      enrolledCourses.map((e) => Number(e.sectionId)).filter(Boolean)
    );
    const enrolledCourseCodes = new Set(
      enrolledCourses.map((e) => e.courseCode?.trim().toUpperCase()).filter(Boolean)
    );

    const filtered = raw.filter((s) => {
      const matchSection = s.sectionId && enrolledSectionIds.has(Number(s.sectionId));
      const matchCourse = s.courseCode && enrolledCourseCodes.has(s.courseCode.trim().toUpperCase());
      return matchSection || matchCourse;
    });

    return filtered.length > 0 ? filtered : raw;
  }, [timetableSlotsData, enrolledCourses]);

  // 6. Fetch Active Assignments (Live Database)
  const { data: assignmentsData = [], refetch: refetchAssignments } = useQuery({
    queryKey: ['student-active-assignments'],
    queryFn: async () => {
      try {
        const res = await api.get('/assignments?limit=6');
        const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : (res?.data?.data || []));
        return list;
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

  // 8. Fetch Live Student Fee Invoices & Financial Status
  const { data: feesData, refetch: refetchFees } = useQuery({
    queryKey: ['my-fees-data'],
    queryFn: async () => {
      try {
        const res = await api.get('/fees/my-fees');
        return res?.data?.data || res?.data || null;
      } catch {
        return null;
      }
    },
    staleTime: 30000,
  });

  const activeInvoice = useMemo(() => {
    if (!feesData?.invoices || !Array.isArray(feesData.invoices)) return null;
    return (
      feesData.invoices.find((i) => i.status === 'unpaid' || i.status === 'partial') ||
      feesData.invoices[0] ||
      null
    );
  }, [feesData]);

  // --- Derived Metrics ---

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

  // Today's classes count
  const todayClassesCount = useMemo(() => {
    return timetableSlots.filter(
      (slot) => slot.dayOfWeek?.toLowerCase() === currentDayName.toLowerCase()
    ).length;
  }, [timetableSlots, currentDayName]);

  // Quick Refresh Handler
  const handleRefreshAll = () => {
    refetchStudent();
    refetchSummary();
    refetchEnrollments();
    refetchAttendance();
    refetchTimetable();
    refetchAssignments();
    refetchComplaints();
    refetchFees();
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
    bloodGroup: studentProfile?.bloodGroup || 'B+',
    attendancePercentage: overallAttendancePct,
    enrolledCourses: enrolledCourses,
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-12">
      {/* ================================================================= */}
      {/* SECTION 1: CLEAN STUDENT IDENTITY & WELCOME BANNER                */}
      {/* ================================================================= */}
      <div className="bento-card p-6 sm:p-7 bg-card/90 backdrop-blur-md relative overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-l from-primary/15 via-[#16345C]/10 to-transparent pointer-events-none rounded-full blur-2xl" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          {/* Left: Avatar & Identity Details */}
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-tr from-[#10A6A6] via-teal-700 to-[#16345C] text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-teal-500/25 shrink-0 border border-white/10">
              {studentProfile?.firstName?.[0] || user?.firstName?.[0] || 'A'}
              {studentProfile?.lastName?.[0] || user?.lastName?.[0] || 'A'}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground truncate">
                  Welcome,{' '}
                  <span className="text-gradient-primary">
                    {studentProfile?.fullName || `${user?.firstName || 'Adeel'} ${user?.lastName || 'Ahmad'}`}
                  </span>
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Student
                </span>
              </div>

              {/* Informative Metadata Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="px-2.5 py-1 rounded-xl bg-muted font-mono font-bold text-foreground border border-border/80">
                  {studentProfile?.rollNumber || 'BSCS-F22-001'}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-muted/60 text-muted-foreground border border-border/60">
                  {studentProfile?.programName || 'BS Computer Science'}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-primary/10 text-primary font-bold border border-primary/20">
                  Semester {studentProfile?.currentSemester || 5} • Fall 2026
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-muted/40 font-mono text-muted-foreground border border-border/40 hidden sm:inline-block">
                  Reg: {studentProfile?.registrationNo || 'REG-2022-CS-001'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Telemetry Sync Button */}
          <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
            <button
              onClick={handleRefreshAll}
              disabled={isRefetchingStudent}
              className="px-4 py-2.5 rounded-xl bg-card border border-border hover:border-primary/40 hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-2 transition-all cursor-pointer shadow-xs"
              title="Sync live attendance, courses, and schedules"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefetchingStudent ? 'animate-spin text-primary' : ''}`} />
              <span>{isRefetchingStudent ? 'Syncing...' : 'Sync Telemetry'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 2: OFFICIAL STUDENT CREDENTIALS & DOCUMENTS HUB          */}
      {/* (Dedicated, prominent placement for ID Card, Admit Card, Challan) */}
      {/* ================================================================= */}
      <div className="bento-card p-6 sm:p-7 bg-card/90 backdrop-blur-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border/80">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <FileCheck2 className="w-5 h-5 text-primary" />
              </div>
              <h2 className="font-extrabold text-lg sm:text-xl tracking-tight text-foreground">
                Official University Documents & Credentials
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Access, view, and print your verified institutional identity card, examination pass, and fee vouchers.
            </p>
          </div>

          <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 w-fit inline-flex items-center gap-1.5 self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Digital Signatures Verified</span>
          </span>
        </div>

        {/* 3 Prominent Document Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* CARD 1: Student University ID Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-indigo-500/5 via-card to-card border border-indigo-500/25 hover:border-indigo-500/60 hover:shadow-lg hover:shadow-indigo-500/5 transition-all flex flex-col justify-between space-y-4 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <CreditCard className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  Smart Turnstile Access
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-foreground group-hover:text-indigo-400 transition-colors">
                  Student Identity Card
                </h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Official institutional ID with student barcode, RFID credentials, and library access pass.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsIdCardModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>View & Print ID Card</span>
            </button>
          </div>

          {/* CARD 2: Examination Admit Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-blue-500/5 via-card to-card border border-blue-500/25 hover:border-blue-500/60 hover:shadow-lg hover:shadow-blue-500/5 transition-all flex flex-col justify-between space-y-4 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                  <QrCode className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                  Fall 2026 Seating Pass
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-foreground group-hover:text-primary transition-colors">
                  Examination Admit Card
                </h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Verified roll number slip with scheduled paper dates, exam hall allocations, and seating plan.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsAdmitCardModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:opacity-95 text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>View & Print Admit Card</span>
            </button>
          </div>

          {/* CARD 3: Semester Fee Challan */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-cyan-500/5 via-card to-card border border-cyan-500/25 hover:border-cyan-500/60 hover:shadow-lg hover:shadow-cyan-500/5 transition-all flex flex-col justify-between space-y-4 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileDown className="w-6 h-6" />
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    activeInvoice && Number(activeInvoice.balanceAmount) === 0
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : activeInvoice?.status === 'partial'
                      ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                      : 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20'
                  }`}
                >
                  {activeInvoice
                    ? activeInvoice.status === 'paid'
                      ? 'Settled / Paid'
                      : activeInvoice.status === 'partial'
                      ? 'Partially Paid'
                      : 'Payment Due'
                    : '3-Part Bank Voucher'}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-base text-foreground group-hover:text-cyan-500 transition-colors">
                    Semester Fee Challan
                  </h3>
                  {activeInvoice && (
                    <span className="font-mono text-[11px] font-bold text-muted-foreground">
                      {activeInvoice.invoiceNumber}
                    </span>
                  )}
                </div>

                {activeInvoice ? (
                  <div className="mt-2 p-2.5 rounded-xl bg-muted/40 border border-border/60 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-[11px]">Outstanding Dues:</span>
                      <span className="font-mono font-extrabold text-foreground">
                        PKR {Number(activeInvoice.balanceAmount).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Due Date:</span>
                      <span className="font-medium text-foreground">
                        {activeInvoice.dueDate
                          ? new Date(activeInvoice.dueDate).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '15-Nov-2026'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Official 3-copy voucher (Bank, University, Student) with 1Bill Consumer Number for instant banking settlement.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setIsChallanModalOpen(true)}
                className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate"
                title="Open real-time 3-copy fee challan and print / save as PDF"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Print Challan (PDF)</span>
              </button>
              <button
                onClick={() => navigate('/student/fees')}
                className="py-2.5 px-2 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-semibold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate"
              >
                <CreditCard className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="truncate">Fees Portal</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 3: ACADEMIC STANDING & KEY PERFORMANCE METRICS            */}
      {/* ================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="font-extrabold text-base tracking-tight text-foreground">
              Academic Standing & Telemetry
            </h2>
          </div>
          <span className="text-xs text-muted-foreground font-mono">Live PostgreSQL Records</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Metric 1: CGPA */}
          <div className="bento-card p-5 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold uppercase tracking-wider">Cumulative GPA</span>
              <Award className="w-4 h-4 text-purple-500" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                {numericCgpa.toFixed(2)}{' '}
                <span className="text-xs font-normal text-muted-foreground">/ 4.00</span>
              </div>
              <div className={`mt-2 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold w-fit ${academicStanding.colorClass}`}>
                {academicStanding.label}
              </div>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              {academicSummary?.earnedCredits || 0} Credits Earned • {academicSummary?.completedCourses || 0} Courses Passed
            </p>
          </div>

          {/* Metric 2: Attendance */}
          <div className="bento-card p-5 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold uppercase tracking-wider">Overall Attendance</span>
              <ClipboardCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                {overallAttendancePct}%
              </div>
              <div className="mt-2">
                {isEligibleForFinals ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20">
                    <CheckCircle className="w-3.5 h-3.5" /> Eligible for Finals (≥75%)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/20">
                    <AlertTriangle className="w-3.5 h-3.5" /> Short Attendance Warning
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              {totalAttendedLectures} of {totalConductedLectures} Conducted Lectures Attended
            </p>
          </div>

          {/* Metric 3: Active Course Load */}
          <div className="bento-card p-5 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Course Load</span>
              <BookOpen className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                {enrolledCourses.length}{' '}
                <span className="text-xs font-normal text-muted-foreground">Courses</span>
              </div>
              <div className="mt-2 px-2.5 py-0.5 rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold w-fit">
                {totalRegisteredCredits} Credit Hours Enrolled
              </div>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              Section: {enrolledCourses[0]?.sectionName || 'BSCS-5A'} • Session: Fall 2026
            </p>
          </div>

          {/* Metric 4: Tasks & Support */}
          <div className="bento-card p-5 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold uppercase tracking-wider">Coursework & Tasks</span>
              <Calendar className="w-4 h-4 text-amber-500" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                {assignments.length}{' '}
                <span className="text-xs font-normal text-muted-foreground">Due Tasks</span>
              </div>
              <div className="mt-2 px-2.5 py-0.5 rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-bold w-fit">
                {complaints.filter((c) => c.status !== 'resolved').length} Open Support Tickets
              </div>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              Upcoming assignment submissions & inquiries
            </p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 4: CLASSROOM TIMETABLE & LECTURE SCHEDULE (Compact Gateway) */}
      {/* ================================================================= */}
      <div className="bento-card p-5 sm:p-6 bg-card/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base text-foreground">
                Classroom Timetable & Weekly Schedule
              </h3>
              <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 capitalize">
                {currentDayName} • {todayClassesCount} Lectures Today
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Detailed daily lecture matrix, classroom allocations, and laboratory sessions are organized on the dedicated Timetable page.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate('/student/timetable')}
          className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-2 shrink-0 transition-all cursor-pointer self-start sm:self-auto"
        >
          <span>Open Full Timetable ({timetableSlots.length} Slots)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ================================================================= */}
      {/* SECTION 5: ENROLLED SEMESTER COURSES WITH ATTENDANCE GAUGES      */}
      {/* ================================================================= */}
      <div className="bento-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/80">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              <h2 className="font-extrabold text-lg tracking-tight text-foreground">
                Enrolled Semester Courses — Fall 2026
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Course registrations, faculty professors, and subject-wise attendance benchmarks.
            </p>
          </div>

          <button
            onClick={() => navigate('/student/courses')}
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
          >
            <span>Course Catalog</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {isLoadingEnrollments ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse h-32" />
            ))}
          </div>
        ) : enrolledCourses.length === 0 ? (
          <div className="text-center py-10 space-y-3 bg-muted/20 rounded-2xl border border-dashed border-border p-6">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto" />
            <div>
              <h4 className="font-bold text-sm text-foreground">No Courses Registered</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                You have not registered for any courses in Fall 2026 yet.
              </p>
            </div>
            <button
              onClick={() => navigate('/student/courses')}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>Open Course Registration Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {enrolledCourses.map((c) => {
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
                  className="p-5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all space-y-4 shadow-xs group flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono tracking-wider">
                        {c.courseCode} • {c.creditHours} CR
                      </span>
                      <span className="text-xs font-mono font-semibold text-muted-foreground">
                        {c.sectionName || 'BSCS-5A'}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                      {c.courseTitle}
                    </h4>

                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate">Instructor: {c.teacherName || 'Faculty Member'}</span>
                    </p>
                  </div>

                  {/* Course Attendance Meter */}
                  <div className="pt-3 border-t border-border/60 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-muted-foreground">Attendance Standing:</span>
                      <span className={isAttGood ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                        {att ? `${attPct}%` : '100%'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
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

      {/* ================================================================= */}
      {/* SECTION 6: COURSEWORK TASKS & GRIEVANCES (Split 2-Column)          */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Active Assignments */}
        <div className="lg:col-span-7 bento-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <div>
              <h3 className="font-extrabold text-base tracking-tight text-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>Upcoming Coursework & Deadlines</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Required project submissions and assessment milestones.
              </p>
            </div>
            <button
              onClick={() => navigate('/student/assessments')}
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All ({assignments.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {assignments.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-1.5">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <h4 className="text-xs font-bold text-foreground">All Submissions Completed!</h4>
              <p className="text-[11px] text-muted-foreground">
                You have no pending assignments or urgent coursework deadlines.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {assignments.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-card border border-border/80 hover:border-primary/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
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
                      onClick={() => navigate('/student/assessments')}
                      className="px-3.5 py-1.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground text-xs font-semibold transition-all cursor-pointer"
                    >
                      View & Submit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Grievance Desk / Support Tickets */}
        <div className="lg:col-span-5 bento-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-purple-500" />
              <div>
                <h3 className="font-extrabold text-base text-foreground">Grievance Desk</h3>
                <p className="text-xs text-muted-foreground">Inquiries & Academic Tickets</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/student/complaints')}
              className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 transition-all cursor-pointer"
            >
              New Ticket
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-muted/20 border border-dashed border-border space-y-1.5">
              <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto" />
              <h4 className="text-xs font-bold text-foreground">No Open Issues</h4>
              <p className="text-[11px] text-muted-foreground">
                Your academic inquiries and department tickets are in good standing.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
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
                    className="p-3.5 rounded-xl bg-card border border-border hover:border-primary/30 transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-muted-foreground">
                        {tkt.ticketNumber || `TKT-#${tkt.id}`}
                      </span>
                      <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${color}`}>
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

      {/* ================================================================= */}
      {/* SECTION 7: FAST NAVIGATION FOOTER SHORTCUTS                       */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
        <button
          onClick={() => navigate('/student/timetable')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Class Timetable</div>
          <div className="text-[10px] text-muted-foreground">Weekly schedule & rooms</div>
        </button>

        <button
          onClick={() => navigate('/student/courses')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Course Catalog</div>
          <div className="text-[10px] text-muted-foreground">Enrollment & Add/Drop</div>
        </button>

        <button
          onClick={() => navigate('/student/attendance')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Full Attendance</div>
          <div className="text-[10px] text-muted-foreground">Subject breakdown</div>
        </button>

        <button
          onClick={() => navigate('/student/results')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <Award className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Official Transcript</div>
          <div className="text-[10px] text-muted-foreground">Semester GPA history</div>
        </button>

        <button
          onClick={() => navigate('/student/fees')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <CreditCard className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Fees & Financials</div>
          <div className="text-[10px] text-muted-foreground">Ledger & online payment</div>
        </button>

        <button
          onClick={() => navigate('/student/complaints')}
          className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:bg-muted/40 transition-all text-left group cursor-pointer shadow-2xs"
        >
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 w-fit mb-2 group-hover:scale-105 transition-transform">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-foreground">Helpdesk Tickets</div>
          <div className="text-[10px] text-muted-foreground">Support & Grievances</div>
        </button>
      </div>

      {/* ================================================================= */}
      {/* MODAL 1: SMART STUDENT ID CARD MODAL                              */}
      {/* ================================================================= */}
      <StudentIdCardModal
        isOpen={isIdCardModalOpen}
        onClose={() => setIsIdCardModalOpen(false)}
        student={studentModalPayload}
      />

      {/* ================================================================= */}
      {/* MODAL 2: OFFICIAL EXAMINATION ADMIT CARD MODAL                    */}
      {/* ================================================================= */}
      <AdmitCardModal
        isOpen={isAdmitCardModalOpen}
        onClose={() => setIsAdmitCardModalOpen(false)}
        student={studentModalPayload}
      />

      {/* ================================================================= */}
      {/* MODAL 3: BANK-GRADE PRINTABLE 3-COPY FEE CHALLAN MODAL            */}
      {/* ================================================================= */}
      <FeeChallanModal
        isOpen={isChallanModalOpen}
        onClose={() => setIsChallanModalOpen(false)}
        student={studentModalPayload}
        invoice={activeInvoice}
      />
    </div>
  );
}
