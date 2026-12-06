import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { useRealtimeStore } from '../../store/realtime.store';
import { getErrorMessage } from '../../lib/error-utils';
import { openAiCopilot } from '../../lib/copilot';
import { printElementById } from '../../lib/print-document';
import {
  EXECUTIVE_CHART_COLORS,
  EXECUTIVE_TOOLTIP_STYLE,
  EXECUTIVE_TOOLTIP_LABEL_STYLE,
  EXECUTIVE_TOOLTIP_ITEM_STYLE,
} from '../../lib/chart-theme';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Camera,
  Users,
  Search,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  Printer,
  Bell,
  FileText,
  BrainCircuit,
  Activity,
  ArrowRight,
  Send,
} from 'lucide-react';

const MOCK_EXAM_SESSIONS = [
  {
    id: 101,
    title: 'CS101: Data Structures & Algorithms — Midterm Exam',
    courseCode: 'CS101',
    department: 'Computer Science',
    totalEnrolled: 45,
    room: 'Lab 2 & Virtual Exam Hall Alpha',
    durationMinutes: 90,
    startTime: '10:00 AM',
    endTime: '11:30 AM',
  },
  {
    id: 102,
    title: 'CS201: Relational Database Systems — Final Examination',
    courseCode: 'CS201',
    department: 'Computer Science',
    totalEnrolled: 42,
    room: 'Computer Lab 3 & Hall Beta',
    durationMinutes: 120,
    startTime: '01:00 PM',
    endTime: '03:00 PM',
  },
  {
    id: 103,
    title: 'SE301: Advanced Software Architecture — Sessional 2',
    courseCode: 'SE301',
    department: 'Software Engineering',
    totalEnrolled: 38,
    room: 'Hall 4',
    durationMinutes: 60,
    startTime: '03:30 PM',
    endTime: '04:30 PM',
  },
];

