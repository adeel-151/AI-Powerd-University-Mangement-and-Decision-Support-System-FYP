import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { api, refreshAccessToken } from '../../lib/api';
import {
  Sparkles,
  Bot,
  X,
  Send,
  RefreshCw,
  BookOpen,
  User,
  ArrowRight,
  GraduationCap,
  FileQuestion,
  BarChart3,
  ShieldCheck,
  Lock,
  Building2,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { toast } from 'sonner';

function getContextualChips(pathname = '', userRoles = []) {
  const isSuperAdmin = userRoles.includes('super_admin') || userRoles.includes('admin') || userRoles.includes('dean');
  const isDeptAdmin = userRoles.includes('department_admin') || userRoles.includes('hod');
  const isTeacher = userRoles.includes('teacher') || userRoles.includes('faculty') || userRoles.includes('instructor');

  if (pathname.includes('/timetable')) {
    return [
      { label: '⚡ Check Collisions', prompt: 'Timetable mein koi room ya teacher collision detect hui hai?' },
      { label: '🏢 Room Utilization', prompt: 'Current semester timetable mein room capacity and utilization summary batao' },
      { label: '📅 Friday Slot Rules', prompt: 'What are the HEC slot constraints for Friday prayers in the timetable?' },
    ];
  }

  if (pathname.includes('/proctoring')) {
    return [
      { label: '🚨 Integrity Violations', prompt: 'Exam proctoring telemetry mein critical integrity violations kya hain?' },
      { label: '🔍 Malpractice Thresholds', prompt: 'Explain the multi-face and unauthorized gaze proctoring thresholds' },
      { label: '📜 Disciplinary Policy', prompt: 'What is the institutional disciplinary procedure for exam cheating?' },
    ];
  }

  if (pathname.includes('/fees') || pathname.includes('/fee')) {
    return [
      { label: '💳 My Due Balance', prompt: 'Mera current unpaid fee balance aur invoice status batao' },
      { label: '📅 Installment Due Dates', prompt: 'What is the fee payment deadline and late fine policy?' },
      { label: '📄 3-Part Challan Info', prompt: 'Where can I pay my university fee challan?' },
    ];
  }

  if (pathname.includes('/attendance')) {
    if (isTeacher) {
      return [
        { label: '⚠️ Students Below 75%', prompt: 'Mere courses mein kaun se students ki attendance 75% se kam hai?' },
        { label: '📋 Roll Call Instructions', prompt: 'How do I submit lecture attendance records?' },
        { label: '📊 Section Attendance Average', prompt: 'Current term ki section-wise attendance average batao' },
      ];
    }
    return [
      { label: '⚠️ Courses Below 75%', prompt: 'Meri kin subjects mein attendance 75% shortfall par hai?' },
      { label: '🏥 Medical Leave Policy', prompt: 'What is the medical leave quota and exemption procedure?' },
      { label: '📊 Safe Absences Calc', prompt: 'Can I miss lectures without getting debarred from exams?' },
    ];
  }

  if (pathname.includes('/students') || pathname.includes('/student-detail')) {
    return [
      { label: '📉 At-Risk Dropout Tree', prompt: 'Academic warning aur probation boundary students ki list batao' },
      { label: '🏅 Dean\'s Honor Roll', prompt: 'What is the minimum CGPA requirement for the Dean\'s Honor List?' },
      { label: '📜 Grading Scale System', prompt: 'Explain the HEC 4.0 GPA grading distribution scale' },
    ];
  }

  if (pathname.includes('/complaints') || pathname.includes('/grievance')) {
    return [
      { label: '⏱️ SLA Urgency Metrics', prompt: 'Pending student grievances ka category-wise SLA status batao' },
      { label: '🛡️ Harassment Triage Rule', prompt: 'What is the statutory protocol for urgent harassment complaints?' },
    ];
  }

  // Fallbacks by role
  if (isSuperAdmin) {
    return [
      { label: '🏛️ University KPIs', prompt: 'Show institutional overview and key telemetry metrics' },
      { label: '⚠️ Attrition Risk Summary', prompt: 'Institutional dropout risk aur retention rate summary batao' },
      { label: '📖 HEC Regulations', prompt: 'Explain the minimum CGPA requirement for graduation' },
    ];
  }

  if (isDeptAdmin) {
    return [
      { label: '🏛️ Department Telemetry', prompt: 'Mera departmental faculty load and section allocation review batao' },
      { label: '⚠️ At-Risk Cohorts', prompt: 'Departmental students with attendance or GPA risk cohorts batao' },
    ];
  }

  if (isTeacher) {
    return [
      { label: '❓ Bloom\'s Taxonomy Quiz', prompt: 'Generate 3 Bloom\'s Taxonomy MCQs on Data Structures' },
      { label: '⚠️ Section At-Risk Cohort', prompt: 'Meri class sections mein at-risk students ki summary batao' },
    ];
  }

  return [
    { label: '📊 Attendance Summary', prompt: 'Meri attendance summary check karo' },
    { label: '💳 Fee Dues Status', prompt: 'Meri fee dues aur balance status check karo' },
    { label: '🎓 Academic Standing', prompt: 'Mera academic standing aur CGPA status batao' },
  ];
}

const ROLE_PROMPTS = {
  student: [
    { label: '📊 Meri Attendance Summary', prompt: 'Meri attendance summary check karo' },
    { label: '💳 Meri Fee Dues & Balance', prompt: 'Meri fee dues aur balance status check karo' },
    { label: '🎓 Mera Academic Standing & CGPA', prompt: 'Mera academic standing aur CGPA status batao' },
    { label: '📖 HEC 75% Attendance Rule', prompt: 'What is the HEC 75% attendance rule?' },
  ],
  teacher: [
    { label: '📝 Auto Quiz (5 MCQs on Data Structures)', prompt: 'Generate 5 MCQs on Data Structures for CS101' },
    { label: '👥 Class Attendance & At-Risk Students', prompt: 'Meri classes ka attendance at-risk cohort overview batao' },
    { label: '🎯 Auto Quiz (Recursion & Algorithms)', prompt: 'Generate 3 MCQs on Recursion and Algorithmic Complexity' },
    { label: '🛡️ Live Exam Proctoring Telemetry', prompt: 'Show live examination proctoring summary and malpractice flags' },
  ],
  department_admin: [
    { label: '🏛️ Department At-Risk Cohort (<75%)', prompt: 'Department attendance at-risk cohort overview batao' },
    { label: '📅 Section Schedules & Room Clashes', prompt: 'Show department timetable schedule and room conflicts' },
    { label: '🛡️ Live Exam Proctoring Telemetry', prompt: 'Show live examination proctoring summary and malpractice flags' },
    { label: '📖 HEC Regulations & Syllabus Policies', prompt: 'What are the HEC attendance criteria and course registration policies?' },
  ],
  admin: [
    { label: '📈 Executive University KPIs', prompt: 'Show university executive stats and KPIs overview' },
    { label: '⚠️ At-Risk Students Cohort (<75%)', prompt: 'Show institutional low attendance at-risk cohort' },
    { label: '🏛️ Institutional Grievances & CGPA', prompt: 'What are the open grievances count and institutional average CGPA?' },
    { label: '🛡️ Live Exam Proctoring Telemetry', prompt: 'Show live examination proctoring summary and malpractice flags' },
  ],
};

function MessageBubble({ msg, onFeedback }) {
  const isUser = msg.senderRole === 'user';
  const [showSources, setShowSources] = useState(false);
  const canRate = !isUser && !msg.isError && msg.id && /^\d+$/.test(String(msg.id));

  // Helper to parse inline markdown (**bold** and `code`)
  const renderInline = (str) => {
    if (!str) return null;
    const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={pIdx} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={pIdx}
            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0a121e] text-teal-700 dark:text-teal-300 font-mono text-[11px] border border-slate-200 dark:border-slate-700"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Helper to format markdown text, tables, quotes, and bullet points
  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    const elements = [];
    let tableBuffer = [];
    let inTable = false;

    const flushTable = (key) => {
      if (tableBuffer.length < 2) {
        tableBuffer.forEach((tblLine, idx) => {
          elements.push(
            <p key={`${key}-fallback-${idx}`} className="text-slate-800 dark:text-slate-200">
              {renderInline(tblLine)}
            </p>
          );
        });
        tableBuffer = [];
        return;
      }

      // Parse markdown table
      const headerLine = tableBuffer[0];
      const dataLines = tableBuffer.slice(2); // Skip separator row
      const headers = headerLine.split('|').map(c => c.trim()).filter(Boolean);

      elements.push(
        <div key={`${key}-table`} className="overflow-x-auto my-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111f33] shadow-xs">
          <table className="w-full text-left text-[11px] sm:text-xs">
            <thead className="bg-slate-100 dark:bg-[#0a121e] border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-800 dark:text-slate-200">
              {dataLines.map((rowLine, rIdx) => {
                const cells = rowLine.split('|').map(c => c.trim()).filter(Boolean);
                return (
                  <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-[#182c47] transition-colors">
                    {cells.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 whitespace-normal">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
      tableBuffer = [];
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        inTable = true;
        tableBuffer.push(trimmed);
        return;
      } else if (inTable) {
        flushTable(`flush-${idx}`);
        inTable = false;
      }

      if (trimmed.startsWith('### ')) {
        elements.push(
          <h4 key={idx} className="font-bold text-teal-600 dark:text-teal-400 mt-2.5 mb-1 text-sm">
            {renderInline(trimmed.replace(/^###\s+/, ''))}
          </h4>
        );
      } else if (trimmed.startsWith('#### ')) {
        elements.push(
          <h5 key={idx} className="font-semibold text-slate-900 dark:text-white mt-2 mb-0.5 text-xs">
            {renderInline(trimmed.replace(/^####\s+/, ''))}
          </h5>
        );
      } else if (trimmed.startsWith('> ')) {
        elements.push(
          <div
            key={idx}
            className="my-2 p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/30 border-l-4 border-teal-600 dark:border-teal-400 text-xs text-slate-800 dark:text-slate-200 font-medium"
          >
            {renderInline(trimmed.replace(/^>\s+/, ''))}
          </div>
        );
      } else if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        elements.push(
          <div key={idx} className="flex items-start gap-2 pl-1 py-0.5 text-slate-800 dark:text-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400 mt-1.5 shrink-0" />
            <span className="leading-relaxed">{renderInline(trimmed.replace(/^[*•-]\s+/, ''))}</span>
          </div>
        );
      } else if (!trimmed) {
        elements.push(<div key={idx} className="h-1.5" />);
      } else {
        elements.push(
          <p key={idx} className="text-slate-800 dark:text-slate-200 leading-relaxed">
            {renderInline(trimmed)}
          </p>
        );
      }
    });

    if (inTable && tableBuffer.length > 0) {
      flushTable('flush-final');
    }

    return elements;
  };

  return (
    <div className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 mt-0.5 border border-teal-500/20 shadow-xs">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm transition-colors ${
          isUser
            ? 'bg-teal-600 text-white rounded-br-none ml-6 font-medium'
            : msg.isError
            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-bl-none'
            : 'bg-white dark:bg-[#162742] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 rounded-bl-none'
        }`}
      >
        <div className="space-y-1">{renderFormattedText(msg.content)}</div>

        {/* References / Sources if available */}
        {!isUser && msg.sources && msg.sources.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
            <button
              onClick={() => setShowSources(!showSources)}
              className="flex items-center gap-1 font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              <BookOpen className="w-3 h-3" />
              <span>{showSources ? 'Hide references' : `${msg.sources.length} policy / database reference(s)`}</span>
            </button>

            {showSources && (
              <div className="mt-1.5 space-y-1 bg-slate-50 dark:bg-[#0a121e] border border-slate-200 dark:border-slate-700 p-2.5 rounded-lg">
                {msg.sources.map((src, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-400">
                    <span className="w-1 h-1 rounded-full bg-teal-500" />
                    <span className="font-semibold text-slate-900 dark:text-white">{src.doc || 'Regulation Handbook'}</span>
                    {src.section && <span className="text-slate-500 dark:text-slate-400">({src.section})</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Grounded vs Advisory Attribution + Feedback Rating */}
        {!isUser && !msg.isError && msg.id !== 'welcome' && (
          <div className="mt-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="truncate">
              {msg.sources && msg.sources.length > 0
                ? 'Grounded Verified Source'
                : 'Advisory Guidance'}
            </span>
            {canRate && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onFeedback?.(msg.id, 1)}
                  className={`p-1 rounded hover:bg-emerald-500/15 transition-colors cursor-pointer ${
                    msg.feedbackRating === 1 ? 'text-emerald-500 bg-emerald-500/15' : 'text-slate-400 hover:text-emerald-500'
                  }`}
                  title="Helpful response"
                >
                  <ThumbsUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback?.(msg.id, -1)}
                  className={`p-1 rounded hover:bg-rose-500/15 transition-colors cursor-pointer ${
                    msg.feedbackRating === -1 ? 'text-rose-500 bg-rose-500/15' : 'text-slate-400 hover:text-rose-500'
                  }`}
                  title="Needs improvement"
                >
                  <ThumbsDown className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 mt-0.5 border border-slate-300 dark:border-slate-700 shadow-xs">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}

export default function AiCopilotWidget() {
  const location = useLocation();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamStage, setStreamStage] = useState('Retrieving grounded records...');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Determine user primary role & strict RBAC scope
  const userRoles = useMemo(
    () => (Array.isArray(user?.roles) ? user.roles.map(r => r.toLowerCase()) : [user?.role?.toLowerCase() || 'student']),
    [user]
  );
  const isSuperAdmin = userRoles.includes('super_admin') || userRoles.includes('admin') || userRoles.includes('dean');
  const isDeptAdmin = userRoles.includes('department_admin') || userRoles.includes('hod');
  const isTeacher = userRoles.includes('teacher') || userRoles.includes('faculty') || userRoles.includes('instructor');
  const handleSendMessageRef = useRef(null);

  const roleCategory = isSuperAdmin ? 'admin' : (isDeptAdmin ? 'department_admin' : (isTeacher ? 'teacher' : 'student'));
  const rolePrompts = ROLE_PROMPTS[roleCategory] || ROLE_PROMPTS.student;

  // Page-aware action chips
  const contextualChips = useMemo(
    () => getContextualChips(location.pathname, userRoles),
    [location.pathname, userRoles]
  );

  const rbacBadge = isSuperAdmin
    ? {
        label: 'Super Admin',
        scope: 'Institutional Master Scope',
        badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border-purple-300 dark:border-purple-800',
        icon: BarChart3,
      }
    : isDeptAdmin
    ? {
        label: 'Dept Admin',
        scope: `${user?.departmentName || 'Department'} Scoped`,
        badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800',
        icon: Building2,
      }
    : isTeacher
    ? {
        label: 'Faculty',
        scope: 'Enrolled Classes Scoped',
        badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
        icon: FileQuestion,
      }
    : {
        label: 'Student',
        scope: 'Self-Profile Isolation',
        badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-300 dark:border-blue-800',
        icon: GraduationCap,
      };

  // Initialize friendly greeting customized to role
  const getGreeting = useCallback(() => {
    const name = user?.firstName || user?.name || 'Scholar';
    if (isSuperAdmin) {
      return `Hello Administrator ${name}! 🏛️\n\nI am your **Executive Decision & Institutional Copilot**.\nI am operating with full institutional scope to fetch university KPIs, dropout risk trees, grievance SLA monitoring, and official regulations.\n\nHow may I assist your administration today?`;
    }
    if (isDeptAdmin) {
      const dept = user?.departmentName || 'Academic Department';
      return `Hello Department Administrator ${name}! 🏛️\n\nI am your **Department Operations Copilot** for ${dept}.\nI am scoped to your departmental sections, faculty load, attendance at-risk cohorts, and timetable clash telemetry.\n\nWhat would you like to review today?`;
    }
    if (isTeacher) {
      return `Hello Professor ${name}! 👨‍🏫\n\nI am your **Academic Assessment & Teaching Copilot**.\nI can auto-generate Bloom's Revised Taxonomy MCQs, check class attendance at-risk cohorts for your sections, and clarify exam regulations.\n\nWhat would you like to prepare today?`;
    }
    return `Hello ${name}! 👋\n\nI am your **UniSmart Academic Copilot**.\nI can check your personal course attendance, fee dues and invoices, academic standing (CGPA), or explain university regulations.\n\n*Security Note: Your access is strictly isolated to your own academic profile.*\n\nHow can I help you today?`;
  }, [user, isSuperAdmin, isDeptAdmin, isTeacher]);

  const displayedMessages = useMemo(() => {
    if (messages.length > 0) return messages;
    return [
      {
        id: 'welcome',
        senderRole: 'assistant',
        content: getGreeting(),
        sources: [],
      },
    ];
  }, [messages, getGreeting]);

  // Auto-scroll when messages change or loading
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Isolate copilot state strictly per authenticated user account
  useEffect(() => {
    setConversationId(null);
    setMessages([]);
    setInputValue('');
    setIsLoading(false);
  }, [user?.id]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Global Event Listener to open Copilot from anywhere in the application
  useEffect(() => {
    const handleTrigger = (event) => {
      setIsOpen(true);
      const prompt = event?.detail?.prompt;
      if (prompt) {
        setTimeout(() => {
          handleSendMessageRef.current?.(prompt);
        }, 120);
      }
    };

    window.addEventListener('unismart:open-copilot', handleTrigger);
    return () => window.removeEventListener('unismart:open-copilot', handleTrigger);
  }, []);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      senderRole: 'user',
      content: text,
    };

    const starterWelcome =
      messages.length === 0
        ? [
            {
              id: 'welcome',
              senderRole: 'assistant',
              content: getGreeting(),
              sources: [],
            },
          ]
        : [];

    const tempBotId = `stream-${Date.now()}`;
    setMessages((prev) => [...prev, ...starterWelcome, userMsg]);
    setInputValue('');
    setIsLoading(true);
    setStreamStage('Retrieving grounded records...');

    try {
      const baseURL = api.defaults.baseURL || '/api/v1';
      const executeStreamFetch = (jwtToken) =>
        fetch(`${baseURL}/ai/chat/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            ...(jwtToken ? { Authorization: `Bearer ${jwtToken}` } : {}),
          },
          body: JSON.stringify({
            conversationId: conversationId || undefined,
            message: text,
          }),
        });

      let token = localStorage.getItem('unismart_access_token');
      let streamRes = await executeStreamFetch(token);
      if (streamRes.status === 401) {
        try {
          token = await refreshAccessToken();
          streamRes = await executeStreamFetch(token);
        } catch {
          // Fall back to standard api.post below
        }
      }

      if (!streamRes.ok || !streamRes.body) {
        throw new Error('SSE stream unavailable');
      }

      // Insert placeholder streaming assistant bubble
      setMessages((prev) => [
        ...prev,
        {
          id: tempBotId,
          senderRole: 'assistant',
          content: '',
          sources: [],
          feedbackRating: null,
        },
      ]);

      const reader = streamRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let evt = 'message';
          let dataStr = '';
          for (const line of lines) {
            if (line.startsWith('event:')) evt = line.slice(6).trim();
            else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
          }
          if (!dataStr) continue;
          try {
            const parsed = JSON.parse(dataStr);
            if (evt === 'meta' && parsed.conversationId) {
              setConversationId(parsed.conversationId);
            } else if (evt === 'status' && parsed.stage) {
              setStreamStage(parsed.stage);
            } else if (evt === 'sources') {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempBotId ? { ...m, sources: parsed.sources || [] } : m))
              );
            } else if (evt === 'delta' && parsed.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempBotId ? { ...m, content: `${m.content || ''}${parsed.text}` } : m
                )
              );
            } else if (evt === 'done') {
              if (parsed.conversationId) setConversationId(parsed.conversationId);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempBotId
                    ? {
                        ...m,
                        id: parsed.messageId || tempBotId,
                        content: parsed.reply || m.content,
                        sources: parsed.sources || m.sources,
                      }
                    : m
                )
              );
            } else if (evt === 'error') {
              throw new Error(parsed.message || 'Streaming error');
            }
          } catch (parseErr) {
            if (evt === 'error') throw parseErr;
          }
        }
      }
    } catch {
      // Automatic fallback to standard JSON chat endpoint
      setMessages((prev) => prev.filter((m) => m.id !== tempBotId));
      try {
        const response = await api.post('/ai/chat', {
          conversationId: conversationId || undefined,
          message: text,
        });

        const data = response?.data || response;
        if (data?.conversationId) {
          setConversationId(data.conversationId);
        }

        const botMsg = {
          id: data?.messageId || `bot-${Date.now()}`,
          senderRole: 'assistant',
          content: data?.reply || 'I processed your inquiry but received an empty response. Please try rephrasing.',
          sources: data?.sources || [],
          feedbackRating: null,
        };

        setMessages((prev) => [...prev, botMsg]);
      } catch (err) {
        console.error('Chatbot error:', err);
        setConversationId(null);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            senderRole: 'assistant',
            isError: true,
            content: 'Sorry, I couldn\'t process that right now. Please check your connection or ask again.',
            sources: [],
          },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  });

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFeedback = async (messageId, rating) => {
    try {
      await api.post(`/ai/messages/${messageId}/feedback`, { rating });
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, feedbackRating: rating } : m))
      );
      toast.success(rating === 1 ? 'Feedback recorded: Helpful' : 'Feedback recorded: Needs improvement');
    } catch {
      toast.error('Could not record AI feedback rating.');
    }
  };

  const handleClearChat = () => {
    setConversationId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        senderRole: 'assistant',
        content: `Chat cleared! Ready for your next query.`,
        sources: [],
      },
    ]);
    toast.success('Chat cleared');
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <div className="fixed bottom-6 right-6 z-40">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="btn-ai !rounded-full !px-4 !py-3 shadow-xl hover:shadow-2xl hover:scale-105"
            aria-label="Open AI Assistant"
          >
            <Sparkles className="w-5 h-5 text-champagne animate-pulse" />
            <span className="text-sm font-semibold">AI Copilot</span>
          </button>
        )}
      </div>

      {/* Chat Window: 100% Solid Non-Transparent Background in both Light & Dark Mode */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[460px] h-[600px] max-h-[88vh] z-50 flex flex-col shadow-2xl border border-border bg-card rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200 text-foreground">
          {/* Header (Solid non-transparent background) */}
          <div className="flex items-center justify-between px-4 py-3 bg-secondary border-b border-border shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                <rbacBadge.icon className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-foreground">UniSmart Copilot</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${rbacBadge.badgeClass}`}>
                    {rbacBadge.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>RAG & DB Connected</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleClearChat}
                className="btn-icon-sm"
                title="Clear Chat"
                aria-label="Clear Chat"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="btn-icon-sm hover:!text-destructive hover:!bg-destructive/10"
                title="Close"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* RBAC Security Scope Indicator Banner */}
          <div className="px-4 py-1.5 bg-muted/60 border-b border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="font-bold text-foreground">RBAC Scope:</span>
              <span className="font-mono text-muted-foreground">{rbacBadge.scope}</span>
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground">Read-Only Advisory</span>
          </div>

          {/* Messages Feed Area (Solid non-transparent background) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-background dashboard-scrollbar">
            {displayedMessages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} onFeedback={handleFeedback} />
            ))}

            {/* Role-Specific Starter Questions */}
            {displayedMessages.length === 1 && !isLoading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-1">
                  Role Quick Actions:
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {rolePrompts.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(item.prompt)}
                      className="text-left text-xs px-3.5 py-2.5 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary/5 text-foreground hover:text-primary transition-all font-medium flex items-center justify-between group cursor-pointer shadow-xs"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator (Solid non-transparent card) */}
            {isLoading && (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-bl-none px-4 py-2.5 flex items-center gap-1.5 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                  <span className="text-xs text-muted-foreground font-medium ml-1.5">{streamStage}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box Footer (Solid non-transparent background) */}
          <div className="p-3 bg-card border-t border-border shrink-0 space-y-2">
            {/* Contextual Page-Aware Action Chips */}
            {contextualChips.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary shrink-0 pl-0.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Ask:
                </span>
                {contextualChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="text-[11px] font-medium whitespace-nowrap px-2.5 py-1 rounded-full bg-secondary hover:bg-primary/10 text-secondary-foreground hover:text-primary border border-border hover:border-primary/30 transition-all cursor-pointer shrink-0 shadow-2xs"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 bg-secondary border border-border rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isSuperAdmin
                    ? "Ask for executive KPIs, institutional analytics, or policies..."
                    : isDeptAdmin
                    ? "Ask for department at-risk cohorts, section schedules..."
                    : isTeacher
                    ? "Ask to generate a quiz, check class attendance..."
                    : "Ask for your attendance, fees, CGPA, or rules..."
                }
                className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-sm text-foreground placeholder:text-muted-foreground py-1 font-medium"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                className="btn-icon-sm !bg-primary !text-primary-foreground hover:opacity-90 disabled:opacity-40"
                aria-label="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1 font-medium">
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-500" />
                Role-Isolated Context
              </span>
              <span>FERPA & ISO 27001 Protected</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
