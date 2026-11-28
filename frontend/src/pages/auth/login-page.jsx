import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import {
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  UserCheck,
  BookOpen,
  School,
  Building2,
  Lock,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../../components/common/brand-logo';

// UniSmart AI Authentication Portal with 1-Click Viva Demo Profiles
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const login = useAuthStore((state) => state.login);
  const theme = useThemeStore((state) => state.theme);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { user } = await login(email, password);
      toast.success(`Welcome back, ${user.firstName} ${user.lastName}!`);

      // Redirect according to primary role
      const roles = user.roles || [];
      if (roles.includes('super_admin')) {
        navigate('/admin');
      } else if (roles.includes('department_admin')) {
        navigate('/dept-admin');
      } else if (roles.includes('teacher')) {
        navigate('/teacher');
      } else if (roles.includes('student')) {
        navigate('/student');
      } else {
        navigate('/');
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1-Click Demo Accounts Switcher (Examiner friendly)
  const selectDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    toast.info(`Filled credentials for ${demoEmail}`);
  };

  return (
    <div className="min-h-screen bg-background relative flex items-center justify-center p-4 lg:p-8 overflow-hidden">
      {/* Background Ambient Glow Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-[#10A6A6]/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-[#16345C]/50 blur-[130px] pointer-events-none" />

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Column: Visual Showcase & Brand Narrative */}
        <div className="lg:col-span-6 space-y-8 p-4 lg:p-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
              <span>Next-Gen Academic Intelligence</span>
            </div>

            <div className="space-y-2 pt-1">
              <BrandLogo theme={theme === 'dark' ? 'dark' : 'light'} className="h-11 w-auto" />
              <p className="text-xs text-muted-foreground font-mono">
                University Management & Decision Support System (FYP)
              </p>
            </div>

            <p className="text-base text-muted-foreground leading-relaxed pt-2">
              Transforming higher education administration with automated student at-risk
              prediction, conflict-free timetable scheduling, and role-based institutional intelligence.
            </p>
          </div>

          {/* Value Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="bento-card p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-semibold">Role-Based Access</h4>
              <p className="text-xs text-muted-foreground">
                35+ granular permissions across Super Admin, Teachers & Students.
              </p>
            </div>

            <div className="bento-card p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-semibold">AI Copilot & Risk Engine</h4>
              <p className="text-xs text-muted-foreground">
                Early intervention analytics for student GPA and attendance risk.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground/80 font-mono">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>PostgreSQL 18 & Enterprise Backend Online</span>
          </div>
        </div>

        {/* Right Column: Glassmorphic Authentication Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="lg:hidden flex justify-center pb-2">
                <BrandLogo theme={theme === 'dark' ? 'dark' : 'light'} className="h-8 w-auto" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Portal Authentication</h2>
              <p className="text-sm text-muted-foreground">
                Enter your institutional credentials or select a demo profile.
              </p>
            </div>

            {/* Quick Demo Switcher (Ideal for Examiners / Viva) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
                <span>Quick Viva Demo Profiles:</span>
                <span className="text-primary text-[11px]">1-Click Autofill</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => selectDemoAccount('admin@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <School className="w-4 h-4" />
                  <span>Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoAccount('cs.admin@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Dept Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoAccount('dr.tariq@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Teacher</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoAccount('adeel.student@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Student</span>
                </button>
              </div>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-border" />
              <span className="flex-shrink mx-3 text-[11px] text-muted-foreground uppercase font-mono">
                Credentials
              </span>
              <div className="flex-grow border-t border-border" />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-foreground/90">Institutional Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@unismart.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground/90">Password</label>
                  <span className="text-[11px] text-muted-foreground font-mono">Default: Password123!</span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-secondary border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-[#10A6A6] via-teal-700 to-[#16345C] hover:opacity-95 text-white shadow-lg shadow-teal-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Authenticate & Enter Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