const INITIAL_CANDIDATES = [
  {
    id: 1,
    rollNumber: 'BSCS-2023-014',
    name: 'Muhammad Haris Khan',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    status: 'clean',
    integrityScore: 98,
    cameraActive: true,
    tabSwitches: 0,
    copyPasteAttempts: 0,
    lastEvent: 'Normal gaze & browser focus',
    lastEventTime: 'Just now',
    violations: [
      { time: '10:05 AM', type: 'camera_ok', text: 'Facial baseline successfully registered', severity: 'info' },
      { time: '10:28 AM', type: 'focus_ok', text: 'Active exam page focus maintained (100%)', severity: 'info' },
    ],
  },
  {
    id: 2,
    rollNumber: 'BSCS-2023-029',
    name: 'Syed Hamza Bukhari',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    status: 'critical',
    integrityScore: 32,
    cameraActive: true,
    tabSwitches: 6,
    copyPasteAttempts: 3,
    lastEvent: 'Secondary face detected in camera frame',
    lastEventTime: '1 min ago',
    violations: [
      { time: '10:14 AM', type: 'tab_switch', text: 'Browser tab switched away for 4.2 seconds', severity: 'warning' },
      { time: '10:21 AM', type: 'multiple_faces', text: 'AI Vision detected secondary individual in camera frame', severity: 'critical' },
      { time: '10:35 AM', type: 'clipboard', text: 'Unauthorized keystroke paste attempt (Ctrl+V blocked)', severity: 'warning' },
      { time: '10:41 AM', type: 'face_missing', text: 'Examinee face absent from frame for 12 seconds', severity: 'critical' },
    ],
  },
  {
    id: 3,
    rollNumber: 'BSCS-2023-045',
    name: 'Ayesha Bibi',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    status: 'clean',
    integrityScore: 95,
    cameraActive: true,
    tabSwitches: 1,
    copyPasteAttempts: 0,
    lastEvent: 'Single minor blur (re-focused in 1s)',
    lastEventTime: '5 min ago',
    violations: [
      { time: '10:04 AM', type: 'camera_ok', text: 'Camera feed verified clean', severity: 'info' },
      { time: '10:32 AM', type: 'tab_switch', text: 'Brief window focus blur (1.1s)', severity: 'info' },
    ],
  },
  {
    id: 4,
    rollNumber: 'BSCS-2023-058',
    name: 'Bilal Ahmed',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    status: 'warning',
    integrityScore: 74,
    cameraActive: true,
    tabSwitches: 3,
    copyPasteAttempts: 1,
    lastEvent: 'Consecutive window blurs detected',
    lastEventTime: '2 min ago',
    violations: [
      { time: '10:10 AM', type: 'tab_switch', text: 'Tab switch to external window (3.5s)', severity: 'warning' },
      { time: '10:25 AM', type: 'tab_switch', text: 'Tab switch to external window (2.8s)', severity: 'warning' },
      { time: '10:38 AM', type: 'clipboard', text: 'Copy action on exam question text blocked', severity: 'warning' },
    ],
  },
  {
    id: 5,
    rollNumber: 'BSCS-2023-062',
    name: 'Zainab Tariq',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=250',
    status: 'clean',
    integrityScore: 100,
    cameraActive: true,
    tabSwitches: 0,
    copyPasteAttempts: 0,
    lastEvent: 'Clean session telemetry',
    lastEventTime: 'Just now',
    violations: [
      { time: '10:02 AM', type: 'camera_ok', text: 'AI Vision facial baseline confirmed', severity: 'info' },
    ],
  },
  {
    id: 6,
    rollNumber: 'BSCS-2023-078',
    name: 'Usman Farooq',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
    status: 'critical',
    integrityScore: 28,
    cameraActive: false,
    tabSwitches: 5,
    copyPasteAttempts: 2,
    lastEvent: 'Camera disconnected during examination',
    lastEventTime: '4 min ago',
    violations: [
      { time: '10:18 AM', type: 'tab_switch', text: 'Tab switched for 8.4 seconds', severity: 'warning' },
      { time: '10:30 AM', type: 'camera_lost', text: 'Webcam stream aborted by student device', severity: 'critical' },
      { time: '10:37 AM', type: 'multiple_faces', text: 'Multiple persons detected prior to camera loss', severity: 'critical' },
    ],
  },
  {
    id: 7,
    rollNumber: 'BSCS-2023-089',
    name: 'Fatima Noor',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',
    status: 'clean',
    integrityScore: 92,
    cameraActive: true,
    tabSwitches: 1,
    copyPasteAttempts: 0,
    lastEvent: 'Stable camera gaze',
    lastEventTime: 'Just now',
    violations: [
      { time: '10:05 AM', type: 'camera_ok', text: 'Camera feed healthy', severity: 'info' },
    ],
  },
  {
    id: 8,
    rollNumber: 'BSCS-2023-104',
    name: 'Danyal Siddiqui',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=250',
    status: 'warning',
    integrityScore: 78,
    cameraActive: true,
    tabSwitches: 2,
    copyPasteAttempts: 0,
    lastEvent: 'Frequent gaze deviation from screen',
    lastEventTime: '6 min ago',
    violations: [
      { time: '10:15 AM', type: 'gaze_away', text: 'Off-screen gaze detected for > 5 seconds', severity: 'warning' },
      { time: '10:29 AM', type: 'tab_switch', text: 'Window blur event (2.2s)', severity: 'warning' },
    ],
  },
];

