import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  Filter,
  Send,
  UploadCloud,
  ExternalLink,
  BookOpen,
  Calendar,
  Award,
  ChevronRight,
  MessageSquare,
  Sparkles,
  RefreshCw,
  X,
  Check,
  Paperclip,
  FileCheck
} from 'lucide-react';
import { toast } from 'sonner';

export default function StudentAssessmentsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'submitted' | 'graded' | 'past_due'
  const [selectedCourse, setSelectedCourse] = useState('all');

  // Modal States
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');

  // 1. Fetch Assignments for the authenticated student
  const {
    data: assignmentsData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['student-assignments'],
    queryFn: async () => {
      const res = await api.get('/assignments?limit=100');
      const list = Array.isArray(res?.data) ? res.data : (res?.data?.data || res || []);
      return list;
    },
  });

  const assignmentsList = useMemo(() => assignmentsData || [], [assignmentsData]);

  // Extract unique courses for filtering dropdown
  const uniqueCourses = useMemo(() => {
    const map = new Map();
    assignmentsList.forEach((a) => {
      if (a.courseCode && !map.has(a.courseCode)) {
        map.set(a.courseCode, a.courseTitle || a.courseCode);
      }
    });
    return Array.from(map.entries()).map(([code, title]) => ({ code, title }));
  }, [assignmentsList]);

  // Quick Stats
  const stats = useMemo(() => {
    let total = assignmentsList.length;
    let pending = 0;
    let submitted = 0;
    let graded = 0;
    let totalMarksEarned = 0;
    let totalMaxMarks = 0;

    assignmentsList.forEach((a) => {
      if (a.mySubmissionStatus === 'graded') {
        graded++;
        submitted++;
        totalMarksEarned += Number(a.myMarksObtained || 0);
        totalMaxMarks += Number(a.maxMarks || 100);
      } else if (a.isSubmitted || a.mySubmissionStatus === 'submitted' || a.mySubmissionStatus === 'late' || a.mySubmissionStatus === 'resubmitted') {
        submitted++;
      } else {
        pending++;
      }
    });

    const averageScore = totalMaxMarks > 0 ? Math.round((totalMarksEarned / totalMaxMarks) * 100) : 0;

    return { total, pending, submitted, graded, averageScore };
  }, [assignmentsList]);

  // Filtered List
  const filteredAssignments = useMemo(() => {
    return assignmentsList.filter((item) => {
      // 1. Status Filter
      if (statusFilter === 'pending') {
        if (item.isSubmitted || item.mySubmissionStatus) return false;
      } else if (statusFilter === 'submitted') {
        if (!item.isSubmitted && !item.mySubmissionStatus) return false;
        if (item.mySubmissionStatus === 'graded') return false;
      } else if (statusFilter === 'graded') {
        if (item.mySubmissionStatus !== 'graded') return false;
      } else if (statusFilter === 'past_due') {
        if (!item.isPastDue) return false;
      }

      // 2. Course Filter
      if (selectedCourse !== 'all' && item.courseCode !== selectedCourse) {
        return false;
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchTitle = item.title?.toLowerCase().includes(query);
        const matchCourse = item.courseCode?.toLowerCase().includes(query) || item.courseTitle?.toLowerCase().includes(query);
        const matchTeacher = item.teacherName?.toLowerCase().includes(query);
        if (!matchTitle && !matchCourse && !matchTeacher) return false;
      }

      return true;
    });
  }, [assignmentsList, statusFilter, selectedCourse, searchQuery]);

  // Submission Mutation
  const submitWorkMutation = useMutation({
    mutationFn: async ({ assignmentId, text, url }) => {
      return api.post('/submissions', {
        assignmentId,
        submissionText: text || undefined,
        attachmentUrl: url || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Assignment coursework submitted successfully!');
      queryClient.invalidateQueries({ queryKey: ['student-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['student-active-assignments'] });
      setSubmissionModalOpen(false);
      setSubmissionText('');
      setAttachmentUrl('');
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.message || 'Failed to submit assignment';
      toast.error(msg);
    },
  });

  const handleOpenSubmitModal = (assignment) => {
    setActiveAssignment(assignment);
    setSubmissionText(assignment.mySubmissionText || '');
    setAttachmentUrl(assignment.myAttachmentUrl || '');
    setSubmissionModalOpen(true);
  };

  const handleOpenFeedbackModal = (assignment) => {
    setActiveAssignment(assignment);
    setFeedbackModalOpen(true);
  };

  const handleSubmitWork = (e) => {
    e.preventDefault();
    if (!submissionText.trim() && !attachmentUrl.trim()) {
      toast.error('Please provide your solution text or an attachment link URL.');
      return;
    }
    submitWorkMutation.mutate({
      assignmentId: activeAssignment.id,
      text: submissionText.trim(),
      url: attachmentUrl.trim(),
    });
  };

  const formatDueDate = (dateStr) => {
    if (!dateStr) return 'No deadline';
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = (date - now) / (1000 * 60 * 60);

    const formatted = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (diffHours < 0) {
      return { text: `Closed (${formatted})`, isLate: true };
    }
    if (diffHours <= 24) {
      return { text: `Due Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, isUrgent: true };
    }
    if (diffHours <= 48) {
      return { text: `Due Tomorrow`, isUpcoming: true };
    }
    return { text: formatted, isNormal: true };
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero (Clean White / Theme-aware) */}
      <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-card border border-border p-6 sm:p-8 text-foreground shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 font-mono">
                Official Coursework & Submissions
              </span>
              <span className="text-xs text-muted-foreground">
                • {assignmentsList[0]?.sessionName || 'Active Semester Session'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Academic Assessments & Assignments
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Track course deadlines, review grading rubrics, upload your coursework solutions, and inspect constructive teacher feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isLoading || isRefetching}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-muted/80 dark:hover:bg-muted border border-border text-xs font-semibold text-foreground transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
              <span>Sync Assignments</span>
            </button>
          </div>
        </div>

        {/* 4 Quick Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-border">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-muted/40 border border-border">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Total Coursework</span>
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{stats.total}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 mb-1">
              <span>Pending Submission</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">{stats.pending}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
            <div className="flex items-center justify-between text-xs text-cyan-600 dark:text-cyan-400 mb-1">
              <span>Submitted Work</span>
              <FileCheck className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-cyan-600 dark:text-cyan-400">{stats.submitted}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 mb-1">
              <span>Graded & Scored</span>
              <Award className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.graded}</span>
              {stats.averageScore > 0 && (
                <span className="text-xs text-emerald-600/80 dark:text-emerald-400/80 font-sans">({stats.averageScore}% avg)</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-sm">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {[
            { id: 'all', label: 'All Tasks' },
            { id: 'pending', label: 'Pending Due' },
            { id: 'submitted', label: 'Submitted' },
            { id: 'graded', label: 'Graded' },
            { id: 'past_due', label: 'Past Due' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Course Filter Dropdown & Search */}
        <div className="flex items-center gap-2">
          {uniqueCourses.length > 0 && (
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="bg-background border border-border rounded-xl px-3 py-1.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
            >
              <option value="all">All Enrolled Courses</option>
              {uniqueCourses.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assignment or instructor..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-background border border-border text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Main List of Assignments */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl bg-card border border-border">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mb-3" />
          <p className="text-xs text-muted-foreground font-medium">Loading your enrolled course assessments...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl bg-card border border-border text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">No Assignments Found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              {searchQuery || statusFilter !== 'all' || selectedCourse !== 'all'
                ? 'No coursework matches your active filters. Try clearing the search or filters.'
                : 'There are currently no assignments published for your enrolled courses.'}
            </p>
          </div>
          {(searchQuery || statusFilter !== 'all' || selectedCourse !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setSelectedCourse('all');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-muted text-foreground text-xs font-semibold hover:bg-muted/80 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAssignments.map((assignment) => {
            const dueInfo = formatDueDate(assignment.dueDate);
            const isGraded = assignment.mySubmissionStatus === 'graded';
            const isSubmitted = assignment.isSubmitted || assignment.mySubmissionStatus === 'submitted' || assignment.mySubmissionStatus === 'late' || assignment.mySubmissionStatus === 'resubmitted';

            return (
              <div
                key={assignment.id}
                className="group relative flex flex-col justify-between p-5 rounded-2xl bg-card border border-border hover:border-primary/40 hover:shadow-lg transition-all duration-300"
              >
                <div>
                  {/* Card Header: Course Code & Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-primary/10 text-primary border border-primary/20">
                        {assignment.courseCode}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        Sec {assignment.sectionName || 'A'}
                      </span>
                    </div>

                    {/* Status Pill */}
                    {isGraded ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Graded: {assignment.myMarksObtained} / {assignment.maxMarks}
                      </span>
                    ) : isSubmitted ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                        <Check className="w-3.5 h-3.5" />
                        Submitted ({assignment.mySubmissionStatus})
                      </span>
                    ) : assignment.isPastDue ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Past Due
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        <Clock className="w-3.5 h-3.5 animate-pulse" />
                        Pending Due
                      </span>
                    )}
                  </div>

                  {/* Title & Course Title */}
                  <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1 mb-1">
                    {assignment.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3 truncate">
                    {assignment.courseTitle} • Instructor: {assignment.teacherName || 'Faculty'}
                  </p>

                  {/* Description preview */}
                  {assignment.description && (
                    <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed mb-4 bg-muted/30 p-2.5 rounded-xl border border-border/40">
                      {assignment.description}
                    </p>
                  )}
                </div>

                {/* Footer Metadata & Action Buttons */}
                <div className="pt-3 border-t border-border/60 mt-2 space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className={dueInfo.isLate ? 'text-rose-400' : dueInfo.isUrgent ? 'text-amber-400 font-semibold' : ''}>
                        {dueInfo.text}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 font-mono text-[11px] font-semibold text-foreground/80">
                      <Award className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{assignment.maxMarks} Marks</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    {assignment.attachmentUrl && (
                      <a
                        href={assignment.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        title="Open instructor attachment"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Brief</span>
                      </a>
                    )}

                    {isGraded ? (
                      <button
                        onClick={() => handleOpenFeedbackModal(assignment)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Review Score & Feedback</span>
                      </button>
                    ) : isSubmitted ? (
                      <button
                        onClick={() => handleOpenSubmitModal(assignment)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>View / Resubmit Solution</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenSubmitModal(assignment)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm shadow-primary/25 transition-all cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Solution</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submission Modal */}
      {submissionModalOpen && activeAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                    {activeAssignment.courseCode}
                  </span>
                  <span className="text-xs text-muted-foreground">Section {activeAssignment.sectionName}</span>
                </div>
                <h3 className="text-base font-bold text-foreground">{activeAssignment.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Max: {activeAssignment.maxMarks} Marks • Due: {new Date(activeAssignment.dueDate).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSubmissionModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitWork} className="p-5 space-y-4 overflow-y-auto dashboard-scrollbar flex-1 bg-white dark:bg-slate-900">
              {/* Assignment Instructions */}
              {activeAssignment.description && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-muted/40 border border-slate-200 dark:border-slate-800 text-xs text-foreground/90 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Instructor Instructions:
                  </span>
                  <p className="whitespace-pre-wrap leading-relaxed">{activeAssignment.description}</p>
                </div>
              )}

              {/* Previously Submitted Banner */}
              {activeAssignment.isSubmitted && (
                <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 text-xs text-cyan-700 dark:text-cyan-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <span>
                    You have already submitted this assignment on{' '}
                    {activeAssignment.mySubmittedAt ? new Date(activeAssignment.mySubmittedAt).toLocaleString() : 'record'}.
                    Submitting again will update your submission.
                  </span>
                </div>
              )}

              {/* Solution Text Content */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Solution Text / Written Answer</span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {submissionText.length} characters
                  </span>
                </label>
                <textarea
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Type or paste your written answers, equations, or explanations here..."
                  rows={6}
                  className="w-full p-3 text-xs sm:text-sm rounded-xl bg-white dark:bg-background border border-slate-200 dark:border-slate-800 text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 outline-none resize-y dashboard-scrollbar"
                />
              </div>

              {/* Attachment URL / Evidence Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-primary" />
                  <span>External Attachment / Cloud URL (Optional)</span>
                </label>
                <input
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://github.com/... or https://drive.google.com/..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-background border border-slate-200 dark:border-slate-800 text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 outline-none font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  Provide a link to your Google Drive document, GitHub repository, Figma project, or cloud PDF file.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSubmissionModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitWorkMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/25 hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer"
                >
                  {submitWorkMutation.isPending ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>{activeAssignment.isSubmitted ? 'Update Submission' : 'Submit Coursework'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Feedback & Evaluation Modal */}
      {feedbackModalOpen && activeAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Graded Submission
                  </span>
                  <span className="text-xs text-muted-foreground">{activeAssignment.courseCode}</span>
                </div>
                <h3 className="text-base font-bold text-foreground">{activeAssignment.title}</h3>
              </div>
              <button
                onClick={() => setFeedbackModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 bg-white dark:bg-slate-900">
              {/* Score Display */}
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between">
                <div>
                  <span className="text-xs text-muted-foreground block">Awarded Marks:</span>
                  <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-500">
                    {activeAssignment.myMarksObtained} <span className="text-xs text-muted-foreground font-sans">/ {activeAssignment.maxMarks}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted-foreground block">Score Percentage:</span>
                  <span className="text-lg font-bold font-mono text-foreground">
                    {Math.round(((Number(activeAssignment.myMarksObtained) || 0) / (Number(activeAssignment.maxMarks) || 100)) * 100)}%
                  </span>
                </div>
              </div>

              {/* Teacher Feedback Text */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  <span>Instructor Evaluation & Comments:</span>
                </span>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-muted/40 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                  {activeAssignment.myFeedback || 'No written comments provided by the course instructor.'}
                </div>
              </div>

              {/* Submitted Content Preview */}
              {activeAssignment.mySubmissionText && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-foreground">Your Submitted Solution:</span>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-background border border-slate-200 dark:border-slate-800 text-xs text-muted-foreground max-h-32 overflow-y-auto dashboard-scrollbar whitespace-pre-wrap">
                    {activeAssignment.mySubmissionText}
                  </div>
                </div>
              )}

              {/* Attached link if any */}
              {activeAssignment.myAttachmentUrl && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-background border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-muted-foreground truncate mr-2">Attached URL:</span>
                  <a
                    href={activeAssignment.myAttachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline flex items-center gap-1 font-mono font-medium shrink-0"
                  >
                    <span>View Evidence</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setFeedbackModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  Close Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
