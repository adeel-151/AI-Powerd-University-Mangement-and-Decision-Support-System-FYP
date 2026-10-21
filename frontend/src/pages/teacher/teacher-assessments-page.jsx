import { useState, useMemo } from 'react';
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
  GraduationCap,
  Percent,
  Check,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';

function getHecGradeFromScore(score) {
  const num = Number(score);
  if (isNaN(num)) return { grade: 'F', gradePoints: '0.00' };
  if (num >= 90) return { grade: 'A+', gradePoints: '4.00' };
  if (num >= 85) return { grade: 'A', gradePoints: '4.00' };
  if (num >= 80) return { grade: 'A-', gradePoints: '3.67' };
  if (num >= 75) return { grade: 'B+', gradePoints: '3.33' };
  if (num >= 70) return { grade: 'B', gradePoints: '3.00' };
  if (num >= 65) return { grade: 'B-', gradePoints: '2.67' };
  if (num >= 60) return { grade: 'C+', gradePoints: '2.33' };
  if (num >= 55) return { grade: 'C', gradePoints: '2.00' };
  if (num >= 50) return { grade: 'C-', gradePoints: '1.67' };
  if (num >= 45) return { grade: 'D+', gradePoints: '1.33' };
  if (num >= 40) return { grade: 'D', gradePoints: '1.00' };
  return { grade: 'F', gradePoints: '0.00' };
}

