import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import {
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
  KeyRound,
  X,
  ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../../components/common/brand-logo';

// UniSmart AI Authentication Portal with 1-Click Viva Demo Profiles, 2FA & Password Reset
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Two-Factor Verification state
  const [twoFactorState, setTwoFactorState] = useState(null); // { challengeToken, devOtpPreview }
  const [otpCode, setOtpCode] = useState('');

  // Forgot / Reset Password Modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState('request'); // 'request' | 'confirm'
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [devResetPreview, setDevResetPreview] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const login = useAuthStore((state) => state.login);
  const verifyTwoFactor = useAuthStore((state) => state.verifyTwoFactor);
  const theme = useThemeStore((state) => state.theme);
  const navigate = useNavigate();
  const location = useLocation();

  const canAccessPath = (targetPath, roles) => {
    if (!targetPath || typeof targetPath !== 'string' || !targetPath.startsWith('/')) return false;
    if (targetPath === '/login' || targetPath === '/') return false;
    if (roles.includes('super_admin')) {
      return targetPath.startsWith('/admin') || targetPath.startsWith('/dept-admin');
    }
    if (roles.includes('department_admin')) {
      return targetPath.startsWith('/dept-admin');
    }
    if (roles.includes('teacher')) {
      return targetPath.startsWith('/teacher');
    }
    if (roles.includes('student')) {
      return targetPath.startsWith('/student');
    }
    return false;
  };

  const redirectByRole = (user) => {
    toast.success(`Welcome back, ${user.firstName} ${user.lastName}!`);
    const roles = user.roles || [];
    const fromLocation = location.state?.from;
    const requestedPath = fromLocation
      ? `${fromLocation.pathname || ''}${fromLocation.search || ''}`
      : '';

    if (canAccessPath(requestedPath, roles)) {
      navigate(requestedPath, { replace: true });
      return;
    }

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
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.requiresTwoFactor) {
        setTwoFactorState({
          challengeToken: result.challengeToken,
          devOtpPreview: result.devOtpPreview || '',
        });
        toast.info(result.message || 'Two-factor OTP required to complete sign-in.');
        return;
      }
      redirectByRole(result.user);
    } catch (err) {
      toast.error(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    if (!otpCode.trim() || !twoFactorState?.challengeToken) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { user } = await verifyTwoFactor(twoFactorState.challengeToken, otpCode.trim());
      setTwoFactorState(null);
      setOtpCode('');
      redirectByRole(user);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid or expired verification code.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e?.preventDefault();
    if (!resetEmail.trim()) {
      toast.error('Enter your institutional email address.');
      return;
    }
    setIsResetting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail.trim() });
      const devToken = res.data?.devResetToken || '';
      setDevResetPreview(devToken);
      if (devToken) setResetToken(devToken);
      setResetStep('confirm');
      toast.success(res.data?.message || res.message || 'Password reset token generated.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setIsResetting(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e?.preventDefault();
    if (!resetToken.trim() || newPassword.length < 8) {
      toast.error('Provide a valid reset token and a new password (min 8 characters).');
      return;
    }
    setIsResetting(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: resetToken.trim(),
        newPassword,
      });
      toast.success(res.data?.message || res.message || 'Password updated! You can now sign in.');
      setShowResetModal(false);
      setResetStep('request');
      setResetToken('');
      setDevResetPreview('');
      setNewPassword('');
      if (resetEmail) setEmail(resetEmail);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Password reset failed.'));
    } finally {
      setIsResetting(false);
    }
  };

  // 1-Click Demo Accounts Switcher (Examiner friendly)
  const selectDemoAccount = (demoEmail, demoPassword) => {
    setTwoFactorState(null);
    setOtpCode('');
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
              <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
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
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Dept Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoAccount('dr.tariq@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Teacher</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoAccount('adeel.student@unismart.edu', 'Password123!')}
                  className="px-2 py-2 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-400 border border-purple-500/20 transition-all flex flex-col items-center gap-1 cursor-pointer"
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

            {/* Form (Sign-in or 2FA Verification Step) */}
            {twoFactorState ? (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <KeyRound className="w-4 h-4" />
                    <span>Two-Factor Authentication Required</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enter the 6-digit verification OTP to complete authentication for <span className="font-mono text-foreground">{email}</span>.
                  </p>
                  {twoFactorState.devOtpPreview && (
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-500 flex items-center justify-between">
                      <span>Dev OTP Preview: <strong>{twoFactorState.devOtpPreview}</strong></span>
                      <button
                        type="button"
                        onClick={() => setOtpCode(twoFactorState.devOtpPreview)}
                        className="underline font-sans font-semibold cursor-pointer"
                      >
                        Fill Code
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground/90">6-Digit OTP Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="input-pro font-mono tracking-widest text-center text-base"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactorState(null);
                      setOtpCode('');
                    }}
                    className="btn-secondary btn-md"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-ai btn-lg flex-1"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Verify & Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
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
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email || '');
                        setResetStep('request');
                        setResetToken('');
                        setDevResetPreview('');
                        setNewPassword('');
                        setShowResetModal(true);
                      }}
                      className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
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
                  <p className="text-[11px] text-muted-foreground font-mono text-right">Default: Password123!</p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-ai btn-lg w-full"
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
            )}
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowResetModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Reset Portal Password"
        >
          <div className="modal-surface w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Reset Portal Password</h3>
                  <p className="text-xs text-muted-foreground">
                    {resetStep === 'request' ? 'Request a secure single-use reset token' : 'Confirm token and choose a new password'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetStep === 'request' ? (
              <form onSubmit={handleForgotPassword} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/90">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="user@unismart.edu"
                    className="input-pro"
                  />
                </div>
                <div className="modal-footer px-0 pt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="btn-primary"
                  >
                    {isResetting ? 'Issuing Token...' : 'Request Reset Token'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="p-5 space-y-4">
                {devResetPreview && (
                  <div className="modal-well p-3 text-xs space-y-1">
                    <p className="font-semibold text-amber-700 dark:text-amber-400">Dev Token Preview (Non-Production Only):</p>
                    <p className="font-mono break-all text-foreground select-all">{devResetPreview}</p>
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/90">Reset Token</label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste single-use reset token"
                    className="input-pro font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/90">New Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new strong password"
                    className="input-pro"
                  />
                </div>
                <div className="modal-footer px-0 pt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep('request');
                      setResetToken('');
                      setDevResetPreview('');
                      setNewPassword('');
                    }}
                    className="btn-ghost btn-sm"
                  >
                    Back
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowResetModal(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isResetting}
                      className="btn-primary btn-md"
                    >
                      {isResetting ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
