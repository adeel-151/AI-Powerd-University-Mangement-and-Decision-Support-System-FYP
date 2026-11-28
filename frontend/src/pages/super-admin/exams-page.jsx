import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { confirmAction } from '../../components/common/confirm-dialog';
import {
  FileSpreadsheet,
  Calendar,
  Clock,
  MapPin,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Printer,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Users,
  Layers,
  GraduationCap,
  Sparkles,
  BookOpen,
  X,
  Loader2,
  Send,
  Eye,
  AlertCircle,
  Check,
} from 'lucide-react';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../../components/common/brand-logo';

export default function ExamsPage() {
  const queryClient = useQueryClient();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedExamType, setSelectedExamType] = useState('all');
  const [selectedPublished, setSelectedPublished] = useState('all');
  const [page, setPage] = useState(1);

  // Modals & Drawers State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Schedule Form State
  const [formSectionId, setFormSectionId] = useState('');
  const [formCourseId, setFormCourseId] = useState('');
  const [formExamType, setFormExamType] = useState('midterm');
  const [formTitle, setFormTitle] = useState('');
  const [formExamDate, setFormExamDate] = useState('2026-11-20');
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('12:00');
  const [formRoomId, setFormRoomId] = useState('');
  const [formTotalMarks, setFormTotalMarks] = useState('100');
  const [formWeightage, setFormWeightage] = useState('25');
  const [formIsPublished, setFormIsPublished] = useState(true);

  // Real-time Clash Verification State
  const [clashState, setClashState] = useState(null); // { checking: bool, hasConflict: bool, roomClashes: [], sectionClashes: [] }

  // 1. Fetch Examination Telemetry Metrics
  const { data: statsData, isLoading: isLoadingStats, refetch: refetchStats } = useQuery({
    queryKey: ['exams-stats'],
    queryFn: async () => {
      const res = await api.get('/exams/stats');
      return res?.data?.data || null;
    },
    staleTime: 30000,
  });

  // 2. Fetch Exams List with Pagination & Filters
  const {
    data: examsData,
    isLoading: isLoadingExams,
    refetch: refetchExams,
    isFetching,
  } = useQuery({
    queryKey: ['exams-list', page, selectedDepartment, selectedExamType, selectedPublished, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (selectedDepartment !== 'all') params.append('departmentId', selectedDepartment);
      if (selectedExamType !== 'all') params.append('examType', selectedExamType);
      if (selectedPublished !== 'all') params.append('isPublished', selectedPublished);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const res = await api.get(`/exams?${params.toString()}`);
      return res?.data || { data: [], pagination: {} };
    },
    staleTime: 15000,
  });

  // 3. Fetch Supporting Data: Departments, Courses, Sections, Rooms
  const { data: departments = [] } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      const list = res?.data?.data || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['courses-list', selectedDepartment],
    queryFn: async () => {
      const res = await api.get('/courses');
      const list = res?.data?.data || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const { data: sections = [] } = useQuery({
    queryKey: ['sections-list'],
    queryFn: async () => {
      const res = await api.get('/sections');
      const list = res?.data?.data || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms-list'],
    queryFn: async () => {
      const res = await api.get('/rooms');
      const list = res?.data?.data || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });

  // Filter sections by selected course in modal
  const filteredSectionsForForm = useMemo(() => {
    if (!formCourseId) return sections;
    return sections.filter((s) => String(s.courseId) === String(formCourseId));
  }, [sections, formCourseId]);

  // Check Clashes Mutation
  const checkClashMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/exams/conflict-check', payload);
      return res?.data?.data || { hasConflict: false };
    },
    onSuccess: (data) => {
      setClashState(data);
    },
  });

  // Trigger real-time clash check
  const handleVerifyClash = (roomId, secId, date, start, end, excludeId = null) => {
    if (!secId || !date || !start || !end) return;
    setClashState({ checking: true });
    checkClashMutation.mutate({
      roomId: roomId ? Number(roomId) : null,
      sectionId: Number(secId),
      examDate: date,
      startTime: start,
      endTime: end,
      excludeExamId: excludeId ? Number(excludeId) : null,
    });
  };

  // Schedule / Update Exam Mutation
  const saveExamMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingExam) {
        return api.put(`/exams/${editingExam.id}`, payload);
      }
      return api.post('/exams', payload);
    },
    onSuccess: () => {
      toast.success(editingExam ? 'Examination schedule updated!' : 'Examination scheduled successfully!');
      queryClient.invalidateQueries({ queryKey: ['exams-list'] });
      queryClient.invalidateQueries({ queryKey: ['exams-stats'] });
      closeScheduleModal();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || err.message || 'Failed to save examination schedule');
    },
  });

  // Toggle Publish Mutation
  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, isPublished }) => {
      return api.patch(`/exams/${id}/publish`, { isPublished });
    },
    onSuccess: () => {
      toast.success('Examination publication status updated');
      queryClient.invalidateQueries({ queryKey: ['exams-list'] });
      queryClient.invalidateQueries({ queryKey: ['exams-stats'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to update publication status');
    },
  });

  // Delete Exam Mutation
  const deleteExamMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/exams/${id}`);
    },
    onSuccess: () => {
      toast.success('Examination removed from datesheet');
      queryClient.invalidateQueries({ queryKey: ['exams-list'] });
      queryClient.invalidateQueries({ queryKey: ['exams-stats'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to delete examination');
    },
  });

  const openScheduleModal = (exam = null) => {
    if (exam) {
      setEditingExam(exam);
      setFormSectionId(String(exam.sectionId || ''));
      setFormCourseId(String(exam.courseId || ''));
      setFormExamType(exam.examType || 'midterm');
      setFormTitle(exam.title || '');
      setFormExamDate(exam.examDate ? String(exam.examDate).slice(0, 10) : '2026-11-20');
      setFormStartTime(exam.startTime ? String(exam.startTime).slice(0, 5) : '09:00');
      setFormEndTime(exam.endTime ? String(exam.endTime).slice(0, 5) : '12:00');
      setFormRoomId(exam.roomId ? String(exam.roomId) : '');
      setFormTotalMarks(String(exam.totalMarks || '100'));
      setFormWeightage(String(exam.weightagePercent || '25'));
      setFormIsPublished(Boolean(exam.isPublished));
      handleVerifyClash(exam.roomId, exam.sectionId, exam.examDate, exam.startTime, exam.endTime, exam.id);
    } else {
      setEditingExam(null);
      setFormSectionId(sections[0]?.id ? String(sections[0].id) : '');
      setFormCourseId(sections[0]?.courseId ? String(sections[0].courseId) : '');
      setFormExamType('midterm');
      setFormTitle('Midterm Examination Fall 2026');
      setFormExamDate('2026-11-20');
      setFormStartTime('09:00');
      setFormEndTime('12:00');
      setFormRoomId(rooms[0]?.id ? String(rooms[0].id) : '');
      setFormTotalMarks('100');
      setFormWeightage('25');
      setFormIsPublished(true);
      setClashState(null);
    }
    setIsScheduleModalOpen(true);
  };

  const closeScheduleModal = () => {
    setIsScheduleModalOpen(false);
    setEditingExam(null);
    setClashState(null);
  };

  const handleSubmitSchedule = (e) => {
    e.preventDefault();
    if (!formSectionId) {
      toast.error('Please select a course class section');
      return;
    }
    if (!formTitle.trim()) {
      toast.error('Please enter an exam title');
      return;
    }
    if (formEndTime <= formStartTime) {
      toast.error('End time must be after start time');
      return;
    }

    saveExamMutation.mutate({
      sectionId: Number(formSectionId),
      examType: formExamType,
      title: formTitle.trim(),
      examDate: formExamDate,
      startTime: formStartTime,
      endTime: formEndTime,
      roomId: formRoomId ? Number(formRoomId) : null,
      totalMarks: Number(formTotalMarks),
      weightagePercent: Number(formWeightage),
      isPublished: formIsPublished,
    });
  };

  const examsList = examsData?.data || [];
  const pagination = examsData?.pagination || {};

  return (
    <div className="space-y-7 animate-in fade-in duration-200 pb-12">
      {/* ================================================================= */}
      {/* SECTION 1: HEADER & CENTRAL CONTROLLER DESK                       */}
      {/* ================================================================= */}
      <div className="bento-card p-6 sm:p-7 bg-card/90 backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-l from-primary/15 via-[#16345C]/10 to-transparent pointer-events-none rounded-full blur-2xl" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-[#10A6A6] via-teal-700 to-[#16345C] text-white flex items-center justify-center shadow-lg shadow-teal-500/25 shrink-0 border border-white/10">
              <FileSpreadsheet className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
                  Central Examination Desk
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  Controller of Exams • HEC Compliant
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Institutional examination datesheets, automated room clash detection, and hall seating allocation.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate('/admin/proctoring')}
              className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span>Live AI Proctoring</span>
            </button>

            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-card border border-border hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4 text-primary" />
              <span>Print Consolidated Datesheet</span>
            </button>

            <button
              onClick={() => openScheduleModal(null)}
              className="px-4 py-2.5 rounded-xl bg-primary hover:opacity-95 text-primary-foreground text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-primary/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Examination</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 2: TELEMETRY METRIC CARDS                                 */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bento-card p-5 space-y-1 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Total Scheduled Papers</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.totalExams?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-muted-foreground">Across all programs & sessions</div>
        </div>

        <div className="bento-card p-5 space-y-1 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Published Datesheets</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.publishedExams?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            Visible on student admit slips
          </div>
        </div>

        <div className="bento-card p-5 space-y-1 border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Midterm Examinations</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.midtermCount?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-muted-foreground">Fall 2026 Academic Term</div>
        </div>

        <div className="bento-card p-5 space-y-1 border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Upcoming in 14 Days</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.upcoming14Days?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-purple-500 font-medium">Invigilation duty roster ready</div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 3: SEARCH & MULTI-DIMENSIONAL FILTERS                     */}
      {/* ================================================================= */}
      <div className="bento-card p-4 sm:p-5 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by course code, title, or exam..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border focus:border-primary focus:ring-1 focus:ring-primary text-xs outline-none transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Department Filter */}
          <select
            value={selectedDepartment}
            onChange={(e) => {
              setSelectedDepartment(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl bg-card border border-border text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>

          {/* Exam Type Filter */}
          <select
            value={selectedExamType}
            onChange={(e) => {
              setSelectedExamType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl bg-card border border-border text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
          >
            <option value="all">All Exam Types</option>
            <option value="midterm">Midterm</option>
            <option value="final">Final Exam</option>
            <option value="lab_exam">Lab Exam</option>
            <option value="quiz">Quiz</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedPublished}
            onChange={(e) => {
              setSelectedPublished(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl bg-card border border-border text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="true">Published</option>
            <option value="false">Draft / Unscheduled</option>
          </select>

          <button
            onClick={() => {
              refetchExams();
              refetchStats();
            }}
            className="p-2.5 rounded-xl bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Refresh examination registry"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 4: MAIN EXAMINATION DATESHEET REGISTRY TABLE              */}
      {/* ================================================================= */}
      <div className="bento-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-base text-foreground">Examination Datesheet Matrix</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-muted text-muted-foreground">
              {pagination.total || examsList.length} Records
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Page {pagination.page || page} of {pagination.totalPages || 1}
          </span>
        </div>

        {isLoadingExams ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">Loading examination schedules...</p>
          </div>
        ) : examsList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto opacity-40" />
            <h4 className="font-bold text-sm text-foreground">No Examinations Found</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No examination slots match the selected criteria. Click "Schedule Examination" to add datesheet papers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Exam Title & Course</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Venue & Capacity</th>
                  <th className="py-3 px-4 text-center">Marks / Weight</th>
                  <th className="py-3 px-4 text-center">Publication Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {examsList.map((exam) => {
                  const dateStr = exam.examDate
                    ? new Date(exam.examDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                    : 'TBD';
                  const timeStr = `${exam.startTime ? String(exam.startTime).slice(0, 5) : '09:00'} - ${exam.endTime ? String(exam.endTime).slice(0, 5) : '12:00'}`;

                  const typeBadgeColor = {
                    midterm: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
                    final: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
                    lab_exam: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
                    quiz: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
                  }[exam.examType] || 'bg-muted text-muted-foreground border-border';

                  return (
                    <tr key={exam.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-foreground">{exam.title}</div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-primary">{exam.courseCode}</span>
                          <span>•</span>
                          <span className="truncate max-w-[200px]">{exam.courseTitle}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                        <span className="px-2 py-0.5 rounded bg-muted/60 border border-border/80">
                          Sec {exam.sectionName}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${typeBadgeColor}`}>
                          {exam.examType}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{dateStr}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{timeStr}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{exam.roomNumber ? `Hall ${exam.roomNumber}` : 'Unassigned Room'}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {exam.building || 'Main Campus'} • {exam.enrolledStudentsCount || 0} Students
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="font-bold text-foreground font-mono">{exam.totalMarks} Marks</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{exam.weightagePercent}% Weight</div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() =>
                            togglePublishMutation.mutate({
                              id: exam.id,
                              isPublished: !exam.isPublished,
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                            exam.isPublished
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                              : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
                          }`}
                          title="Click to toggle student admit slip visibility"
                        >
                          {exam.isPublished ? '● Published' : '○ Draft'}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openScheduleModal(exam)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                            title="Edit schedule slot"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              if (
                                await confirmAction({
                                  title: 'Remove Examination Slot',
                                  description: `Remove examination slot "${exam.title}" from the institutional examination timetable?`,
                                  confirmText: 'Remove Exam',
                                  variant: 'danger',
                                })
                              ) {
                                deleteExamMutation.mutate(exam.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete exam"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between text-xs">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-card border border-border disabled:opacity-40 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Previous
            </button>
            <span className="text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg bg-card border border-border disabled:opacity-40 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* MODAL 1: SCHEDULE / EDIT EXAMINATION WITH REAL-TIME CLASH CHECK   */}
      {/* ================================================================= */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl relative my-auto flex flex-col overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingExam ? 'Edit Examination Schedule' : 'Schedule New Examination Paper'}
                  </h3>
                  <p className="text-xs text-slate-500">Automated conflict & hall double-booking prevention</p>
                </div>
              </div>
              <button
                onClick={closeScheduleModal}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSchedule} className="p-5 sm:p-6 space-y-4 bg-white text-slate-900">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Course Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Course Catalog</label>
                  <select
                    value={formCourseId}
                    onChange={(e) => {
                      setFormCourseId(e.target.value);
                      const sec = sections.find((s) => String(s.courseId) === e.target.value);
                      if (sec) {
                        setFormSectionId(String(sec.id));
                        handleVerifyClash(formRoomId, sec.id, formExamDate, formStartTime, formEndTime, editingExam?.id);
                      }
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-medium outline-none focus:border-slate-800"
                  >
                    <option value="">Select Course...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode} - {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Section Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Class Section</label>
                  <select
                    required
                    value={formSectionId}
                    onChange={(e) => {
                      setFormSectionId(e.target.value);
                      handleVerifyClash(formRoomId, e.target.value, formExamDate, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-medium outline-none focus:border-slate-800"
                  >
                    <option value="">Select Section...</option>
                    {filteredSectionsForForm.map((s) => (
                      <option key={s.id} value={s.id}>
                        Section {s.sectionName} (Cap: {s.maxCapacity || 50})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title & Exam Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Examination Title</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Midterm Examination Fall 2026"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Exam Category</label>
                  <select
                    value={formExamType}
                    onChange={(e) => setFormExamType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-medium outline-none focus:border-slate-800"
                  >
                    <option value="midterm">Midterm (20-30%)</option>
                    <option value="final">Final Exam (40-50%)</option>
                    <option value="lab_exam">Lab Practical (20%)</option>
                    <option value="quiz">Quiz / Sessional (10%)</option>
                  </select>
                </div>
              </div>

              {/* Date, Start Time, End Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Exam Date</label>
                  <input
                    type="date"
                    required
                    value={formExamDate}
                    onChange={(e) => {
                      setFormExamDate(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, e.target.value, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Start Time</label>
                  <input
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(e) => {
                      setFormStartTime(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, formExamDate, e.target.value, formEndTime, editingExam?.id);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">End Time</label>
                  <input
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(e) => {
                      setFormEndTime(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, formExamDate, formStartTime, e.target.value, editingExam?.id);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              {/* Examination Hall & Marks */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Examination Hall / Room</label>
                  <select
                    value={formRoomId}
                    onChange={(e) => {
                      setFormRoomId(e.target.value);
                      handleVerifyClash(e.target.value, formSectionId, formExamDate, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-medium outline-none focus:border-slate-800"
                  >
                    <option value="">No Room Allocated</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.roomNumber} ({r.building}) - Cap: {r.capacity}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={formTotalMarks}
                    onChange={(e) => setFormTotalMarks(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Weightage %</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formWeightage}
                    onChange={(e) => setFormWeightage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              {/* REAL-TIME CLASH DETECTION BANNER */}
              {clashState && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-1.5 transition-all ${
                    clashState.checking
                      ? 'bg-slate-50 border-slate-200 text-slate-600'
                      : clashState.hasConflict
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {clashState.checking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                        <span>Evaluating room & section schedules across university...</span>
                      </>
                    ) : clashState.hasConflict ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Schedule Conflict Detected!</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Clear Slot: Zero room or student clashes detected.</span>
                      </>
                    )}
                  </div>

                  {!clashState.checking && clashState.hasConflict && (
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-rose-700">
                      {clashState.roomClashes?.map((rc, idx) => (
                        <li key={idx}>
                          Room Conflict: Hall {rc.roomNumber} is already booked for "{rc.title}" ({rc.startTime?.slice(0, 5)} - {rc.endTime?.slice(0, 5)}).
                        </li>
                      ))}
                      {clashState.sectionClashes?.map((sc, idx) => (
                        <li key={idx}>
                          Section Conflict: Section {sc.sectionName} already has "{sc.title}" scheduled at that time.
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Publish Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="publishToggle"
                  checked={formIsPublished}
                  onChange={(e) => setFormIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-slate-900 border-slate-300 focus:ring-slate-900 cursor-pointer"
                />
                <label htmlFor="publishToggle" className="text-xs font-semibold text-slate-800 cursor-pointer select-none">
                  Publish to Student Examination Slips Immediately
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={closeScheduleModal}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveExamMutation.isPending || clashState?.hasConflict}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md disabled:opacity-50 transition-all cursor-pointer flex items-center gap-2"
                >
                  {saveExamMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingExam ? 'Save Changes' : 'Confirm & Schedule'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: PRINTABLE CONSOLIDATED DATESHEET MATRIX MODAL            */}
      {/* ================================================================= */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl relative my-auto flex flex-col max-h-[92vh] overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between no-print bg-white">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-slate-900" />
                <h3 className="font-extrabold text-base text-slate-900">Consolidated Examination Datesheet</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => printElementById('printable-consolidated-datesheet', 'UniSmart_AI_Datesheet_Fall_2026')}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Datesheet</span>
                </button>
                <button
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto bg-slate-50">
              <div
                id="printable-consolidated-datesheet"
                className="bg-white text-slate-900 border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl select-text"
              >
                <div className="text-center pb-4 border-b-2 border-slate-300 space-y-1.5">
                  <div className="flex justify-center mb-1">
                    <BrandLogo theme="light" className="h-9 w-auto" />
                  </div>
                  <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                    Office of the Controller of Examinations
                  </h2>
                  <p className="text-xs text-slate-600 font-bold uppercase tracking-widest">
                    Consolidated Examination Schedule • Fall 2026 Term
                  </p>
                </div>

                <table className="w-full text-left text-xs border border-slate-300">
                  <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5 border-r border-slate-200">Date & Time</th>
                      <th className="p-2.5 border-r border-slate-200">Course Code & Title</th>
                      <th className="p-2.5 border-r border-slate-200">Section</th>
                      <th className="p-2.5 border-r border-slate-200">Venue / Hall</th>
                      <th className="p-2.5 border-r border-slate-200">Type</th>
                      <th className="p-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {examsList.map((ex, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 border-r border-slate-200 font-medium">
                          {ex.examDate ? new Date(ex.examDate).toLocaleDateString('en-GB') : 'TBD'}{' '}
                          <span className="text-[10px] text-slate-500 font-mono block">
                            {ex.startTime?.slice(0, 5)} - {ex.endTime?.slice(0, 5)}
                          </span>
                        </td>
                        <td className="p-2.5 border-r border-slate-200 font-bold">
                          {ex.courseCode} - {ex.courseTitle}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 font-mono">Sec {ex.sectionName}</td>
                        <td className="p-2.5 border-r border-slate-200 font-medium">{ex.roomNumber ? `Hall ${ex.roomNumber}` : 'TBD'}</td>
                        <td className="p-2.5 border-r border-slate-200 uppercase font-semibold text-[10px]">{ex.examType}</td>
                        <td className="p-2.5 text-center font-bold text-emerald-700 text-[10px]">
                          {ex.isPublished ? 'PUBLISHED' : 'DRAFT'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
