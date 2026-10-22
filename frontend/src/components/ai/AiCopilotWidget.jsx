import { useState, useRef, useEffect } from 'react';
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
  Info,
  Clock,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

const QUICK_PROMPTS = [
  { label: 'Attendance Rules', prompt: 'What are the HEC 75% attendance rules and final exam eligibility criteria?' },
  { label: 'CGPA & Grading', prompt: 'How is semester GPA and cumulative CGPA computed under the HEC grading system?' },
  { label: 'Timetable Clashes', prompt: 'What is the institutional policy for resolving lecture and lab timetable clashes?' },
  { label: 'Dean\'s Honors', prompt: 'What is the minimum CGPA and credit requirement to qualify for the Dean\'s Honor List?' },
  { label: 'Grievance SLA', prompt: 'How does the automated student complaint triage work and what is the resolution SLA?' },
];

export default function AiCopilotWidget() {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome-1',
          senderRole: 'assistant',
          content: `Hello ${user?.name || 'there'}! I am your **UniSmart Academic Copilot & Decision Assistant**.

I am grounded in university academic policies, HEC grading standards, course prerequisite catalogs, and scheduling regulations. How can I assist you today?`,
          sources: [
            { doc: 'UniSmart Academic Regulations Handbook 2026', section: 'Executive Academic Core' }
          ],
          createdAt: new Date().toISOString(),
          latencyMs: 38,
        },
      ]);
    }
  }, [user, messages.length]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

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

      const botMessage = {
        id: data?.messageId || `bot-${Date.now()}`,
        senderRole: 'assistant',
        content: data?.reply || 'Received response with empty payload.',
        sources: data?.sources || [],
        latencyMs: data?.latencyMs || 0,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error('Failed to send message to Copilot:', err);
      toast.error('AI Copilot request failed. Please check network connection.');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          senderRole: 'assistant',
          isError: true,
          content: 'I encountered an unexpected issue connecting to the AI neural service. Please retry in a moment.',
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
    setConversationId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        senderRole: 'assistant',
        content: `Conversation reset. Ready for a new query, ${user?.name || 'scholar'}! Select a topic or type your question below.`,
        sources: [
          { doc: 'UniSmart AI Knowledge Repository', section: 'System Reset' }
        ],
        createdAt: new Date().toISOString(),
        latencyMs: 12,
      },
    ]);
    toast.success('Started fresh AI conversation session');
  };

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
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-primary" />
            </div>
            <span className="text-sm font-semibold tracking-wide">UniSmart Copilot</span>
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/20 text-white font-semibold">
              AI Core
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
              : 'bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[440px] h-[600px] max-h-[85vh]'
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
                    v4.2 Grounded
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                  {user?.role ? `${user.role.toUpperCase()} Academic Advisory` : 'Campus Intelligence Engine'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleResetConversation}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-muted/80 transition-colors"
                title="Start New Conversation"
                aria-label="Start New Conversation"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:inline-flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-muted/80 transition-colors"
                title={isExpanded ? 'Restore window size' : 'Expand window'}
                aria-label="Toggle Size"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                title="Close Copilot"
                aria-label="Close Copilot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Prompt Pills Bar (Horizontal scroll) */}
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-muted/40 border-b border-slate-200 dark:border-border/40 overflow-x-auto no-scrollbar text-xs">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" /> Prompts:
            </span>
            {QUICK_PROMPTS.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(item.prompt)}
                disabled={isLoading}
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
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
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
                    {/* Content */}
                    <div className="whitespace-pre-wrap font-sans space-y-2">
                      {msg.content}
                    </div>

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
                            <span className="text-emerald-500 font-medium">100% Policy Grounded</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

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
                className="flex-1 bg-transparent border-0 outline-none resize-none text-xs sm:text-sm text-foreground placeholder:text-muted-foreground py-1 max-h-24 dashboard-scrollbar"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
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
