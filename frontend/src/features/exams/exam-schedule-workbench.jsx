import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { confirmAction } from '../../components/common/confirm-dialog';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDate, formatTime12 } from '../../lib/formatters';
import { QUERY_KEYS } from '../../lib/query-keys';
import {
  FileSpreadsheet,
  Calendar,
  Clock,
  MapPin,
  Search,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Printer,
  ShieldAlert,
  Layers,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { printElementById } from '../../lib/print-document';
import { BrandLogo } from '../../components/common/brand-logo';

export default function ExamScheduleWorkbench({
  scopedDepartmentId = null,
  departmentName = null,
  isSuperAdmin = false,
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedDepartment, setSelectedDepartment] = useState(
    scopedDepartmentId ? String(scopedDepartmentId) : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamType, setSelectedExamType] = useState('all');
  const [selectedPublished, setSelectedPublished] = useState('all');
  const [page, setPage] = useState(1);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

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
  const [clashState, setClashState] = useState(null);

  const listQueryKey = isSuperAdmin ? QUERY_KEYS.EXAMS_LIST : QUERY_KEYS.DEPT_EXAMS_LIST;
  const statsQueryKey = isSuperAdmin ? 'exams-stats' : 'dept-exams-stats';
  const effectiveDeptId = scopedDepartmentId
    ? String(scopedDepartmentId)
    : selectedDepartment !== 'all'
    ? selectedDepartment
    : '';

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key !== 'Escape') return;
      if (isScheduleModalOpen) setIsScheduleModalOpen(false);
      if (isPrintModalOpen) setIsPrintModalOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isScheduleModalOpen, isPrintModalOpen]);

  // 1. Fetch Stats
  const {
    data: statsData,
    isLoading: isLoadingStats,
    refetch: refetchStats,
  } = useQuery({
    queryKey: [statsQueryKey, effectiveDeptId || 'all'],
    queryFn: async () => {
      const url = effectiveDeptId ? `/exams/stats?departmentId=${effectiveDeptId}` : '/exams/stats';
      const res = await api.get(url);
      return res?.data ?? res ?? {};
    },
  });

  // 2. Fetch Exams Registry
  const {
    data: examsResult,
    isLoading: isLoadingExams,
    isError: isExamsError,
    error: examsError,
    refetch: refetchExams,
    isFetching,
  } = useQuery({
    queryKey: [listQueryKey, page, searchQuery, effectiveDeptId, selectedExamType, selectedPublished],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (searchQuery) params.append('search', searchQuery);
      if (effectiveDeptId) params.append('departmentId', effectiveDeptId);
      if (selectedExamType !== 'all') params.append('examType', selectedExamType);
      if (selectedPublished !== 'all') params.append('isPublished', selectedPublished);

      const res = await api.get(`/exams?${params.toString()}`);
      const items = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res)
        ? res
        : [];
      const pagination = res?.pagination || res?.data?.pagination || {
        page,
        total: items.length,
        totalPages: 1,
      };
      return { data: items, pagination };
    },
  });

  // 3. Reference Data (with limit=100 so dropdowns aren't truncated at 10!)
  const { data: departments = [] } = useQuery({
    queryKey: ['departments-list', 'exams-filter'],
    queryFn: async () => {
      const res = await api.get('/departments?limit=100');
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
    enabled: isSuperAdmin && !scopedDepartmentId,
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['courses-list', scopedDepartmentId || selectedDepartment || 'all'],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '100' });
      if (scopedDepartmentId) params.append('departmentId', String(scopedDepartmentId));
      else if (selectedDepartment !== 'all') params.append('departmentId', selectedDepartment);
      const res = await api.get(`/courses?${params.toString()}`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
  });

  const { data: sections = [] } = useQuery({
    queryKey: ['sections-list', scopedDepartmentId || 'all'],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '100' });
      if (scopedDepartmentId) params.append('departmentId', String(scopedDepartmentId));
      const res = await api.get(`/sections?${params.toString()}`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms-list', 'exams'],
    queryFn: async () => {
      const res = await api.get('/rooms?limit=100');
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
  });

  const deptCourseIds = useMemo(() => new Set(courses.map((c) => String(c.id))), [courses]);

  const filteredSectionsForForm = useMemo(() => {
    if (formCourseId) {
      return sections.filter((s) => String(s.courseId) === String(formCourseId));
    }
    if (scopedDepartmentId && deptCourseIds.size > 0) {
      return sections.filter((s) => deptCourseIds.has(String(s.courseId)));
    }
    return sections;
  }, [sections, formCourseId, scopedDepartmentId, deptCourseIds]);

  const checkClashMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/exams/conflict-check', payload);
      return res?.data ?? res ?? { hasConflict: false };
    },
    onSuccess: (data) => {
      setClashState(data);
    },
    onError: (err) => {
      setClashState({
        hasConflict: false,
        error: getErrorMessage(err, 'Unable to verify room and section clashes right now'),
      });
    },
  });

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

  const closeScheduleModal = () => {
    setIsScheduleModalOpen(false);
    setEditingExam(null);
    setClashState(null);
  };

  const saveExamMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingExam) {
        return api.put(`/exams/${editingExam.id}`, payload);
      }
      return api.post('/exams', payload);
    },
    onSuccess: () => {
      toast.success(editingExam ? 'Examination schedule updated!' : 'Examination scheduled successfully!');
      queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      queryClient.invalidateQueries({ queryKey: [statsQueryKey] });
      closeScheduleModal();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to save examination schedule'));
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, isPublished }) => {
      return api.patch(`/exams/${id}/publish`, { isPublished });
    },
    onSuccess: () => {
      toast.success('Examination publication status updated');
      queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      queryClient.invalidateQueries({ queryKey: [statsQueryKey] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update publication status'));
    },
  });

  const deleteExamMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/exams/${id}`);
    },
    onSuccess: () => {
      toast.success('Examination removed from datesheet');
      queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      queryClient.invalidateQueries({ queryKey: [statsQueryKey] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to delete examination'));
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
      const defaultSection = filteredSectionsForForm[0] || sections[0] || null;
      setEditingExam(null);
      setFormSectionId(defaultSection?.id ? String(defaultSection.id) : '');
      setFormCourseId(defaultSection?.courseId ? String(defaultSection.courseId) : courses[0]?.id ? String(courses[0].id) : '');
      setFormExamType('midterm');
      setFormTitle('Midterm Examination');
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

  const examsList = examsResult?.data || [];
  const pagination = examsResult?.pagination || {};
  const proctoringRoute = isSuperAdmin ? '/admin/proctoring' : '/dept-admin/proctoring';

  return (
    <div className="space-y-7 animate-in fade-in duration-200 pb-12">
      {/* SECTION 1: HEADER */}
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
                  {scopedDepartmentId ? `${departmentName || 'Department'} Examination Desk` : 'Central Examination Desk'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  {scopedDepartmentId ? 'Department Controller • HEC Compliant' : 'Controller of Exams • HEC Compliant'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Schedule midterm and final papers, verify room &amp; hall availability, prevent student clashes, and monitor live exam proctoring.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => navigate(proctoringRoute)}
              className="btn-soft-danger"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Live AI Proctoring</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="btn-secondary"
            >
              <Printer className="w-4 h-4 text-primary" />
              <span>Print Consolidated Datesheet</span>
            </button>

            <button
              type="button"
              onClick={() => openScheduleModal(null)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Examination</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 2: TELEMETRY METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bento-card p-5 space-y-1 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Total Scheduled Papers</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.totalExams?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {scopedDepartmentId ? 'Across department courses' : 'Across all programs & sessions'}
          </div>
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
          <div className="text-[11px] text-muted-foreground">Active Academic Term</div>
        </div>

        <div className="bento-card p-5 space-y-1 border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Upcoming in 14 Days</span>
            <Clock className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {isLoadingStats ? '...' : statsData?.upcoming14Days?.toLocaleString() || '0'}
          </div>
          <div className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
            Invigilation duty roster ready
          </div>
        </div>
      </div>

      {/* SECTION 3: SEARCH & FILTERS */}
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
          {isSuperAdmin && !scopedDepartmentId && (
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
          )}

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
            type="button"
            onClick={() => {
              refetchExams();
              refetchStats();
            }}
            className="p-2.5 rounded-xl bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Refresh examination registry"
            aria-label="Refresh examination registry"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* SECTION 4: EXAMINATION DATESHEET MATRIX TABLE */}
      <div className="bento-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-base text-foreground">Examination Datesheet Matrix</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-muted text-muted-foreground">
              {pagination.total ?? examsList.length} Records
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Page {pagination.page || page} of {pagination.totalPages || 1}
          </span>
        </div>

        {isLoadingExams ? (
          <div className="p-4">
            <TableSkeleton rows={6} cols={8} />
          </div>
        ) : isExamsError ? (
          <div className="p-12 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <h4 className="font-bold text-sm text-foreground">Unable to Load Examination Schedule</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {getErrorMessage(examsError, 'Please try refreshing the examination registry.')}
            </p>
            <button type="button" onClick={() => refetchExams()} className="btn-secondary btn-sm mx-auto">
              Retry
            </button>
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
                  <th className="py-3 px-4">Exam Title &amp; Course</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Venue &amp; Capacity</th>
                  <th className="py-3 px-4 text-center">Marks / Weight</th>
                  <th className="py-3 px-4 text-center">Publication Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {examsList.map((exam) => {
                  const dateStr = safeFormatDate(exam.examDate, 'TBD', 'en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  const timeStr = `${formatTime12(exam.startTime, '09:00 AM')} - ${formatTime12(exam.endTime, '12:00 PM')}`;

                  const typeBadgeColor =
                    {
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
                          type="button"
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
                            type="button"
                            onClick={() => openScheduleModal(exam)}
                            className="btn-icon-sm"
                            title="Edit schedule slot"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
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
                            className="btn-icon-sm hover:!text-rose-500 hover:!bg-rose-500/10"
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

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary btn-sm"
            >
              Previous
            </button>
            <span className="text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary btn-sm"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* MODAL 1: SCHEDULE / EDIT EXAM */}
      {isScheduleModalOpen && (
        <div
          onClick={closeScheduleModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingExam ? 'Edit Examination Schedule' : 'Schedule New Examination Paper'}
            className="modal-surface rounded-3xl w-full max-w-2xl relative my-auto flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-secondary text-foreground flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-foreground">
                    {editingExam ? 'Edit Examination Schedule' : 'Schedule New Examination Paper'}
                  </h3>
                  <p className="text-xs text-muted-foreground">Automated conflict &amp; hall double-booking prevention</p>
                </div>
              </div>
              <button type="button" onClick={closeScheduleModal} className="btn-icon-sm">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSchedule} className="p-5 sm:p-6 space-y-4 text-foreground">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Course Catalog</label>
                  <select
                    value={formCourseId}
                    onChange={(e) => {
                      setFormCourseId(e.target.value);
                      const sec = sections.find((s) => String(s.courseId) === e.target.value);
                      if (sec) {
                        setFormSectionId(String(sec.id));
                        handleVerifyClash(formRoomId, sec.id, formExamDate, formStartTime, formEndTime, editingExam?.id);
                      } else {
                        setFormSectionId('');
                      }
                    }}
                    className="input-pro text-xs font-medium cursor-pointer"
                  >
                    <option value="">Select Course...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode} - {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Class Section</label>
                  <select
                    required
                    value={formSectionId}
                    onChange={(e) => {
                      setFormSectionId(e.target.value);
                      handleVerifyClash(formRoomId, e.target.value, formExamDate, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="input-pro text-xs font-medium cursor-pointer"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Examination Title</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Midterm Examination"
                    className="input-pro text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Exam Category</label>
                  <select
                    value={formExamType}
                    onChange={(e) => setFormExamType(e.target.value)}
                    className="input-pro text-xs font-medium cursor-pointer"
                  >
                    <option value="midterm">Midterm (20-30%)</option>
                    <option value="final">Final Exam (40-50%)</option>
                    <option value="lab_exam">Lab Practical (20%)</option>
                    <option value="quiz">Quiz / Sessional (10%)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Exam Date</label>
                  <input
                    type="date"
                    required
                    value={formExamDate}
                    onChange={(e) => {
                      setFormExamDate(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, e.target.value, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="input-pro text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Start Time</label>
                  <input
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(e) => {
                      setFormStartTime(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, formExamDate, e.target.value, formEndTime, editingExam?.id);
                    }}
                    className="input-pro text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">End Time</label>
                  <input
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(e) => {
                      setFormEndTime(e.target.value);
                      handleVerifyClash(formRoomId, formSectionId, formExamDate, formStartTime, e.target.value, editingExam?.id);
                    }}
                    className="input-pro text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Examination Hall / Room</label>
                  <select
                    value={formRoomId}
                    onChange={(e) => {
                      setFormRoomId(e.target.value);
                      handleVerifyClash(e.target.value, formSectionId, formExamDate, formStartTime, formEndTime, editingExam?.id);
                    }}
                    className="input-pro text-xs font-medium cursor-pointer"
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
                  <label className="text-xs font-semibold text-foreground">Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={formTotalMarks}
                    onChange={(e) => setFormTotalMarks(e.target.value)}
                    className="input-pro text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Weightage %</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formWeightage}
                    onChange={(e) => setFormWeightage(e.target.value)}
                    className="input-pro text-xs"
                  />
                </div>
              </div>

              {clashState && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-1.5 transition-all ${
                    clashState.checking
                      ? 'bg-secondary border-border text-muted-foreground'
                      : clashState.error
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                      : clashState.hasConflict
                      ? 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {clashState.checking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        <span>Evaluating room &amp; section schedules...</span>
                      </>
                    ) : clashState.error ? (
                      <>
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{clashState.error}</span>
                      </>
                    ) : clashState.hasConflict ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>Schedule Conflict Detected!</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Clear Slot: Zero room or student clashes detected.</span>
                      </>
                    )}
                  </div>

                  {!clashState.checking && clashState.hasConflict && (
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-rose-600 dark:text-rose-400">
                      {clashState.roomClashes?.map((rc, idx) => (
                        <li key={rc.id || idx}>
                          Room Conflict: Hall {rc.roomNumber} is already booked for "{rc.title}" ({rc.startTime?.slice(0, 5)} - {rc.endTime?.slice(0, 5)}).
                        </li>
                      ))}
                      {clashState.sectionClashes?.map((sc, idx) => (
                        <li key={sc.id || idx}>
                          Section Conflict: Section {sc.sectionName} already has "{sc.title}" scheduled at that time.
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="publishToggle"
                  checked={formIsPublished}
                  onChange={(e) => setFormIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-primary border-border focus:ring-primary cursor-pointer"
                />
                <label htmlFor="publishToggle" className="text-xs font-semibold text-foreground cursor-pointer select-none">
                  Publish to Student Examination Slips Immediately
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button type="button" onClick={closeScheduleModal} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveExamMutation.isPending || clashState?.hasConflict}
                  className="btn-primary"
                >
                  {saveExamMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingExam ? 'Save Changes' : 'Confirm & Schedule'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CONSOLIDATED DATESHEET PRINT MODAL */}
      {isPrintModalOpen && (
        <div
          onClick={() => setIsPrintModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Consolidated Examination Datesheet"
            className="modal-surface rounded-3xl w-full max-w-4xl relative my-auto flex flex-col max-h-[92vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header p-4 sm:p-5 flex items-center justify-between no-print">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
                <h3 className="font-extrabold text-base text-foreground">Consolidated Examination Datesheet</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printElementById('printable-consolidated-datesheet', 'UniSmart_AI_Datesheet')}
                  className="btn-primary"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Datesheet</span>
                </button>
                <button type="button" onClick={() => setIsPrintModalOpen(false)} className="btn-icon-sm">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto bg-secondary/40">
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
                    Consolidated Examination Schedule {departmentName ? `• ${departmentName}` : ''}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-slate-300">
                    <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-2.5 border-r border-slate-200">Date &amp; Time</th>
                        <th className="p-2.5 border-r border-slate-200">Course Code &amp; Title</th>
                        <th className="p-2.5 border-r border-slate-200">Section</th>
                        <th className="p-2.5 border-r border-slate-200">Venue / Hall</th>
                        <th className="p-2.5 border-r border-slate-200">Type</th>
                        <th className="p-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {examsList.map((ex, idx) => (
                        <tr key={ex.id || idx} className="hover:bg-slate-50">
                          <td className="p-2.5 border-r border-slate-200 font-medium">
                            {safeFormatDate(ex.examDate, 'TBD', 'en-GB')}{' '}
                            <span className="text-[10px] text-slate-500 font-mono block">
                              {formatTime12(ex.startTime, '09:00')} - {formatTime12(ex.endTime, '12:00')}
                            </span>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-bold">
                            {ex.courseCode} - {ex.courseTitle}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono">Sec {ex.sectionName}</td>
                          <td className="p-2.5 border-r border-slate-200 font-medium">
                            {ex.roomNumber ? `Hall ${ex.roomNumber}` : 'TBD'}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 uppercase font-semibold text-[10px]">
                            {ex.examType}
                          </td>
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
        </div>
      )}
    </div>
  );
}