export default function TeacherAssessmentsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState('assignments'); // 'assignments' | 'gradebook'
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeReviewAssignment, setActiveReviewAssignment] = useState(null);

  // Assignment Grading Drawer State
  const [gradingModalData, setGradingModalData] = useState(null); // submission object
  const [gradeForm, setGradeForm] = useState({ marksObtained: '', feedback: '' });

  // Official Section Gradebook Grading Modal
  const [courseGradeModal, setCourseGradeModal] = useState(null); // enrollment object
  const [finalScoreInput, setFinalScoreInput] = useState('');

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

  // Auto-select first section if none selected
  const activeSectionId = selectedSectionId || (sections[0]?.id || sections[0]?.sectionId || '');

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

  // 5. Fetch Section Enrollments for Gradebook Tab
  const { data: sectionEnrollmentsData, isLoading: isLoadingEnrollments } = useQuery({
    queryKey: ['section-enrollments', activeSectionId],
    queryFn: async () => {
      if (!activeSectionId) return [];
      const res = await api.get(`/enrollments?sectionId=${activeSectionId}&limit=100`);
      const raw = res.data?.data || res.data || res;
      return Array.isArray(raw?.enrollments) ? raw.enrollments : Array.isArray(raw) ? raw : [];
    },
    enabled: Boolean(activeSectionId) && activeTab === 'gradebook',
  });

  const assignments = assignmentsData || [];
  const submissions = submissionsData || [];
  const enrollments = sectionEnrollmentsData || [];

  // Selected Section Object
  const currentSection = useMemo(() => {
    return sections.find((s) => String(s.id || s.sectionId) === String(activeSectionId));
  }, [sections, activeSectionId]);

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

  // Grade Assignment Submission Mutation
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

  // Official Course Gradebook Grading Mutation (HEC Calculation Engine)
  const gradeEnrollmentMutation = useMutation({
    mutationFn: async ({ enrollmentId, finalNumericScore }) => {
      return api.patch(`/enrollments/${enrollmentId}/grade`, {
        finalNumericScore: Number(finalNumericScore),
      });
    },
    onSuccess: (data) => {
      toast.success('Course grade recorded! Student CGPA updated according to HEC criteria.');
      queryClient.invalidateQueries({ queryKey: ['section-enrollments', activeSectionId] });
      setCourseGradeModal(null);
      setFinalScoreInput('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to record official grade');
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

  const filteredEnrollments = enrollments.filter((e) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.studentName?.toLowerCase().includes(q) ||
      e.studentRollNumber?.toLowerCase().includes(q)
    );
  });

  // Live Grade Preview for course grading modal
  const liveHecPreview = useMemo(() => {
    return getHecGradeFromScore(finalScoreInput);
  }, [finalScoreInput]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Academic Assessment & Grading Cockpit
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              HEC 4.0 Standardized Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Assessments & Grading Cockpit
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage course assignments, evaluate student submissions, and submit official semester gradebook marks.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {activeTab === 'assignments' && (
            <button
              onClick={() => {
                if (sections.length > 0) {
                  setAssignmentForm((prev) => ({
                    ...prev,
                    sectionId: String(sections[0].id || sections[0].sectionId),
                  }));
                }
                setIsCreateModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Assignment</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'assignments'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Coursework & Assignments ({assignments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('gradebook')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'gradebook'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Official Gradebook & Final Marks ({enrollments.length} Students)</span>
        </button>
      </div>

      {/* Filter and Section Bar */}
      <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              activeTab === 'assignments'
                ? 'Search assignments by title or course...'
                : 'Search students by name or roll number...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground font-semibold">Assigned Section:</label>
          <select
            value={activeSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-background border border-border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            {sections.map((sec) => (
              <option key={sec.id || sec.sectionId} value={sec.id || sec.sectionId}>
                [{sec.departmentCode || 'CS'}] Batch {sec.batchYear || '2026'} · Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} ({sec.courseTitle})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeTab === 'assignments' ? (
        /* TAB 1: Coursework & Assignments */
        <div>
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
                          <Calendar className="w-3.5 h-3.5" /> Due Date:
                        </span>
                        <span className="font-medium text-foreground">
                          {new Date(asgn.dueDate).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> Submissions:
                        </span>
                        <span className="font-bold text-foreground">
                          {asgn.submissionsCount || 0} Submitted
                        </span>
                      </div>

                      <button
                        onClick={() => setActiveReviewAssignment(asgn)}
                        className="w-full py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Review Submissions ({asgn.submissionsCount || 0})</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: Official Section Gradebook & HEC Grading */
        <div className="space-y-6">
          {/* HEC Grading Scale Info Strip */}
          <div className="glass-card p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 bg-purple-500/5 border-purple-500/20">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Percent className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">HEC 4.0 Standard Grading Criteria</h4>
                <p className="text-[11px] text-muted-foreground">
                  A (≥85%: 4.00) · B (70-74%: 3.00) · C (55-59%: 2.00) · D (40-44%: 1.00) · F (&lt;40%: 0.00)
                </p>
              </div>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Automatic Cumulative CGPA recalculation upon grade entry
            </div>
          </div>

          {/* Enrolled Students Table */}
          {isLoadingEnrollments ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading section gradebook...</p>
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
                      <th className="p-3.5">Student Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5">Academic Cohort</th>
                      <th className="p-3.5">Course Status</th>
                      <th className="p-3.5">Final Score (%)</th>
                      <th className="p-3.5">HEC Grade</th>
                      <th className="p-3.5">Grade Points</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEnrollments.map((enr) => {
                      const isGraded = enr.grade != null && enr.finalNumericScore != null;

                      return (
                        <tr key={enr.id} className="hover:bg-muted/30 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-foreground">
                            {enr.studentRollNumber || 'N/A'}
                          </td>
                          <td className="p-3.5 font-semibold text-foreground">
                            {enr.studentName || 'Student Name'}
                          </td>
                          <td className="p-3.5 text-muted-foreground">
                            {enr.departmentCode || 'CS'} · Batch {enr.batchYear || '2026'} (Sem {enr.semester || 1})
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                isGraded
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                              }`}
                            >
                              {isGraded ? 'Completed' : 'Enrolled'}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-foreground">
                            {isGraded ? `${Number(enr.finalNumericScore).toFixed(1)}%` : '—'}
                          </td>
                          <td className="p-3.5">
                            {isGraded ? (
                              <span className="font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 font-mono">
                                {enr.grade}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="p-3.5 font-mono font-semibold text-foreground">
                            {isGraded ? Number(enr.gradePoints).toFixed(2) : '—'}
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => {
                                setCourseGradeModal(enr);
                                setFinalScoreInput(enr.finalNumericScore ? String(enr.finalNumericScore) : '');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <span>{isGraded ? 'Update Grade' : 'Record Grade'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Official Course Grade Entry */}
      {courseGradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => {
                setCourseGradeModal(null);
                setFinalScoreInput('');
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">Record Official Course Grade</h3>
                <p className="text-xs text-muted-foreground">
                  Triggers automated SGPA & CGPA engine for student.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-muted/60 border border-border my-4 space-y-1 text-xs">
              <p>
                <span className="text-muted-foreground">Student:</span>{' '}
                <strong className="text-foreground">{courseGradeModal.studentName}</strong> (
                <span className="font-mono">{courseGradeModal.studentRollNumber}</span>)
              </p>
              <p>
                <span className="text-muted-foreground">Course:</span>{' '}
                <strong className="text-foreground">
                  {courseGradeModal.courseCode} - {courseGradeModal.courseTitle}
                </strong>
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Final Aggregate Score (0 - 100%) <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  required
                  placeholder="e.g. 85.5"
                  value={finalScoreInput}
                  onChange={(e) => setFinalScoreInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40 font-mono text-base font-bold"
                />
              </div>

              {/* Live HEC Grade & Points Preview */}
              {finalScoreInput && (
                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-muted-foreground">HEC Letter Grade:</span>
                    <p className="text-lg font-black text-purple-400 font-mono mt-0.5">
                      {liveHecPreview.grade}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Grade Points:</span>
                    <p className="text-lg font-black text-foreground font-mono mt-0.5">
                      {liveHecPreview.gradePoints} / 4.00
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status:</span>
                    <p className="text-xs font-bold text-emerald-500 mt-1">
                      {liveHecPreview.grade !== 'F' ? 'Passed' : 'Failed'}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCourseGradeModal(null);
                    setFinalScoreInput('');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    gradeEnrollmentMutation.isPending ||
                    !finalScoreInput ||
                    Number(finalScoreInput) < 0 ||
                    Number(finalScoreInput) > 100
                  }
                  onClick={() =>
                    gradeEnrollmentMutation.mutate({
                      enrollmentId: courseGradeModal.id,
                      finalNumericScore: finalScoreInput,
                    })
                  }
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {gradeEnrollmentMutation.isPending && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Submit & Recalculate CGPA</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer / Modal: Review Submissions for Assignment */}
      {activeReviewAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setActiveReviewAssignment(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-xs font-bold text-purple-400">
                {activeReviewAssignment.courseCode} · Section {activeReviewAssignment.sectionName}
              </span>
              <h3 className="font-bold text-xl text-foreground mt-0.5">
                {activeReviewAssignment.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Max Score: {activeReviewAssignment.maxMarks} marks · Due:{' '}
                {new Date(activeReviewAssignment.dueDate).toLocaleString()}
              </p>
            </div>

            {isLoadingSubmissions ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                Loading submissions...
              </div>
            ) : submissions.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No submissions received yet for this assignment.
              </div>
            ) : (
              <div className="rounded-xl border border-border overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-3">Student</th>
                      <th className="p-3">Submitted At</th>
                      <th className="p-3">Score / Grade</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-muted/30">
                        <td className="p-3 font-semibold text-foreground">
                          {sub.studentName} ({sub.studentRollNumber})
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {new Date(sub.submittedAt).toLocaleDateString()}
                        </td>
                        <td className="p-3 font-bold text-foreground">
                          {sub.marksObtained != null ? (
                            <span className="text-emerald-500 font-mono">
                              {sub.marksObtained} / {activeReviewAssignment.maxMarks}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Ungraded</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              sub.status === 'graded'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-amber-500/10 text-amber-500'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleOpenGradeModal(sub)}
                            className="px-3 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-semibold text-xs cursor-pointer"
                          >
                            {sub.status === 'graded' ? 'Edit Grade' : 'Grade Submission'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Drawer: Grade Individual Assignment Submission */}
      {gradingModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setGradingModalData(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-lg text-foreground mb-1">Grade Submission</h3>
            <p className="text-xs text-muted-foreground">
              Student: {gradingModalData.studentName} ({gradingModalData.studentRollNumber})
            </p>

            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Score Obtained (Max: {activeReviewAssignment?.maxMarks || 100})
                </label>
                <input
                  type="number"
                  min="0"
                  max={activeReviewAssignment?.maxMarks || 100}
                  value={gradeForm.marksObtained}
                  onChange={(e) =>
                    setGradeForm({ ...gradeForm, marksObtained: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Qualitative Feedback
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide recommendations, feedback on methodology, and pointers for improvement..."
                  value={gradeForm.feedback}
                  onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/40"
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
