import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import {
  Search,
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  Sparkles,
  Settings,
  ClipboardCheck,
  Award,
  FileQuestion,
  FileCheck,
  HelpCircle,
  Sun,
  Moon,
  LogOut,
  ArrowRight,
  Command,
  X,
  UserCheck,
  Layers,
  GraduationCap,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandIcon } from './brand-logo';

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  const userRoles = user?.roles || [];
  const isSuperAdmin = userRoles.includes('super_admin');
  const isDeptAdmin = userRoles.includes('department_admin');
  const isTeacher = userRoles.includes('teacher');
  const isStudent = userRoles.includes('student');

  // Command Palette Items
  const allActions = [
    // Navigation for Institutional Super Admin
    {
      id: 'admin-overview',
      title: 'Institutional Overview Dashboard',
      category: 'Admin Portal',
      icon: LayoutDashboard,
      roles: ['super_admin'],
      action: () => navigate('/admin'),
    },
    {
      id: 'admin-students',
      title: 'Students Directory & Academic Summaries',
      category: 'Admin Portal',
      icon: Users,
      roles: ['super_admin'],
      action: () => navigate('/admin/students'),
    },
    {
      id: 'admin-teachers',
      title: 'Faculty Directory & Onboarding',
      category: 'Admin Portal',
      icon: BookOpen,
      roles: ['super_admin'],
      action: () => navigate('/admin/teachers'),
    },
    {
      id: 'admin-academics',
      title: 'Academic Catalog & Course Structure',
      category: 'Admin Portal',
      icon: BookOpen,
      roles: ['super_admin'],
      action: () => navigate('/admin/academics'),
    },
    {
      id: 'admin-timetable',
      title: 'Interactive Master Timetable Grid',
      category: 'Admin Portal',
      icon: Calendar,
      roles: ['super_admin'],
      action: () => navigate('/admin/timetable'),
    },
    {
      id: 'admin-ai-analytics',
      title: 'AI Decision Copilot & Risk Matrix',
      category: 'Admin Portal',
      icon: Sparkles,
      roles: ['super_admin'],
      action: () => navigate('/admin/ai-analytics'),
    },
    {
      id: 'admin-system',
      title: 'Dynamic Feature Flags & System Metrics',
      category: 'Admin Portal',
      icon: Settings,
      roles: ['super_admin'],
      action: () => navigate('/admin/system'),
    },

    // Navigation for Department Admin
    {
      id: 'dept-overview',
      title: 'Department Overview & Faculty Workload',
      category: 'Department Portal',
      icon: LayoutDashboard,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin'),
    },
    {
      id: 'dept-courses',
      title: 'Department Curriculum & Courses',
      category: 'Department Portal',
      icon: BookOpen,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/courses'),
    },
    {
      id: 'dept-sections',
      title: 'Class Sections Allocation',
      category: 'Department Portal',
      icon: Layers,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/sections'),
    },
    {
      id: 'dept-faculty',
      title: 'Faculty Directory & Workload',
      category: 'Department Portal',
      icon: Users,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/faculty'),
    },
    {
      id: 'dept-students',
      title: 'Department Student Roster',
      category: 'Department Portal',
      icon: GraduationCap,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/students'),
    },
    {
      id: 'dept-timetable',
      title: 'Department Timetable Scheduling',
      category: 'Department Portal',
      icon: Calendar,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/timetable'),
    },
    {
      id: 'dept-ai-analytics',
      title: 'AI Decision Support & Risk Intelligence',
      category: 'Department Portal',
      icon: Sparkles,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/ai-analytics'),
    },
    {
      id: 'dept-complaints',
      title: 'Student Grievance & Resolution Desk',
      category: 'Department Portal',
      icon: HelpCircle,
      roles: ['department_admin'],
      action: () => navigate('/dept-admin/complaints'),
    },

    // Navigation for Teacher
    {
      id: 'teacher-overview',
      title: 'Faculty Cockpit Overview',
      category: 'Teacher Portal',
      icon: LayoutDashboard,
      roles: ['teacher', 'super_admin'],
      action: () => navigate('/teacher'),
    },
    {
      id: 'teacher-classes',
      title: 'My Course Sections & Headcounts',
      category: 'Teacher Portal',
      icon: Calendar,
      roles: ['teacher', 'super_admin'],
      action: () => navigate('/teacher/classes'),
    },
    {
      id: 'teacher-attendance',
      title: 'Launch Interactive Roll Call Register',
      category: 'Teacher Portal',
      icon: ClipboardCheck,
      roles: ['teacher', 'super_admin'],
      action: () => navigate('/teacher/attendance'),
    },
    {
      id: 'teacher-assessments',
      title: 'Assessments, Homework & Grading',
      category: 'Teacher Portal',
      icon: Award,
      roles: ['teacher', 'super_admin'],
      action: () => navigate('/teacher/assessments'),
    },
    {
      id: 'teacher-questions',
      title: "Bloom's Revised Taxonomy AI Generator",
      category: 'Teacher Portal',
      icon: FileQuestion,
      roles: ['teacher', 'super_admin'],
      action: () => navigate('/teacher/questions'),
    },

    // Navigation for Student
    {
      id: 'student-overview',
      title: 'Student Dashboard & CGPA Standing',
      category: 'Student Portal',
      icon: LayoutDashboard,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student'),
    },
    {
      id: 'student-courses',
      title: 'Course Enrollment & Open Electives',
      category: 'Student Portal',
      icon: BookOpen,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student/courses'),
    },
    {
      id: 'student-attendance',
      title: 'Course Attendance & 75% Exam Eligibility',
      category: 'Student Portal',
      icon: ClipboardCheck,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student/attendance'),
    },
    {
      id: 'student-assessments',
      title: 'Coursework, Assignments & Submissions',
      category: 'Student Portal',
      icon: FileCheck,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student/assessments'),
    },
    {
      id: 'student-results',
      title: 'Grades, Semester Transcripts & CGPA',
      category: 'Student Portal',
      icon: Award,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student/results'),
    },
    {
      id: 'student-complaints',
      title: 'Student Grievance Desk & AI Triage',
      category: 'Student Portal',
      icon: HelpCircle,
      roles: ['student', 'super_admin'],
      action: () => navigate('/student/complaints'),
    },

    // Profile & Settings
    {
      id: 'util-profile',
      title: 'Profile Settings & Account Security',
      category: 'Account',
      icon: UserCheck,
      roles: ['super_admin', 'department_admin', 'teacher', 'student'],
      action: () => {
        if (isStudent) navigate('/student/profile');
        else if (isTeacher) navigate('/teacher/profile');
        else if (isDeptAdmin) navigate('/dept-admin/profile');
        else navigate('/admin/profile');
      },
    },

    // System Utilities
    {
      id: 'util-theme',
      title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      category: 'Preferences',
      icon: theme === 'dark' ? Sun : Moon,
      roles: ['super_admin', 'department_admin', 'teacher', 'student'],
      action: () => {
        toggleTheme();
        toast.success(`Theme switched to ${theme === 'dark' ? 'Light' : 'Dark'} mode.`);
      },
    },
    {
      id: 'util-logout',
      title: 'Sign Out of UniSmart AI',
      category: 'Account',
      icon: LogOut,
      roles: ['super_admin', 'department_admin', 'teacher', 'student'],
      action: async () => {
        await logout();
        toast.success('Signed out successfully.');
        navigate('/login');
      },
    },
  ];

  // Filter actions based on search query
  const filteredActions = allActions.filter((item) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (filteredActions.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev === 0 ? (filteredActions.length || 1) - 1 : prev - 1
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredActions[selectedIndex]) {
          filteredActions[selectedIndex].action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredActions, onClose]);

  // Reset selected index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search portal pages, commands, or quick actions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none text-sm text-slate-900 dark:text-slate-100 focus:outline-none placeholder:text-slate-400"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
            ESC
          </kbd>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900 dashboard-scrollbar">
          {filteredActions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching pages or actions found for "{query}".
            </div>
          ) : (
            filteredActions.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                    isSelected
                      ? 'bg-primary text-white font-semibold shadow-xs'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-medium">{item.title}</span>
                      <span
                        className={`text-[10px] block ${
                          isSelected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.category}
                      </span>
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-3.5 h-3.5 transition-transform ${
                      isSelected ? 'translate-x-1 text-white' : 'text-slate-400'
                    }`}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Navigation:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px]">↑</kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px]">↓</kbd>
            <span>Select:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px]">↵</kbd>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <BrandIcon className="w-3.5 h-3.5" />
            <span>UniSmart AI Spotlight</span>
          </div>
        </div>
      </div>
    </div>
  );
}
