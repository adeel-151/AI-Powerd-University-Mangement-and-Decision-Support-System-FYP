import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { printElementById } from '../../lib/print-document';
import { toast } from 'sonner';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Calendar,
  BookOpen,
  Users,
  Search,
  Filter,
  Save,
  Check,
  X,
  History,
  Sparkles,
  Loader2,
  Printer,
  FileSpreadsheet,
  Building2,
  ChevronRight,
  GraduationCap,
  Download,
  RefreshCw,
  FileText,
  FileCheck,
  ShieldAlert,
  ArrowLeft,
  ChevronDown,
  Layers,
  Award,
} from 'lucide-react';

// Timetable Slot definitions
const TIMETABLE_SLOTS = [
  { slot: 1, label: 'Slot 1 (08:30 - 10:00 AM)', time: '08:30 - 10:00 AM' },
  { slot: 2, label: 'Slot 2 (10:00 - 11:30 AM)', time: '10:00 - 11:30 AM' },
  { slot: 3, label: 'Slot 3 (11:30 - 01:00 PM)', time: '11:30 - 01:00 PM' },
  { slot: 4, label: 'Slot 4 (01:00 - 02:30 PM)', time: '01:00 - 02:30 PM' },
  { slot: 5, label: 'Slot 5 (02:30 - 04:00 PM)', time: '02:30 - 04:00 PM' },
  { slot: 6, label: 'Slot 6 (04:00 - 05:30 PM)', time: '04:00 - 05:30 PM' },
];

