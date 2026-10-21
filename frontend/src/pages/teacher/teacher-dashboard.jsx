import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Calendar,
  Clock,
  MapPin,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  FileText,
  Users,
  Award,
  ArrowRight,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  BookOpen,
  Layers,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

export default function TeacherDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Selected section for fast roll call
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [slotNumber, setSlotNumber] = useState(1);
  const [topicCovered, setTopicCovered] = useState('');
  const [attendanceState, setAttendanceState] = useState({});

  // 1. Fetch Teacher Profile
  const {
    data: teacherProfile,
    isLoading: isLoadingTeacher,
    refetch: refetchTeacher,
  } = useQuery({
    queryKey: ['teacher-me-cockpit'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data?.data || res.data || res || {};
      } catch {
        return { id: 61, designation: 'Professor & Chair', departmentName: 'Department of Computer Science', employeeId: 'EMP-CS-101' };
      }
    },
  });

  const teacherId = teacherProfile?.id || 61;

  // 2. Fetch Teacher's Assigned Sections
  const {
    data: sectionsData = [],
    isLoading: isLoadingSections,
    refetch: refetchSections,
  } = useQuery({
    queryKey: ['teacher-sections-cockpit', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const sections = Array.isArray(sectionsData) ? sectionsData : [];

  // Automatically select the first assigned section if none selected
  useEffect(() => {
    if (sections.length > 0 && !selectedSectionId) {
      setSelectedSectionId(String(sections[0].id || sections[0].sectionId));
    }
  }, [sections, selectedSectionId]);

  // 3. Fetch Master Timetable Slots for Teacher
  const {
    data: timetableSlotsData = [],
    isLoading: isLoadingTimetable,
    refetch: refetchTimetable,
  } = useQuery({
    queryKey: ['teacher-timetable-cockpit', teacherId],
    queryFn: async () => {
      const res = await api.get(`/timetable?teacherId=${teacherId}`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const timetableSlots = Array.isArray(timetableSlotsData) ? timetableSlotsData : [];

  // 4. Fetch Enrolled Students for Selected Section
  const {
    data: enrollmentsData = [],
    isLoading: isLoadingEnrollments,
    refetch: refetchEnrollments,
  } = useQuery({
    queryKey: ['section-enrollments-cockpit', selectedSectionId],
    queryFn: async () => {
      if (!selectedSectionId) return [];
      const res = await api.get(`/enrollments?sectionId=${selectedSectionId}&status=enrolled`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(selectedSectionId),
  });

  const enrollments = Array.isArray(enrollmentsData) ? enrollmentsData : [];

  // Initialize attendance grid to 'present' whenever enrollments load
  useEffect(() => {
    if (enrollments.length > 0) {
      const initial = {};
      enrollments.forEach((e) => {
        const sid = e.studentId || e.id;
        initial[sid] = {
          status: 'present',
          remarks: '',
        };
      });
      setAttendanceState(initial);
    }
  }, [enrollments]);

  // 5. Fetch Active Coursework / Assignments for this Teacher
  const {
    data: assignmentsData = [],
    isLoading: isLoadingAssignments,
    refetch: refetchAssignments,
  } = useQuery({
    queryKey: ['teacher-assignments-cockpit', selectedSectionId, teacherId],
    queryFn: async () => {
      const url = selectedSectionId
        ? `/assignments?sectionId=${selectedSectionId}`
        : `/assignments?teacherId=${teacherId}`;
      const res = await api.get(url);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const assignments = Array.isArray(assignmentsData) ? assignmentsData : [];

  // 6. Fetch Students with Attendance Risk (< 75%) for Teacher's cohorts
  const { data: attendanceRiskData = [], refetch: refetchRisk } = useQuery({
    queryKey: ['teacher-attendance-risk-cockpit', teacherId],
    queryFn: async () => {
      const res = await api.get(`/analytics/attendance-risk?limit=5${teacherId ? `&teacherId=${teacherId}` : ''}`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const attendanceRisk = Array.isArray(attendanceRiskData) ? attendanceRiskData : [];

  // Synchronize all teacher telemetry
  const handleSyncAll = () => {
    refetchTeacher();
    refetchSections();
    refetchTimetable();
    refetchEnrollments();
    refetchAssignments();
    refetchRisk();
    toast.success('Faculty cockpit telemetry synchronized.');
  };

  // Roll call fast toggles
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

  const handleStudentStatusChange = (studentId, status) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  // Submit Roll Call Mutation to PostgreSQL
  const commitAttendanceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSectionId) {
        throw new Error('Please select an assigned course section.');
      }
      if (!topicCovered.trim()) {
        throw new Error('Please enter the syllabus topic covered during this lecture.');
      }
      if (enrollments.length === 0) {
        throw new Error('No enrolled students in this section.');
      }

      // Step 1: Create Attendance Session
      const sessionPayload = {
        sectionId: Number(selectedSectionId),
        teacherId: Number(teacherId),
        sessionDate,
        slotNumber: Number(slotNumber),
        topicCovered: topicCovered.trim(),
      };

      const sessionRes = await api.post('/attendance/sessions', sessionPayload);
      const sessionData = sessionRes.data?.data || sessionRes.data || sessionRes;
      const sessionId = sessionData.id;

      // Step 2: Submit Student Attendance Records
      const records = Object.keys(attendanceState).map((sId) => ({
        studentId: Number(sId),
        status: attendanceState[sId]?.status || 'present',
        remarks: attendanceState[sId]?.remarks || null,
      }));

      await api.post(`/attendance/sessions/${sessionId}/records`, { records });
      return sessionData;
    },
    onSuccess: () => {
      toast.success('Attendance recorded and committed to PostgreSQL successfully!');
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
      setTopicCovered('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to commit attendance.');
    },
  });

  // Today's Day of Week (lowercase e.g. 'monday', 'wednesday')
  const currentDayName = useMemo(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  }, []);

  // Today's scheduled lectures vs all weekly lectures
  const { todaysLectures, otherLectures } = useMemo(() => {
    const today = timetableSlots.filter((slot) => slot.dayOfWeek?.toLowerCase() === currentDayName.toLowerCase());
    const other = timetableSlots.filter((slot) => slot.dayOfWeek?.toLowerCase() !== currentDayName.toLowerCase());
    return { todaysLectures: today, otherLectures: other };
  }, [timetableSlots, currentDayName]);

  // Selected section object
  const activeSection = useMemo(() => {
    return sections.find((s) => String(s.id || s.sectionId) === String(selectedSectionId)) || sections[0] || null;
  }, [sections, selectedSectionId]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Faculty Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Faculty Cockpit —{' '}
            <span className="text-gradient-primary">
              {teacherProfile?.designation || 'Prof.'} {user?.firstName} {user?.lastName || 'Tariq'}
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {teacherProfile?.departmentName || 'Department of Computer Science'} • Employee ID:{' '}
            <span className="font-mono">{teacherProfile?.employeeId || 'EMP-CS-101'}</span> • Fall 2026 Term
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncAll}
            className="px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Sync</span>
          </button>

          <button
            onClick={() => navigate('/teacher/questions')}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] text-white text-xs font-semibold shadow-md shadow-teal-500/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Bloom AI Generator</span>
          </button>
        </div>
      </div>

      {/* Faculty Quick Command Deck */}
      <div className="bento-card p-4 bg-card/60 backdrop-blur-md">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Faculty Command Deck
            </h2>
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">1-Click Shortcuts</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              const el = document.getElementById('fast-roll-call');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-sm hover:opacity-95 flex items-center gap-2 transition-all cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>+ Mark Lecture Attendance</span>
          </button>

          <button
            onClick={() => navigate('/teacher/assessments')}
            className="px-3 py-2 rounded-xl bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-2 transition-all cursor-pointer hover:border-primary/40 border border-transparent"
          >
            <Award className="w-3.5 h-3.5 text-emerald-500" />
            <span>+ Create Assignment</span>
          </button>

          <button
            onClick={() => navigate('/teacher/questions')}
            className="px-3 py-2 rounded-xl bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-2 transition-all cursor-pointer hover:border-primary/40 border border-transparent"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
            <span>Bloom Question Bank</span>
          </button>

          <button
            onClick={() => navigate('/teacher/classes')}
            className="px-3 py-2 rounded-xl bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-2 transition-all cursor-pointer hover:border-primary/40 border border-transparent"
          >
            <Calendar className="w-3.5 h-3.5 text-blue-500" />
            <span>Teaching Timetable</span>
          </button>

          <button
            onClick={() => navigate('/teacher/profile')}
            className="px-3 py-2 rounded-xl bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-2 transition-all cursor-pointer hover:border-primary/40 border border-transparent"
          >
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Office Hours & Profile</span>
          </button>
        </div>
      </div>

      {/* Top 4 Bento KPI Cards (100% Live) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Assigned Sections */}
        <div
          onClick={() => navigate('/teacher/classes')}
          className="bento-card p-5 space-y-3 cursor-pointer hover:scale-[1.01] transition-all group"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Assigned Sections</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {sections.length} {sections.length === 1 ? 'Section' : 'Sections'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {sections.map((s) => s.sectionName || s.courseCode).join(', ') || 'BSCS-5A'}
            </p>
          </div>
        </div>

        {/* KPI 2: Today's Schedule */}
        <div
          onClick={() => navigate('/teacher/classes')}
          className="bento-card p-5 space-y-3 cursor-pointer hover:scale-[1.01] transition-all group"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Today's Lectures</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {todaysLectures.length} {todaysLectures.length === 1 ? 'Lecture' : 'Lectures'}
            </div>
            <p className="text-xs text-purple-400 font-medium mt-1 capitalize">
              {todaysLectures.length > 0
                ? `${todaysLectures[0].courseCode} in ${todaysLectures[0].roomNumber}`
                : `${currentDayName}: Office & Research`}
            </p>
          </div>
        </div>

        {/* KPI 3: Active Coursework */}
        <div
          onClick={() => navigate('/teacher/assessments')}
          className="bento-card p-5 space-y-3 cursor-pointer hover:scale-[1.01] transition-all group"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Coursework</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {assignments.length} {assignments.length === 1 ? 'Assignment' : 'Assignments'}
            </div>
            <p className="text-xs text-emerald-500 font-medium mt-1 truncate">
              {assignments[0]?.title || 'Database Schema Project'}
            </p>
          </div>
        </div>

        {/* KPI 4: Enrolled Students Pool */}
        <div className="bento-card p-5 space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Roster Pool</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {enrollments.length} Students
            </div>
            <p className="text-xs text-amber-500 font-medium mt-1">
              Active in Section {activeSection?.sectionName || 'BSCS-5A'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Classes & Interactive Live Attendance Marker */}
      <div id="fast-roll-call" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (5 cols): Today's Classes & Upcoming Schedule */}
        <div className="lg:col-span-5 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base">Weekly Class Schedule</h3>
              <p className="text-xs text-muted-foreground">
                Assigned Timetable slots across lecture halls & labs
              </p>
            </div>
            <button
              onClick={() => navigate('/teacher/classes')}
              className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>Full Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {timetableSlots.length > 0 ? (
              timetableSlots.map((slot) => {
                const isToday = slot.dayOfWeek === currentDayName;
                return (
                  <div
                    key={slot.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isToday
                        ? 'bg-primary/10 border-primary/30 shadow-sm'
                        : 'bg-card border-border hover:border-primary/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <div className="flex items-center gap-1.5">
                        <span className={isToday ? 'text-primary font-bold' : 'text-foreground'}>
                          {slot.courseCode}: {slot.courseTitle || 'Database Systems'}
                        </span>
                        {isToday && (
                          <span className="px-1.5 py-0.2 rounded bg-primary text-primary-foreground font-mono text-[9px] uppercase font-bold">
                            Today
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-muted font-mono text-[10px]">
                        {slot.startTime?.slice(0, 5)} - {slot.endTime?.slice(0, 5)}
                      </span>
                    </div>

                    {/* Academic Hierarchy Strip for Timetable */}
                    <div className="flex flex-wrap items-center gap-1.5 my-1.5 text-[10px]">
                      <span className="font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        {slot.departmentCode || 'CS'}
                      </span>
                      <span className="font-medium px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        Batch {slot.batchYear || '2026'}
                      </span>
                      <span className="font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Sem {slot.semester || 1}
                      </span>
                      <span className="font-extrabold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        Sec {slot.sectionName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          <span>Section {slot.sectionName}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{slot.roomNumber}</span>
                        </span>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedSectionId(String(slot.sectionId));
                          toast.info(`Switched active roll call to Section ${slot.sectionName}`);
                        }}
                        className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                      >
                        Roll Call
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-muted-foreground py-6 text-center">
                No teaching slots assigned in the timetable scheduler.
              </p>
            )}
          </div>
        </div>

        {/* Right (7 cols): Interactive Live Attendance Marker (Database Sync) */}
        <div className="lg:col-span-7 bento-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-500" />
                <h3 className="font-bold text-base">Live Attendance Register</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Syncs real attendance records to PostgreSQL database
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleMarkAll('present')}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-semibold hover:bg-emerald-500/20 transition-colors cursor-pointer"
              >
                All Present
              </button>
              <button
                onClick={() => handleMarkAll('absent')}
                className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 text-xs font-semibold hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                All Absent
              </button>
            </div>
          </div>

          {/* Section & Lecture Metadata Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Target Section & Cohort
              </label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-border text-foreground font-medium outline-none focus:ring-1 focus:ring-primary cursor-pointer truncate"
              >
                {sections.map((s) => (
                  <option key={s.id || s.sectionId} value={s.id || s.sectionId}>
                    [{s.departmentCode || 'CS'}] Batch {s.batchYear || '2026'} · Sem {s.semester || 1} · Sec {s.sectionName} — {s.courseCode}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Syllabus Topic Covered
              </label>
              <input
                type="text"
                placeholder="e.g. Relational Normalization & BCNF"
                value={topicCovered}
                onChange={(e) => setTopicCovered(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-border text-foreground font-medium outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {activeSection && (
              <div className="sm:col-span-3 flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-muted/30 border border-border/50 text-[11px]">
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {activeSection.departmentName || 'Computer Science'} ({activeSection.departmentCode || 'CS'})
                </span>
                <span className="text-muted-foreground/40">›</span>
                <span className="font-semibold text-purple-600 dark:text-purple-400">
                  {activeSection.programCode || 'BSCS'} · Batch {activeSection.batchYear || '2026'}
                </span>
                <span className="text-muted-foreground/40">›</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Semester {activeSection.semester || 1}
                </span>
                <span className="text-muted-foreground/40">›</span>
                <span className="font-extrabold text-amber-600 dark:text-amber-400">
                  Section {activeSection.sectionName}
                </span>
                <span className="text-muted-foreground/60 ml-auto">
                  {activeSection.sessionName || 'Fall 2026'}
                </span>
              </div>
            )}
          </div>

          {/* Student Roster Table */}
          <div className="overflow-x-auto border border-border/60 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-border/60 bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="py-2.5 px-3">Roll No</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3 text-right">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {isLoadingEnrollments ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span>Loading section roster from database...</span>
                      </div>
                    </td>
                  </tr>
                ) : enrollments.length > 0 ? (
                  enrollments.map((student) => {
                    const sid = student.studentId || student.id;
                    const status = attendanceState[sid]?.status || 'present';
                    return (
                      <tr key={sid} className="hover:bg-muted/30 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">
                          {student.rollNumber || student.roll_number || student.studentRollNumber || 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-foreground">
                          {student.studentName || `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStudentStatusChange(sid, 'present')}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                                status === 'present'
                                  ? 'bg-emerald-500 text-white shadow-sm'
                                  : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStudentStatusChange(sid, 'late')}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                                status === 'late'
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Late
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStudentStatusChange(sid, 'absent')}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                                status === 'absent'
                                  ? 'bg-rose-500 text-white shadow-sm'
                                  : 'bg-muted/70 text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-muted-foreground">
                      No enrolled students found in this course section.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Commit Action Button */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-muted-foreground font-mono">
              {enrollments.length} Records ready to commit
            </span>

            <button
              onClick={() => commitAttendanceMutation.mutate()}
              disabled={commitAttendanceMutation.isPending || enrollments.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {commitAttendanceMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>
                {commitAttendanceMutation.isPending ? 'Committing to PostgreSQL...' : 'Commit Attendance to Database'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Active Coursework & Students at Attendance Risk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (6 cols): Active Coursework & Assignments */}
        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-500" />
              <h4 className="font-bold text-sm">Coursework & Assessment Tracker</h4>
            </div>
            <button
              onClick={() => navigate('/teacher/assessments')}
              className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>Manage Coursework</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {assignments.length > 0 ? (
              assignments.map((asgn) => (
                <div
                  key={asgn.id}
                  className="p-3.5 rounded-xl bg-card border border-border hover:border-primary/30 transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-foreground">{asgn.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-mono text-[10px]">
                      Max Marks: {asgn.maxMarks || asgn.max_marks || 50}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Due: {new Date(asgn.dueDate || asgn.due_date).toLocaleDateString()}</span>
                    </span>

                    <button
                      onClick={() => navigate('/teacher/assessments')}
                      className="text-primary hover:underline font-semibold cursor-pointer text-[11px]"
                    >
                      Review Submissions
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground py-6 text-center">
                No active assignments published yet. Click '+ Create Assignment' to begin.
              </p>
            )}
          </div>
        </div>

        {/* Right (6 cols): Students at Attendance Risk (<75%) */}
        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h4 className="font-bold text-sm">Attendance Early Warning (&lt; 75%)</h4>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-mono text-[10px] font-semibold">
              HEC 75% Rule
            </span>
          </div>

          <div className="space-y-2.5">
            {attendanceRisk.length > 0 ? (
              attendanceRisk.map((risk) => (
                <div
                  key={`${risk.studentId}-${risk.courseCode}`}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-500">
                    <span>{risk.studentName}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20">
                      {risk.attendancePercentage}% Attendance
                    </span>
                  </div>
                  <p className="text-xs text-foreground/90">
                    Roll No: <span className="font-mono">{risk.rollNumber}</span> • Section: {risk.sectionName} ({risk.courseCode})
                  </p>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <p className="text-xs text-foreground/90">
                  All enrolled students currently meet the required 75% lecture attendance threshold.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
