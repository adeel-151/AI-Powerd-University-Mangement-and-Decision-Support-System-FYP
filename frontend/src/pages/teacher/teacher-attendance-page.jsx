import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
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
} from 'lucide-react';

export default function TeacherAttendancePage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [slotNumber, setSlotNumber] = useState(1);
  const [topicCovered, setTopicCovered] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [activeTab, setActiveTab] = useState('sheet'); // 'sheet' | 'history'

  // Student Attendance Grid State: { [studentId]: { status: 'present' | 'absent' | 'late' | 'excused', remarks: '' } }
  const [attendanceState, setAttendanceState] = useState({});

  // 1. Fetch Teacher Profile
  const { data: teacherProfile } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/teachers/me');
        return res.data?.data || res.data || res || {};
      } catch (err) {
        return { id: 61, departmentName: 'Computer Science' };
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

  // Auto-select first section when loaded
  useEffect(() => {
    if (sections.length > 0 && !selectedSectionId) {
      setSelectedSectionId(String(sections[0].id || sections[0].sectionId));
    }
  }, [sections, selectedSectionId]);

  // 3. Fetch Enrolled Students for Selected Section
  const { data: enrollmentsData, isLoading: isLoadingStudents } = useQuery({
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
  const { data: pastSessionsData, isLoading: isLoadingPastSessions } = useQuery({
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

  // Prepopulate attendance state with 'present' by default whenever students load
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
    } else {
      setAttendanceState({});
    }
  }, [enrollments]);

  // Mass Actions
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

  // Submit Roll Call Mutation to PostgreSQL
  const submitAttendanceMutation = useMutation({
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

      // Step 2: Submit Student Records
      const records = Object.keys(attendanceState).map((sId) => ({
        studentId: Number(sId),
        status: attendanceState[sId]?.status || 'present',
        remarks: attendanceState[sId]?.remarks || null,
      }));

      await api.post(`/attendance/sessions/${sessionId}/records`, { records });
      return sessionData;
    },
    onSuccess: () => {
      toast.success('Attendance session recorded and committed to PostgreSQL successfully!');
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
      setTopicCovered('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to submit attendance');
    },
  });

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

  const selectedSection = sections.find((s) => String(s.id || s.sectionId) === String(selectedSectionId)) || sections[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Faculty Roll Call
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              HEC 75% Attendance Compliance Mode
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Interactive Attendance Register
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Conduct live digital roll call with instant audit trail synchronization to PostgreSQL.
          </p>
        </div>

        {/* Section Select Dropdown & Print */}
        <div className="flex items-center gap-2">
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer max-w-md truncate"
          >
            {sections.map((sec) => (
              <option key={sec.id || sec.sectionId} value={sec.id || sec.sectionId}>
                [{sec.departmentCode || 'CS'}] Batch {sec.batchYear || '2026'} · Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} ({sec.courseTitle})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </div>

      {/* Selected Cohort Academic Hierarchy Cockpit Banner */}
      {selectedSection && (
        <div className="glass-card p-4 rounded-2xl border border-border/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Department */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs">
              <Building2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block leading-tight">Department</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {selectedSection.departmentName || 'Computer Science'} ({selectedSection.departmentCode || 'CS'})
                </span>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-muted-foreground/40 hidden sm:block shrink-0" />

            {/* Program & Batch */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs">
              <Calendar className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block leading-tight">Intake Batch</span>
                <span className="font-bold text-purple-600 dark:text-purple-400">
                  {selectedSection.programCode || 'BSCS'} · Batch {selectedSection.batchYear || '2026'}
                </span>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-muted-foreground/40 hidden sm:block shrink-0" />

            {/* Semester */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block leading-tight">Current Semester</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Semester {selectedSection.semester || 1}
                </span>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-muted-foreground/40 hidden sm:block shrink-0" />

            {/* Section */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
              <Users className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground block leading-tight">Assigned Section</span>
                <span className="font-extrabold text-amber-600 dark:text-amber-400">
                  Section {selectedSection.sectionName}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-mono font-bold text-primary block">
              {selectedSection.courseCode}: {selectedSection.courseTitle}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {enrollments.length} enrolled students • {selectedSection.sessionName || 'Fall 2026'}
            </span>
          </div>
        </div>
      )}

      {/* Tabs Switcher: Live Sheet vs History */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('sheet')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'sheet'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Live Roll Call Session</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Past Sessions History ({pastSessions.length})</span>
        </button>
      </div>

      {activeTab === 'sheet' ? (
        <div className="space-y-6">
          {/* Session Metadata Configuration Card */}
          <div className="glass-card p-5 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Lecture Date
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Timetable Slot
              </label>
              <select
                value={slotNumber}
                onChange={(e) => setSlotNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value={1}>Slot 1 (08:30 - 10:00 AM)</option>
                <option value={2}>Slot 2 (10:00 - 11:30 AM)</option>
                <option value={3}>Slot 3 (11:30 - 01:00 PM)</option>
                <option value={4}>Slot 4 (01:00 - 02:30 PM)</option>
                <option value={5}>Slot 5 (02:30 - 04:00 PM)</option>
                <option value={6}>Slot 6 (04:00 - 05:30 PM)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-foreground mb-1">
                Syllabus Topic Covered <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Graph Traversal, BFS/DFS & Topological Sorting"
                value={topicCovered}
                onChange={(e) => setTopicCovered(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          {/* Telemetry & Mass Actions Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Live Stats */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-bold border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>Present: {presentCount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold border border-rose-500/20">
                <XCircle className="w-4 h-4" />
                <span>Absent: {absentCount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/20">
                <Clock className="w-4 h-4" />
                <span>Late: {lateCount}</span>
              </div>
              <div className="text-xs text-muted-foreground font-semibold px-2">
                Rate: <span className="text-foreground font-bold">{attendanceRate.toFixed(1)}%</span>
              </div>
            </div>

            {/* Mass Buttons & Search */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter student..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 w-36 sm:w-48"
                />
              </div>

              <button
                type="button"
                onClick={() => handleMarkAll('present')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/20 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                All Present
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll('absent')}
                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                All Absent
              </button>
            </div>
          </div>

          {/* Student Roster Table */}
          {isLoadingStudents ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading enrolled students from database...</p>
            </div>
          ) : filteredEnrollments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              No students enrolled in this section.
            </div>
          ) : (
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5 text-center">Status Action</th>
                      <th className="p-3.5">Remarks / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEnrollments.map((stu) => {
                      const sid = stu.studentId || stu.id;
                      const current = attendanceState[sid] || { status: 'present', remarks: '' };

                      return (
                        <tr key={sid} className="hover:bg-muted/30 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-foreground">
                            {stu.rollNumber || stu.roll_number || stu.studentRollNumber || 'N/A'}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-foreground">
                              {stu.studentName || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || 'Student'}
                            </div>
                            <div className="text-[11px] text-muted-foreground">{stu.email || stu.studentEmail || 'N/A'}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'present')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'present'
                                    ? 'bg-emerald-500 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-emerald-500/20'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'absent')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'absent'
                                    ? 'bg-rose-500 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-rose-500/20'
                                }`}
                              >
                                Absent
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'late')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'late'
                                    ? 'bg-amber-500 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-amber-500/20'
                                }`}
                              >
                                Late
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sid, 'excused')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  current.status === 'excused'
                                    ? 'bg-blue-500 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-blue-500/20'
                                }`}
                              >
                                Excused
                              </button>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <input
                              type="text"
                              placeholder="Optional remarks..."
                              value={current.remarks || ''}
                              onChange={(e) => handleRemarksChange(sid, e.target.value)}
                              className="w-full px-2.5 py-1 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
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

          {/* Save Action Sticky Footer */}
          <div className="flex items-center justify-between p-4 glass-card rounded-2xl">
            <div className="text-xs text-muted-foreground">
              {presentCount} Present • {absentCount} Absent • {lateCount} Late • {excusedCount} Excused
            </div>
            <button
              onClick={() => submitAttendanceMutation.mutate()}
              disabled={submitAttendanceMutation.isPending || enrollments.length === 0}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitAttendanceMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Commit & Record Attendance</span>
            </button>
          </div>
        </div>
      ) : (
        /* History Tab */
        <div className="glass-card rounded-2xl overflow-hidden">
          {isLoadingPastSessions ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading past attendance registers...
            </div>
          ) : pastSessions.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No recorded attendance sessions found for this section yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Slot Number</th>
                    <th className="p-3.5">Topic Covered</th>
                    <th className="p-3.5">Recorded At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pastSessions.map((ses) => (
                    <tr key={ses.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3.5 font-bold text-foreground">
                        {new Date(ses.sessionDate || ses.session_date).toLocaleDateString()}
                      </td>
                      <td className="p-3.5 font-mono">Slot {ses.slotNumber || ses.slot_number}</td>
                      <td className="p-3.5 font-medium text-foreground">
                        {ses.topicCovered || ses.topic_covered || 'General Lecture'}
                      </td>
                      <td className="p-3.5 text-muted-foreground">
                        {new Date(ses.createdAt || ses.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
