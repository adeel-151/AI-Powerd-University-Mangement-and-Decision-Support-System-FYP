import { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { QUERY_KEYS } from '../lib/query-keys';
import { useAuthStore } from '../store/auth.store';
import { useThemeStore } from '../store/theme.store';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  Sparkles,
  Settings,
  ClipboardCheck,
  FileCheck,
  Award,
  FileQuestion,
  HelpCircle,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Search,
  ShieldAlert,
  ShieldCheck,
  Megaphone,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  CreditCard,
  FileSpreadsheet,
  Keyboard,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import CommandPalette from '../components/common/command-palette';
import NotificationsPopover from '../components/common/notifications-popover';
import AnnouncementsModal from '../components/common/announcements-modal';
import HotkeysModal from '../components/common/hotkeys-modal';
import Breadcrumbs from '../components/navigation/breadcrumbs';
import { getRouteTitle } from '../lib/route-titles';
import AiCopilotWidget from '../components/ai/AiCopilotWidget';
import { BrandLogo, BrandIcon } from '../components/common/brand-logo';
import { useWebSocket } from '../hooks/use-websocket';

export default function DashboardLayout({ portalType = 'admin' }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('unismart_sidebar_expanded');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAnnouncementsModalOpen, setIsAnnouncementsModalOpen] = useState(false);
  const [isHotkeysOpen, setIsHotkeysOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const mainScrollRef = useRef(null);
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { isConnected: isWsConnected } = useWebSocket();

  // Dynamic browser tab title + scroll reset inside dashboard shell on route change
  useEffect(() => {
    const pageTitle = getRouteTitle(location.pathname);
    document.title = `${pageTitle} | UniSmart AI`;
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname]);

  // Network connectivity listener for PWA offline status bar
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Connection restored — live synchronization active.');
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('You are offline — running on cached workspace shell.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Query announcements for topbar indicator badge (WS invalidates automatically; relaxed fallback poll when disconnected)
  const { data: announcementsList } = useQuery({
    queryKey: QUERY_KEYS.ANNOUNCEMENTS_LIST,
    queryFn: async () => {
      const res = await api.get('/announcements?limit=10');
      return Array.isArray(res?.data) ? res.data : (res?.data?.data || res || []);
    },
    refetchInterval: isWsConnected ? false : 60000,
  });

  const hasUrgentNotice = (announcementsList || []).some(
    (a) => a.priority === 'urgent' || a.priority === 'high'
  );

  useEffect(() => {
    try {
      localStorage.setItem('unismart_sidebar_expanded', JSON.stringify(isSidebarOpen));
    } catch (err) {
      console.error('Failed to save sidebar state to localStorage:', err);
    }
  }, [isSidebarOpen]);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  // Power-User Global Shortcuts (Ctrl+K, Ctrl+B, ?, sequences g+h, g+s, g+t, g+p, c)
  useEffect(() => {
    let gPressed = false;
    let gTimeout = null;

    const handleKeyDown = (e) => {
      const isInput =
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.tagName === 'SELECT' ||
        e.target.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      } else if ((e.key === '?' || ((e.ctrlKey || e.metaKey) && e.key === '/')) && !isInput) {
        e.preventDefault();
        setIsHotkeysOpen((prev) => !prev);
      } else if (!isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (gPressed) {
          gPressed = false;
          clearTimeout(gTimeout);
          const seqKey = e.key.toLowerCase();
          if (seqKey === 'h') {
            navigate(`/${portalType}`);
          } else if (seqKey === 's') {
            navigate(portalType === 'admin' ? '/admin/students' : portalType === 'dept-admin' ? '/dept-admin/students' : portalType === 'teacher' ? '/teacher/classes' : '/student/courses');
          } else if (seqKey === 't') {
            navigate(
              portalType === 'student'
                ? '/student/timetable'
                : portalType === 'teacher'
                ? '/teacher/classes'
                : `/${portalType}/timetable`
            );
          } else if (seqKey === 'p') {
            navigate(portalType === 'student' ? '/student/assessments' : `/${portalType}/proctoring`);
          }
        } else if (e.key.toLowerCase() === 'c') {
          window.dispatchEvent(new CustomEvent('unismart:open-copilot'));
        } else if (e.key.toLowerCase() === 't') {
          toggleTheme();
        } else if (e.key.toLowerCase() === 'g') {
          gPressed = true;
          clearTimeout(gTimeout);
          gTimeout = setTimeout(() => {
            gPressed = false;
          }, 1000);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(gTimeout);
    };
  }, [portalType, navigate, toggleTheme, toggleSidebar]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out successfully.');
    navigate('/login');
  };

  // Dynamic Navigation Items based on portal type
  const getNavItems = () => {
    if (portalType === 'admin') {
      return [
        { label: 'Executive Overview', path: '/admin', icon: LayoutDashboard },
        { label: 'Students Directory', path: '/admin/students', icon: Users },
        { label: 'Faculty Directory', path: '/admin/teachers', icon: BookOpen },
        { label: 'Academic Catalog', path: '/admin/academics', icon: GraduationCap },
        { label: 'Timetable Scheduling', path: '/admin/timetable', icon: Calendar },
        { label: 'Examination Desk', path: '/admin/exams', icon: FileSpreadsheet },
        { label: 'AI Exam Proctoring', path: '/admin/proctoring', icon: ShieldAlert, badge: 'Live' },
        { label: 'AI Risk Intelligence', path: '/admin/ai-analytics', icon: Sparkles, badge: 'AI' },
        { label: 'Users & Roles', path: '/admin/users', icon: Users },
        { label: 'System & Metrics', path: '/admin/system', icon: Settings },
        { label: 'Audit & Compliance Logs', path: '/admin/audit-logs', icon: ShieldCheck },
        { label: 'Profile & Settings', path: '/admin/profile', icon: UserCheck },
      ];
    }
    if (portalType === 'dept-admin') {
      return [
        { label: 'Department Overview', path: '/dept-admin', icon: LayoutDashboard },
        { label: 'Department Courses', path: '/dept-admin/courses', icon: BookOpen },
        { label: 'Class Sections', path: '/dept-admin/sections', icon: Layers },
        { label: 'Faculty Directory', path: '/dept-admin/faculty', icon: Users },
        { label: 'Student Roster', path: '/dept-admin/students', icon: GraduationCap },
        { label: 'Class Timetable', path: '/dept-admin/timetable', icon: Calendar },
        { label: 'Exam Datesheets', path: '/dept-admin/exams', icon: FileSpreadsheet },
        { label: 'AI Exam Proctoring', path: '/dept-admin/proctoring', icon: ShieldAlert, badge: 'Live' },
        { label: 'AI Risk Intelligence', path: '/dept-admin/ai-analytics', icon: Sparkles, badge: 'AI' },
        { label: 'Grievance Desk', path: '/dept-admin/complaints', icon: HelpCircle },
        { label: 'Profile & Settings', path: '/dept-admin/profile', icon: UserCheck },
      ];
    }
    if (portalType === 'teacher') {
      return [
        { label: 'Teacher Overview', path: '/teacher', icon: LayoutDashboard },
        { label: 'My Classes & Schedule', path: '/teacher/classes', icon: Calendar },
        { label: 'Interactive Attendance', path: '/teacher/attendance', icon: ClipboardCheck },
        { label: 'Assessment & Grading', path: '/teacher/assessments', icon: Award },
        { label: 'AI Exam Proctoring', path: '/teacher/proctoring', icon: ShieldAlert, badge: 'Live' },
        { label: 'Bloom Question Bank', path: '/teacher/questions', icon: FileQuestion },
        { label: 'Announcements', path: '/teacher/announcements', icon: Megaphone },
        { label: 'Profile & Settings', path: '/teacher/profile', icon: UserCheck },
      ];
    }
    // Student portal
    return [
      { label: 'Student Dashboard', path: '/student', icon: LayoutDashboard },
      { label: 'Class Timetable', path: '/student/timetable', icon: Calendar },
      { label: 'Course Enrollment', path: '/student/courses', icon: BookOpen },
      { label: 'Attendance Records', path: '/student/attendance', icon: ClipboardCheck },
      { label: 'Assessments & Tasks', path: '/student/assessments', icon: FileCheck },
      { label: 'Grades & Transcript', path: '/student/results', icon: Award },
      { label: 'Fees & Financials', path: '/student/fees', icon: CreditCard },
      { label: 'Grievance Desk', path: '/student/complaints', icon: HelpCircle },
      { label: 'Notifications', path: '/student/notifications', icon: Megaphone },
      { label: 'Profile & Settings', path: '/student/profile', icon: UserCheck },
    ];
  };

  const navItems = getNavItems();

  const roleLabel =
    portalType === 'admin'
      ? 'Institutional Admin'
      : portalType === 'dept-admin'
      ? `${user?.departmentName || 'Department'} Admin`
      : portalType === 'teacher'
      ? 'Faculty Member'
      : 'Undergraduate Student';

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-background flex flex-col lg:flex-row text-foreground">
      {/* Mobile Header */}
      <header className="lg:hidden shrink-0 flex items-center justify-between p-4 border-b border-border bg-card sticky top-0 z-50 shadow-xs">
        <NavLink to={`/${portalType}`} className="flex items-center gap-2">
          <BrandLogo
            theme={theme === 'dark' ? 'dark' : 'light'}
            className="h-7 w-auto"
          />
        </NavLink>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            title="Search portal (Ctrl+K)"
            aria-label="Open Command Palette"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsAnnouncementsModalOpen(true)}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer relative"
            title="Campus Announcements"
            aria-label="Campus Announcements"
          >
            <Megaphone className="w-4 h-4" />
            {hasUrgentNotice && (
              <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 right-1.5" />
            )}
          </button>
          <NotificationsPopover />
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation (Desktop & Mobile Drawer) - Independently Scrollable */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-card border-r border-border transition-all duration-300 flex flex-col h-full lg:h-screen lg:max-h-screen overflow-hidden shrink-0
          ${isSidebarOpen ? 'w-64' : 'w-20'}
          ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          lg:static
        `}
      >
        {/* Top Branding (Fixed/Pinned) */}
        <div className={`shrink-0 flex items-center border-b border-border/60 ${isSidebarOpen ? 'p-4 sm:p-5' : 'p-3 justify-center'}`}>
          <NavLink
            to={`/${portalType}`}
            className="flex items-center gap-3 overflow-hidden min-w-0 group"
            title="UniSmart AI Portal Home"
          >
            {isSidebarOpen ? (
              <div className="flex flex-col gap-1 min-w-0">
                <BrandLogo
                  theme={theme === 'dark' ? 'dark' : 'light'}
                  className="h-8 w-auto max-w-[175px] object-contain group-hover:opacity-90 transition-opacity"
                />
                <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate block pl-0.5">
                  {roleLabel}
                </span>
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-card/60 border border-border/50 flex items-center justify-center p-1.5 shadow-sm group-hover:scale-105 transition-transform">
                <BrandIcon
                  theme={theme === 'dark' ? 'dark' : 'light'}
                  className="w-full h-full"
                />
              </div>
            )}
          </NavLink>
        </div>

        {/* Navigation Links (Independently scrollable with dedicated sidebar scrollbar) */}
        <nav className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden sidebar-scrollbar space-y-1.5 ${isSidebarOpen ? 'p-3' : 'px-2 py-3'}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isPortalRoot = [`/${portalType}`].includes(item.path);
            const isActive = isPortalRoot
              ? location.pathname === item.path
              : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                title={!isSidebarOpen ? item.label : undefined}
                className={`relative flex items-center rounded-xl text-sm font-medium transition-all group cursor-pointer overflow-hidden
                  ${isSidebarOpen ? 'gap-3 px-3 py-2.5' : 'justify-center p-2 mx-auto w-10 h-10'}
                  ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25 font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }
                `}
              >
                <Icon className={`w-5 h-5 shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                {isSidebarOpen && (
                  <span className="truncate flex-1">{item.label}</span>
                )}
                {isSidebarOpen && item.badge && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white border-white/30'
                        : 'bg-primary/12 text-primary border-primary/25'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {!isSidebarOpen && item.badge && (
                  <span
                    className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full border-2 border-card ${
                      isActive ? 'bg-white' : 'bg-primary'
                    }`}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Card & Logout Footer (Fixed/Pinned at bottom) */}
        <div className={`shrink-0 border-t border-border/60 space-y-2 overflow-x-hidden bg-card ${isSidebarOpen ? 'p-3' : 'px-2 py-3'}`}>
          <NavLink
            to={`/${portalType}/profile`}
            className={`flex items-center rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer group overflow-hidden ${
              isSidebarOpen ? 'gap-3 p-2' : 'justify-center p-2 mx-auto w-10 h-10'
            }`}
            title="Profile & Account Settings"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-500 to-[#16345C] flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              {user?.firstName?.[0] || 'U'}
              {user?.lastName?.[0] || ''}
            </div>
            {isSidebarOpen && (
              <div className="overflow-hidden flex-1 min-w-0">
                <p className="text-xs font-semibold truncate group-hover:text-primary transition-colors">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-muted-foreground truncate font-mono">
                  {user?.email}
                </p>
              </div>
            )}
          </NavLink>

          <div className={`flex items-center gap-1.5 ${isSidebarOpen ? 'flex-row' : 'flex-col'}`}>
            <button
              onClick={toggleTheme}
              className={`rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
                isSidebarOpen ? 'w-1/2 p-2 gap-2 text-xs' : 'w-10 h-10 mx-auto'
              }`}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400 shrink-0" /> : <Moon className="w-4 h-4 text-slate-700 shrink-0" />}
              {isSidebarOpen && <span className="truncate">{theme === 'dark' ? 'Light' : 'Dark'}</span>}
            </button>

            <button
              onClick={handleLogout}
              className={`rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
                isSidebarOpen ? 'w-1/2 p-2 gap-2 text-xs' : 'w-10 h-10 mx-auto'
              }`}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area - Independently Scrollable */}
      <div className="flex-1 flex flex-col min-w-0 h-full lg:h-screen lg:max-h-screen overflow-hidden">
        {/* Desktop Top Header Bar (Fixed / Pinned) */}
        <header className="shrink-0 hidden lg:flex items-center justify-between px-8 py-4 border-b border-border bg-card sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="btn-icon-sm"
              title={isSidebarOpen ? "Collapse sidebar (Ctrl+B)" : "Expand sidebar (Ctrl+B)"}
            >
              {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="h-4 w-[1px] bg-border/80 mx-1" />
            <Breadcrumbs portalType={portalType} />
          </div>

          {/* Right Header Utilities */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="relative flex items-center pl-9 pr-3 py-1.5 rounded-xl bg-card border border-border text-xs text-muted-foreground hover:border-primary/40 focus:ring-2 focus:ring-primary/20 outline-none w-56 transition-all text-left cursor-pointer"
            >
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <span className="truncate">Search portal...</span>
              <kbd className="ml-auto px-1.5 py-0.5 rounded text-[10px] font-mono bg-muted text-muted-foreground border border-border">
                Ctrl+K
              </kbd>
            </button>

            <button
              onClick={() => setIsHotkeysOpen(true)}
              className="btn-icon group"
              title="Keyboard Shortcuts (?)"
              aria-label="Keyboard Shortcuts"
            >
              <Keyboard className="w-4 h-4 transition-transform group-hover:scale-110" />
            </button>

            <button
              onClick={() => setIsAnnouncementsModalOpen(true)}
              className="btn-icon relative group"
              title="Campus Announcements & Circulars"
              aria-label="Campus Announcements"
            >
              <Megaphone className="w-4 h-4 transition-transform group-hover:scale-110" />
              {hasUrgentNotice && (
                <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 right-1.5 ring-2 ring-background animate-pulse" />
              )}
            </button>

            <NotificationsPopover />

            <div className="h-6 w-[1px] bg-border mx-1" />

            {isWsConnected ? (
              <div
                className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 font-mono transition-all"
                title="Real-time WebSocket event bus connected"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Sync</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-semibold text-amber-700 dark:text-amber-400 font-mono transition-all"
                title="Connecting to WebSocket event bus..."
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                <span>Syncing</span>
              </div>
            )}
          </div>
        </header>

        {/* Live Offline PWA Indicator */}
        {!isOnline && (
          <div className="shrink-0 px-6 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Offline Mode — Showing cached workspace shell. Live database synchronization resumes automatically when connected.</span>
          </div>
        )}

        {/* Page Content Outlet (Independently scrollable with dedicated dashboard scrollbar) */}
        <main
          ref={mainScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden dashboard-scrollbar p-4 sm:p-6 lg:p-8"
        >
          <div className="max-w-7xl w-full mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Command Palette Modal */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      {/* Power-User Keyboard Shortcuts Cheatsheet */}
      <HotkeysModal
        isOpen={isHotkeysOpen}
        onClose={() => setIsHotkeysOpen(false)}
      />

      {/* Campus Announcements Modal */}
      <AnnouncementsModal
        isOpen={isAnnouncementsModalOpen}
        onClose={() => setIsAnnouncementsModalOpen(false)}
      />

      {/* Global Grounded AI Copilot Assistant */}
      <AiCopilotWidget />
    </div>
  );
}
