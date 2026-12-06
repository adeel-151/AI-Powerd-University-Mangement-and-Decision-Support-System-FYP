import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { CardGridSkeleton } from '../../components/common/skeleton-loaders';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDate } from '../../lib/formatters';
import {
  CheckCircle2,
  Clock,
  Send,
  UploadCloud,
  Award,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  BrainCircuit,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Ban,
  Lock,
} from 'lucide-react';

export default function StudentAssessmentsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'quiz' | 'assignment'
  const [selectedCourse, setSelectedCourse] = useState('all');

  // Interactive Live Quiz Modal State
  const [activeQuizSession, setActiveQuizSession] = useState(null); // { assessment, attempt, questions }
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [questionId]: selectedOption }
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);

  // Result Review Modal State
  const [resultModalData, setResultModalData] = useState(null);

  // Assignment Submission Modal State
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const [submissionText, setSubmissionText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');

  // Real-Time Anti-Cheat Proctoring State
  const [violationCount, setViolationCount] = useState(0);
  const [activeWarning, setActiveWarning] = useState(null); // { violationType, violationNumber, strikesRemaining, message }
  const [isTerminatedLockout, setIsTerminatedLockout] = useState(false);
  const [terminationReason, setTerminationReason] = useState('');
  const lastViolationTimeRef = useRef(0);
  const finalSubmitRef = useRef(null);
  const recordViolationRef = useRef(null);

  // 1. Fetch Published Assessments for Student's Enrolled Sections
  const {
    data: assessmentsData = [],
    isLoading: isLoadingAssessments,
  } = useQuery({
    queryKey: ['student-assessments-all'],
    queryFn: async () => {
      const res = await api.get('/assessments?status=published&limit=100');
      const raw = res.data?.data || res.data || res;
      return Array.isArray(raw?.assessments) ? raw.assessments : Array.isArray(raw) ? raw : [];
    },
  });

  const assessmentsList = useMemo(() => assessmentsData || [], [assessmentsData]);

  // Extract unique courses for filtering dropdown
  const uniqueCourses = useMemo(() => {
    const map = new Map();
    assessmentsList.forEach((a) => {
      if (a.courseCode && !map.has(a.courseCode)) {
        map.set(a.courseCode, a.courseTitle || a.courseCode);
      }
    });
    return Array.from(map.entries()).map(([code, title]) => ({ code, title }));
  }, [assessmentsList]);

  // Filtered Assessments List
  const filteredAssessments = useMemo(() => {
    return assessmentsList.filter((item) => {
      if (typeFilter !== 'all' && item.assessmentType !== typeFilter) return false;
      if (selectedCourse !== 'all' && item.courseCode !== selectedCourse) return false;
      return true;
    });
  }, [assessmentsList, typeFilter, selectedCourse]);

  // ==========================================
  // Live Quiz Countdown Timer Engine
  // ==========================================
  useEffect(() => {
    if (!activeQuizSession?.attempt?.expiresAt) return;

    const expiryTime = new Date(activeQuizSession.attempt.expiresAt).getTime();

    const interval = setInterval(() => {
      const now = Date.now();
      const diffSecs = Math.max(0, Math.floor((expiryTime - now) / 1000));
      setRemainingSeconds(diffSecs);

      // Auto-submit when time reaches zero!
      if (diffSecs <= 0) {
        clearInterval(interval);
        finalSubmitRef.current?.(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeQuizSession]);

  // Start / Resume Quiz Attempt
  const handleStartQuiz = async (assessment) => {
    try {
      const res = await api.post(`/assessments/${assessment.id}/attempt/start`);
      const data = res.data?.data || res.data;

      const expiryMs = data.attempt?.expiresAt
        ? new Date(data.attempt.expiresAt).getTime()
        : Date.now() + (Number(assessment.durationMinutes) || 15) * 60000;
      setRemainingSeconds(Math.max(1, Math.floor((expiryMs - Date.now()) / 1000)));

      const restoredAnswers = {};
      const existingSaved = data.savedAnswers || data.answers || data.attempt?.answers || [];
      if (Array.isArray(existingSaved)) {
        existingSaved.forEach((ans) => {
          const qId = ans.assessmentQuestionId || ans.questionId;
          if (qId && ans.selectedOption) {
            restoredAnswers[qId] = ans.selectedOption;
          }
        });
      }

      setActiveQuizSession({
        assessment,
        attempt: data.attempt,
        questions: data.questions || [],
      });
      setCurrentQuestionIndex(0);
      setSelectedAnswers(restoredAnswers);
      setViolationCount(Number(data.attempt?.violationCount || 0));
      setActiveWarning(null);

      if (data.attempt?.status === 'terminated' || Number(data.attempt?.violationCount || 0) > 3) {
        setIsTerminatedLockout(true);
        setTerminationReason(data.attempt?.terminationReason || 'Exceeded allowable security violations limit (3 strikes).');
      } else {
        setIsTerminatedLockout(false);
        setTerminationReason('');
      }

      toast.success(data.isResumed ? 'Resumed active quiz attempt!' : 'Quiz attempt started! Good luck.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to start quiz attempt'));
    }
  };

  // Anti-Cheat Violation Logger
  const handleRecordViolation = async (violationType, details) => {
    if (!activeQuizSession || isTerminatedLockout || isSubmittingQuiz) return;
    const now = Date.now();
    // Throttle rapid repeated triggers within 1.5 seconds
    if (now - lastViolationTimeRef.current < 1500) return;
    lastViolationTimeRef.current = now;

    try {
      const res = await api.post(`/assessments/attempts/${activeQuizSession.attempt.id}/violations`, {
        violationType,
        details,
      });
      const data = res.data?.data || res.data;
      setViolationCount(data.violationCount);

      if (data.terminated) {
        setIsTerminatedLockout(true);
        setTerminationReason(data.reason || 'Disqualified: Exceeded allowable security violation limit (3 strikes).');
        setActiveWarning(null);
        queryClient.invalidateQueries({ queryKey: ['student-assessments-all'] });
        toast.error('🚫 Assessment Terminated: Security violation limit exceeded.');
      } else {
        setActiveWarning({
          violationType,
          violationNumber: data.violationNumber,
          strikesRemaining: data.strikesRemaining,
          message: details,
        });
      }
    } catch (err) {
      console.error('Failed to log violation:', err);
    }
  };

  // Anti-Cheat Anomaly Detection Event Listeners Effect
  useEffect(() => {
    if (!activeQuizSession || isTerminatedLockout) return;

    // 1. Tab Switching Detection
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordViolationRef.current?.('tab_switch', 'Browser tab switched or quiz window minimized');
      }
    };

    // 2. Window Focus Loss (Split-Screen, Desktop Click, Alt-Tab)
    const handleWindowBlur = () => {
      recordViolationRef.current?.('window_blur', 'Window lost focus (clicked on external window or desktop)');
    };

    // 3. Copy / Cut / Paste Prevention
    const handleCopy = (e) => {
      e.preventDefault();
      recordViolationRef.current?.('copy_attempt', 'Attempted to copy assessment questions or options');
    };
    const handleCut = (e) => {
      e.preventDefault();
      recordViolationRef.current?.('copy_attempt', 'Attempted to cut assessment content');
    };
    const handlePaste = (e) => {
      e.preventDefault();
      recordViolationRef.current?.('paste_attempt', 'Attempted to paste external content into test');
    };

    // 4. Right-Click Context Menu Prevention
    const handleContextMenu = (e) => {
      e.preventDefault();
      recordViolationRef.current?.('context_menu', 'Right-click context menu blocked during assessment');
    };

    // 5. Prohibited Key Combinations (Ctrl+C, Ctrl+V, Ctrl+U, F12, Inspect)
    const handleKeyDown = (e) => {
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (
        (isCtrlOrMeta && ['c', 'v', 'x', 'u', 'p', 's', 'a'].includes(key)) ||
        e.key === 'F12' ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        e.preventDefault();
        recordViolationRef.current?.(
          'shortcut_violation',
          `Prohibited keyboard combination detected: ${isCtrlOrMeta ? 'Ctrl+' : ''}${e.key.toUpperCase()}`
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeQuizSession, isTerminatedLockout, isSubmittingQuiz]);

  // Option Click & Background Autosave
  const handleSelectOption = (questionId, option) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));

    // Debounced autosave to server
    api.post(`/assessments/${activeQuizSession.assessment.id}/attempt/save`, {
      answers: [{ assessmentQuestionId: questionId, selectedOption: option }],
    }).catch(() => {});
  };

  // Final Quiz Submission
  const handleFinalSubmitQuiz = async (isAutoSubmit = false) => {
    if (isSubmittingQuiz) return;
    setIsSubmittingQuiz(true);

    try {
      const answersPayload = Object.keys(selectedAnswers).map((qId) => ({
        assessmentQuestionId: Number(qId),
        selectedOption: selectedAnswers[qId],
      }));

      const res = await api.post(`/assessments/${activeQuizSession.assessment.id}/attempt/submit`, {
        answers: answersPayload,
      });
      const finalized = res.data?.data || res.data;

      toast.success(
        isAutoSubmit
          ? 'Time expired! Your quiz was automatically submitted and graded.'
          : 'Quiz submitted and auto-graded successfully!'
      );

      // Fetch results
      try {
        const resultRes = await api.get(`/assessments/attempts/${activeQuizSession.attempt.id}/result`);
        setResultModalData(resultRes.data?.data || resultRes.data);
      } catch {
        setResultModalData(finalized);
      }

      setActiveQuizSession(null);
      queryClient.invalidateQueries({ queryKey: ['student-assessments-all'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit quiz'));
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  useEffect(() => {
    finalSubmitRef.current = handleFinalSubmitQuiz;
    recordViolationRef.current = handleRecordViolation;
  });

  // View Graded Quiz Result Details
  const handleViewResult = async (attemptId) => {
    if (!attemptId) return;
    try {
      const res = await api.get(`/assessments/attempts/${attemptId}/result`);
      setResultModalData(res.data?.data || res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch assessment result'));
    }
  };

  // Submit Assignment Mutation
  const submitAssignmentMutation = useMutation({
    mutationFn: async () => {
      if (!activeAssignment) return;
      return api.post(`/assessments/${activeAssignment.id}/submit-assignment`, {
        submissionText: submissionText.trim() || null,
        attachmentUrl: attachmentUrl.trim() || null,
      });
    },
    onSuccess: () => {
      toast.success('Assignment submitted successfully!');
      setSubmissionModalOpen(false);
      setSubmissionText('');
      setAttachmentUrl('');
      setActiveAssignment(null);
      queryClient.invalidateQueries({ queryKey: ['student-assessments-all'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to submit assignment'));
    },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1">
              <BrainCircuit className="w-3.5 h-3.5" />
              Student Assessment Portal
            </span>
            <span className="text-xs text-muted-foreground">
              Enrolled Student: <span className="font-bold text-foreground">{user?.firstName} {user?.lastName}</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Quizzes & Coursework Assessments
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Take timed online quizzes with automatic grading, submit assignments, and review feedback.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="quiz">Online Quizzes</option>
            <option value="assignment">Assignments</option>
          </select>

          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
          >
            <option value="all">All Courses</option>
            {uniqueCourses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Assessments Grid */}
      {isLoadingAssessments ? (
        <CardGridSkeleton count={6} cols={3} />
      ) : filteredAssessments.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
          No published assessments found for your enrolled courses.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssessments.map((a) => {
            const isQuiz = a.assessmentType === 'quiz';
            const isDue = a.dueDate ? new Date(a.dueDate) < new Date() : false;

            return (
              <div
                key={a.id}
                className="glass-card p-5 rounded-2xl border border-border hover:border-primary/40 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isQuiz
                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                        : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                    }`}>
                      {a.assessmentType}
                    </span>

                    <span className="text-[11px] font-mono font-bold text-primary">
                      {a.courseCode}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-foreground line-clamp-1">{a.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.topic || a.description || 'Curriculum Assessment'}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-border/60 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {a.durationMinutes ? `${a.durationMinutes} Mins` : 'Untimed'}
                    </span>
                    <span className="font-mono font-bold text-foreground">{a.totalMarks} Marks</span>
                    <span>{a.questionsCount || 0} Questions</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Deadline:</span>
                    <span className={`font-mono font-bold ${isDue ? 'text-rose-500' : 'text-foreground'}`}>
                      {safeFormatDate(a.dueDate, 'TBA')}
                    </span>
                  </div>

                  {/* Anti-Cheat / Result Status Indicator */}
                  {a.myAttemptStatus === 'terminated' && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-extrabold text-[11px]">
                      <Ban className="w-3.5 h-3.5 shrink-0" />
                      <span>Terminated & Disqualified ({a.myViolationCount || 4} Violations)</span>
                    </div>
                  )}

                  {(a.myAttemptStatus === 'submitted' || a.myAttemptStatus === 'graded') && (
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Score: {a.myScoreObtained} / {a.totalMarks}</span>
                      </span>
                      <span className="font-mono font-extrabold">{a.myPercentage}%</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-1">
                    {isQuiz ? (
                      a.myAttemptStatus === 'terminated' ? (
                        <button
                          type="button"
                          disabled
                          className="btn-soft-danger w-full cursor-not-allowed opacity-85"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Assessment Disqualified</span>
                        </button>
                      ) : a.myAttemptStatus === 'submitted' || a.myAttemptStatus === 'graded' ? (
                        <button
                          type="button"
                          onClick={() => handleViewResult(a.myAttemptId)}
                          className="btn-soft-success w-full"
                        >
                          <Award className="w-4 h-4" />
                          <span>View Graded Result & Feedback</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartQuiz(a)}
                          className="btn-ai w-full"
                        >
                          <Clock className="w-4 h-4" />
                          <span>{a.myAttemptStatus === 'in_progress' ? 'Resume Online Quiz' : 'Start Online Quiz'}</span>
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAssignment(a);
                          setSubmissionModalOpen(true);
                        }}
                        className="btn-soft-primary w-full"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>Submit Assignment</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================================
          MODAL: INTERACTIVE LIVE ONLINE QUIZ TAKING ENVIRONMENT
      ========================================================================= */}
      {activeQuizSession && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="modal-surface rounded-2xl max-w-4xl w-full max-h-[95vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 relative">
            {/* Top Bar: Title, Questions Counter, Real-time Anti-Cheat Strikes Badge, Live Countdown Timer */}
            <div className="modal-header p-4 flex items-center justify-between flex-wrap gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  [{activeQuizSession.assessment.courseCode}] Official Quiz Session
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-foreground">
                  {activeQuizSession.assessment.title}
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Real-time Anti-Cheat Strikes Badge */}
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm ${
                  violationCount === 0
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                    : violationCount <= 2
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40 animate-pulse'
                }`}>
                  {violationCount === 0 ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span>
                    Anti-Cheat: <span className="font-mono text-sm">{violationCount}</span> / 3 Strikes
                  </span>
                  {violationCount > 0 && violationCount <= 3 && (
                    <span className="text-[10px] uppercase font-semibold text-rose-600 dark:text-rose-400">
                      ({3 - violationCount} left)
                    </span>
                  )}
                </div>

                {/* Countdown Timer Banner */}
                <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-extrabold text-sm ${
                  remainingSeconds < 120
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse'
                    : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                }`}>
                  <Clock className="w-4 h-4" />
                  <span>
                    {Math.floor(remainingSeconds / 60)
                      .toString()
                      .padStart(2, '0')}
                    :
                    {(remainingSeconds % 60).toString().padStart(2, '0')}
                  </span>
                  <span className="text-[10px] font-normal uppercase text-muted-foreground">remaining</span>
                </div>
              </div>
            </div>

            {/* Quiz Body: Question Canvas + Question Palette */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-4 gap-6 select-none relative bg-card">
              {/* Question Canvas (Left 3 columns) */}
              <div className="md:col-span-3 space-y-5">
                {activeQuizSession.questions.length === 0 ? (
                  <div className="p-8 text-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                    No questions were found in this assessment. Contact your instructor before submitting.
                  </div>
                ) : (() => {
                  const currentQ = activeQuizSession.questions[currentQuestionIndex] || activeQuizSession.questions[0];
                  const selected = selectedAnswers[currentQ.id];

                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground">
                          Question {currentQuestionIndex + 1} of {activeQuizSession.questions.length}
                        </span>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-secondary text-foreground border border-border">
                          {currentQ.marks || 1} Mark(s)
                        </span>
                      </div>

                      {/* Question Statement */}
                      <div className="modal-well p-4 text-sm font-bold text-foreground leading-relaxed whitespace-pre-line">
                        {currentQ.questionText}
                      </div>

                      {/* Options Radio List */}
                      <div className="space-y-2.5">
                        {(currentQ.options || []).map((opt, oIdx) => {
                          const isChecked = selected === opt;
                          return (
                            <label
                              key={`${currentQ.id}-${oIdx}`}
                              onClick={() => handleSelectOption(currentQ.id, opt)}
                              className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                                isChecked
                                  ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary/40'
                                  : 'bg-card border-border hover:bg-muted/50 text-foreground'
                              }`}
                            >
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                isChecked ? 'border-primary bg-primary text-white' : 'border-border'
                              }`}>
                                {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                              <span className="leading-snug">{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Bottom Navigation Buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <button
                    type="button"
                    disabled={currentQuestionIndex === 0}
                    onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                    className="btn-secondary"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Question</span>
                  </button>

                  {currentQuestionIndex < activeQuizSession.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentQuestionIndex((prev) => Math.min(activeQuizSession.questions.length - 1, prev + 1))}
                      className="btn-primary"
                    >
                      <span>Next Question</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleFinalSubmitQuiz(false)}
                      disabled={isSubmittingQuiz}
                      className="btn-success"
                    >
                      {isSubmittingQuiz ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>Review & Submit Quiz</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Question Navigator Palette (Right column) */}
              <div className="space-y-4 border-l border-border pl-4 hidden md:block">
                <div>
                  <h4 className="text-xs font-bold text-foreground">Question Navigator</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Jump directly to any item:</p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {activeQuizSession.questions.map((q, idx) => {
                    const isAnswered = Boolean(selectedAnswers[q.id]);
                    const isCurrent = currentQuestionIndex === idx;

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentQuestionIndex(idx)}
                        className={`h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-primary text-white ring-2 ring-primary/40'
                            : isAnswered
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                            : 'bg-secondary text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-border space-y-1.5 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-emerald-500/20 border border-emerald-500/40" />
                    <span>Answered ({Object.keys(selectedAnswers).length})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-secondary border border-border" />
                    <span>Remaining ({activeQuizSession.questions.length - Object.keys(selectedAnswers).length})</span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => handleFinalSubmitQuiz(false)}
                    disabled={isSubmittingQuiz}
                    className="btn-success w-full"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit Quiz Now</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL OVERLAY: ANTI-CHEAT SECURITY VIOLATION WARNING (STRIKES 1 TO 3)
      ========================================================================= */}
      {activeWarning && !isTerminatedLockout && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="modal-surface rounded-2xl border-2 border-amber-500 max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                  Proctoring Anomaly Detected
                </span>
                <h3 className="text-lg font-extrabold text-foreground">
                  Security Warning: Strike {activeWarning.violationNumber} of 3
                </h3>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-foreground space-y-1.5 leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Violation: {activeWarning.message || 'Suspicious activity detected'}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                You switched browser tabs, lost window focus, or attempted an unauthorized shortcut/copy command.
              </p>
            </div>

            <div className="text-xs text-muted-foreground space-y-2">
              <p className="font-bold text-foreground">
                ⚠️ Strike Policy Notice:
              </p>
              <p className="text-[11px] leading-relaxed">
                You have <strong className="text-rose-600 dark:text-rose-400 font-mono text-xs">{activeWarning.strikesRemaining}</strong> warning(s) remaining.
                If you exceed 3 strikes (i.e. on your 4th violation), this assessment will be <strong className="text-rose-600 dark:text-rose-400 font-bold">IMMEDIATELY TERMINATED</strong>, your attempt will be auto-submitted as <strong className="text-rose-600 dark:text-rose-400 font-bold">DISQUALIFIED (Zero Score)</strong>, and an anti-cheat incident log will be delivered to your course instructor.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveWarning(null)}
                className="btn-gold w-full"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>I Understand & Resume Test</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL OVERLAY: ASSESSMENT TERMINATED & DISQUALIFIED (EXCEEDED 3 STRIKES)
      ========================================================================= */}
      {isTerminatedLockout && (
        <div className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-lg flex items-center justify-center p-4">
          <div className="modal-surface rounded-2xl border-2 border-rose-600 max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center border border-rose-500/30">
              <Ban className="w-10 h-10 stroke-[2.5]" />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
                Academic Integrity Violation
              </span>
              <h3 className="text-xl font-extrabold text-foreground">
                Assessment Terminated & Locked
              </h3>
              <p className="text-xs text-muted-foreground">
                Your online assessment session has been terminated due to anti-cheat policy violations.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Status: Disqualified</span>
                </span>
                <span className="font-mono">{violationCount} Strikes Recorded</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                <strong className="text-foreground">Reason:</strong> {terminationReason || 'Exceeded the allowable security violation threshold (more than 3 strikes).'}
              </p>
              <div className="pt-1 text-[11px] text-muted-foreground border-t border-rose-500/20">
                A digital forensic log with exact timestamps, event types, and browser metrics has been submitted to your course teacher for review.
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsTerminatedLockout(false);
                  setActiveQuizSession(null);
                  setActiveWarning(null);
                  queryClient.invalidateQueries({ queryKey: ['student-assessments-all'] });
                }}
                className="btn-danger w-full"
              >
                <span>Return to Assessments Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: QUIZ AUTO-GRADED RESULT & EXPLANATION REVIEW
      ========================================================================= */}
      {resultModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="modal-surface rounded-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="text-center space-y-2 border-b border-border pb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/20">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold tracking-tight text-foreground">Quiz Evaluation Completed</h3>
              <p className="text-xs text-muted-foreground">
                Your online test responses have been evaluated and committed to the university record.
              </p>
            </div>

            {/* Scorecard */}
            <div className="modal-well p-4 grid grid-cols-3 gap-3 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Marks Obtained</span>
                <span className="text-lg font-mono font-extrabold text-foreground">
                  {resultModalData.scoreObtained} / {resultModalData.totalMarks}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Percentage</span>
                <span className="text-lg font-mono font-extrabold text-blue-600 dark:text-blue-400">
                  {resultModalData.percentage}%
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Result Status</span>
                <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full inline-block mt-1 ${
                  Number(resultModalData.percentage) >= 50
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                }`}>
                  {Number(resultModalData.percentage) >= 50 ? 'PASSED' : 'UNSATISFACTORY'}
                </span>
              </div>
            </div>

            {/* Detailed Question Answers (if available) */}
            {resultModalData.answers && (
              <div className="overflow-y-auto flex-1 space-y-3 pr-1 text-xs">
                <span className="font-bold text-muted-foreground uppercase text-[10px] block">
                  Question Breakdown & Verified Keys:
                </span>
                {resultModalData.answers.map((ans, i) => (
                  <div
                    key={ans.answerId || i}
                    className={`p-3 rounded-xl border space-y-1.5 text-foreground ${
                      ans.isCorrect
                        ? 'bg-emerald-500/10 border-emerald-500/20'
                        : 'bg-rose-500/10 border-rose-500/20'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>Q{i + 1}: {ans.questionText}</span>
                      <span className={ans.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                        {ans.isCorrect ? `+${Number(ans.marksAwarded ?? 1).toFixed(1)} Marks` : '0.0 Marks'}
                      </span>
                    </div>

                    <div className="text-muted-foreground">
                      Your Answer: <span className="font-bold text-foreground">{ans.selectedOption || 'Not answered'}</span>
                    </div>
                    {!ans.isCorrect && ans.correctAnswer && (
                      <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Correct Answer: <span>{ans.correctAnswer}</span>
                      </div>
                    )}
                    {ans.explanation && (
                      <div className="text-[11px] text-muted-foreground italic bg-card p-2 rounded-lg border border-border">
                        {ans.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setResultModalData(null)}
                className="btn-primary"
              >
                Close & Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: SUBMIT SUBJECTIVE ASSIGNMENT (FILES / TEXT)
      ========================================================================= */}
      {submissionModalOpen && activeAssignment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="modal-surface rounded-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-foreground">Submit Assignment</h3>
                <p className="text-xs text-muted-foreground">{activeAssignment.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSubmissionModalOpen(false)}
                className="btn-icon-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-foreground mb-1">Written Solution / Submission Text</label>
                <textarea
                  rows={4}
                  placeholder="Paste your analysis, query code, or assignment response here..."
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  className="input-pro h-auto py-2 text-xs font-mono resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-foreground mb-1">Document Attachment URL / Link</label>
                <input
                  type="url"
                  placeholder="e.g. https://storage.unismart.edu/assignments/submission.pdf"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  className="input-pro text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setSubmissionModalOpen(false)}
                className="btn-secondary"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => submitAssignmentMutation.mutate()}
                disabled={submitAssignmentMutation.isPending || (!submissionText.trim() && !attachmentUrl.trim())}
                className="btn-primary"
              >
                {submitAssignmentMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Submit Work</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
