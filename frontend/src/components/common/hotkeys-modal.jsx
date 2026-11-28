import { useEffect } from 'react';
import {
  Keyboard,
  X,
  Command,
  LayoutDashboard,
  Users,
  Calendar,
  ShieldAlert,
  Sparkles,
  SunMoon,
} from 'lucide-react';

export default function HotkeysModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcutGroups = [
    {
      group: 'Global & General',
      shortcuts: [
        { keys: ['Ctrl', 'K'], label: 'Open Command Palette & Unified Search' },
        { keys: ['Ctrl', 'B'], label: 'Toggle Sidebar Expand / Collapse' },
        { keys: ['?'], label: 'Open Keyboard Shortcuts Cheatsheet' },
        { keys: ['Esc'], label: 'Close Active Modal, Palette, or Drawer' },
      ],
    },
    {
      group: 'Two-Stroke Navigation (Press sequentially)',
      shortcuts: [
        { keys: ['g', 'then', 'h'], label: 'Go to Dashboard Home', icon: LayoutDashboard },
        { keys: ['g', 'then', 's'], label: 'Go to Students Directory', icon: Users },
        { keys: ['g', 'then', 't'], label: 'Go to Timetable Studio', icon: Calendar },
        { keys: ['g', 'then', 'p'], label: 'Go to Exam Proctoring Cockpit', icon: ShieldAlert },
      ],
    },
    {
      group: 'Workspace & AI Assistance',
      shortcuts: [
        { keys: ['c'], label: 'Open UniSmart AI Copilot', icon: Sparkles },
        { keys: ['t'], label: 'Toggle Light / Dark Mode', icon: SunMoon },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-2xs">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Keyboard Shortcuts</h2>
              <p className="text-[11px] text-muted-foreground">Power-user keyboard navigation</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto dashboard-scrollbar">
          {shortcutGroups.map((group, idx) => (
            <div key={idx} className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {group.group}
              </h3>
              <div className="space-y-1.5">
                {group.shortcuts.map((s, sIdx) => (
                  <div
                    key={sIdx}
                    className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-muted/30 hover:bg-muted/60 transition-colors text-xs"
                  >
                    <span className="text-foreground font-medium flex items-center gap-2">
                      {s.icon && <s.icon className="w-3.5 h-3.5 text-primary" />}
                      <span>{s.label}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      {s.keys.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                            k === 'then'
                              ? 'bg-transparent text-muted-foreground border-transparent font-sans'
                              : 'bg-card text-foreground border-border shadow-2xs font-bold'
                          }`}
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-muted/20 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono border border-border">?</kbd> anywhere to toggle this cheat-sheet</span>
          <span className="font-mono">UniSmart AI v2.4</span>
        </div>
      </div>
    </div>
  );
}
