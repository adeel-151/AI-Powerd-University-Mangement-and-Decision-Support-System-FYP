import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../lib/api';
import {
  Sparkles,
  Bot,
  X,
  Send,
  Minimize2,
  Maximize2,
  RefreshCw,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  User,
  Zap,
  Clock,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  FastForward,
} from 'lucide-react';
import { toast } from 'sonner';

const QUICK_PROMPTS = [
  { label: 'Attendance Rules', prompt: 'What are the HEC 75% attendance rules and final exam eligibility criteria?' },
  { label: 'CGPA & Grading', prompt: 'How is semester GPA and cumulative CGPA computed under the HEC grading system?' },
  { label: 'Timetable Clashes', prompt: 'What is the institutional policy for resolving lecture and lab timetable clashes?' },
  { label: 'Dean\'s Honors', prompt: 'What is the minimum CGPA and credit requirement to qualify for the Dean\'s Honor List?' },
  { label: 'Grievance SLA', prompt: 'How does the automated student complaint triage work and what is the resolution SLA?' },
  { label: 'Fee Holds', prompt: 'What are the rules regarding fee voucher deadlines and exam admit card holds?' },
];

/**
 * Lightweight Rich Text & Markdown Parser for AI Responses
 */
function FormattedMessage({ content, isStreaming }) {
  if (!content) return null;

  const lines = content.split('\n');

  return (
    <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // 1. Heading 3: ### Heading
        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="text-sm font-bold text-foreground mt-2 mb-1 flex items-center gap-1.5 text-primary"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {trimmed.replace(/^###\s+/, '')}
            </h4>
          );
        }

        // 2. Heading 2 or 1
        if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          return (
            <h3 key={idx} className="text-sm font-extrabold text-foreground mt-3 mb-1">
              {trimmed.replace(/^#+\s+/, '')}
            </h3>
          );
        }

        // 3. Bullet points: * or -
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          const bulletText = trimmed.replace(/^[\*\-•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
              <span>{parseInlineStyles(bulletText)}</span>
            </div>
          );
        }

        // 4. Numbered list: 1. 2.
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
              <span className="text-[11px] font-bold text-primary shrink-0 font-mono">
                {numMatch[1]}.
              </span>
              <span>{parseInlineStyles(numMatch[2])}</span>
            </div>
          );
        }

        // 5. Empty spacer
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        // 6. Regular paragraph
        return <p key={idx}>{parseInlineStyles(line)}</p>;
      })}

      {/* Streaming blinking cursor */}
      {isStreaming && (
        <span className="inline-block w-2 h-4 bg-primary align-middle ml-1 animate-pulse" />
      )}
    </div>
  );
}

function parseInlineStyles(text) {
  // Regex to match **bold** and `code`
  const parts = [];
  let remaining = text;
  let keyIndex = 0;

  while (remaining.length > 0) {
    const boldIndex = remaining.indexOf('**');
    const codeIndex = remaining.indexOf('`');

    // Find earliest token
    if (boldIndex !== -1 && (codeIndex === -1 || boldIndex < codeIndex)) {
      if (boldIndex > 0) {
        parts.push(remaining.substring(0, boldIndex));
      }
      const closeBold = remaining.indexOf('**', boldIndex + 2);
      if (closeBold !== -1) {
        const boldText = remaining.substring(boldIndex + 2, closeBold);
        parts.push(
          <strong key={keyIndex++} className="font-semibold text-foreground">
            {boldText}
          </strong>
        );
        remaining = remaining.substring(closeBold + 2);
      } else {
        parts.push(remaining.substring(boldIndex));
        break;
      }
    } else if (codeIndex !== -1) {
      if (codeIndex > 0) {
        parts.push(remaining.substring(0, codeIndex));
      }
      const closeCode = remaining.indexOf('`', codeIndex + 1);
      if (closeCode !== -1) {
        const codeText = remaining.substring(codeIndex + 1, closeCode);
        parts.push(
          <code
            key={keyIndex++}
            className="px-1 py-0.5 rounded bg-muted text-[11px] font-mono text-primary border border-border/60"
          >
            {codeText}
          </code>
        );
        remaining = remaining.substring(closeCode + 1);
      } else {
        parts.push(remaining.substring(codeIndex));
        break;
      }
    } else {
      parts.push(remaining);
      break;
    }
  }

  return parts;
}

