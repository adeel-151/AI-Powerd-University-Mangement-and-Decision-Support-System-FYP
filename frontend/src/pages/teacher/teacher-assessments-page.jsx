import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  Users,
  ChevronRight,
  X,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Loader2,
} from 'lucide-react';

export default function TeacherAssessmentsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeReviewAssignment, setActiveReviewAssignment] = useState(null);

  // Grading Drawer State
  const [gradingModalData, setGradingModalData] = useState(null); // submission object
  const [gradeForm, setGradeForm] = useState({ marksObtained: '', feedback: '' });

  // Create Assignment Form State
  const [assignmentForm, setAssignmentForm] = useState({
    sectionId: '',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    maxMarks: 100,
  });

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
  const { data: sectionsData } = useQuery({
    queryKey: ['teacher-sections', teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const sections = Array.isArray(sectionsData) ? sectionsData : [];

  // 3. Fetch Assignments
  const { data: assignmentsData, isLoading: isLoadingAssignments } = useQuery({
    queryKey: ['teacher-assignments', selectedSectionId, teacherId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSectionId) params.append('sectionId', selectedSectionId);
      else if (teacherId) params.append('teacherId', String(teacherId));
      const res = await api.get(`/assignments?${params.toString()}`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  // 4. Fetch Submissions for Active Review Assignment
  const { data: submissionsData, isLoading: isLoadingSubmissions } = useQuery({
    queryKey: ['assignment-submissions', activeReviewAssignment?.id],
    queryFn: async () => {
      if (!activeReviewAssignment?.id) return [];
      const res = await api.get(`/assignments/${activeReviewAssignment.id}/submissions`);
      const list = res.data?.data || res.data || res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(activeReviewAssignment?.id),
  });

  const assignments = assignmentsData || [];
  const submissions = submissionsData || [];

  // Create Assignment Mutation
  const createAssignmentMutation = useMutation({
    mutationFn: async (payload) => {
      const body = {
        sectionId: Number(payload.sectionId),
        title: payload.title,
        description: payload.description,
        dueDate: new Date(payload.dueDate).toISOString(),
        maxMarks: Number(payload.maxMarks),
      };
      return api.post('/assignments', body);
    },
    onSuccess: () => {
      toast.success('Assignment created and published to enrolled student portals!');
      queryClient.invalidateQueries({ queryKey: ['teacher-assignments'] });
      setIsCreateModalOpen(false);
      setAssignmentForm({
        sectionId: '',
        title: '',
        description: '',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
        maxMarks: 100,
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to create assignment');
    },
  });

  // Grade Submission Mutation
  const gradeSubmissionMutation = useMutation({
    mutationFn: async () => {
      if (!gradingModalData?.id) return;
      return api.patch(`/submissions/${gradingModalData.id}/grade`, {
        marksObtained: Number(gradeForm.marksObtained),
        feedback: gradeForm.feedback || null,
      });
    },
    onSuccess: () => {
      toast.success('Grade and feedback submitted successfully!');
      queryClient.invalidateQueries({ queryKey: ['assignment-submissions'] });
      setGradingModalData(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to grade submission');
    },
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!assignmentForm.sectionId) {
      toast.error('Please select an assigned course section.');
      return;
    }
    createAssignmentMutation.mutate(assignmentForm);
  };

  const handleOpenGradeModal = (sub) => {
    setGradingModalData(sub);
    setGradeForm({
      marksObtained: sub.marksObtained != null ? String(sub.marksObtained) : '',
      feedback: sub.feedback || '',
    });
  };

  const filteredAssignments = assignments.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.title?.toLowerCase().includes(q) ||
      a.courseCode?.toLowerCase().includes(q) ||
      a.sectionName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Academic Assessment
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Automated Gradebook Sync
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Assessments & Grading Cockpit
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create course assignments, monitor student submissions, and provide qualitative feedback.
          </p>
        </div>

        <button
          onClick={() => {
            if (sections.length > 0) {
              setAssignmentForm((prev) => ({ ...prev, sectionId: String(sections[0].id || sections[0].sectionId) }));
            }
            setIsCreateModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Assignment</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search assignments by title or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="">All Assigned Sections ({sections.length})</option>
            {sections.map((sec) => (
              <option key={sec.id || sec.sectionId} value={sec.id || sec.sectionId}>
                [{sec.departmentCode || 'CS'}] Batch {sec.batchYear || '2026'} · Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} ({sec.courseTitle})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Assignments List */}
      {isLoadingAssignments ? (
        <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading coursework assignments...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <Award className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No Coursework Found</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            There are no assignments published for this filter. Click below to create your first
            assignment task.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Assignment</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((asgn) => {
            const isPastDue = new Date(asgn.dueDate) < new Date();

            return (
              <div
                key={asgn.id}
                className="glass-card p-5 rounded-2xl space-y-4 hover:border-purple-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-purple-400">
                      {asgn.courseCode || 'CS Course'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        isPastDue
                          ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      }`}
                    >
                      {isPastDue ? 'Past Due' : 'Active'}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-foreground line-clamp-1">{asgn.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {asgn.description || 'No special instructions provided.'}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Due Date:
                    </span>
                    <span className="font-medium text-foreground">
                      {new Date(asgn.dueDate).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> Max Score:
                    </span>
                    <span className="font-bold text-foreground">{asgn.maxMarks || 100} Points</span>
                  </div>

                  <button
                    onClick={() => setActiveReviewAssignment(asgn)}
                    className="w-full py-2 rounded-xl bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Review Submissions</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submissions Review Modal / Drawer */}
      {activeReviewAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl p-6 relative max-h-[85vh] flex flex-col text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setActiveReviewAssignment(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pb-4 border-b border-border">
              <span className="text-xs font-bold text-purple-400">
                {activeReviewAssignment.courseCode} • Section {activeReviewAssignment.sectionName}
              </span>
              <h2 className="text-xl font-bold text-foreground mt-0.5">
                Submissions: {activeReviewAssignment.title}
              </h2>
              <p className="text-xs text-muted-foreground">
                Max Marks: {activeReviewAssignment.maxMarks} • Due:{' '}
                {new Date(activeReviewAssignment.dueDate).toLocaleString()}
              </p>
            </div>

            {/* Submissions List Table */}
            <div className="flex-1 overflow-y-auto my-4 border border-border rounded-xl">
              {isLoadingSubmissions ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                  Loading student submissions...
                </div>
              ) : submissions.length === 0 ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  No students have submitted solutions for this assignment yet.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3">Student</th>
                      <th className="p-3">Submitted At</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Score</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-foreground">{sub.studentName}</div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            {sub.rollNumber}
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {new Date(sub.submittedAt || sub.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              sub.status === 'graded'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-blue-500/10 text-blue-500'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold text-foreground">
                          {sub.marksObtained != null
                            ? `${sub.marksObtained} / ${activeReviewAssignment.maxMarks}`
                            : 'Ungraded'}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleOpenGradeModal(sub)}
                            className="px-3 py-1 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground text-xs font-semibold transition-all cursor-pointer"
                          >
                            Grade & Feedback
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <button
                onClick={() => setActiveReviewAssignment(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grade Modal */}
      {gradingModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setGradingModalData(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-base text-foreground mb-1">
              Grade Submission: {gradingModalData.studentName}
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Max Score: {activeReviewAssignment?.maxMarks || 100} Points
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Marks Obtained <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={activeReviewAssignment?.maxMarks || 100}
                  required
                  value={gradeForm.marksObtained}
                  onChange={(e) => setGradeForm({ ...gradeForm, marksObtained: e.target.value })}
                  placeholder="e.g. 88.5"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Instructor Feedback & Remarks
                </label>
                <textarea
                  rows={3}
                  value={gradeForm.feedback}
                  onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                  placeholder="e.g. Great implementation of the adjacency list representation!"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGradingModalData(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => gradeSubmissionMutation.mutate()}
                  disabled={gradeSubmissionMutation.isPending || !gradeForm.marksObtained}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {gradeSubmissionMutation.isPending && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Save Grade</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Assignment */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">Create Coursework Assignment</h3>
                <p className="text-xs text-muted-foreground">
                  Published directly to student dashboard rosters.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Course Section <span className="text-destructive">*</span>
                </label>
                <select
                  required
                  value={assignmentForm.sectionId}
                  onChange={(e) =>
                    setAssignmentForm({ ...assignmentForm, sectionId: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                >
                  <option value="">-- Select Target Section & Cohort --</option>
                  {sections.map((sec) => (
                    <option key={sec.id || sec.sectionId} value={sec.id || sec.sectionId}>
                      [{sec.departmentCode || 'CS'}] Batch {sec.batchYear || '2026'} · Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} ({sec.courseTitle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Assignment Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Assignment 2: Graph Traversal & Dijkstra Algorithm"
                  value={assignmentForm.title}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Instructions & Requirements
                </label>
                <textarea
                  rows={3}
                  placeholder="Specify problem constraints, report guidelines, and programming languages allowed..."
                  value={assignmentForm.description}
                  onChange={(e) =>
                    setAssignmentForm({ ...assignmentForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Due Date & Time <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={assignmentForm.dueDate}
                    onChange={(e) =>
                      setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-foreground">
                    Max Score / Marks <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={assignmentForm.maxMarks}
                    onChange={(e) =>
                      setAssignmentForm({ ...assignmentForm, maxMarks: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAssignmentMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {createAssignmentMutation.isPending && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Publish Assignment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
