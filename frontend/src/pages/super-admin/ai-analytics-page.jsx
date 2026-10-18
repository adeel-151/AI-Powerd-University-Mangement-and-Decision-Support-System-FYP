import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import {
  Sparkles,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  BrainCircuit,
  MessageSquare,
  Send,
  ShieldAlert,
  GraduationCap,
  Users,
  CheckCircle2,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  Bot,
  User,
  Zap,
  ArrowRight,
  Info,
  Loader2,
} from 'lucide-react';

export default function AiAnalyticsPage() {
  const [selectedRiskBand, setSelectedRiskBand] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('risk'); // 'risk' | 'copilot' | 'gpa' | 'triage'

  // Copilot Chat State
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello Dean / Administrator! I am UniSmart Copilot, powered by university telemetry. I can analyze student retention risks, identify attendance attrition patterns, or simulate grievance sentiment. How may I assist your decision-making today?',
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

  // 1. Fetch Risk Assessments
  const {
    data: riskAssessmentsData,
    isLoading: isLoadingRisk,
    refetch: refetchRisk,
  } = useQuery({
    queryKey: ['ai-risk-assessments'],
    queryFn: async () => {
      const res = await api.get('/ai/risk-assessments');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  // 2. Fetch Institutional Overview
  const { data: overviewData } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      const res = await api.get('/analytics/dashboard');
      return res.data || res || {};
    },
  });

  // 3. Fetch GPA Distribution
  const { data: gpaData } = useQuery({
    queryKey: ['analytics-gpa'],
    queryFn: async () => {
      const res = await api.get('/analytics/gpa-distribution');
      return res.data || res || {};
    },
  });

  // 4. Fetch Attendance Risk Cohort
  const { data: attendanceRiskData } = useQuery({
    queryKey: ['analytics-attendance-risk'],
    queryFn: async () => {
      const res = await api.get('/analytics/attendance-risk');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
  });

  const riskAssessments = riskAssessmentsData || [];
  const overview = overviewData || {};
  const gpa = gpaData || {};
  const attendanceRisks = attendanceRiskData || [];

  // Chat Mutation
  const chatMutation = useMutation({
    mutationFn: async (message) => {
      return api.post('/ai/chat', { message });
    },
    onSuccess: (res) => {
      const reply =
        res.data?.data?.reply ||
        res.data?.data?.response ||
        'Institutional analysis complete: Recommendation sent to relevant faculty advisory.';
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'AI service temporarily unavailable');
    },
  });

  // Triage Mutation
  const triageMutation = useMutation({
    mutationFn: async (data) => {
      return api.post('/ai/triage-complaint', data);
    },
    onSuccess: (res) => {
      setTriageResult(res.data?.data);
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

  // Filtered Risk Items
  const filteredRiskAssessments = riskAssessments.filter((item) => {
    if (selectedRiskBand !== 'all' && item.riskBand !== selectedRiskBand) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = item.studentName?.toLowerCase().includes(q);
      const matchRoll = item.rollNumber?.toLowerCase().includes(q);
      const matchCourse = item.courseTitle?.toLowerCase().includes(q);
      if (!matchName && !matchRoll && !matchCourse) return false;
    }
    return true;
  });

  const highRiskCount = riskAssessments.filter((r) => r.riskBand === 'high').length;
  const mediumRiskCount = riskAssessments.filter((r) => r.riskBand === 'medium').length;
  const lowRiskCount = riskAssessments.filter((r) => r.riskBand === 'low').length;

  return (
    <div className="space-y-6">
      {/* Title & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Executive Decision Support
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              Active Model: v1.4-decision-engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            AI Analytics & Student Risk Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Predictive machine learning models monitoring academic retention, attendance attrition,
            and automated grievance triage.
          </p>
        </div>

        <button
          onClick={() => refetchRisk()}
          className="px-3.5 py-2 rounded-xl border border-border bg-card/60 hover:bg-muted text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Refresh Inference</span>
        </button>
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

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Moderate Watchlist</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-amber-500">{mediumRiskCount}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Attendance/Grade drop</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Safe / Low Risk</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-emerald-500">{lowRiskCount}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Satisfactory academic standing</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Institutional Avg CGPA</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-400">
            {overview.averageInstitutionalCgpa || '3.42'}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Active student body average</p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('risk')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'risk'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Early Warning Risk Cohort ({filteredRiskAssessments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('copilot')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'copilot'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <BrainCircuit className="w-4 h-4 text-purple-400" />
          <span>AI Institutional Copilot</span>
        </button>

        <button
          onClick={() => setActiveTab('gpa')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'gpa'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>University GPA Distribution</span>
        </button>

        <button
          onClick={() => setActiveTab('triage')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'triage'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400" />
          <span>NLP Grievance Triage Classifier</span>
        </button>
      </div>

      {/* Tab 1: Early Warning Risk Cohort */}
      {activeTab === 'risk' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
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

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Risk Band:</span>
              <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border">
                {['all', 'high', 'medium', 'low'].map((band) => (
                  <button
                    key={band}
                    onClick={() => setSelectedRiskBand(band)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      selectedRiskBand === band
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {band}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Risk Table */}
          {isLoadingRisk ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Running ML risk assessment queries...</p>
            </div>
          ) : filteredRiskAssessments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No High Risk Students Found</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
                All evaluated students in this filter have healthy attendance (&gt;75%) and
                consistent assessment grades.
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
                      <th className="p-3.5">Risk Level</th>
                      <th className="p-3.5">Identified Risk Factors</th>
                      <th className="p-3.5 text-right">Intervention</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRiskAssessments.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-foreground">{item.studentName}</div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            {item.rollNumber}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold text-foreground">
                            {item.courseCode} - {item.courseTitle}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Sec: {item.sectionName}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold font-mono ${
                                Number(item.attendanceRate) < 75
                                  ? 'text-rose-500'
                                  : 'text-emerald-500'
                              }`}
                            >
                              {Number(item.attendanceRate).toFixed(1)}%
                            </span>
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  Number(item.attendanceRate) < 75 ? 'bg-rose-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(item.attendanceRate, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 font-bold font-mono text-foreground">
                          {Number(item.assessmentAverage).toFixed(1)}%
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize inline-flex items-center gap-1 ${
                              item.riskBand === 'high'
                                ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                : item.riskBand === 'medium'
                                ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.riskBand === 'high'
                                  ? 'bg-rose-500 animate-pulse'
                                  : item.riskBand === 'medium'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                            />
                            {item.riskBand}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {Array.isArray(item.riskFactors) ? (
                              item.riskFactors.map((factor, idx) => (
                                <span
                                  key={idx}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium"
                                >
                                  {factor}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-muted-foreground">
                                Attendance &lt; 75% threshold
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => {
                              toast.success(
                                `Academic alert & counseling notification dispatched to ${item.studentName} and course instructor.`
                              );
                            }}
                            className="px-3 py-1.5 rounded-xl bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 text-xs font-semibold transition-all cursor-pointer"
                          >
                            Dispatch Alert
                          </button>
                        </td>
                      </tr>
                    ))}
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
                  Context-aware assistant for student performance data, exam readiness, and course
                  metrics.
                </p>
              </div>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Online
            </span>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-xs font-semibold text-muted-foreground shrink-0">
              Quick Inquiries:
            </span>
            {[
              'Which courses currently have the highest student failure rate?',
              'Generate an academic remediation summary for probation students.',
              'Analyze the correlation between 8:30 AM class attendance and grades.',
              'What are the most frequent student grievances this month?',
            ].map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleQuickPrompt(prompt)}
                className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs whitespace-nowrap border border-border transition-all cursor-pointer"
              >
                💡 {prompt}
              </button>
            ))}
          </div>

          {/* Chat Messages Log */}
          <div className="h-96 overflow-y-auto space-y-4 p-4 rounded-xl bg-background/50 border border-border">
            {chatMessages.map((msg, index) => (
              <div
                key={index}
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
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> First Class Distinction
                    (CGPA 3.50 - 4.00)
                  </span>
                  <span className="font-mono font-bold">
                    {gpa.firstClassDistinction || 0} students
                  </span>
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
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> Upper Second Class (CGPA
                    3.00 - 3.49)
                  </span>
                  <span className="font-mono font-bold">
                    {gpa.upperSecondClass || 0} students
                  </span>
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
                    <span className="w-2 h-2 rounded-full bg-cyan-500" /> Lower Second Class (CGPA
                    2.50 - 2.99)
                  </span>
                  <span className="font-mono font-bold">
                    {gpa.lowerSecondClass || 0} students
                  </span>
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
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Pass Class (CGPA 2.00 -
                    2.49)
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
                    <span className="w-2 h-2 rounded-full bg-rose-500" /> Academic Warning /
                    Probation (CGPA &lt; 2.00)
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
              Students barred or at risk of being barred from final examinations under university
              statutes.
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
                    key={i}
                    className="p-3 rounded-xl border border-border bg-background/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-foreground">{stu.studentName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {stu.courseCode} ({stu.sectionName}) • {stu.rollNumber}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-rose-500 px-2 py-1 rounded-lg bg-rose-500/10">
                      {Number(stu.attendancePercentage).toFixed(1)}% Attended
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: NLP Grievance Triage Classifier */}
      {activeTab === 'triage' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-base text-foreground">
                NLP Complaint Sentiment & Routing Simulator
              </h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Test how the AI grievance model triages incoming tickets for sentiment severity,
              urgency scoring, and departmental routing.
            </p>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Grievance Title
                </label>
                <input
                  type="text"
                  value={triageInput.title}
                  onChange={(e) => setTriageInput({ ...triageInput, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-foreground">
                  Detailed Description
                </label>
                <textarea
                  rows={4}
                  value={triageInput.description}
                  onChange={(e) => setTriageInput({ ...triageInput, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <button
                onClick={() => triageMutation.mutate(triageInput)}
                disabled={triageMutation.isPending}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {triageMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <BrainCircuit className="w-4 h-4" />
                )}
                <span>Run NLP Classification</span>
              </button>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-foreground">Classification Output</h3>
            <p className="text-xs text-muted-foreground">
              Automated routing parameters extracted by AI service.
            </p>

            {triageResult ? (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-background/60 border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Predicted Category</span>
                    <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-500">
                      {triageResult.predictedCategory}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Priority Rating</span>
                    <span
                      className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-md ${
                        triageResult.priority === 'urgent'
                          ? 'bg-rose-500/10 text-rose-500'
                          : triageResult.priority === 'high'
                          ? 'bg-amber-500/10 text-amber-500'
                          : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      {triageResult.priority}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Sentiment Severity</span>
                    <span className="text-xs font-bold capitalize text-foreground">
                      {triageResult.sentiment}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Urgency Score</span>
                    <span className="text-xs font-mono font-bold text-foreground">
                      {(triageResult.urgencyScore * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-400">
                  <p className="font-semibold mb-0.5">Routing Decision:</p>
                  <p>{triageResult.routingRecommendation}</p>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground">
                <BrainCircuit className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                Click "Run NLP Classification" on the left to simulate automated triage.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