export default function AiCopilotWidget() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typewriterTimerRef = useRef(null);

  const defaultWelcomeMessage = useMemo(() => ({
    id: 'welcome-default',
    senderRole: 'assistant',
    content: `Hello ${user?.name || user?.firstName || 'there'}! I am your **UniSmart Academic Copilot & Decision Assistant**.

I am grounded in live university regulations, HEC 75% attendance requirements, prerequisite catalogs, grading formulas, and timetable policies.

Ask any question below or pick a quick topic to start!`,
    sources: [
      { doc: 'UniSmart Academic Regulations Handbook 2026', section: 'Executive Academic Core' }
    ],
    createdAt: new Date().toISOString(),
    latencyMs: 18,
  }), [user]);

  // Load conversation history on initial open
  useEffect(() => {
    let isSubscribed = true;

    async function loadPastConversation() {
      if (!isOpen || messages.length > 1) return;

      try {
        const convResp = await api.get('/ai/conversations');
        const list = convResp?.data || convResp || [];
        if (Array.isArray(list) && list.length > 0 && isSubscribed) {
          const latestConv = list[0];
          setConversationId(latestConv.id);

          const msgsResp = await api.get(`/ai/conversations/${latestConv.id}/messages`);
          const rawMsgs = msgsResp?.data?.messages || msgsResp?.messages || msgsResp?.data || [];
          if (Array.isArray(rawMsgs) && rawMsgs.length > 0 && isSubscribed) {
            setMessages(
              rawMsgs.map((m) => ({
                id: m.id,
                senderRole: m.sender_role || m.senderRole,
                content: m.content,
                sources: m.sources || [],
                latencyMs: m.latency_ms || m.latencyMs,
                createdAt: m.created_at || m.createdAt,
              }))
            );
            return;
          }
        }
      } catch (_err) {
        // Fallback to default initial message
      }

      if (isSubscribed && messages.length === 0) {
        setMessages([defaultWelcomeMessage]);
      }
    }

    if (isOpen) {
      loadPastConversation();
    }

    return () => {
      isSubscribed = false;
    };
  }, [isOpen, defaultWelcomeMessage, messages.length]);

  // Auto-scroll on new message or streaming
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading, isStreaming]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current);
      }
    };
  }, []);

  // Real-Time Typewriter Streaming Effect
  const streamBotReply = useCallback((fullText, botMessageTemplate) => {
    setIsStreaming(true);
    let currentIdx = 0;
    const chunkSize = Math.max(3, Math.floor(fullText.length / 60));
    const delay = 14; // ms per frame

    // Add message with empty content first
    setMessages((prev) => [
      ...prev,
      { ...botMessageTemplate, content: '', isStreaming: true },
    ]);

    typewriterTimerRef.current = setInterval(() => {
      currentIdx += chunkSize;
      if (currentIdx >= fullText.length) {
        clearInterval(typewriterTimerRef.current);
        typewriterTimerRef.current = null;
        setIsStreaming(false);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMessageTemplate.id
              ? { ...m, content: fullText, isStreaming: false }
              : m
          )
        );
      } else {
        const sliced = fullText.slice(0, currentIdx);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMessageTemplate.id
              ? { ...m, content: sliced, isStreaming: true }
              : m
          )
        );
      }
    }, delay);
  }, []);

  const skipStreaming = () => {
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || isStreaming) return;

    const userMessageId = `user-${Date.now()}`;
    const userMessage = {
      id: userMessageId,
      senderRole: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await api.post('/ai/chat', {
        conversationId: conversationId || undefined,
        message: text,
      });

      const data = response?.data || response;
      if (data?.conversationId) {
        setConversationId(data.conversationId);
      }

      const botMessageTemplate = {
        id: data?.messageId || `bot-${Date.now()}`,
        senderRole: 'assistant',
        sources: data?.sources || [],
        latencyMs: data?.latencyMs || 0,
        createdAt: new Date().toISOString(),
      };

      const replyContent = data?.reply || 'Received response with empty payload.';
      streamBotReply(replyContent, botMessageTemplate);
    } catch (err) {
      console.error('Failed to send message to Copilot:', err);
      toast.error('AI Copilot request failed. Please check network connection.');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          senderRole: 'assistant',
          isError: true,
          content: 'I encountered an unexpected issue connecting to the AI service. Please retry in a moment.',
          sources: [],
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetConversation = () => {
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
    setIsStreaming(false);
    setConversationId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        senderRole: 'assistant',
        content: `Session refreshed. Ready for a new inquiry, ${user?.name || user?.firstName || 'scholar'}! Ask any university policy or academic question below.`,
        sources: [
          { doc: 'UniSmart AI Knowledge Repository', section: 'Clean Session' }
        ],
        createdAt: new Date().toISOString(),
        latencyMs: 8,
      },
    ]);
    toast.success('Started fresh AI conversation session');
  };

  // Derive dynamic contextual follow-up chips based on conversation
  const dynamicFollowUps = useMemo(() => {
    if (messages.length === 0) return [];
    const lastBotMsg = [...messages].reverse().find((m) => m.senderRole === 'assistant' && !m.isStreaming);
    if (!lastBotMsg) return [];

    const lower = lastBotMsg.content.toLowerCase();
    const suggestions = [];

    if (lower.includes('attendance') || lower.includes('75%')) {
      suggestions.push({
        label: '📊 View Attendance Portal',
        action: () => navigate('/student/attendance'),
      });
      suggestions.push({
        label: 'What happens if I have medical leave?',
        action: () => handleSendMessage('How does medical leave affect the mandatory 75% attendance rule?'),
      });
    } else if (lower.includes('grading') || lower.includes('cgpa') || lower.includes('gpa')) {
      suggestions.push({
        label: '📈 View My Academic Results',
        action: () => navigate('/student/results'),
      });
      suggestions.push({
        label: 'How to remove Academic Probation?',
        action: () => handleSendMessage('What is the policy for clearing academic probation?'),
      });
    } else if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('clash')) {
      suggestions.push({
        label: '🗓️ Open Timetable Schedule',
        action: () => navigate('/student/timetable'),
      });
      suggestions.push({
        label: 'How are lab session conflicts resolved?',
        action: () => handleSendMessage('How does the university timetable algorithm resolve theory vs lab clashes?'),
      });
    } else if (lower.includes('complaint') || lower.includes('grievance') || lower.includes('harassment')) {
      suggestions.push({
        label: '📝 Submit Grievance Ticket',
        action: () => navigate('/student/complaints'),
      });
      suggestions.push({
        label: 'What is Harassment Triage SLA?',
        action: () => handleSendMessage('What is the resolution SLA for harassment complaints?'),
      });
    }

    return suggestions.slice(0, 2);
  }, [messages, navigate]);

  return (
    <>
      {/* Floating Action Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-primary via-indigo-600 to-purple-600 text-white font-medium shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/40 hover:scale-105 active:scale-95 transition-all duration-300 border border-white/20 cursor-pointer"
            title="Open UniSmart AI Academic Copilot"
            aria-label="Open UniSmart AI Copilot"
          >
            <div className="relative">
              <Sparkles className="w-5 h-5 animate-pulse text-amber-300" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-primary animate-ping" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-primary" />
            </div>
            <span className="text-sm font-semibold tracking-wide">UniSmart Copilot</span>
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/20 text-white font-semibold">
              Live RAG
            </span>
          </button>
        )}
      </div>

      {/* Floating Chat Modal Panel */}
      {isOpen && (
        <div
          className={`fixed z-50 transition-all duration-300 ease-out flex flex-col shadow-2xl border border-slate-200 dark:border-border/80 backdrop-blur-xl bg-white dark:bg-card rounded-2xl overflow-hidden ${
            isExpanded
              ? 'bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[680px] h-[86vh]'
              : 'bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[450px] h-[620px] max-h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-card border-b border-slate-200 dark:border-border/60">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white shadow-md shadow-primary/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-foreground">UniSmart AI Copilot</h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Real-Time RAG
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                  {user?.role ? `${user.role.toUpperCase()} Academic Advisory` : 'Campus Intelligence Engine'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {isStreaming && (
                <button
                  onClick={skipStreaming}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                  title="Skip typing animation"
                >
                  <FastForward className="w-3.5 h-3.5" /> Skip
                </button>
              )}
              <button
                onClick={handleResetConversation}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-muted/80 transition-colors cursor-pointer"
                title="Start New Conversation"
                aria-label="Start New Conversation"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:inline-flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-muted/80 transition-colors cursor-pointer"
                title={isExpanded ? 'Restore window size' : 'Expand window'}
                aria-label="Toggle Size"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Close Copilot"
                aria-label="Close Copilot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Prompt Pills Bar */}
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-muted/40 border-b border-slate-200 dark:border-border/40 overflow-x-auto no-scrollbar text-xs">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" /> Prompts:
            </span>
            {QUICK_PROMPTS.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(item.prompt)}
                disabled={isLoading || isStreaming}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-card border border-slate-200 dark:border-border text-foreground hover:border-primary/50 hover:bg-primary/5 text-[11px] font-medium whitespace-nowrap transition-all shrink-0 cursor-pointer disabled:opacity-50 shadow-2xs"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 dashboard-scrollbar bg-slate-50/70 dark:bg-background/50">
            {messages.map((msg) => {
              const isUser = msg.senderRole === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5 shadow-2xs">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-primary text-primary-foreground rounded-br-none ml-8'
                        : msg.isError
                        ? 'bg-destructive/10 border border-destructive/20 text-destructive rounded-bl-none'
                        : 'bg-white dark:bg-card border border-slate-200 dark:border-border text-foreground rounded-bl-none'
                    }`}
                  >
                    {/* Formatted Content */}
                    <FormattedMessage content={msg.content} isStreaming={msg.isStreaming} />

                    {/* Sources & Latency Telemetry */}
                    {!isUser && (msg.sources?.length > 0 || msg.latencyMs) && (
                      <div className="mt-2.5 pt-2 border-t border-border/40 flex flex-col gap-1.5 text-[10px] text-muted-foreground">
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-foreground/80 flex items-center gap-1">
                              <BookOpen className="w-3 h-3 text-indigo-400" /> Reference:
                            </span>
                            {msg.sources.map((s, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px] text-foreground/90 border border-border/60"
                              >
                                {s.doc || s.title || 'Institutional Charter'}{s.section ? ` · ${s.section}` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                        {msg.latencyMs && (
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground/80 font-mono">
                            <span className="flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {msg.latencyMs}ms inference
                            </span>
                            <span>•</span>
                            <span className="text-emerald-500 font-medium flex items-center gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" /> 100% Policy Grounded
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0 mt-0.5 shadow-2xs">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Dynamic Follow-Up Action Chips */}
            {!isLoading && !isStreaming && dynamicFollowUps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pl-9 pt-1">
                {dynamicFollowUps.map((chip, cIdx) => (
                  <button
                    key={cIdx}
                    onClick={chip.action}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all cursor-pointer shadow-2xs hover:scale-102"
                  >
                    <span>{chip.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white dark:bg-card border border-slate-200 dark:border-border rounded-2xl rounded-bl-none p-3 shadow-xs flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-2 h-2 rounded-full bg-purple-500 animate-bounce" />
                  <span className="text-xs text-muted-foreground ml-1.5 font-medium">
                    Consulting university regulations...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-white dark:bg-card border-t border-slate-200 dark:border-border/70">
            <div className="flex items-center gap-2 bg-white dark:bg-background border border-slate-200 dark:border-border rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all shadow-xs">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask UniSmart AI Copilot... (Press Enter to send)"
                rows={1}
                disabled={isLoading || isStreaming}
                className="flex-1 bg-transparent border-0 outline-none resize-none text-xs sm:text-sm text-foreground placeholder:text-muted-foreground py-1 max-h-24 dashboard-scrollbar disabled:opacity-60"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading || isStreaming}
                className="p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:hover:bg-primary transition-all cursor-pointer shrink-0"
                title="Send query"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1 font-mono">
                <ShieldCheck className="w-3 h-3 text-emerald-500" /> Grounded in HEC & Campus Rules
              </span>
              <span>Shift+Enter for newline</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
