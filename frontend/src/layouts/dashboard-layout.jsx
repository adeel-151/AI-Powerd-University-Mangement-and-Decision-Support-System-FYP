import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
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
  Award,
  FileQuestion,
  HelpCircle,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Search,
  Bell,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';

export default function DashboardLayout({ portalType = 'admin' }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();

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
        { label: 'AI Risk Intelligence', path: '/admin/ai-analytics', icon: Sparkles, badge: 'AI' },
        { label: 'System & Metrics', path: '/admin/system', icon: Settings },
      ];
    }
    if (portalType === 'teacher') {
      return [
        { label: 'Teacher Overview', path: '/teacher', icon: LayoutDashboard },
        { label: 'My Classes & Schedule', path: '/teacher/classes', icon: Calendar },
        { label: 'Interactive Attendance', path: '/teacher/attendance', icon: ClipboardCheck },
        { label: 'Assessment & Grading', path: '/teacher/assessments', icon: Award },
        { label: 'Bloom Question Bank', path: '/teacher/questions', icon: FileQuestion },
      ];
    }
    // Student portal
    return [
      { label: 'Student Dashboard', path: '/student', icon: LayoutDashboard },
      { label: 'Course Enrollment', path: '/student/courses', icon: BookOpen },
      { label: 'Attendance & Timetable', path: '/student/attendance', icon: ClipboardCheck },
      { label: 'Grades & Transcript', path: '/student/results', icon: Award },
      { label: 'Grievance Desk', path: '/student/complaints', icon: HelpCircle },
    ];
  };

  const navItems = getNavItems();

  const roleLabel =
    portalType === 'admin'
      ? 'Institutional Admin'
      : portalType === 'teacher'
      ? 'Faculty Member'
      : 'Undergraduate Student';

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row text-foreground">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between p-4 border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-bold text-base tracking-tight">
            UniSmart <span className="text-gradient-primary">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar Navigation (Desktop & Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-card/95 backdrop-blur-xl border-r border-border transition-all duration-300 flex flex-col justify-between
          ${isSidebarOpen ? 'w-64' : 'w-20'}
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          lg:static lg:h-screen
        `}
      >
        {/* Top Branding */}
        <div>
          <div className="p-4 sm:p-5 flex items-center justify-between border-b border-border/60">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-primary/20">
                <GraduationCap className="w-6 h-6" />
              </div>
              {isSidebarOpen && (
                <div className="transition-opacity duration-200">
                  <h1 className="font-extrabold text-lg tracking-tight leading-none">
                    UniSmart <span className="text-gradient-primary">AI</span>
                  </h1>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                    {roleLabel}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group cursor-pointer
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
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-accent/20 text-accent border border-accent/30">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout Footer */}
        <div className="p-3 border-t border-border/60 space-y-2">
          <div className={`flex items-center gap-3 p-2 rounded-xl bg-muted/40 ${!isSidebarOpen && 'justify-center'}`}>
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm">
              {user?.firstName?.[0] || 'U'}
              {user?.lastName?.[0] || ''}
            </div>
            {isSidebarOpen && (
              <div className="overflow-hidden flex-1">
                <p className="text-xs font-semibold truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-muted-foreground truncate font-mono">
                  {user?.email}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors flex items-center justify-center cursor-pointer ${isSidebarOpen ? 'w-1/2 gap-2 text-xs' : 'w-full'}`}
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
              {isSidebarOpen && <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>}
            </button>

            <button
              onClick={handleLogout}
              className={`p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer ${isSidebarOpen ? 'w-1/2 gap-2 text-xs' : 'w-full'}`}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              {isSidebarOpen && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Desktop Top Header Bar */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-border bg-card/40 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Portal</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-foreground capitalize">{portalType}</span>
            </div>
          </div>

          {/* Right Header Utilities */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search portal (Ctrl+K)..."
                className="pl-9 pr-4 py-1.5 rounded-xl bg-card border border-border text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none w-56 transition-all"
              />
            </div>

            <button
              onClick={() => toast.info('No new unread administrative notifications.')}
              className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
            </button>

            <div className="h-6 w-[1px] bg-border mx-1" />

            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-500 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Cluster</span>
            </div>
          </div>
        </header>

        {/* Page Content Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