// Universal CSV Exporter
function exportToCSV(filename, rows) {
  const processRow = (row) =>
    row
      .map((val) => {
        let str = val === null || val === undefined ? '' : String(val);
        str = str.replace(/"/g, '""');
        if (str.search(/("|,|\n)/g) >= 0) str = `"${str}"`;
        return str;
      })
      .join(',');
  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map(processRow).join('\r\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function TeacherAttendancePage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState('sheet'); // 'sheet' | 'history'

  // Cascading Selection State
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSectionName, setSelectedSectionName] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Session Parameters
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [slotNumber, setSlotNumber] = useState(1);
  const [topicCovered, setTopicCovered] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  // Attendance Roll Call Grid: { [studentId]: { status: 'present'|'absent'|'late'|'excused', remarks: '' } }
  const [attendanceState, setAttendanceState] = useState({});

  // Modals & Report States
  const [isClassRegisterOpen, setIsClassRegisterOpen] = useState(false);
  const [isSectionReportOpen, setIsSectionReportOpen] = useState(false);
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [viewHistorySessionId, setViewHistorySessionId] = useState(null);

  // 1. Fetch Teacher Profile
  const { data: teacherProfile } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data?.data || res.data || res || {};
      } catch (err) {
        return { id: 61, departmentName: 'Computer Science', employeeId: 'EMP-FAC-101' };
      }
    },
  });

  const teacherId = teacherProfile?.id || 61;

  // 2. Fetch Teacher's Assigned Sections
  const { data: sectionsData, isLoading: isLoadingSections } = useQuery({
    queryKey: ['teacher-sections', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const sections = Array.isArray(sectionsData) ? sectionsData : [];

  // ==========================================
  // Cascading Dropdowns Logic
  // ==========================================

  // Step 1: Distinct Departments
  const departments = useMemo(() => {
    const map = new Map();
    sections.forEach((sec) => {
      const id = String(sec.departmentId || sec.departmentName);
      if (id && !map.has(id)) {
        map.set(id, {
          id,
          name: sec.departmentName || 'General Department',
          code: sec.departmentCode || 'DEPT',
        });
      }
    });
    return Array.from(map.values());
  }, [sections]);

  // Auto-init Department
  useEffect(() => {
    if (departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  // Step 2: Distinct Semesters for selected department
  const availableSemesters = useMemo(() => {
    if (!selectedDeptId) return [];
    const set = new Set();
    sections
      .filter((s) => String(s.departmentId || s.departmentName) === String(selectedDeptId))
      .forEach((s) => {
        if (s.semester) set.add(Number(s.semester));
      });
    return Array.from(set).sort((a, b) => a - b);
  }, [sections, selectedDeptId]);

  // Auto-init Semester
  useEffect(() => {
    if (availableSemesters.length > 0) {
      if (!selectedSemester || !availableSemesters.includes(Number(selectedSemester))) {
        setSelectedSemester(String(availableSemesters[0]));
      }
    } else {
      setSelectedSemester('');
    }
  }, [availableSemesters, selectedSemester]);

  // Step 3: Distinct Sections for selected department & semester
  const availableSectionNames = useMemo(() => {
    if (!selectedDeptId || !selectedSemester) return [];
    const set = new Set();
    sections
      .filter(
        (s) =>
          String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
          Number(s.semester) === Number(selectedSemester)
      )
      .forEach((s) => {
        if (s.sectionName) set.add(s.sectionName);
      });
    return Array.from(set).sort();
  }, [sections, selectedDeptId, selectedSemester]);

  // Auto-init Section Name
  useEffect(() => {
    if (availableSectionNames.length > 0) {
      if (!selectedSectionName || !availableSectionNames.includes(selectedSectionName)) {
        setSelectedSectionName(availableSectionNames[0]);
      }
    } else {
      setSelectedSectionName('');
    }
  }, [availableSectionNames, selectedSectionName]);

  // Step 4: Distinct Courses for selected department, semester, & section name
  const availableCourses = useMemo(() => {
    if (!selectedDeptId || !selectedSemester || !selectedSectionName) return [];
    return sections.filter(
      (s) =>
        String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
        Number(s.semester) === Number(selectedSemester) &&
        s.sectionName === selectedSectionName
    );
  }, [sections, selectedDeptId, selectedSemester, selectedSectionName]);

  // Auto-init Course & resolve selectedSectionId
  useEffect(() => {
    if (availableCourses.length > 0) {
      const match = availableCourses.find((c) => String(c.courseId) === String(selectedCourseId)) || availableCourses[0];
      setSelectedCourseId(String(match.courseId));
      setSelectedSectionId(String(match.id || match.sectionId));
    } else {
      setSelectedCourseId('');
      setSelectedSectionId('');
    }
  }, [availableCourses, selectedCourseId]);

  // Direct Quick Switcher Handler (synchronizes all 4 cascading selectors at once)
  const handleQuickSectionSelect = (secId) => {
    const target = sections.find((s) => String(s.id || s.sectionId) === String(secId));
    if (target) {
      setSelectedDeptId(String(target.departmentId || target.departmentName));
      setSelectedSemester(String(target.semester || 1));
      setSelectedSectionName(target.sectionName);
      setSelectedCourseId(String(target.courseId));
      setSelectedSectionId(String(target.id || target.sectionId));
    }
  };

  // Currently Active Resolved Section
  const selectedSection = useMemo(() => {
    return sections.find((s) => String(s.id || s.sectionId) === String(selectedSectionId)) || sections[0] || null;
  }, [sections, selectedSectionId]);

  // 3. Fetch Enrolled Students for Selected Section
  const { data: enrollmentsData = [], isLoading: isLoadingStudents } = useQuery({
    queryKey: ['section-enrollments', selectedSectionId],
    queryFn: async () => {
      if (!selectedSectionId) return [];
      const res = await api.get(`/enrollments?sectionId=${selectedSectionId}&status=enrolled`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(selectedSectionId),
  });

  // 4. Fetch Past Attendance Sessions for Selected Section
  const { data: pastSessionsData = [], isLoading: isLoadingPastSessions } = useQuery({
    queryKey: ['attendance-sessions', selectedSectionId],
    queryFn: async () => {
      if (!selectedSectionId) return [];
      const res = await api.get(`/attendance/sessions?sectionId=${selectedSectionId}`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(selectedSectionId),
  });

  const enrollments = Array.isArray(enrollmentsData) ? enrollmentsData : [];
  const pastSessions = Array.isArray(pastSessionsData) ? pastSessionsData : [];

  // Check if session already exists for this Section + Date + Slot
  const existingSlotSession = useMemo(() => {
    return pastSessions.find(
      (ses) =>
        String(ses.sessionDate || ses.session_date).split('T')[0] === sessionDate &&
        Number(ses.slotNumber || ses.slot_number) === Number(slotNumber)
    );
  }, [pastSessions, sessionDate, slotNumber]);

  // Prepopulate attendance state with 'present' by default whenever students load
  useEffect(() => {
    if (enrollments.length > 0) {
      setAttendanceState((prev) => {
        const next = { ...prev };
        enrollments.forEach((e) => {
          const sid = e.studentId || e.id;
          if (!next[sid]) {
            next[sid] = {
              status: 'present',
              remarks: '',
            };
          }
        });
        return next;
      });
    }
  }, [enrollments]);

  // If existing session is detected and teacher clicks "Load Existing Session", or on initial slot detection:
  const loadExistingSessionRecords = async (sessionId) => {
    try {
      const res = await api.get(`/attendance/sessions/${sessionId}`);
      const sessionDetail = res.data?.data || res.data;
      if (sessionDetail) {
        if (sessionDetail.topicCovered) setTopicCovered(sessionDetail.topicCovered);
        if (Array.isArray(sessionDetail.records)) {
          const loaded = {};
          sessionDetail.records.forEach((r) => {
            loaded[r.studentId] = {
              status: r.status,
              remarks: r.remarks || '',
            };
          });
          setAttendanceState(loaded);
          toast.success(`Loaded recorded roll call for Slot ${sessionDetail.slotNumber} (${sessionDetail.status.toUpperCase()})`);
        }
      }
    } catch (err) {
      toast.error('Failed to load existing attendance session records');
    }
  };

  // Mass Status Handlers
  const handleMarkAll = (status) => {
    const updated = {};
    enrollments.forEach((e) => {
      const sid = e.studentId || e.id;
      updated[sid] = {
        ...attendanceState[sid],
        status,
      };
    });
    setAttendanceState(updated);
    toast.info(`Marked all ${enrollments.length} students as ${status.toUpperCase()}`);
  };

  const handleStatusChange = (studentId, status) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const handleRemarksChange = (studentId, remarks) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
  };

  // ==========================================
  // Attendance Submission Mutation
  // ==========================================
  const submitAttendanceMutation = useMutation({
    mutationFn: async ({ targetStatus, amendmentReason: reason }) => {
      if (!selectedSectionId) {
        throw new Error('Please select an assigned course section.');
      }
      if (!topicCovered.trim()) {
        throw new Error('Please enter the syllabus topic covered during this lecture.');
      }
      if (enrollments.length === 0) {
        throw new Error('No enrolled students in this section.');
      }

      const records = Object.keys(attendanceState).map((sId) => ({
        studentId: Number(sId),
        status: attendanceState[sId]?.status || 'present',
        remarks: attendanceState[sId]?.remarks || null,
      }));

      // Check if session already exists
      if (existingSlotSession) {
        const sessionId = existingSlotSession.id;

        // If topic or status changed, update session metadata
        await api.put(`/attendance/sessions/${sessionId}`, {
          topicCovered: topicCovered.trim(),
          status: targetStatus,
          amendmentReason: reason || null,
        });

        // Submit records
        await api.post(`/attendance/sessions/${sessionId}/records`, {
          records,
          status: targetStatus,
          amendmentReason: reason || null,
        });

        return { id: sessionId, isUpdate: true, status: targetStatus };
      } else {
        // Create new session
        const sessionPayload = {
          sectionId: Number(selectedSectionId),
          teacherId: Number(teacherId),
          sessionDate,
          slotNumber: Number(slotNumber),
          topicCovered: topicCovered.trim(),
          status: targetStatus,
        };

        const sessionRes = await api.post('/attendance/sessions', sessionPayload);
        const sessionData = sessionRes.data?.data || sessionRes.data || sessionRes;
        const sessionId = sessionData.id;

        // Submit records
        await api.post(`/attendance/sessions/${sessionId}/records`, {
          records,
          status: targetStatus,
        });

        return { id: sessionId, isUpdate: false, status: targetStatus };
      }
    },
    onSuccess: (data) => {
      const isDraft = data.status === 'draft';
      const isAmended = data.status === 'amended';
      const msg = isDraft
        ? 'Session saved as Draft. You can review or finalize anytime.'
        : isAmended
        ? 'Attendance corrected & amendment reason logged in PostgreSQL audit trail!'
        : 'Attendance session finalized & committed to PostgreSQL successfully!';

      toast.success(msg);
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
      setIsCorrectionModalOpen(false);
      setCorrectionReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to submit attendance roll call');
    },
  });

  // Action Click Handler for "Submit Attendance (Finalized)"
  const handleFinalizeAttendanceClick = () => {
    if (!topicCovered.trim()) {
      toast.error('Please enter the syllabus topic covered before submitting.');
      return;
    }
    // If existing session is already 'submitted' or 'amended', require correction reason
    if (existingSlotSession && (existingSlotSession.status === 'submitted' || existingSlotSession.status === 'amended')) {
      setIsCorrectionModalOpen(true);
    } else {
      submitAttendanceMutation.mutate({ targetStatus: 'submitted' });
    }
  };

  const handleSaveDraftClick = () => {
    if (!topicCovered.trim()) {
      toast.error('Please enter the syllabus topic covered before saving draft.');
      return;
    }
    submitAttendanceMutation.mutate({ targetStatus: 'draft' });
  };

  const handleConfirmCorrection = () => {
    if (!correctionReason.trim()) {
      toast.error('Please provide a mandatory reason for amending the attendance record.');
      return;
    }
    submitAttendanceMutation.mutate({
      targetStatus: 'amended',
      amendmentReason: correctionReason.trim(),
    });
  };

  // Telemetry Calculations
  const totalStudents = enrollments.length;
  const presentCount = Object.values(attendanceState).filter((s) => s.status === 'present').length;
  const absentCount = Object.values(attendanceState).filter((s) => s.status === 'absent').length;
  const lateCount = Object.values(attendanceState).filter((s) => s.status === 'late').length;
  const excusedCount = Object.values(attendanceState).filter((s) => s.status === 'excused').length;
  const attendanceRate = totalStudents > 0 ? ((presentCount + lateCount) / totalStudents) * 100 : 0;

  // Filtered Students Search
  const filteredEnrollments = enrollments.filter((e) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    const name = (e.studentName || `${e.firstName || ''} ${e.lastName || ''}`).toLowerCase();
    const roll = (e.rollNumber || e.roll_number || e.studentRollNumber || '').toLowerCase();
    return name.includes(q) || roll.includes(q);
  });

  // ==========================================
  // Report A Data & Handlers (Single Class Sheet)
  // ==========================================
  const activeSessionIdForSheet = viewHistorySessionId || existingSlotSession?.id || null;

  const { data: sessionSheetData, isLoading: isLoadingSheet } = useQuery({
    queryKey: ['session-sheet', activeSessionIdForSheet],
    queryFn: async () => {
      if (!activeSessionIdForSheet) return null;
      const res = await api.get(`/attendance/sessions/${activeSessionIdForSheet}/sheet`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(activeSessionIdForSheet && isClassRegisterOpen),
  });

  // Construct sheet data for live view if session not saved yet
  const liveClassSheet = useMemo(() => {
    if (sessionSheetData) return sessionSheetData;
    return {
      institutionName: 'UNIVERSITY OF AGRICULTURE, PESHAWAR',
      departmentName: selectedSection?.departmentName || 'Department of Computer Science & AI',
      departmentCode: selectedSection?.departmentCode || 'CS',
      programName: selectedSection?.programName || 'Undergraduate Degree Program',
      courseCode: selectedSection?.courseCode || 'CS-301',
      courseTitle: selectedSection?.courseTitle || 'Database Systems',
      creditHours: selectedSection?.creditHours || 3,
      teacherName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Faculty Instructor',
      teacherEmployeeId: teacherProfile?.employeeId || 'EMP-FAC-101',
      sectionName: selectedSection?.sectionName || 'A',
      currentSemester: selectedSection?.semester || 5,
      sessionDate,
      slotNumber,
      topicCovered: topicCovered.trim() || 'General Class Lecture',
      status: existingSlotSession?.status || 'draft',
      summary: {
        totalStudents,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendancePercentage: Number(attendanceRate.toFixed(1)),
      },
      records: enrollments.map((stu, i) => ({
        sNo: i + 1,
        rollNumber: stu.rollNumber || stu.roll_number || stu.studentRollNumber || 'N/A',
        registrationNo: stu.registrationNo || stu.reg_no || 'N/A',
        studentName: stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || 'Student',
        status: attendanceState[stu.studentId || stu.id]?.status || 'present',
        remarks: attendanceState[stu.studentId || stu.id]?.remarks || '',
      })),
    };
  }, [
    sessionSheetData,
    selectedSection,
    user,
    teacherProfile,
    sessionDate,
    slotNumber,
    topicCovered,
    existingSlotSession,
    totalStudents,
    presentCount,
    absentCount,
    lateCount,
    excusedCount,
    attendanceRate,
    enrollments,
    attendanceState,
  ]);

  const handleExportClassRegisterCSV = () => {
    const s = liveClassSheet;
    const rows = [
      ['UNIVERSITY OF AGRICULTURE, PESHAWAR'],
      ['DAILY CLASS ATTENDANCE REGISTER (SESSION RECORD)'],
      [''],
      ['Department', s.departmentName || ''],
      ['Program', s.programName || ''],
      ['Course Code', s.courseCode || ''],
      ['Course Title', s.courseTitle || ''],
      ['Instructor', s.teacherName || ''],
      ['Instructor ID', s.teacherEmployeeId || ''],
      ['Semester', `Semester ${s.currentSemester || s.semester || ''}`],
      ['Section', s.sectionName || ''],
      ['Date', s.sessionDate || ''],
      ['Lecture Slot', `Slot ${s.slotNumber || ''}`],
      ['Topic Covered', s.topicCovered || ''],
      ['Session Status', (s.status || '').toUpperCase()],
      [''],
      ['S.No', 'Roll Number', 'Registration No', 'Student Name', 'Attendance Status', 'Remarks'],
      ...(s.records || []).map((r, i) => [
        i + 1,
        r.rollNumber || '',
        r.registrationNo || '',
        r.studentName || '',
        (r.status || '').toUpperCase(),
        r.remarks || '',
      ]),
      [''],
      ['STATISTICAL SUMMARY'],
      ['Total Enrolled', s.summary?.totalStudents || 0],
      ['Present Count', s.summary?.presentCount || 0],
      ['Absent Count', s.summary?.absentCount || 0],
      ['Late Count', s.summary?.lateCount || 0],
      ['Excused Count', s.summary?.excusedCount || 0],
      ['Attendance Rate', `${s.summary?.attendancePercentage || 0}%`],
    ];
    exportToCSV(`Attendance_Register_${s.courseCode}_Sec${s.sectionName}_${s.sessionDate}.csv`, rows);
  };

  // ==========================================
  // Report B Data & Handlers (Daily Section Matrix)
  // ==========================================
  const { data: sectionDailyReportData, isLoading: isLoadingSectionReport } = useQuery({
    queryKey: ['section-daily-report', selectedSectionId, sessionDate],
    queryFn: async () => {
      if (!selectedSectionId) return null;
      const res = await api.get(`/attendance/sections/${selectedSectionId}/daily-report?date=${sessionDate}`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(selectedSectionId && isSectionReportOpen),
  });

  const handleExportSectionDailyCSV = () => {
    if (!sectionDailyReportData) return;
    const rep = sectionDailyReportData;
    const sessionsList = rep.sessions || [];
    const headerRow = [
      'S.No',
      'Roll Number',
      'Registration No',
      'Student Name',
      ...sessionsList.map((s) => `${s.courseCode} (Slot ${s.slotNumber})`),
      'Attended Lectures',
      'Total Lectures',
      'Daily Attendance %',
    ];
    const studentRows = (rep.studentMatrix || []).map((stu, i) => {
      const courseStatuses = sessionsList.map((s) => {
        const st = stu.courseStatuses?.[s.courseCode]?.status;
        return st ? st.toUpperCase() : '-';
      });
      return [
        i + 1,
        stu.rollNumber || '',
        stu.registrationNo || '',
        stu.studentName || '',
        ...courseStatuses,
        stu.dailyPresentCount,
        stu.dailyTotalLectures,
        `${stu.dailyPercentage}%`,
      ];
    });
    const rows = [
      ['UNIVERSITY OF AGRICULTURE, PESHAWAR'],
      ['DAILY SECTION ATTENDANCE CONSOLIDATED MATRIX'],
      [''],
      ['Section', rep.section?.sectionName || ''],
      ['Department', rep.section?.departmentName || ''],
      ['Date', rep.date || ''],
      ['Total Classes Held Today', sessionsList.length],
      ['Total Enrolled Students', rep.totalEnrolled || 0],
      [''],
      headerRow,
      ...studentRows,
    ];
    exportToCSV(`Section_Daily_Attendance_${rep.section?.sectionName}_${rep.date}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* ==========================================
          Header Banner & Universal Action Buttons
      ========================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1">
              <ClipboardCheck className="w-3.5 h-3.5" />
              Faculty Attendance Portal
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              HEC 75% Rule Compliance
            </span>
            <span className="text-xs text-muted-foreground">
              Teacher: <span className="font-bold text-foreground">{user?.firstName} {user?.lastName}</span> ({teacherProfile?.employeeId || 'EMP-CS-101'})
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Attendance Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Select assigned section, conduct one-click roll call, and generate official printable registers and section matrices.
          </p>
        </div>

        {/* Global Report Launchers */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setViewHistorySessionId(null);
              setIsClassRegisterOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-primary" />
            <span>Class Register (Sheet)</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSectionReportOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Daily Section Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewHistorySessionId(null);
              setIsClassRegisterOpen(true);
              setTimeout(() => {
                printElementById('class-register-print-doc', 'Daily Class Attendance Register');
              }, 400);
            }}
            className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Direct Print / PDF</span>
          </button>
        </div>
      </div>

      {/* ==========================================
          STEP 2: Cascading Hierarchical Selector Cockpit
      ========================================== */}
      <div className="glass-card p-5 rounded-2xl border border-border space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold tracking-tight">
              Class & Section Hierarchical Selector
            </h2>
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              (Filter by Department ➔ Semester ➔ Section ➔ Course)
            </span>
          </div>

          {/* Quick Class Switcher Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium hidden md:inline">Quick Jump:</span>
            <select
              value={selectedSectionId}
              onChange={(e) => handleQuickSectionSelect(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer max-w-xs truncate"
            >
              {sections.map((sec) => (
                <option key={sec.id || sec.sectionId} value={sec.id || sec.sectionId}>
                  [{sec.departmentCode || 'CS'}] Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} ({sec.courseTitle})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Cascading Dropdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Department */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              1. Department
            </label>
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Semester */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              2. Semester
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {availableSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem === 1 ? '1st' : sem === 2 ? '2nd' : sem === 3 ? '3rd' : `${sem}th`} Semester
                </option>
              ))}
            </select>
          </div>

          {/* 3. Section */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              3. Section
            </label>
            <select
              value={selectedSectionName}
              onChange={(e) => setSelectedSectionName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            >
              {availableSectionNames.map((name) => (
                <option key={name} value={name}>
                  Section {name}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Course */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              4. Assigned Course
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer truncate"
            >
              {availableCourses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseCode}: {c.courseTitle}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Cohort Breadcrumbs & Auto-Loaded Status Bar */}
        {selectedSection && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-border/40">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-muted-foreground">Active Selection:</span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold border border-blue-500/20">
                {selectedSection.departmentName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20">
                Semester {selectedSection.semester || 5}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
              <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 font-extrabold border border-purple-500/20">
                Section {selectedSection.sectionName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20">
                {selectedSection.courseCode} ({selectedSection.courseTitle})
              </span>
            </div>

            <div className="text-right">
              <span className="font-bold text-foreground">
                {enrollments.length} Enrolled Students
              </span>
              <span className="text-muted-foreground ml-1.5">(Auto-loaded into roll call)</span>
            </div>
          </div>
        )}
      </div>

      {/* Tabs Switcher: Live Sheet vs Past History */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('sheet')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'sheet'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Interactive Roll Call</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Section History & Past Sheets ({pastSessions.length})</span>
        </button>
      </div>

      {/* ==========================================
          TAB 1: LIVE ROLL CALL SESSION
      ========================================== */}
      {activeTab === 'sheet' ? (
        <div className="space-y-6">
          {/* Lecture Metadata Card */}
          <div className="glass-card p-5 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Attendance Date <span className="text-destructive">*</span>
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Timetable Slot <span className="text-destructive">*</span>
              </label>
              <select
                value={slotNumber}
                onChange={(e) => setSlotNumber(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-semibold"
              >
                {TIMETABLE_SLOTS.map((t) => (
                  <option key={t.slot} value={t.slot}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-foreground mb-1">
                Syllabus Topic Covered <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Relational Calculus, B+ Trees Indexing, Normalization (3NF/BCNF)"
                value={topicCovered}
                onChange={(e) => setTopicCovered(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          {/* Existing Session Alert / Status Banner */}
          {existingSlotSession && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold text-amber-900 dark:text-amber-200">
                    Existing Session Found ({existingSlotSession.status.toUpperCase()}):
                  </span>
                  <span className="text-amber-800 dark:text-amber-300 ml-1">
                    "{existingSlotSession.topicCovered || 'General Lecture'}" recorded for Slot {slotNumber} on {sessionDate}.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => loadExistingSessionRecords(existingSlotSession.id)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-bold hover:bg-amber-600 transition-colors cursor-pointer"
                >
                  Load Recorded Roll Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewHistorySessionId(existingSlotSession.id);
                    setIsClassRegisterOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-card border border-amber-500/40 text-amber-900 dark:text-amber-200 font-bold hover:bg-muted transition-colors cursor-pointer"
                >
                  View Register
                </button>
              </div>
            </div>
          )}

          {/* Live Telemetry Chips & Fast Mass Actions Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Live Count Badges */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-500/10 text-foreground text-xs font-bold border border-border">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span>Total: {totalStudents}</span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>Present: {presentCount}</span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold border border-rose-500/20">
                <XCircle className="w-4 h-4" />
                <span>Absent: {absentCount}</span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold border border-amber-500/20">
                <Clock className="w-4 h-4" />
                <span>Late: {lateCount}</span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-500/20">
                <Sparkles className="w-4 h-4" />
                <span>Excused: {excusedCount}</span>
              </div>

              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                attendanceRate >= 75
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
              }`}>
                <span>Rate: {attendanceRate.toFixed(1)}%</span>
                {attendanceRate >= 75 ? (
                  <span className="text-[10px] uppercase font-bold tracking-wider">(HEC Compliant)</span>
                ) : (
                  <span className="text-[10px] uppercase font-bold tracking-wider">(Below 75%)</span>
                )}
              </div>
            </div>

            {/* Mass Marking Buttons & Search Input */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student or roll no..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 w-44 sm:w-56"
                />
              </div>

              <button
                type="button"
                onClick={() => handleMarkAll('present')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                Mark All Present
              </button>

              <button
                type="button"
                onClick={() => handleMarkAll('absent')}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-500/30 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                Mark All Absent
              </button>
            </div>
          </div>

          {/* Student Roll Call Table */}
          {isLoadingStudents ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading enrolled students from PostgreSQL...</p>
            </div>
          ) : filteredEnrollments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              No students enrolled in this section.
            </div>
          ) : (
            <div className="glass-card rounded-2xl overflow-hidden border border-border">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5 w-12 text-center">S.No</th>
                      <th className="p-3.5 w-36">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5 text-center w-80">Attendance Status</th>
                      <th className="p-3.5">Remarks / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEnrollments.map((stu, index) => {
                      const sid = stu.studentId || stu.id;
                      const current = attendanceState[sid] || { status: 'present', remarks: '' };

                      return (
                        <tr key={sid} className="hover:bg-muted/40 transition-colors">
                          <td className="p-3.5 text-center font-mono text-muted-foreground">
                            {index + 1}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-foreground">
                            {stu.rollNumber || stu.roll_number || stu.studentRollNumber || 'N/A'}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-foreground">
                              {stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || 'Student'}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              Reg: {stu.registrationNo || stu.reg_no || stu.registration_no || 'N/A'} • {stu.email || stu.studentEmail || ''}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'present')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'present'
                                    ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/30'
                                    : 'bg-muted text-muted-foreground hover:bg-emerald-500/20 hover:text-emerald-700 dark:hover:text-emerald-300'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'absent')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'absent'
                                    ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/30'
                                    : 'bg-muted text-muted-foreground hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300'
                                }`}
                              >
                                Absent
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'late')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'late'
                                    ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-400/30'
                                    : 'bg-muted text-muted-foreground hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300'
                                }`}
                              >
                                Late
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'excused')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'excused'
                                    ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-400/30'
                                    : 'bg-muted text-muted-foreground hover:bg-blue-500/20 hover:text-blue-700 dark:hover:text-blue-300'
                                }`}
                              >
                                Excused
                              </button>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <input
                              type="text"
                              placeholder="Optional remarks (e.g. sick leave slip #4)..."
                              value={current.remarks || ''}
                              onChange={(e) => handleRemarksChange(sid, e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sticky Action Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 glass-card rounded-2xl border border-border">
            <div className="text-xs text-muted-foreground">
              <span className="font-bold text-foreground">{presentCount}</span> Present •{' '}
              <span className="font-bold text-rose-500">{absentCount}</span> Absent •{' '}
              <span className="font-bold text-amber-500">{lateCount}</span> Late •{' '}
              <span className="font-bold text-blue-500">{excusedCount}</span> Excused
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSaveDraftClick}
                disabled={submitAttendanceMutation.isPending || enrollments.length === 0}
                className="px-4 py-2.5 rounded-xl bg-white dark:bg-card border border-border hover:bg-muted text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-muted-foreground" />
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                onClick={handleFinalizeAttendanceClick}
                disabled={submitAttendanceMutation.isPending || enrollments.length === 0}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {submitAttendanceMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {existingSlotSession && (existingSlotSession.status === 'submitted' || existingSlotSession.status === 'amended')
                    ? 'Submit Correction & Amend'
                    : 'Submit Attendance (Finalized)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ==========================================
            TAB 2: PAST SESSIONS & REPORT ARCHIVE
        ========================================== */
        <div className="glass-card rounded-2xl overflow-hidden border border-border">
          {isLoadingPastSessions ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading recorded attendance registers...
            </div>
          ) : pastSessions.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No recorded attendance sessions found for this section yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3.5">Lecture Date</th>
                    <th className="p-3.5">Slot Number</th>
                    <th className="p-3.5">Topic Covered</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Roll Call Stats</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pastSessions.map((ses) => {
                    const dateStr = String(ses.sessionDate || ses.session_date).split('T')[0];
                    const statusStr = ses.status || 'submitted';

                    return (
                      <tr key={ses.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3.5 font-bold text-foreground">
                          {dateStr}
                        </td>
                        <td className="p-3.5 font-mono">
                          Slot {ses.slotNumber || ses.slot_number}
                        </td>
                        <td className="p-3.5 font-medium text-foreground max-w-xs truncate">
                          {ses.topicCovered || ses.topic_covered || 'General Lecture'}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            statusStr === 'submitted'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : statusStr === 'amended'
                              ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          }`}>
                            {statusStr}
                          </span>
                        </td>
                        <td className="p-3.5 text-muted-foreground font-mono">
                          <span className="text-emerald-500 font-bold">{ses.presentCount || 0}P</span> /{' '}
                          <span className="text-rose-500 font-bold">{ses.absentCount || 0}A</span> /{' '}
                          <span className="text-amber-500 font-bold">{ses.lateCount || 0}L</span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSessionDate(dateStr);
                              setSlotNumber(Number(ses.slotNumber || ses.slot_number));
                              if (ses.topicCovered) setTopicCovered(ses.topicCovered);
                              loadExistingSessionRecords(ses.id);
                              setActiveTab('sheet');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-all cursor-pointer"
                          >
                            Edit Roll Call
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setViewHistorySessionId(ses.id);
                              setIsClassRegisterOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground text-xs font-semibold transition-all cursor-pointer"
                          >
                            Print Sheet
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODAL 1: REPORT A — OFFICIAL DAILY CLASS ATTENDANCE REGISTER (SHEET)
      ========================================================================= */}
      {isClassRegisterOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Action Bar */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-900" />
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Daily Class Attendance Register (Sheet)
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportClassRegisterCSV}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => printElementById('class-register-print-doc', 'Daily Class Attendance Register')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsClassRegisterOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Canvas */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-100 dark:bg-muted/20">
              <div
                id="class-register-print-doc"
                className="bg-white text-slate-900 border border-slate-300 p-8 rounded-xl shadow-sm max-w-3xl mx-auto space-y-6"
                style={{ fontFamily: 'Times New Roman, serif' }}
              >
                {/* Institutional Header */}
                <div className="text-center border-b-2 border-slate-900 pb-4">
                  <h1 className="text-xl font-bold tracking-tight uppercase">
                    UNIVERSITY OF AGRICULTURE, PESHAWAR
                  </h1>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 mt-0.5">
                    {liveClassSheet.departmentName}
                  </h2>
                  <div className="inline-block border border-slate-900 px-3 py-1 mt-2 text-xs font-extrabold tracking-widest uppercase bg-slate-50">
                    DAILY CLASS ATTENDANCE REGISTER
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 p-3 bg-slate-50">
                  <div>
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Course Title</span>
                    <span className="font-bold">{liveClassSheet.courseCode}: {liveClassSheet.courseTitle}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Instructor</span>
                    <span className="font-bold">{liveClassSheet.teacherName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Semester & Section</span>
                    <span className="font-bold">Semester {liveClassSheet.currentSemester || liveClassSheet.semester} · Sec {liveClassSheet.sectionName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Date & Slot</span>
                    <span className="font-bold font-mono">{liveClassSheet.sessionDate} (Slot {liveClassSheet.slotNumber})</span>
                  </div>
                  <div className="sm:col-span-3">
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Syllabus Topic Covered</span>
                    <span className="font-medium italic">{liveClassSheet.topicCovered || 'Syllabus Topic'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block text-[10px] uppercase">Status</span>
                    <span className="font-bold uppercase">{liveClassSheet.status}</span>
                  </div>
                </div>

                {/* Student Attendance Table */}
                <div className="border border-slate-900">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-200 border-b border-slate-900 text-slate-900 font-bold">
                        <th className="p-2 border-r border-slate-900 text-center w-10">S.No</th>
                        <th className="p-2 border-r border-slate-900 w-32 font-mono">Roll Number</th>
                        <th className="p-2 border-r border-slate-900">Student Name</th>
                        <th className="p-2 border-r border-slate-900 text-center w-24">Status</th>
                        <th className="p-2 border-r border-slate-900">Remarks</th>
                        <th className="p-2 text-center w-24">Signature</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(liveClassSheet.records || []).map((r, i) => (
                        <tr key={i} className="border-b border-slate-300">
                          <td className="p-2 border-r border-slate-300 text-center font-mono">{i + 1}</td>
                          <td className="p-2 border-r border-slate-300 font-mono font-bold">{r.rollNumber}</td>
                          <td className="p-2 border-r border-slate-300 font-medium">{r.studentName}</td>
                          <td className="p-2 border-r border-slate-300 text-center font-bold">
                            <span className={
                              r.status === 'present' ? 'text-emerald-700' :
                              r.status === 'absent' ? 'text-rose-700' :
                              r.status === 'late' ? 'text-amber-700' : 'text-blue-700'
                            }>
                              {(r.status || 'P').toUpperCase()}
                            </span>
                          </td>
                          <td className="p-2 border-r border-slate-300 text-[11px] text-slate-600 italic">
                            {r.remarks || '-'}
                          </td>
                          <td className="p-2 text-center border-b border-slate-200">
                            {/* Blank line for signature */}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Statistical Summary Box */}
                <div className="border border-slate-900 p-3 bg-slate-50 flex items-center justify-between text-xs font-bold">
                  <div>Total Enrolled: {liveClassSheet.summary?.totalStudents}</div>
                  <div className="text-emerald-700">Present: {liveClassSheet.summary?.presentCount}</div>
                  <div className="text-rose-700">Absent: {liveClassSheet.summary?.absentCount}</div>
                  <div className="text-amber-700">Late: {liveClassSheet.summary?.lateCount}</div>
                  <div className="text-blue-700">Excused: {liveClassSheet.summary?.excusedCount}</div>
                  <div className="border-l border-slate-400 pl-3">
                    Attendance Rate: {liveClassSheet.summary?.attendancePercentage}%
                  </div>
                </div>

                {/* Verification Signatures */}
                <div className="pt-8 grid grid-cols-2 gap-12 text-xs">
                  <div className="border-t border-slate-900 pt-1 text-center">
                    <p className="font-bold">{liveClassSheet.teacherName}</p>
                    <p className="text-slate-600 text-[11px]">Course Instructor / Faculty Member</p>
                    <p className="text-[10px] text-slate-500 mt-1">Date: {liveClassSheet.sessionDate}</p>
                  </div>

                  <div className="border-t border-slate-900 pt-1 text-center">
                    <p className="font-bold">Chairman / Head of Department</p>
                    <p className="text-slate-600 text-[11px]">{liveClassSheet.departmentName}</p>
                    <p className="text-[10px] text-slate-500 mt-1">Verification Stamp & Signature</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: REPORT B — DAILY SECTION ATTENDANCE CONSOLIDATED MATRIX
      ========================================================================= */}
      {isSectionReportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Action Bar */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-slate-900" />
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Daily Section Attendance Consolidated Matrix (Multi-Course)
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSectionDailyCSV}
                  disabled={!sectionDailyReportData}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => printElementById('section-matrix-print-doc', 'Daily Section Attendance Matrix')}
                  disabled={!sectionDailyReportData}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Matrix</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSectionReportOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Matrix Canvas */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-100 dark:bg-muted/20">
              {isLoadingSectionReport ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                  Generating daily section multi-course matrix...
                </div>
              ) : !sectionDailyReportData ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  No section report data available for this date.
                </div>
              ) : (
                <div
                  id="section-matrix-print-doc"
                  className="bg-white text-slate-900 border border-slate-300 p-8 rounded-xl shadow-sm max-w-4xl mx-auto space-y-6"
                  style={{ fontFamily: 'Times New Roman, serif' }}
                >
                  {/* Institutional Header */}
                  <div className="text-center border-b-2 border-slate-900 pb-4">
                    <h1 className="text-xl font-bold tracking-tight uppercase">
                      UNIVERSITY OF AGRICULTURE, PESHAWAR
                    </h1>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 mt-0.5">
                      {sectionDailyReportData.section?.departmentName || 'Faculty of Academic Affairs'}
                    </h2>
                    <div className="inline-block border border-slate-900 px-3 py-1 mt-2 text-xs font-extrabold tracking-widest uppercase bg-slate-50">
                      DAILY SECTION ATTENDANCE CONSOLIDATED REPORT
                    </div>
                  </div>

                  {/* Section Metadata & Classes Held Bar */}
                  <div className="border border-slate-300 p-3 bg-slate-50 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="font-bold text-slate-600 block text-[10px] uppercase">Section</span>
                      <span className="font-bold">Section {sectionDailyReportData.section?.sectionName}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block text-[10px] uppercase">Attendance Date</span>
                      <span className="font-bold font-mono">{sectionDailyReportData.date}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block text-[10px] uppercase">Total Enrolled</span>
                      <span className="font-bold">{sectionDailyReportData.totalEnrolled} Students</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block text-[10px] uppercase">Lectures Held Today</span>
                      <span className="font-bold">{sectionDailyReportData.totalClassesHeld} Classes</span>
                    </div>
                  </div>

                  {/* Schedule Strip of Classes Held on Date */}
                  {sectionDailyReportData.sessions?.length > 0 && (
                    <div className="border border-slate-300 p-2 text-xs bg-slate-100">
                      <span className="font-bold block text-[10px] uppercase text-slate-600 mb-1">
                        Lectures Scheduled & Recorded on {sectionDailyReportData.date}:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {sectionDailyReportData.sessions.map((s) => (
                          <div key={s.sessionId} className="bg-white border border-slate-200 p-1.5 rounded">
                            <div className="font-bold text-slate-900">
                              Slot {s.slotNumber}: {s.courseCode} ({s.courseTitle})
                            </div>
                            <div className="text-[11px] text-slate-600">Teacher: {s.teacherName}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matrix Table */}
                  <div className="border border-slate-900 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-200 border-b border-slate-900 text-slate-900 font-bold">
                          <th className="p-2 border-r border-slate-900 text-center w-10">S.No</th>
                          <th className="p-2 border-r border-slate-900 w-32 font-mono">Roll Number</th>
                          <th className="p-2 border-r border-slate-900">Student Name</th>
                          {(sectionDailyReportData.sessions || []).map((s) => (
                            <th key={s.sessionId} className="p-2 border-r border-slate-900 text-center">
                              {s.courseCode}
                              <span className="block text-[10px] font-normal text-slate-600">Slot {s.slotNumber}</span>
                            </th>
                          ))}
                          <th className="p-2 border-r border-slate-900 text-center w-20">Attended</th>
                          <th className="p-2 text-center w-24">Daily %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(sectionDailyReportData.studentMatrix || []).map((stu, i) => (
                          <tr key={stu.studentId} className="border-b border-slate-300">
                            <td className="p-2 border-r border-slate-300 text-center font-mono">{i + 1}</td>
                            <td className="p-2 border-r border-slate-300 font-mono font-bold">{stu.rollNumber}</td>
                            <td className="p-2 border-r border-slate-300 font-medium">{stu.studentName}</td>
                            {(sectionDailyReportData.sessions || []).map((s) => {
                              const cell = stu.courseStatuses?.[s.courseCode];
                              const st = cell ? cell.status : 'unmarked';
                              return (
                                <td key={s.sessionId} className="p-2 border-r border-slate-300 text-center font-bold">
                                  <span className={
                                    st === 'present' ? 'text-emerald-700' :
                                    st === 'absent' ? 'text-rose-700' :
                                    st === 'late' ? 'text-amber-700' :
                                    st === 'excused' ? 'text-blue-700' : 'text-slate-400'
                                  }>
                                    {st === 'present' ? 'P' : st === 'absent' ? 'A' : st === 'late' ? 'L' : st === 'excused' ? 'E' : '-'}
                                  </span>
                                </td>
                              );
                            })}
                            <td className="p-2 border-r border-slate-300 text-center font-bold">
                              {stu.dailyPresentCount} / {stu.dailyTotalLectures}
                            </td>
                            <td className="p-2 text-center font-bold">
                              <span className={stu.dailyPercentage >= 75 ? 'text-emerald-700' : 'text-rose-700'}>
                                {stu.dailyPercentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Verification Signatures */}
                  <div className="pt-8 grid grid-cols-2 gap-12 text-xs">
                    <div className="border-t border-slate-900 pt-1 text-center">
                      <p className="font-bold">Class / Section Incharge</p>
                      <p className="text-slate-600 text-[11px]">Faculty Advisor</p>
                      <p className="text-[10px] text-slate-500 mt-1">Date: {sectionDailyReportData.date}</p>
                    </div>

                    <div className="border-t border-slate-900 pt-1 text-center">
                      <p className="font-bold">Head of Department / Dean</p>
                      <p className="text-slate-600 text-[11px]">{sectionDailyReportData.section?.departmentName}</p>
                      <p className="text-[10px] text-slate-500 mt-1">Official Verification Stamp</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: PURE WHITE ATTENDANCE AMENDMENT & CORRECTION AUDIT MODAL
      ========================================================================= */}
      {isCorrectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                  Attendance Correction Reason
                </h3>
                <p className="text-xs text-slate-500">
                  University HEC Audit Trail Compliance
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-600 leading-relaxed">
              This attendance register was previously finalized and committed. To correct or modify records, university academic policy requires an official reason for the PostgreSQL audit log.
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Reason for Amendment / Correction <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                placeholder="e.g., Medical certificate verified by Proctor, Roll call typo for student AI-503, Excused duty leave approved by HOD..."
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-slate-800 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setIsCorrectionModalOpen(false);
                  setCorrectionReason('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmCorrection}
                disabled={submitAttendanceMutation.isPending || !correctionReason.trim()}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
              >
                {submitAttendanceMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Confirm & Commit Amendment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