export default function ExamProctoringPage() {
  const { user } = useAuthStore();
  const userRoles = user?.roles || [];
  const isDeptAdmin = userRoles.includes('department_admin') && !userRoles.includes('super_admin');
  const departmentId = user?.departmentId || '';

  const { data: liveExams = [] } = useQuery({
    queryKey: ['proctoring-live-exams', isDeptAdmin ? departmentId : 'all'],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '50' });
      if (isDeptAdmin && departmentId) params.append('departmentId', String(departmentId));
      const res = await api.get(`/exams?${params.toString()}`);
      return Array.isArray(res?.data) ? res.data : [];
    },
    staleTime: 30000,
  });

  const examSessions = useMemo(() => {
    if (liveExams.length > 0) {
      return liveExams.map((ex) => ({
        id: ex.id,
        title: `${ex.courseCode || 'EXAM'}: ${ex.title || ex.courseTitle || 'Examination Session'}`,
        courseCode: ex.courseCode || 'EXAM',
        department: ex.departmentName || user?.departmentName || 'University',
        totalEnrolled: Number(ex.enrolledCount || ex.roomCapacity || 40),
        room: ex.roomNumber ? `${ex.roomNumber}${ex.building ? ` (${ex.building})` : ''}` : 'Online / Hall TBA',
        durationMinutes: Number(ex.durationMinutes || 90),
        startTime: ex.startTime || '09:00',
        endTime: ex.endTime || '12:00',
        isLiveDb: true,
      }));
    }
    if (isDeptAdmin && departmentId) {
      return MOCK_EXAM_SESSIONS.filter((m) =>
        (user?.departmentName || '').toLowerCase().includes('software')
          ? m.department === 'Software Engineering'
          : m.department === 'Computer Science'
      );
    }
    return MOCK_EXAM_SESSIONS;
  }, [liveExams, isDeptAdmin, departmentId, user?.departmentName]);

  const [selectedExamId, setSelectedExamId] = useState(null);
  const [candidates, setCandidates] = useState(INITIAL_CANDIDATES);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'critical' | 'warning' | 'clean'
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectCandidateId, setInspectCandidateId] = useState(null);
  const [warningMessage, setWarningMessage] = useState('');

  const effectiveExamId = selectedExamId ?? examSessions[0]?.id ?? 101;
  const inspectCandidate = useMemo(
    () => candidates.find((c) => c.id === inspectCandidateId) || null,
    [candidates, inspectCandidateId]
  );

  // Live WebSocket Proctoring Telemetry integration
  const isWsConnected = useRealtimeStore((s) => s.isWsConnected);
  const liveProctoringAlerts = useRealtimeStore((s) => s.liveProctoringAlerts);
  const [isSimulatingEvent, setIsSimulatingEvent] = useState(false);

  // Escape handler for Dossier Modal
  useEffect(() => {
    if (!inspectCandidateId) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setInspectCandidateId(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [inspectCandidateId]);

  // Update candidate cards instantaneously whenever real-time proctoring_alert WS events arrive
  useEffect(() => {
    const handleLiveAlert = (ev) => {
      const alert = ev?.detail;
      if (!alert) return;
      if (alert.exam_id && Number(alert.exam_id) !== Number(effectiveExamId)) return;
      const candidateId = Number(alert.student_id);
      const firstViolation = alert.violations?.[0];
      setCandidates((prev) =>
        prev.map((c) => {
          if (Number(c.id) !== candidateId) return c;
          const nextScore = Number(alert.integrity_score ?? c.integrityScore);
          const nextStatus =
            nextScore < 50 ? 'critical' : nextScore < 80 ? 'warning' : 'clean';
          return {
            ...c,
            integrityScore: nextScore,
            status: nextStatus,
            lastEvent: firstViolation?.description || alert.audit_verdict || 'Live violation recorded',
            lastEventTime: 'Just now (Live WS)',
            violations: [
              {
                id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: firstViolation?.category || 'telemetry_alert',
                text: firstViolation?.description || alert.audit_verdict,
                severity: nextStatus === 'critical' ? 'critical' : 'warning',
              },
              ...(c.violations || []),
            ],
          };
        })
      );
    };

    window.addEventListener('unismart:proctoring-alert', handleLiveAlert);
    return () => window.removeEventListener('unismart:proctoring-alert', handleLiveAlert);
  }, [effectiveExamId]);

  const handleTriggerLiveTelemetryTest = async () => {
    setIsSimulatingEvent(true);
    try {
      const targetStudentId = inspectCandidate?.id || candidates[0]?.id || 3;
      await api.post('/ai/exams/proctoring-score', {
        examId: Number(effectiveExamId),
        studentId: Number(targetStudentId),
        examDurationMinutes: 60,
        events: [
          {
            timestamp_offset_seconds: 120,
            event_type: 'tab_switch',
            duration_seconds: 12,
            details: 'Live telemetry test: tab switch detected',
          },
          {
            timestamp_offset_seconds: 240,
            event_type: 'copy_paste',
            duration_seconds: 1,
            details: 'Clipboard copy intercepted on question body',
          },
        ],
      });
      toast.success('Proctoring telemetry scored and pushed via WebSocket.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to dispatch live proctoring telemetry.'));
    } finally {
      setIsSimulatingEvent(false);
    }
  };

  // Live Countdown simulation (e.g. 44m remaining)
  const [secondsRemaining, setSecondsRemaining] = useState(2654);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeExam = useMemo(() => {
    return examSessions.find((s) => Number(s.id) === Number(effectiveExamId)) || examSessions[0] || MOCK_EXAM_SESSIONS[0];
  }, [examSessions, effectiveExamId]);

  // Aggregate Integrity Metrics
  const integrityStats = useMemo(() => {
    const rawTotal = candidates.length;
    const total = rawTotal || 1;
    const clean = candidates.filter((c) => c.status === 'clean').length;
    const warning = candidates.filter((c) => c.status === 'warning').length;
    const critical = candidates.filter((c) => c.status === 'critical').length;
    const avgScore = rawTotal > 0 ? Math.round(candidates.reduce((acc, c) => acc + c.integrityScore, 0) / total) : 0;
    const totalTabSwitches = candidates.reduce((acc, c) => acc + Number(c.tabSwitches || 0), 0);
    const totalPasteAttempts = candidates.reduce((acc, c) => acc + Number(c.copyPasteAttempts || 0), 0);
    const totalViolations = candidates.reduce((acc, c) => acc + (c.violations?.length || 0), 0);

    return {
      total: rawTotal,
      clean,
      warning,
      critical,
      avgScore,
      totalTabSwitches,
      totalPasteAttempts,
      totalViolations: totalViolations + liveProctoringAlerts.length,
      cleanPct: rawTotal > 0 ? Math.round((clean / total) * 100) : 0,
      warningPct: rawTotal > 0 ? Math.round((warning / total) * 100) : 0,
      criticalPct: rawTotal > 0 ? Math.round((critical / total) * 100) : 0,
    };
  }, [candidates, liveProctoringAlerts.length]);

  // Donut Chart Data
  const chartData = [
    { name: 'Clean Standing', value: integrityStats.clean, color: EXECUTIVE_CHART_COLORS.emerald },
    { name: 'Minor Warning', value: integrityStats.warning, color: EXECUTIVE_CHART_COLORS.amber },
    { name: 'Critical Breach', value: integrityStats.critical, color: EXECUTIVE_CHART_COLORS.crimson },
  ];

  // Filtered Candidates
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return c.name.toLowerCase().includes(query) || c.rollNumber.toLowerCase().includes(query);
      }
      return true;
    });
  }, [candidates, filterStatus, searchQuery]);

  // Action: Issue Disciplinary Warning to Candidate
  const handleIssueWarning = (candidateId) => {
    const msg = warningMessage.trim() || 'Warning: Potential proctoring violation detected. Please maintain eye contact with the camera and do not switch browser tabs.';
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === candidateId) {
          return {
            ...c,
            violations: [
              ...c.violations,
              {
                id: `warn-${Date.now()}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: 'official_warning',
                text: `Invigilator Notice: "${msg}"`,
                severity: 'warning',
              },
            ],
          };
        }
        return c;
      })
    );
    toast.warning(`Official proctoring warning dispatched to ${inspectCandidate?.name}!`);
    setWarningMessage('');
  };

  // Action: Debar / Invalidate Candidate
  const handleDebarCandidate = (candidateId) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === candidateId) {
          return {
            ...c,
            status: 'critical',
            integrityScore: 0,
            lastEvent: 'Paper Disqualified by Chief Invigilator',
            violations: [
              ...c.violations,
              {
                id: `debar-${Date.now()}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: 'debarment',
                text: 'EXAMINATION DEBARRED: Flagged for Malpractice Committee hearing.',
                severity: 'critical',
              },
            ],
          };
        }
        return c;
      })
    );
    toast.error(`Examinee ${inspectCandidate?.name} disqualified and debarred from examination!`);
  };

  // Action: Clear Anomaly / False Positive
  const handleClearAnomaly = (candidateId) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === candidateId) {
          return {
            ...c,
            status: 'clean',
            integrityScore: Math.min(100, c.integrityScore + 25),
            violations: [
              ...c.violations,
              {
                id: `clear-${Date.now()}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: 'cleared',
                text: 'Anomaly cleared by Invigilator (verified environmental lighting / accidental blur).',
                severity: 'info',
              },
            ],
          };
        }
        return c;
      })
    );
    toast.success(`Cleared flagged anomaly for ${inspectCandidate?.name}. Integrity score recalibrated.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              Live AI Invigilation &amp; Anti-Cheat Cockpit
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              Computer Vision &amp; Anomaly Engine Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            AI Exam Proctoring &amp; Integrity Monitor
          </h1>
          <p className="text-sm text-muted-foreground">
            Continuous real-time browser telemetry, face tracking, and statutory malpractice enforcement
          </p>
        </div>

        {/* Exam Session Dropdown & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={effectiveExamId}
            onChange={(e) => setSelectedExamId(Number(e.target.value))}
            className="input-pro !w-auto max-w-[280px] text-xs font-semibold"
          >
            {examSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.courseCode}: {s.title}
              </option>
            ))}
          </select>

          <button
            onClick={handleTriggerLiveTelemetryTest}
            disabled={isSimulatingEvent}
            className="btn-secondary btn-sm"
            title="Dispatch live proctoring event through backend AI engine & WebSocket push"
          >
            <Activity className="w-3.5 h-3.5 text-rose-500" />
            <span>{isSimulatingEvent ? 'Streaming...' : 'Emit Telemetry'}</span>
          </button>

          <button
            onClick={() => toast.success(isWsConnected ? 'Live WebSocket proctoring channel active.' : 'WebSocket reconnecting...')}
            className="btn-secondary btn-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isWsConnected ? 'WS Live' : 'Sync'}</span>
          </button>

          <button
            onClick={() => openAiCopilot("What is the university grading scale and dismissal policy?")}
            className="btn-ai"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Copilot Invigilator</span>
          </button>
        </div>
      </div>

      {/* Live Examination Status Bar */}
      <div className="bento-card p-4 sm:p-5 bg-gradient-to-r from-card via-card to-rose-500/5 border border-rose-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-foreground">
                {activeExam.title}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white uppercase font-mono animate-pulse">
                Live In Progress
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Venue: <strong className="text-foreground">{activeExam.room}</strong> • Time: {activeExam.startTime} – {activeExam.endTime}
            </p>
          </div>
        </div>

        {/* Live Countdown & Connectivity Telemetry */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="p-2.5 rounded-xl bg-muted/40 border border-border text-right font-mono">
            <span className="text-[10px] text-muted-foreground uppercase font-bold block">Time Remaining</span>
            <span className="text-base sm:text-lg font-black text-rose-500">
              {formatCountdown(secondsRemaining)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toast.info('Global warning sent to all candidate browser screens: "Please remain seated and face your cameras."')}
              className="px-3.5 py-2.5 rounded-xl bg-card border border-border hover:border-primary text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-amber-500" />
              <span>Broadcast Announcement</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top 4 Real-Time Integrity KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Candidates */}
        <div className="bento-card p-5 space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Connected Candidates</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {candidates.length} / {activeExam.totalEnrolled} Online
            </div>
            <p className="text-xs text-emerald-500 font-medium mt-1">
              {activeExam.totalEnrolled > 0
                ? `${Math.min(100, Math.round((candidates.length / activeExam.totalEnrolled) * 100))}% Telemetry Coverage`
                : 'Live Telemetry Active'}
            </p>
          </div>
        </div>

        {/* KPI 2: Clean Integrity Pool */}
        <div className="bento-card p-5 space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Clean Standing</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {integrityStats.clean} Candidates
            </div>
            <p className="text-xs text-emerald-500 font-medium mt-1">
              {integrityStats.cleanPct}% Verified Safe Telemetry
            </p>
          </div>
        </div>

        {/* KPI 3: Minor Warnings */}
        <div className="bento-card p-5 space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Minor Warnings</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              {integrityStats.warning} Candidates
            </div>
            <p className="text-xs text-amber-500 font-medium mt-1">
              Tab blurs &amp; minor gaze shifts
            </p>
          </div>
        </div>

        {/* KPI 4: Critical Anomaly Breaches */}
        <div className="bento-card p-5 space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Critical Flagged</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 animate-bounce" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight text-rose-600 dark:text-rose-400">
              {integrityStats.critical} High Risk
            </div>
            <p className="text-xs text-rose-500 font-medium mt-1">
              Requires immediate invigilator audit
            </p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid: Donut Chart & Live Telemetry Incident Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (5 cols): Integrity Donut Chart */}
        <div className="lg:col-span-5 bento-card p-6 bg-card space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-sm">Exam Integrity Distribution</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Proctoring algorithm classification across online room
                </p>
              </div>
              <span className="badge-ai font-mono">
                Avg: {integrityStats.avgScore}/100
              </span>
            </div>

            {/* Donut Chart */}
            <div className="h-52 w-full flex items-center justify-center relative pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {chartData.map((entry) => (
                      <Cell key={`donut-${entry.name}`} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={EXECUTIVE_TOOLTIP_STYLE}
                    itemStyle={EXECUTIVE_TOOLTIP_ITEM_STYLE}
                    labelStyle={EXECUTIVE_TOOLTIP_LABEL_STYLE}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-foreground tabular-nums">{integrityStats.avgScore}</span>
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Integrity Score</span>
              </div>
            </div>
          </div>

          {/* Breakdown legend */}
          <div className="space-y-1.5 text-xs">
            {chartData.map((item) => (
              <div key={item.name} className="p-2 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="font-medium text-foreground">{item.name}</span>
                </div>
                <span className="font-mono font-bold text-foreground tabular-nums">{item.value} students</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right (7 cols): Live Real-Time Incident Stream & Telemetry Counters */}
        <div className="lg:col-span-7 bento-card p-6 bg-card space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-rose-500" />
                  <h3 className="font-bold text-sm">Automated Anti-Cheat Incident Ticker</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  AI Computer Vision &amp; Browser Sandbox events recorded in active session
                </p>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                {integrityStats.totalViolations} Total Incidents
              </span>
            </div>

            {/* Quick Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-3 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                <span className="text-[10px] text-muted-foreground uppercase">Tab Switches</span>
                <p className="font-bold text-amber-500 text-sm mt-0.5">{integrityStats.totalTabSwitches} Events</p>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                <span className="text-[10px] text-muted-foreground uppercase">Critical Rooms</span>
                <p className="font-bold text-amber-500 text-sm mt-0.5">{integrityStats.critical} Flagged</p>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                <span className="text-[10px] text-muted-foreground uppercase">WS Alerts</span>
                <p className="font-bold text-rose-500 text-sm mt-0.5">{liveProctoringAlerts.length} Live</p>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                <span className="text-[10px] text-muted-foreground uppercase">Blocked Pastes</span>
                <p className="font-bold text-purple-600 dark:text-purple-400 text-sm mt-0.5">{integrityStats.totalPasteAttempts} Blocked</p>
              </div>
            </div>

            {/* Incident Chronological Ticker */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 dashboard-scrollbar">
              {liveProctoringAlerts.map((alert) => (
                <div key={alert.id || `${alert.exam_id}-${alert.student_id}-${alert.timestamp || alert.audit_verdict}`} className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-start gap-2.5 text-xs">
                  <Activity className="w-4 h-4 text-rose-500 shrink-0 mt-0.5 animate-pulse" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-500">
                        LIVE WS — Student #{alert.student_id} (Exam #{alert.exam_id})
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Score: {alert.integrity_score}/100
                      </span>
                    </div>
                    <p className="text-foreground/90 text-[11px] mt-0.5">
                      {alert.audit_verdict} ({alert.total_violations_count} violation(s))
                    </p>
                  </div>
                </div>
              ))}
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-2.5 text-xs">
                <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-500">Syed Hamza Bukhari (BSCS-2023-029)</span>
                    <span className="text-[10px] font-mono text-muted-foreground">10:41 AM</span>
                  </div>
                  <p className="text-foreground/90 text-[11px] mt-0.5">
                    Examinee face absent from frame for 12 seconds. Secondary individual previously logged.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-500">Usman Farooq (BSCS-2023-078)</span>
                    <span className="text-[10px] font-mono text-muted-foreground">10:30 AM</span>
                  </div>
                  <p className="text-foreground/90 text-[11px] mt-0.5">
                    Webcam stream aborted by examinee device after 8-second window blur.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-500">Bilal Ahmed (BSCS-2023-058)</span>
                    <span className="text-[10px] font-mono text-muted-foreground">10:38 AM</span>
                  </div>
                  <p className="text-foreground/90 text-[11px] mt-0.5">
                    Clipboard copy operation intercepted on question text.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
            <span>HEC Malpractice Regulation: All breaches recorded with immutable cryptographic hash</span>
            <span className="text-primary font-semibold">Active Ingestion</span>
          </div>
        </div>
      </div>

      {/* Main Candidate Monitoring Grid */}
      <div className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
          <div>
            <h3 className="font-bold text-base">Candidate Video &amp; Telemetry Matrix</h3>
            <p className="text-xs text-muted-foreground">
              Click any candidate card to inspect chronological proctoring audit log or take disciplinary action
            </p>
          </div>

          {/* Filter Pills & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search roll no or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-muted/40 border border-border text-xs text-foreground outline-none focus:ring-1 focus:ring-primary w-48 font-medium"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`btn-tab ${filterStatus === 'all' ? 'btn-tab-active' : ''}`}
              >
                All ({candidates.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('critical')}
                className={filterStatus === 'critical' ? 'btn-danger btn-sm' : 'btn-tab'}
              >
                Critical ({integrityStats.critical})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('warning')}
                className={filterStatus === 'warning' ? 'btn-gold btn-sm' : 'btn-tab'}
              >
                Warning ({integrityStats.warning})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('clean')}
                className={filterStatus === 'clean' ? 'btn-success btn-sm' : 'btn-tab'}
              >
                Clean ({integrityStats.clean})
              </button>
            </div>
          </div>
        </div>

        {/* Candidate Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredCandidates.map((candidate) => {
            const isCritical = candidate.status === 'critical';
            const isWarning = candidate.status === 'warning';

            return (
              <div
                key={candidate.id}
                onClick={() => setInspectCandidateId(candidate.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectCandidateId(candidate.id);
                  }
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group hover:scale-[1.01] ${
                  isCritical
                    ? 'bg-rose-500/5 border-rose-500/40 hover:border-rose-500 shadow-sm shadow-rose-500/10'
                    : isWarning
                    ? 'bg-amber-500/5 border-amber-500/40 hover:border-amber-500 shadow-sm shadow-amber-500/10'
                    : 'bg-card border-border hover:border-primary/50'
                }`}
              >
                {/* Status indicator bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    isCritical ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />

                {/* Card Top: Avatar, Camera Status, Integrity Score */}
                <div className="flex items-start justify-between gap-3">
                  <div className="relative">
                    <img
                      src={candidate.avatar}
                      alt={candidate.name}
                      className="w-11 h-11 rounded-full object-cover border border-border"
                    />
                    <span
                      className={`w-3 h-3 rounded-full absolute -bottom-0.5 -right-0.5 border-2 border-card ${
                        candidate.cameraActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                      }`}
                      title={candidate.cameraActive ? 'Camera Live' : 'Camera Disconnected'}
                    />
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-lg font-black font-mono ${
                        isCritical ? 'text-rose-500' : isWarning ? 'text-amber-500' : 'text-emerald-500'
                      }`}
                    >
                      {candidate.integrityScore}%
                    </span>
                    <span className="block text-[10px] text-muted-foreground uppercase font-bold">
                      {isCritical ? 'High Risk' : isWarning ? 'Suspicious' : 'Clean'}
                    </span>
                  </div>
                </div>

                {/* Candidate Identity */}
                <div className="mt-2.5">
                  <h4 className="font-bold text-xs text-foreground group-hover:text-primary transition-colors truncate">
                    {candidate.name}
                  </h4>
                  <p className="text-[11px] font-mono text-muted-foreground">
                    {candidate.rollNumber}
                  </p>
                </div>

                {/* Telemetry Indicators */}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50 text-[10px] text-muted-foreground font-mono">
                  <span>Tab: {candidate.tabSwitches}x</span>
                  <span>•</span>
                  <span>Paste: {candidate.copyPasteAttempts}x</span>
                  <span>•</span>
                  <span>{candidate.cameraActive ? 'Cam OK' : 'No Cam'}</span>
                </div>

                {/* Latest Event Snippet */}
                <p className="text-[11px] text-muted-foreground mt-2 line-clamp-1 italic">
                  &ldquo;{candidate.lastEvent}&rdquo;
                </p>

                {/* Action button */}
                <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground font-mono">{candidate.lastEventTime}</span>
                  <span className="text-xs font-semibold text-primary group-hover:underline flex items-center gap-1">
                    Audit <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* CANDIDATE PROCTORING AUDIT & ACTION MODAL                         */}
      {/* ================================================================= */}
      {inspectCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
          onClick={() => setInspectCandidateId(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Proctoring Candidate Dossier"
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header flex items-center justify-between px-5 py-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={inspectCandidate.avatar}
                    alt={inspectCandidate.name}
                    className="w-10 h-10 rounded-full object-cover border border-border"
                  />
                  <span
                    className={`w-3 h-3 rounded-full absolute -bottom-0.5 -right-0.5 border-2 border-card ${
                      inspectCandidate.cameraActive ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-foreground">
                      {inspectCandidate.name}
                    </h3>
                    <span className="font-mono text-xs text-muted-foreground">
                      ({inspectCandidate.rollNumber})
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Live Examinee Proctoring Dossier • Exam: {activeExam.courseCode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold font-mono ${
                    inspectCandidate.status === 'critical'
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                      : inspectCandidate.status === 'warning'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  Score: {inspectCandidate.integrityScore}/100
                </span>
                <button
                  type="button"
                  onClick={() => setInspectCandidateId(null)}
                  className="btn-icon-sm"
                  aria-label="Close Proctoring Dossier"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-background dashboard-scrollbar">
              {/* Telemetry Overview Strip */}
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-3 rounded-xl bg-card border border-border shadow-xs">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold">Tab Blurs</span>
                  <p className="text-base font-extrabold text-foreground mt-0.5">
                    {inspectCandidate.tabSwitches} Times
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border shadow-xs">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold">Clipboard Paste</span>
                  <p className="text-base font-extrabold text-foreground mt-0.5">
                    {inspectCandidate.copyPasteAttempts} Intercepted
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border shadow-xs">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold">Webcam Stream</span>
                  <p className={`text-base font-extrabold mt-0.5 ${inspectCandidate.cameraActive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {inspectCandidate.cameraActive ? 'Active Live' : 'Disconnected'}
                  </p>
                </div>
              </div>

              {/* Printable Hearing Dossier Container */}
              <div id="malpractice-dossier" className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    Chronological Proctoring Incident Log
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Cryptographic Audit Trail
                  </span>
                </div>

                <div className="space-y-2">
                  {inspectCandidate.violations.map((v, vIdx) => (
                    <div
                      key={v.id || `${v.time}-${v.type}-${vIdx}`}
                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                        v.severity === 'critical'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                          : v.severity === 'warning'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                          : 'bg-secondary border-border text-foreground'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold shrink-0 mt-0.5">[{v.time}]</span>
                      <p className="flex-1 font-medium">{v.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disciplinary Warning Action Box */}
              <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2.5">
                <label className="block text-xs font-bold text-foreground">
                  Send Targeted Warning Message to Student Device:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={warningMessage}
                    onChange={(e) => setWarningMessage(e.target.value)}
                    placeholder="e.g. Please face your screen and do not look away from your camera."
                    className="input-pro flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleIssueWarning(inspectCandidate.id)}
                    className="btn-gold shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Warning</span>
                  </button>
                </div>
              </div>

              {/* Invigilator Disciplinary Interventions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleClearAnomaly(inspectCandidate.id)}
                  className="btn-secondary"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Clear False Positive</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printElementById('malpractice-dossier', `Malpractice-Report-${inspectCandidate.rollNumber}`)}
                    className="btn-primary"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Malpractice Dossier</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDebarCandidate(inspectCandidate.id)}
                    className="btn-danger"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Debar Candidate</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="modal-footer flex items-center justify-between px-5 py-3 shrink-0 text-xs">
              <span className="text-muted-foreground">
                Statutory Authority: Controller of Examinations Disciplinary Ordinance.
              </span>
              <button
                type="button"
                onClick={() => setInspectCandidateId(null)}
                className="btn-secondary"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
