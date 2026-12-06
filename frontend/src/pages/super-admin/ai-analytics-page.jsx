import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, unwrapApiData } from '../../lib/api';
import { QUERY_KEYS } from '../../lib/query-keys';
import { getErrorMessage } from '../../lib/error-utils';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/auth.store';
import { printElementById } from '../../lib/print-document';
import {
  Sparkles,
  AlertTriangle,
  TrendingDown,
  BrainCircuit,
  Send,
  ShieldAlert,
  GraduationCap,
  CheckCircle2,
  Search,
  BarChart3,
  Bot,
  User,
  Zap,
  Loader2,
  Flag,
  Bell,
  Printer,
  X,
  Play,
  Building2,
  Activity,
  ThumbsUp,
  Coins,
  Cpu,
} from 'lucide-react';

export default function AiAnalyticsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isDeptAdmin = Boolean(
    user?.roles?.includes('department_admin') && !user?.roles?.includes('super_admin')
  );
  const deptAdminDeptId = user?.departmentId ? String(user.departmentId) : '';

  // Filters & State
  const [selectedRiskBand, setSelectedRiskBand] = useState('all'); // 'all' | 'high' | 'moderate' | 'low'
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedFlagged, setSelectedFlagged] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('risk'); // 'risk' | 'copilot' | 'gpa' | 'triage'
  const effectiveDept = isDeptAdmin ? deptAdminDeptId : selectedDept;

  // Modals State
  const [warningModalItem, setWarningModalItem] = useState(null);
  const [customWarningMsg, setCustomWarningMsg] = useState('');
  const [detailModalItem, setDetailModalItem] = useState(null);
  const [counselingModalItem, setCounselingModalItem] = useState(null);
  const [counselingNotes, setCounselingNotes] = useState('');

  useEffect(() => {
    if (!warningModalItem && !detailModalItem && !counselingModalItem) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setWarningModalItem(null);
        setDetailModalItem(null);
        setCounselingModalItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [warningModalItem, detailModalItem, counselingModalItem]);

  // Copilot Chat State
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello Dean / Administrator! I am UniSmart Decision Support Copilot, grounded with live university telemetry. I can analyze student retention risks, identify attendance attrition patterns, or simulate grievance sentiment. How may I assist your academic governance today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Triage Playground State
  const [triageInput, setTriageInput] = useState({
    title: 'Severe projector flicker and broken AC in Lecture Hall 201 during finals',
    description:
      'Students are unable to read slides during examination reviews due to extreme screen distortion and uncomfortable temperature.',
  });
  const [triageResult, setTriageResult] = useState(null);

  // 1. Fetch Risk Assessments & Telemetry
  const {
    data: riskResponseData,
    isLoading: isLoadingRisk,
  } = useQuery({
    queryKey: [QUERY_KEYS.AI_RISK_ASSESSMENTS, selectedRiskBand, effectiveDept, selectedSession, selectedFlagged, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedRiskBand && selectedRiskBand !== 'all') params.append('riskBand', selectedRiskBand);
      if (effectiveDept) params.append('departmentId', effectiveDept);
      if (selectedSession) params.append('sessionId', selectedSession);
      if (selectedFlagged !== '') params.append('isFlagged', selectedFlagged);
      if (searchQuery) params.append('searchQuery', searchQuery);
      params.append('limit', '100');

      const res = await api.get(`/ai/risk-assessments?${params.toString()}`);
      return unwrapApiData(res, {});
    },
  });

  // 2. Fetch Supporting Metadata (Departments & Sessions)
  const { data: deptsData } = useQuery({
    queryKey: ['departments-all'],
    queryFn: async () => {
      const res = await api.get('/departments');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
    enabled: !isDeptAdmin,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions-all'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
  });

  // 3. Fetch Institutional or Department GPA Distribution
  const { data: gpaData } = useQuery({
    queryKey: ['analytics-gpa', effectiveDept],
    queryFn: async () => {
      const qs = effectiveDept ? `?departmentId=${effectiveDept}` : '';
      const res = await api.get(`/analytics/gpa-distribution${qs}`);
      return unwrapApiData(res, {});
    },
  });

  // 4. Fetch Attendance Risk Cohort
  const { data: attendanceRiskData } = useQuery({
    queryKey: ['analytics-attendance-risk', effectiveDept],
    queryFn: async () => {
      const qs = effectiveDept ? `?departmentId=${effectiveDept}` : '';
      const res = await api.get(`/analytics/attendance-risk${qs}`);
      const list = unwrapApiData(res, []);
      return Array.isArray(list) ? list : [];
    },
  });

  const riskAssessments = Array.isArray(riskResponseData?.items)
    ? riskResponseData.items
    : Array.isArray(riskResponseData)
    ? riskResponseData
    : [];
  const telemetry = riskResponseData?.telemetry || {};
  const departments = Array.isArray(deptsData) ? deptsData : [];
  const sessions = Array.isArray(sessionsData) ? sessionsData : [];
  const gpa = gpaData || {};
  const attendanceRisks = attendanceRiskData || [];

  // Recalculate Risks Mutation
  const recalculateMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        departmentId: effectiveDept ? Number(effectiveDept) : undefined,
        sessionId: selectedSession ? Number(selectedSession) : undefined,
        limit: 200,
      };
      return api.post('/ai/risk/recalculate', payload);
    },
    onSuccess: (res) => {
      const payload = unwrapApiData(res, {});
      const summary = payload?.summary || res?.summary || {};
      toast.success(
        `Risk Telemetry Sync Complete: Evaluated ${summary.totalEvaluated || 0} students (${summary.highRiskCount || 0} High, ${summary.moderateRiskCount || 0} Moderate).`
      );
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.AI_RISK_ASSESSMENTS] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to recompute risk telemetry'));
    },
  });

  // Send Warning Notification Mutation
  const sendWarningMutation = useMutation({
    mutationFn: async ({ riskAssessmentId, customMessage }) => {
      return api.post('/ai/risk/send-warning', { riskAssessmentId, customMessage });
    },
    onSuccess: () => {
      toast.success('Official low-attendance warning notice dispatched to student portal!');
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.AI_RISK_ASSESSMENTS] });
      setWarningModalItem(null);
      setCustomWarningMsg('');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to dispatch warning notice'));
    },
  });

  // Toggle Risk Flag Mutation
  const toggleFlagMutation = useMutation({
    mutationFn: async ({ id, isFlagged, notes }) => {
      return api.patch(`/ai/risk/${id}/flag`, { isFlagged, notes });
    },
    onSuccess: () => {
      toast.success('Academic counseling status updated successfully.');
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.AI_RISK_ASSESSMENTS] });
      setCounselingModalItem(null);
      setCounselingNotes('');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update flag'));
    },
  });

  // Governance Telemetry & Offline Evaluation Metrics Queries (Super/Dept Admin)
  const { data: governanceMetrics } = useQuery({
    queryKey: ['ai-governance-metrics'],
    queryFn: async () => {
      const res = await api.get('/ai/metrics');
      return res.data || {};
    },
    enabled: activeTab === 'governance',
  });

  const { data: evalBenchmark } = useQuery({
    queryKey: ['ai-eval-benchmark'],
    queryFn: async () => {
      const res = await api.get('/ai/evaluation');
      return res.data || {};
    },
    enabled: activeTab === 'governance',
  });

  // Copilot Chat Mutation
  const chatMutation = useMutation({
    mutationFn: async (message) => {
      return api.post('/ai/chat', {
        message,
        conversationId: activeConversationId,
      });
    },
    onSuccess: (res) => {
      const data = res.data?.data || res.data || {};
      const reply = data.reply || data.response || 'Institutional analysis complete.';
      if (data.conversationId) setActiveConversationId(data.conversationId);

      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          sources: data.sources || [],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'AI Copilot service temporarily unavailable');
    },
  });

  // Triage Mutation
  const triageMutation = useMutation({
    mutationFn: async (data) => {
      return api.post('/ai/triage-complaint', data);
    },
    onSuccess: (res) => {
      setTriageResult(res.data?.data || res.data);
      toast.success('Complaint sentiment & routing triaged by NLP classifier.');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to triage complaint');
    },
  });

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.trim();
    setChatMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: userText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setChatInput('');
    chatMutation.mutate(userText);
  };

  const handleQuickPrompt = (promptText) => {
    setChatInput(promptText);
  };

  const highRiskCount = telemetry.highRiskCount ?? riskAssessments.filter((r) => r.riskBand === 'high').length;
  const moderateRiskCount = telemetry.moderateRiskCount ?? riskAssessments.filter((r) => r.riskBand === 'moderate').length;
  const lowRiskCount = telemetry.lowRiskCount ?? riskAssessments.filter((r) => r.riskBand === 'low').length;
  const totalMonitored = telemetry.totalMonitored ?? riskAssessments.length;

  return (
    <div className="space-y-6">
      {/* Title & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Phase D Decision Support System (DSS)
            </span>
            {isDeptAdmin && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                {user?.departmentName || 'Department'} Scope Locked
              </span>
            )}
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              Statutory 75% Rule Enforced
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Decision Support & Retention Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Predictive machine learning models monitoring student dropout vulnerability, attendance attrition, and automated grievance triage.
          </p>
          <p className="text-xs font-semibold text-amber-500 mt-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Statistical Estimate — Advisory Decision Support Only. Requires faculty review before disciplinary action.</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => printElementById('printable-executive-ai-report', `UniSmart_AI_Executive_Retention_Report_${new Date().toISOString().slice(0, 10)}`)}
            className="btn-secondary"
          >
            <Printer className="w-4 h-4 text-primary" />
            <span>Print Report</span>
          </button>

          {/* Run Real-time Risk Recalculator Engine */}
          <button
            disabled={recalculateMutation.isPending}
            onClick={() => recalculateMutation.mutate()}
            className="btn-ai"
          >
            {recalculateMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>Recalculate Live Risks</span>
          </button>
        </div>
      </div>

      {/* Bento Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl relative overflow-hidden border-rose-500/20">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">High Academic Risk</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-rose-500">{highRiskCount}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Requires immediate intervention</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden border-amber-500/20">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Moderate Watchlist</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-amber-500">{moderateRiskCount}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Attendance 75-80% or grade drop</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden border-emerald-500/20">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Safe / Low Risk</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-emerald-500">{lowRiskCount}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Satisfactory academic progress</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden border-purple-500/20">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Evaluated</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-400">
            {totalMonitored}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Avg Attendance: <strong className="text-foreground">{telemetry.avgAttendanceRate ?? 0}%</strong>
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('risk')}
          className={`btn-tab ${activeTab === 'risk' ? 'btn-tab-active' : ''}`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Early Warning Risk Cohort ({riskAssessments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('copilot')}
          className={`btn-tab ${activeTab === 'copilot' ? 'btn-tab-active' : ''}`}
        >
          <BrainCircuit className="w-4 h-4" />
          <span>AI Institutional Copilot</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gpa')}
          className={`btn-tab ${activeTab === 'gpa' ? 'btn-tab-active' : ''}`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>University GPA Distribution</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('triage')}
          className={`btn-tab ${activeTab === 'triage' ? 'btn-tab-active' : ''}`}
        >
          <Zap className="w-4 h-4" />
          <span>NLP Grievance Triage Classifier</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('governance')}
          className={`btn-tab ${activeTab === 'governance' ? 'btn-tab-active' : ''}`}
        >
          <Activity className="w-4 h-4" />
          <span>AI Governance &amp; Telemetry</span>
        </button>
      </div>

      {/* Tab 1: Early Warning Risk Cohort */}
      {activeTab === 'risk' && (
        <div className="space-y-4">
          {/* Advanced Academic Hierarchy & Risk Filters */}
          <div className="glass-card p-4 rounded-2xl space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student by name, roll number, or course..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {/* Risk Band Buttons */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border">
                {[
                  { id: 'all', label: 'All Tiers' },
                  { id: 'high', label: 'High Risk' },
                  { id: 'moderate', label: 'Moderate' },
                  { id: 'low', label: 'Low Risk' },
                ].map((band) => (
                  <button
                    type="button"
                    key={band.id}
                    onClick={() => setSelectedRiskBand(band.id)}
                    className={`btn-tab ${selectedRiskBand === band.id ? 'btn-tab-active' : ''}`}
                  >
                    {band.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Department and Session Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Department {isDeptAdmin && '(Scoped to your department)'}
                </label>
                <select
                  value={effectiveDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  disabled={isDeptAdmin}
                  className={`w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                    isDeptAdmin ? 'opacity-80 cursor-not-allowed bg-muted/40 font-semibold' : ''
                  }`}
                >
                  {isDeptAdmin ? (
                    <option value={String(user?.departmentId || '')}>
                      {user?.departmentName || `Department #${user?.departmentId || 1}`} (Assigned Scope)
                    </option>
                  ) : (
                    <>
                      <option value="">All Departments</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} - {d.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Academic Session
                </label>
                <select
                  value={selectedSession}
                  onChange={(e) => setSelectedSession(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">All Active Sessions</option>
                  {sessions.map((ses) => (
                    <option key={ses.id} value={ses.id}>
                      {ses.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Counseling Flag Filter
                </label>
                <select
                  value={selectedFlagged}
                  onChange={(e) => setSelectedFlagged(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">All Students</option>
                  <option value="true">Flagged for Dean/HOD Counseling Only</option>
                  <option value="false">Unflagged Records</option>
                </select>
              </div>
            </div>
          </div>

          {/* Risk Table */}
          {isLoadingRisk ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Running ML risk assessment queries...</p>
            </div>
          ) : riskAssessments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No Vulnerable Students Matching Filter</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
                All evaluated students in this filter cohort meet university attendance and grading baselines.
              </p>
            </div>
          ) : (
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Course & Section</th>
                      <th className="p-3.5">Attendance Health</th>
                      <th className="p-3.5">Assessment Avg</th>
                      <th className="p-3.5">CGPA</th>
                      <th className="p-3.5">Risk Level</th>
                      <th className="p-3.5 text-right">Interventions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {riskAssessments.map((item) => {
                      const att = Number(item.attendanceRate || 0);
                      const isBelow75 = att < 75.0;
                      const hasWarningSent = Boolean(item.riskFactors?.warning_sent_at);

                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-2">
                              {item.isFlagged && (
                                <Flag className="w-3.5 h-3.5 text-rose-500 shrink-0 fill-rose-500" title="Flagged for Dean Counseling" />
                              )}
                              <div>
                                <div className="font-bold text-foreground flex items-center gap-1.5">
                                  <span>{item.studentName}</span>
                                </div>
                                <div className="text-[11px] font-mono text-muted-foreground">
                                  {item.rollNumber}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold text-foreground">
                              {item.courseCode} - {item.courseTitle}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {item.departmentCode || 'DEPT'} · Sec {item.sectionName}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-bold font-mono ${
                                  isBelow75 ? 'text-rose-500' : 'text-emerald-500'
                                }`}
                              >
                                {att.toFixed(1)}%
                              </span>
                              <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isBelow75 ? 'bg-rose-500' : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${Math.min(att, 100)}%` }}
                                />
                              </div>
                            </div>
                            {isBelow75 && (
                              <span className="text-[10px] text-rose-500 font-semibold mt-0.5 block">
                                &lt;75% Barred Warning
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 font-bold font-mono text-foreground">
                            {Number(item.assessmentAverage || 0).toFixed(1)}%
                          </td>
                          <td className="p-3.5 font-mono">
                            <span className={`font-semibold ${Number(item.currentCgpa) < 2.0 ? 'text-rose-500 font-bold' : 'text-foreground'}`}>
                              {item.currentCgpa ? Number(item.currentCgpa).toFixed(2) : '3.00'}
                            </span>
                            {Number(item.currentCgpa) < 2.0 && (
                              <span className="text-[10px] text-rose-500 block">Probation</span>
                            )}
                          </td>
                          <td className="p-3.5">
                            <button
                              onClick={() => setDetailModalItem(item)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize inline-flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80 ${
                                item.riskBand === 'high'
                                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                  : item.riskBand === 'moderate'
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                  : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              }`}
                              title="Click to view detailed risk breakdown"
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  item.riskBand === 'high'
                                    ? 'bg-rose-500 animate-pulse'
                                    : item.riskBand === 'moderate'
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                              />
                              {item.riskBand}
                            </button>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Counseling Flag Button */}
                              <button
                                onClick={() => {
                                  setCounselingModalItem(item);
                                  setCounselingNotes(item.riskFactors?.counseling_notes || '');
                                }}
                                className={`p-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                                  item.isFlagged
                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                                    : 'hover:bg-muted text-muted-foreground border-border'
                                }`}
                                title={item.isFlagged ? 'Edit Academic Counseling Note' : 'Flag for Dean Counseling'}
                              >
                                <Flag className={`w-3.5 h-3.5 ${item.isFlagged ? 'fill-rose-500' : ''}`} />
                              </button>

                              {/* Send Low-Attendance Warning Notice Button */}
                              <button
                                onClick={() => {
                                  setWarningModalItem(item);
                                  setCustomWarningMsg('');
                                }}
                                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                                  hasWarningSent
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                                    : isBelow75
                                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm hover:bg-rose-700'
                                    : 'bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border-purple-500/20'
                                }`}
                                title="Dispatch in-app statutory attendance warning notice to student"
                              >
                                <Bell className="w-3.5 h-3.5" />
                                <span>{hasWarningSent ? 'Notice Sent' : 'Send Notice'}</span>
                              </button>
                            </div>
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

      {/* Tab 2: AI Institutional Copilot */}
      {activeTab === 'copilot' && (
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#10A6A6] to-[#16345C] flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  UniSmart Decision Support Copilot
                </h3>
                <p className="text-xs text-muted-foreground">
                  Grounded assistant for HEC statutory rules, student retention intelligence, and examination policies.
                </p>
              </div>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Grounded RAG Online
            </span>
          </div>

          {/* Quick Inquiries */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-xs font-semibold text-muted-foreground shrink-0">
              Quick Governance Queries:
            </span>
            {[
              'Explain the mandatory 75% attendance policy and final exam bar criteria.',
              'What are the HEC 4.0 grading criteria and CGPA calculation rules?',
              'Generate an academic remediation summary for probation students.',
              'How are course prerequisites enforced during enrollment?',
            ].map((prompt) => (
              <button
                type="button"
                key={prompt}
                onClick={() => handleQuickPrompt(prompt)}
                className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs whitespace-nowrap border border-border transition-all cursor-pointer"
              >
                💡 {prompt}
              </button>
            ))}
          </div>

          {/* Chat Messages Container */}
          <div className="h-96 overflow-y-auto space-y-4 p-4 rounded-xl bg-background/50 border border-border">
            {chatMessages.map((msg, index) => (
              <div
                key={`${msg.role}-${msg.timestamp || 'msg'}-${index}`}
                className={`flex gap-3 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role !== 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#10A6A6] to-[#16345C] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-xl p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-tr-none'
                      : 'glass-card border border-border/80 text-foreground rounded-tl-none'
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-border/50 text-[10px] text-muted-foreground">
                      <strong>Citations:</strong> {msg.sources.map((s) => `${s.doc} (${s.section})`).join(', ')}
                    </div>
                  )}
                  <span
                    className={`text-[10px] mt-1.5 block ${
                      msg.role === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-[#16345C] border border-teal-500/30 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm">
                    <User className="w-4 h-4 text-teal-300" />
                  </div>
                )}
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#10A6A6] to-[#16345C] flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3 rounded-2xl glass-card border border-border/80 text-xs text-muted-foreground flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                  <span>UniSmart Copilot is synthesizing telemetry...</span>
                </div>
              </div>
            )}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              placeholder="Ask UniSmart Copilot about student trends, GPA patterns, or early risk metrics..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatMutation.isPending}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Query</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: University GPA Distribution */}
      {activeTab === 'gpa' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-foreground">
              Institutional Academic Standing Breakdown
            </h3>
            <p className="text-xs text-muted-foreground">
              Cumulative Grade Point Average (CGPA) classification across active students.
            </p>

            <div className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-emerald-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> First Class Distinction (CGPA 3.50 - 4.00)
                  </span>
                  <span className="font-mono font-bold">{gpa.firstClassDistinction || 0} students</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${
                        gpa.totalGradedStudents
                          ? ((gpa.firstClassDistinction || 0) / gpa.totalGradedStudents) * 100
                          : 50
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-blue-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> Upper Second Class (CGPA 3.00 - 3.49)
                  </span>
                  <span className="font-mono font-bold">{gpa.upperSecondClass || 0} students</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{
                      width: `${
                        gpa.totalGradedStudents
                          ? ((gpa.upperSecondClass || 0) / gpa.totalGradedStudents) * 100
                          : 30
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-cyan-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-500" /> Lower Second Class (CGPA 2.50 - 2.99)
                  </span>
                  <span className="font-mono font-bold">{gpa.lowerSecondClass || 0} students</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full"
                    style={{
                      width: `${
                        gpa.totalGradedStudents
                          ? ((gpa.lowerSecondClass || 0) / gpa.totalGradedStudents) * 100
                          : 15
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-amber-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Pass Class (CGPA 2.00 - 2.49)
                  </span>
                  <span className="font-mono font-bold">{gpa.passClass || 0} students</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${
                        gpa.totalGradedStudents
                          ? ((gpa.passClass || 0) / gpa.totalGradedStudents) * 100
                          : 5
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-rose-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" /> Academic Warning / Probation (CGPA &lt; 2.00)
                  </span>
                  <span className="font-mono font-bold text-rose-500">
                    {gpa.academicWarningProbation || 0} students
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full"
                    style={{
                      width: `${
                        gpa.totalGradedStudents
                          ? ((gpa.academicWarningProbation || 0) / gpa.totalGradedStudents) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-foreground">
              Critical Attendance Attrition Cohort (&lt;75%)
            </h3>
            <p className="text-xs text-muted-foreground">
              Students barred or at risk of being barred from final examinations under university statutes.
            </p>

            <div className="space-y-3 pt-2">
              {attendanceRisks.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  No students currently below the 75% attendance threshold!
                </div>
              ) : (
                attendanceRisks.slice(0, 5).map((stu, i) => (
                  <div
                    key={`${stu.studentId ?? stu.rollNumber}-${stu.courseCode ?? i}`}
                    className="p-3 rounded-xl border border-border bg-background/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-foreground">{stu.studentName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {stu.courseCode} ({stu.sectionName}) • {stu.rollNumber}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold font-mono text-rose-500 text-xs">
                        {stu.attendancePercentage ?? stu.attendanceRate ?? 0}%
                      </div>
                      <span className="text-[10px] text-rose-500 font-semibold">
                        Barred Warning
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: NLP Grievance Triage Classifier */}
      {activeTab === 'triage' && (
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="font-bold text-base text-foreground">
              Automated Complaint & Grievance NLP Triage Engine
            </h3>
            <p className="text-xs text-muted-foreground">
              Evaluates student grievance sentiment, identifies statutory urgency, and recommends administrative routing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Simulate Grievance Title
                </label>
                <input
                  type="text"
                  value={triageInput.title}
                  onChange={(e) => setTriageInput({ ...triageInput, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Complaint Description & Body
                </label>
                <textarea
                  rows={4}
                  value={triageInput.description}
                  onChange={(e) => setTriageInput({ ...triageInput, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                disabled={triageMutation.isPending}
                onClick={() => triageMutation.mutate(triageInput)}
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {triageMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <Zap className="w-3.5 h-3.5" />
                <span>Run NLP Triage Classification</span>
              </button>
            </div>

            {triageResult && (
              <div className="p-4 rounded-xl border border-purple-500/20 bg-purple-500/5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-400">Classification Output</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 font-bold uppercase">
                    {triageResult.predictedCategory}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-background/60 border border-border">
                    <span className="text-muted-foreground text-[10px]">Priority Level:</span>
                    <p className="font-bold capitalize text-rose-500">{triageResult.priority}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-background/60 border border-border">
                    <span className="text-muted-foreground text-[10px]">Urgency Score:</span>
                    <p className="font-bold font-mono">{triageResult.urgencyScore}</p>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-background/60 border border-border text-xs">
                  <span className="text-muted-foreground text-[10px] block mb-0.5">
                    Routing Recommendation:
                  </span>
                  <p className="font-semibold text-foreground">{triageResult.routingRecommendation}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: AI Governance, Token Observability & Offline Evaluation */}
      {activeTab === 'governance' && (
        <div className="space-y-6">
          {/* Advisory Notice */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">AI Governance &amp; Human-in-the-Loop Policy</strong>
              <span className="text-muted-foreground">
                Every risk prediction, complaint routing recommendation, and synthetic question draft is logged for auditability and acts as an advisory estimate only. Final academic decisions require authorized human approval.
              </span>
            </div>
          </div>

          {/* Usage & Cost KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>AI Requests Logged</span>
                <Cpu className="w-4 h-4 text-primary" />
              </div>
              <p className="text-2xl font-black font-mono text-foreground">
                {governanceMetrics?.summary?.totalCalls ?? 0}
              </p>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Fallback Rate</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl font-black font-mono text-amber-500">
                {governanceMetrics?.summary?.fallbackRatePct ?? 0}%
              </p>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Avg Latency</span>
                <Activity className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-2xl font-black font-mono text-blue-400">
                {governanceMetrics?.summary?.avgLatencyMs ?? 0} ms
              </p>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Est. Tokens / Cost</span>
                <Coins className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-xl font-black font-mono text-emerald-500">
                {(governanceMetrics?.summary?.totalTokens ?? 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono">
                ${Number(governanceMetrics?.summary?.totalCostUsd ?? 0).toFixed(4)}
              </p>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Copilot Feedback</span>
                <ThumbsUp className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-xl font-black font-mono text-purple-400">
                {governanceMetrics?.feedback?.positive ?? 0} + / {governanceMetrics?.feedback?.negative ?? 0} -
              </p>
            </div>
          </div>

          {/* Offline Evaluation Benchmarks */}
          <div className="glass-card p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  Offline AI Benchmark Evaluation Suite
                </h3>
                <p className="text-xs text-muted-foreground">
                  Evaluated against curated cases in <span className="font-mono">ai-service/app/evaluation/datasets/</span>
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {evalBenchmark?.datasetSize ?? 0} Eval Cases
              </span>
            </div>

            {evalBenchmark?.status === 'executed' ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                <div className="p-3 rounded-xl bg-secondary/40 border border-border">
                  <span className="text-[10px] uppercase text-muted-foreground">Groundedness</span>
                  <p className="text-xl font-black text-emerald-500 font-mono mt-1">{evalBenchmark.groundednessPct}%</p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border">
                  <span className="text-[10px] uppercase text-muted-foreground">Permission Safety</span>
                  <p className="text-xl font-black text-emerald-500 font-mono mt-1">{evalBenchmark.permissionSafetyPct}%</p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border">
                  <span className="text-[10px] uppercase text-muted-foreground">Task Success</span>
                  <p className="text-xl font-black text-primary font-mono mt-1">{evalBenchmark.taskSuccessRatePct}%</p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border">
                  <span className="text-[10px] uppercase text-muted-foreground">False Answer Rate</span>
                  <p className="text-xl font-black text-amber-500 font-mono mt-1">{evalBenchmark.falseAnswerRatePct}%</p>
                </div>
                <div className="p-3 rounded-xl bg-secondary/40 border border-border">
                  <span className="text-[10px] uppercase text-muted-foreground">Corpus Docs</span>
                  <p className="text-xl font-black text-foreground font-mono mt-1">{evalBenchmark.corpusDocumentsCount}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {evalBenchmark?.message || 'Evaluation benchmark report pending execution.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Modal 1: Send Warning Notice */}
      {warningModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="modal-surface rounded-2xl w-full max-w-lg p-6 relative">
            <button
              onClick={() => setWarningModalItem(null)}
              className="btn-icon-sm absolute top-4 right-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">
                  Dispatch Statutory Low-Attendance Notice
                </h3>
                <p className="text-xs text-muted-foreground">
                  Delivered as an official in-app alert to student portal and recorded in audit log.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 my-4 text-xs space-y-1">
              <p>
                <span className="text-muted-foreground">Student:</span>{' '}
                <strong className="text-foreground">{warningModalItem.studentName}</strong> (
                <span className="font-mono text-foreground">{warningModalItem.rollNumber}</span>)
              </p>
              <p>
                <span className="text-muted-foreground">Course Section:</span>{' '}
                <strong className="text-foreground">
                  [{warningModalItem.courseCode}] {warningModalItem.courseTitle} (Sec {warningModalItem.sectionName})
                </strong>
              </p>
              <p>
                <span className="text-muted-foreground">Recorded Attendance:</span>{' '}
                <strong className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                  {Number(warningModalItem.attendanceRate || 0).toFixed(1)}%
                </strong>{' '}
                <span className="text-muted-foreground">(Statutory minimum is 75%)</span>
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Notice Message (Leave blank for default HEC warning notice)
                </label>
                <textarea
                  rows={3}
                  placeholder={`Dear ${warningModalItem.studentName}, your recorded attendance stands at ${Number(warningModalItem.attendanceRate || 0).toFixed(1)}%, which is below the mandatory 75% examination threshold...`}
                  value={customWarningMsg}
                  onChange={(e) => setCustomWarningMsg(e.target.value)}
                  className="input-pro"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWarningModalItem(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={sendWarningMutation.isPending}
                  onClick={() =>
                    sendWarningMutation.mutate({
                      riskAssessmentId: warningModalItem.id,
                      customMessage: customWarningMsg || undefined,
                    })
                  }
                  className="btn-danger"
                >
                  {sendWarningMutation.isPending && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Dispatch Warning Notice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Academic Counseling Flag */}
      {counselingModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="modal-surface rounded-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setCounselingModalItem(null)}
              className="btn-icon-sm absolute top-4 right-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                <Flag className="w-5 h-5 fill-rose-600 dark:fill-rose-400" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">
                  Flag for Dean / HOD Counseling
                </h3>
                <p className="text-xs text-muted-foreground">
                  Highlights student in executive watchlist for academic intervention.
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground my-3">
              Student: <strong className="text-foreground">{counselingModalItem.studentName}</strong> (
              <span className="font-mono text-foreground">{counselingModalItem.rollNumber}</span>)
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Counseling Instructions / Directives
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Mandatory meeting with Academic Advisor scheduled for Tuesday. Guardian notified."
                  value={counselingNotes}
                  onChange={(e) => setCounselingNotes(e.target.value)}
                  className="input-pro"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {counselingModalItem.isFlagged && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleFlagMutation.mutate({
                        id: counselingModalItem.id,
                        isFlagged: false,
                        notes: 'Flag cleared after counseling session.',
                      })
                    }
                    className="btn-soft-danger btn-sm"
                  >
                    Clear Flag
                  </button>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setCounselingModalItem(null)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={toggleFlagMutation.isPending}
                    onClick={() =>
                      toggleFlagMutation.mutate({
                        id: counselingModalItem.id,
                        isFlagged: true,
                        notes: counselingNotes || 'Flagged for academic counseling session.',
                      })
                    }
                    className="btn-danger"
                  >
                    {toggleFlagMutation.isPending && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Save Counseling Flag</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Detailed Multi-Factor Risk Assessment Breakdown */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="modal-surface rounded-2xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto dashboard-scrollbar">
            <button
              onClick={() => setDetailModalItem(null)}
              className="btn-icon-sm absolute top-4 right-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">
                  AI Risk Assessment Diagnostics
                </h3>
                <p className="text-xs text-muted-foreground">
                  Multi-factor composite scoring breakdown.
                </p>
              </div>
            </div>

            <div className="modal-well p-3.5 rounded-xl my-4 text-xs space-y-1">
              <p>
                <span className="text-muted-foreground">Student:</span>{' '}
                <strong className="text-foreground">{detailModalItem.studentName}</strong> (
                <span className="font-mono text-foreground">{detailModalItem.rollNumber}</span>)
              </p>
              <p>
                <span className="text-muted-foreground">Course:</span>{' '}
                <strong className="text-foreground">
                  [{detailModalItem.courseCode}] {detailModalItem.courseTitle}
                </strong>
              </p>
            </div>

            {/* Metrics Triad */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs mb-4">
              <div className="modal-well p-2.5 rounded-xl">
                <span className="text-[10px] text-muted-foreground">Attendance</span>
                <p className={`font-mono font-bold text-sm ${Number(detailModalItem.attendanceRate) < 75 ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {Number(detailModalItem.attendanceRate || 0).toFixed(1)}%
                </p>
              </div>

              <div className="modal-well p-2.5 rounded-xl">
                <span className="text-[10px] text-muted-foreground">Assessment Avg</span>
                <p className="font-mono font-bold text-sm text-foreground">
                  {Number(detailModalItem.assessmentAverage || 0).toFixed(1)}%
                </p>
              </div>

              <div className="modal-well p-2.5 rounded-xl">
                <span className="text-[10px] text-muted-foreground">Cumulative CGPA</span>
                <p className="font-mono font-bold text-sm text-primary">
                  {detailModalItem.currentCgpa ? Number(detailModalItem.currentCgpa).toFixed(2) : '3.00'}
                </p>
              </div>
            </div>

            {/* Identified Contributing Factors */}
            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-bold text-foreground mb-1">Identified Risk Factors:</h4>
                <div className="space-y-1.5">
                  {detailModalItem.riskFactors?.reasons?.map((reason, i) => (
                    <div key={i} className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </div>
                  )) || <p className="text-muted-foreground">No critical deficits detected.</p>}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-foreground mb-1">Recommended Interventions:</h4>
                <div className="space-y-1.5">
                  {detailModalItem.riskFactors?.actions?.map((act, i) => (
                    <div key={i} className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </div>
                  )) || <p className="text-muted-foreground">Maintain regular monitoring.</p>}
                </div>
              </div>

              {detailModalItem.riskFactors?.counseling_notes && (
                <div className="modal-well p-2.5 rounded-lg">
                  <span className="text-[10px] text-muted-foreground font-semibold block mb-0.5">
                    Dean / HOD Counseling Directive:
                  </span>
                  <p className="font-medium text-foreground">{detailModalItem.riskFactors.counseling_notes}</p>
                </div>
              )}
            </div>

            <div className="modal-footer flex justify-end pt-4 mt-4">
              <button
                type="button"
                onClick={() => setDetailModalItem(null)}
                className="btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Printable Executive AI Retention Report */}
      <div id="printable-executive-ai-report" className="hidden print:block bg-white text-slate-900 p-8 space-y-6">
        <div className="text-center pb-4 border-b-2 border-slate-900">
          <h1 className="text-xl font-black uppercase tracking-wider text-slate-950">
            UniSmart University of Science & Technology
          </h1>
          <p className="text-xs uppercase tracking-widest text-slate-600 font-bold mt-1">
            Office of Academic Quality & Decision Support Systems
          </p>
          <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
            Executive Academic Retention & Risk Intelligence Report
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 p-4 border border-slate-200 rounded-xl bg-slate-50 text-xs text-slate-800">
          <div>
            <span className="text-slate-500 block uppercase text-[10px] font-bold">Total Monitored</span>
            <strong className="text-base font-bold font-mono text-slate-900">{totalMonitored}</strong>
          </div>
          <div>
            <span className="text-slate-500 block uppercase text-[10px] font-bold">High Risk</span>
            <strong className="text-base font-bold font-mono text-rose-600">{highRiskCount}</strong>
          </div>
          <div>
            <span className="text-slate-500 block uppercase text-[10px] font-bold">Moderate Risk</span>
            <strong className="text-base font-bold font-mono text-amber-600">{moderateRiskCount}</strong>
          </div>
          <div>
            <span className="text-slate-500 block uppercase text-[10px] font-bold">Report Generated</span>
            <strong className="text-xs font-mono text-slate-900">{new Date().toLocaleString()}</strong>
          </div>
        </div>

        <table className="w-full text-left text-xs border border-slate-300">
          <thead className="bg-slate-100 text-slate-800 uppercase text-[10px] font-bold border-b border-slate-300">
            <tr>
              <th className="p-2 border-r border-slate-300">#</th>
              <th className="p-2 border-r border-slate-300">Student Name</th>
              <th className="p-2 border-r border-slate-300">Roll No</th>
              <th className="p-2 border-r border-slate-300">Course</th>
              <th className="p-2 border-r border-slate-300">Risk Band</th>
              <th className="p-2 border-r border-slate-300">Attendance</th>
              <th className="p-2 border-r border-slate-300">Assessment</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {riskAssessments.slice(0, 40).map((r, i) => (
              <tr key={r.id || i} className="hover:bg-slate-50">
                <td className="p-2 font-mono border-r border-slate-200">{i + 1}</td>
                <td className="p-2 font-bold border-r border-slate-200">{r.studentName}</td>
                <td className="p-2 font-mono border-r border-slate-200">{r.rollNumber}</td>
                <td className="p-2 border-r border-slate-200">{r.courseCode}</td>
                <td className="p-2 font-bold uppercase border-r border-slate-200">{r.riskBand}</td>
                <td className="p-2 font-mono border-r border-slate-200">{Number(r.attendanceRate || 0).toFixed(1)}%</td>
                <td className="p-2 font-mono border-r border-slate-200">{Number(r.assessmentAverage || 0).toFixed(1)}%</td>
                <td className="p-2">{r.isFlagged ? 'Flagged for Counseling' : 'Monitored'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pt-6 border-t border-slate-300 flex justify-between text-[11px] text-slate-500">
          <span>UniSmart AI Diagnostic Engine • Statutory 75% HEC Minimum Enforced</span>
          <span>Dean of Academic Affairs / Controller of Examinations</span>
        </div>
      </div>
    </div>
  );
}
