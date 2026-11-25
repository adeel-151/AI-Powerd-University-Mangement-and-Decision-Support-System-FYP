import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../lib/api';
import {
  Sparkles,
  Bot,
  X,
  Send,
  RefreshCw,
  BookOpen,
  User,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

const STARTER_PROMPTS = [
  'What is the HEC 75% attendance rule?',
  'How is semester GPA and CGPA calculated?',
  'How do I submit an official student grievance?',
  'What are the criteria for Dean\'s Honor List?',
];

function MessageBubble({ msg, onSelectPrompt }) {
  const isUser = msg.senderRole === 'user';
  const [showSources, setShowSources] = useState(false);

  // Helper to format simple markdown-like text
  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('### ')) {
        return (
          <h4 key={idx} className="font-semibold text-primary mt-2 mb-1 text-sm">
            {trimmed.replace(/^###\s+/, '')}
          </h4>
        );
      }
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        return (
          <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
            <span>{trimmed.replace(/^[\*\-•]\s+/, '')}</span>
          </div>
        );
      }
      if (!trimmed) {
        return <div key={idx} className="h-1.5" />;
      }
      return <p key={idx}>{trimmed}</p>;
    });
  };

  return (
    <div className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 border border-primary/20">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs ${
          isUser
            ? 'bg-primary text-primary-foreground rounded-br-none ml-6'
            : msg.isError
            ? 'bg-destructive/10 text-destructive border border-destructive/20 rounded-bl-none'
            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-foreground rounded-bl-none shadow-sm'
        }`}
      >
        <div className="space-y-1">{renderFormattedText(msg.content)}</div>

        {/* References / Sources if available */}
        {!isUser && msg.sources && msg.sources.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-muted-foreground">
            <button
              onClick={() => setShowSources(!showSources)}
              className="flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer"
            >
              <BookOpen className="w-3 h-3" />
              <span>{showSources ? 'Hide references' : `${msg.sources.length} policy reference(s)`}</span>
            </button>

            {showSources && (
              <div className="mt-1.5 space-y-1 bg-slate-100 dark:bg-slate-800 p-2 rounded-lg">
                {msg.sources.map((src, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-1 h-1 rounded-full bg-primary" />
                    <span className="font-medium text-foreground">{src.doc || 'Regulation Handbook'}</span>
                    {src.section && <span className="text-muted-foreground">({src.section})</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-foreground flex items-center justify-center shrink-0 mt-0.5 border border-slate-300 dark:border-slate-700">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}

export default function AiCopilotWidget() {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize friendly greeting
  const welcomeMessage = {
    id: 'welcome',
    senderRole: 'assistant',
    content: `Hello ${user?.firstName || user?.name || 'there'}! 👋 

I am your **UniSmart Academic Assistant**. I can answer questions about attendance rules, exam eligibility, grading, and campus policies.

How can I help you today?`,
    sources: [],
  };

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([welcomeMessage]);
    }
  }, [user]);

  // Auto-scroll when messages change or loading
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      senderRole: 'user',
      content: text,
    };

    setMessages((prev) => [...prev, userMsg]);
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

      const botMsg = {
        id: data?.messageId || `bot-${Date.now()}`,
        senderRole: 'assistant',
        content: data?.reply || 'I processed your inquiry but received an empty response. Please try rephrasing.',
        sources: data?.sources || [],
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Chatbot error:', err);
      // Reset invalid conversationId so next question starts clean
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

  const handleClearChat = () => {
    setConversationId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        senderRole: 'assistant',
        content: `Chat cleared! Ready for a new question, ${user?.firstName || 'scholar'}!`,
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
            className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-primary text-primary-foreground font-medium shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            aria-label="Open AI Assistant"
          >
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <span className="text-sm font-semibold">AI Assistant</span>
          </button>
        )}
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[420px] h-[580px] max-h-[85vh] z-50 flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">UniSmart Assistant</h3>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Online & Ready</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleClearChat}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Clear Chat"
                aria-label="Clear Chat"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Close"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50 dark:bg-slate-950 dashboard-scrollbar">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} onSelectPrompt={handleSendMessage} />
            ))}

            {/* Starter Questions (shown if chat is fresh) */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
                  Suggested Questions:
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {STARTER_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-left text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary/50 hover:bg-primary/5 transition-all text-foreground flex items-center justify-between group cursor-pointer shadow-xs"
                    >
                      <span>{prompt}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-bl-none px-4 py-2.5 flex items-center gap-1.5 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                  <span className="text-xs text-muted-foreground ml-1.5">Finding answer...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question..."
                className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-sm text-foreground placeholder:text-muted-foreground py-1"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                className="p-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-all cursor-pointer shrink-0"
                aria-label="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
