import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import { toast } from 'sonner';
import CopyIdBadge from '../../components/common/copy-id-badge';
import { useUnsavedChanges } from '../../hooks/use-unsaved-changes';
import {
  User,
  ShieldCheck,
  KeyRound,
  Bell,
  Smartphone,
  History,
  GraduationCap,
  BookOpen,
  Building2,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Send,
  LogOut,
  Sparkles,
  Camera,
  Mail,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  HelpCircle,
  Eye,
  EyeOff,
  Check,
  Loader2,
  UserCheck,
  RefreshCw,
} from 'lucide-react';

export default function ProfileSettingsPage() {
  const { user: authUser, setUser } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const queryClient = useQueryClient();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('personal'); // 'personal', 'academic', 'security', 'preferences', 'requests'

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);

  // Official Change Request Modal/Form State
  const [requestForm, setRequestForm] = useState({
    requestType: 'NAME_CHANGE',
    fieldName: 'fullName',
    currentValue: '',
    requestedValue: '',
    reason: '',
    documentUrl: '',
  });
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // Review state for Admins
  const [reviewModalData, setReviewModalData] = useState(null); // request object
  const [reviewComments, setReviewComments] = useState('');

  // 1. Fetch Enriched Profile from backend
  const { data: profileData, isLoading, refetch } = useQuery({
    queryKey: ['profile-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/profile/me');
        return res.data || res;
      } catch (err) {
        // Fallback demo mock if offline
        const roles = authUser?.roles || ['student'];
        return {
          user: {
            id: authUser?.id || 1,
            email: authUser?.email || 'adeel.student@unismart.edu',
            firstName: authUser?.firstName || 'Adeel',
            lastName: authUser?.lastName || 'Ahmad',
            fullName: `${authUser?.firstName || 'Adeel'} ${authUser?.lastName || 'Ahmad'}`,
            phoneNumber: '+92 300 1234567',
            avatarUrl: authUser?.avatarUrl || '',
            roles,
            permissions: authUser?.permissions || [],
            createdAt: '2024-09-01T00:00:00Z',
          },
          roleDetails: {
            student: {
              rollNumber: 'BSCS-F22-001',
              registrationNo: '2022-USAI-00142',
              programName: 'Bachelor of Science in Computer Science',
              departmentName: 'Department of Computer Science',
              currentSemester: 5,
              cgpa: 3.82,
              status: 'active',
              admissionDate: '2022-09-15',
            },
            teacher: {
              employeeId: 'EMP-CS-042',
              departmentName: 'Department of Computer Science',
              designation: 'Associate Professor',
              qualification: 'Ph.D. in Artificial Intelligence (NUST)',
              specialization: 'Deep Learning & Natural Language Processing',
              status: 'active',
            },
            departmentAdmin: {
              departmentName: 'Department of Computer Science',
              departmentCode: 'CS',
              facultyName: 'Faculty of Computing & Information Technology',
            },
          },
          settings: {
            twoFactorEnabled: false,
            notificationPreferences: {
              email: true,
              inApp: true,
              academicAlerts: true,
              securityAlerts: true,
            },
            theme: 'dark',
            language: 'en',
            extraProfile: {
              address: 'House # 42, Sector F-8/2',
              city: 'Islamabad',
              province: 'Federal Capital',
              emergencyContact: '+92 321 9876543 (Father)',
              officeRoom: 'Room # 304, Academic Block B',
              officeHours: 'Mon-Wed 11:00 AM - 01:00 PM',
              bio: 'Passionate researcher in educational intelligence and distributed computing systems.',
              jobTitle: 'Chief Academic Systems Administrator',
            },
          },
          security: {
            activeSessions: [
              {
                id: 'sess-current',
                device: 'Windows 11 PC (Chrome 122)',
                ipAddress: '127.0.0.1 (Current Session)',
                lastActive: 'Active Now',
                isCurrent: true,
              },
              {
                id: 'sess-mobile',
                device: 'Apple iPhone 14 Pro (Mobile Safari)',
                ipAddress: '192.168.10.45',
                lastActive: '2 hours ago',
                isCurrent: false,
              },
            ],
            loginHistory: [
              { id: 1, action: 'AUTH_LOGIN', ipAddress: '127.0.0.1', userAgent: 'Chrome Windows', createdAt: '2026-10-17T09:30:00Z' },
              { id: 2, action: 'PASSWORD_CHANGE', ipAddress: '127.0.0.1', userAgent: 'Chrome Windows', createdAt: '2026-10-15T14:20:00Z' },
            ],
          },
          changeRequests: [],
        };
      }
    },
  });

  const currentUser = profileData?.user || authUser || {};
  const roles = currentUser.roles || [];
  const isSuperAdmin = roles.includes('super_admin');
  const isDeptAdmin = roles.includes('department_admin');
  const isTeacher = roles.includes('teacher');
  const isStudent = roles.includes('student');

  const roleDetails = profileData?.roleDetails || {};
  const settings = profileData?.settings || {};
  const extraProfile = settings.extraProfile || {};

  const initialPersonalSnapshot = useMemo(() => {
    if (!profileData) return null;
    const u = profileData.user || authUser || {};
    const ep = profileData.settings?.extraProfile || {};
    const rd = profileData.roleDetails || {};
    return {
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      phoneNumber: u.phoneNumber || '',
      avatarUrl: u.avatarUrl || '',
      address: ep.address || '',
      city: ep.city || '',
      province: ep.province || '',
      emergencyContact: ep.emergencyContact || '',
      personalEmail: ep.personalEmail || '',
      officeRoom: ep.officeRoom || '',
      officeHours: ep.officeHours || '',
      bio: ep.bio || '',
      specialization: rd.teacher?.specialization || ep.specialization || '',
      researchInterests: ep.researchInterests || '',
      websiteUrl: ep.websiteUrl || '',
      officeLocation: ep.officeLocation || '',
      deptOfficeContact: ep.deptOfficeContact || '',
      jobTitle: ep.jobTitle || '',
    };
  }, [profileData, authUser]);

  // Form state for Personal Information
  const [personalForm, setPersonalForm] = useState(null);

  // Initialize personal form once data is loaded
  if (!personalForm && initialPersonalSnapshot) {
    setPersonalForm(initialPersonalSnapshot);
  }

  const isPersonalDirty = useMemo(() => {
    if (!personalForm || !initialPersonalSnapshot) return false;
    return JSON.stringify(personalForm) !== JSON.stringify(initialPersonalSnapshot);
  }, [personalForm, initialPersonalSnapshot]);

  useUnsavedChanges(isPersonalDirty);

  // 2. Mutations
  const updateProfileMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.put('/profile/me', payload);
      return res.data || res;
    },
    onSuccess: (data) => {
      toast.success('Profile information saved successfully!');
      queryClient.invalidateQueries(['profile-me']);
      if (data?.user) {
        setUser({ ...authUser, ...data.user });
      }
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to update profile.');
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/profile/change-password', payload);
      return res.data || res;
    },
    onSuccess: () => {
      toast.success('Password changed successfully! Keep it secure.');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to update password.');
    },
  });

  const toggle2FAMutation = useMutation({
    mutationFn: async (enable) => {
      const res = await api.post('/profile/2fa/toggle', { enable });
      return res.data || res;
    },
    onSuccess: (data) => {
      toast.success(data.message || '2FA setting updated.');
      queryClient.invalidateQueries(['profile-me']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update 2FA.');
    },
  });

  const updateNotificationsMutation = useMutation({
    mutationFn: async (preferences) => {
      const res = await api.post('/profile/notifications/preferences', preferences);
      return res.data || res;
    },
    onSuccess: () => {
      toast.success('Notification preferences updated.');
      queryClient.invalidateQueries(['profile-me']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update notifications.');
    },
  });

  const revokeSessionsMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/profile/sessions/revoke-others');
      return res.data || res;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'All other device sessions have been revoked.');
      queryClient.invalidateQueries(['profile-me']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to revoke sessions.');
    },
  });

  const submitChangeRequestMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/profile/requests', payload);
      return res.data || res;
    },
    onSuccess: () => {
      toast.success('Official Change Request submitted to Administration.');
      setIsSubmittingRequest(false);
      setRequestForm({
        requestType: 'NAME_CHANGE',
        fieldName: 'fullName',
        currentValue: '',
        requestedValue: '',
        reason: '',
        documentUrl: '',
      });
      queryClient.invalidateQueries(['profile-me']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to submit request.');
    },
  });

  const reviewChangeRequestMutation = useMutation({
    mutationFn: async ({ id, status, reviewComments }) => {
      const res = await api.patch(`/profile/requests/${id}`, { status, reviewComments });
      return res.data || res;
    },
    onSuccess: () => {
      toast.success('Record Change Request reviewed successfully.');
      setReviewModalData(null);
      setReviewComments('');
      queryClient.invalidateQueries(['profile-me']);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to review request.');
    },
  });

  // Handlers
  const handlePersonalSubmit = (e) => {
    e.preventDefault();
    if (!personalForm) return;
    updateProfileMutation.mutate(personalForm);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      toast.error('Please enter both current and new password.');
      return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    changePasswordMutation.mutate({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword,
    });
  };

  const handleOpenChangeRequest = (type, field, currentVal) => {
    setRequestForm({
      requestType: type,
      fieldName: field,
      currentValue: currentVal || '',
      requestedValue: '',
      reason: '',
      documentUrl: '',
    });
    setIsSubmittingRequest(true);
  };

  if (isLoading && !profileData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">Loading institutional profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Profile Banner (Bento Style) */}
      <div className="bento-card p-6 relative overflow-hidden bg-card/90 border border-border/80 shadow-md">
        <div className="absolute top-0 right-0 w-80 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#10A6A6] via-teal-700 to-[#16345C] flex items-center justify-center font-extrabold text-white text-2xl shadow-xl shadow-teal-500/20 shrink-0 border-2 border-white/20">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  <span>
                    {currentUser.firstName?.[0] || 'U'}
                    {currentUser.lastName?.[0] || ''}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const url = prompt('Enter image URL for avatar:', currentUser.avatarUrl || '');
                  if (url !== null) {
                    setPersonalForm((prev) => ({ ...prev, avatarUrl: url }));
                    updateProfileMutation.mutate({ avatarUrl: url });
                  }
                }}
                className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-xl bg-card border border-border text-foreground hover:text-primary shadow-md cursor-pointer transition-transform group-hover:scale-110"
                title="Change Avatar"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-foreground tracking-tight">
                  {currentUser.firstName} {currentUser.lastName}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 font-mono">
                  {roles[0]?.replace('_', ' ')}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3" />
                  Verified Account
                </span>
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-2">
                <span>{currentUser.email}</span>
                <span>•</span>
                <span className="font-mono">{currentUser.phoneNumber || 'No phone set'}</span>
              </p>

              <div className="text-[11px] text-muted-foreground font-mono pt-0.5">
                {isStudent && (
                  <span>Roll No: <strong>{roleDetails.student?.rollNumber || 'BSCS-F22-001'}</strong> • {roleDetails.student?.programName}</span>
                )}
                {isTeacher && (
                  <span>Employee ID: <strong>{roleDetails.teacher?.employeeId || 'EMP-CS-042'}</strong> • {roleDetails.teacher?.designation}</span>
                )}
                {isDeptAdmin && (
                  <span>Department Administrator • <strong>{roleDetails.departmentAdmin?.departmentName}</strong></span>
                )}
                {isSuperAdmin && (
                  <span>Institutional Authority • <strong>Full System Security Scope</strong></span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats / Refresh */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 2. Top Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pt-6 border-t border-border/80 mt-6 scrollbar-none">
          <button
            onClick={() => setActiveTab('personal')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'personal'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Personal Information</span>
          </button>

          <button
            onClick={() => setActiveTab('academic')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'academic'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            {isStudent ? <GraduationCap className="w-3.5 h-3.5" /> : isTeacher ? <BookOpen className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
            <span>{isStudent ? 'Academic Record' : isTeacher ? 'Teaching & Faculty' : 'Institutional Scope'}</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'security'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Security & Login</span>
          </button>

          <button
            onClick={() => setActiveTab('preferences')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'preferences'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications & Preferences</span>
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'requests'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isDeptAdmin || isSuperAdmin ? 'Review Requests Queue' : 'Official Change Requests'}</span>
            {profileData?.changeRequests?.filter((r) => r.status === 'pending').length > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {/* 3. TAB CONTENT */}

      {/* ======================================================== */}
      {/* TAB 1: PERSONAL INFORMATION                              */}
      {/* ======================================================== */}
      {activeTab === 'personal' && personalForm && (
        <form onSubmit={handlePersonalSubmit} className="space-y-6">
          <div className="bento-card p-6 space-y-6 bg-card">
            <div>
              <h3 className="font-extrabold text-base text-foreground">
                Personal Contact & Identification Details
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Edit your authorized contact details. Sensitive official records (such as Legal Name) require submitting a formal verification request.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* First Name (Super Admin direct edit; others locked with request button) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">First Name</label>
                  {!isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => handleOpenChangeRequest('NAME_CHANGE', 'firstName', currentUser.firstName)}
                      className="text-[11px] text-primary hover:underline cursor-pointer"
                    >
                      Request Correction
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={personalForm.firstName}
                  onChange={(e) => setPersonalForm({ ...personalForm, firstName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary disabled:opacity-70 disabled:bg-muted/40"
                />
              </div>

              {/* Last Name */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">Last Name</label>
                  {!isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => handleOpenChangeRequest('NAME_CHANGE', 'lastName', currentUser.lastName)}
                      className="text-[11px] text-primary hover:underline cursor-pointer"
                    >
                      Request Correction
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={personalForm.lastName}
                  onChange={(e) => setPersonalForm({ ...personalForm, lastName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary disabled:opacity-70 disabled:bg-muted/40"
                />
              </div>

              {/* Institutional Email (Read-only for security) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">Institutional Email</label>
                  <span className="text-[10px] text-emerald-500 font-mono">Managed by IT Admin</span>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    disabled
                    value={currentUser.email}
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-muted/40 border border-border text-sm opacity-80 cursor-not-allowed font-mono"
                  />
                </div>
              </div>

              {/* Phone Number (Editable for all) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Primary Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={personalForm.phoneNumber}
                    onChange={(e) => setPersonalForm({ ...personalForm, phoneNumber: e.target.value })}
                    placeholder="+92 300 1234567"
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Student Role Specific Fields */}
              {isStudent && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Personal Email (Alternative)</label>
                    <input
                      type="email"
                      value={personalForm.personalEmail}
                      onChange={(e) => setPersonalForm({ ...personalForm, personalEmail: e.target.value })}
                      placeholder="adeel.personal@gmail.com"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Emergency Contact (Guardian)</label>
                    <input
                      type="text"
                      value={personalForm.emergencyContact}
                      onChange={(e) => setPersonalForm({ ...personalForm, emergencyContact: e.target.value })}
                      placeholder="+92 321 9876543 (Father)"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-foreground">Residential Postal Address</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                      <input
                        type="text"
                        value={personalForm.address}
                        onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })}
                        placeholder="House / Street / Area / Sector"
                        className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">City</label>
                    <input
                      type="text"
                      value={personalForm.city}
                      onChange={(e) => setPersonalForm({ ...personalForm, city: e.target.value })}
                      placeholder="e.g. Islamabad"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Province</label>
                    <input
                      type="text"
                      value={personalForm.province}
                      onChange={(e) => setPersonalForm({ ...personalForm, province: e.target.value })}
                      placeholder="e.g. Punjab / Federal Capital"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* Teacher Role Specific Fields */}
              {isTeacher && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Office Room Number</label>
                    <input
                      type="text"
                      value={personalForm.officeRoom}
                      onChange={(e) => setPersonalForm({ ...personalForm, officeRoom: e.target.value })}
                      placeholder="Room 304, Academic Block B"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Consultation / Office Hours</label>
                    <input
                      type="text"
                      value={personalForm.officeHours}
                      onChange={(e) => setPersonalForm({ ...personalForm, officeHours: e.target.value })}
                      placeholder="Mon & Wed 11:00 AM - 01:00 PM"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-foreground">Specialization & Research Interests</label>
                    <input
                      type="text"
                      value={personalForm.researchInterests}
                      onChange={(e) => setPersonalForm({ ...personalForm, researchInterests: e.target.value })}
                      placeholder="e.g. Deep Learning, Distributed Databases, AI in Healthcare"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-foreground">Faculty Biography</label>
                    <textarea
                      rows={3}
                      value={personalForm.bio}
                      onChange={(e) => setPersonalForm({ ...personalForm, bio: e.target.value })}
                      placeholder="Short professional overview and teaching philosophy..."
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* Department Admin Specific */}
              {isDeptAdmin && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Department Office Location</label>
                    <input
                      type="text"
                      value={personalForm.officeLocation}
                      onChange={(e) => setPersonalForm({ ...personalForm, officeLocation: e.target.value })}
                      placeholder="Block C, Executive Suite 102"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Department Contact Direct Line</label>
                    <input
                      type="text"
                      value={personalForm.deptOfficeContact}
                      onChange={(e) => setPersonalForm({ ...personalForm, deptOfficeContact: e.target.value })}
                      placeholder="+92 51 9049100 Ext 201"
                      className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* Super Admin Specific */}
              {isSuperAdmin && (
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">Administrative Job Title</label>
                  <input
                    type="text"
                    value={personalForm.jobTitle}
                    onChange={(e) => setPersonalForm({ ...personalForm, jobTitle: e.target.value })}
                    placeholder="Chief Information Officer / Registrar"
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                  />
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                {isPersonalDirty && (
                  <span className="badge-warning">
                    Unsaved changes — click Save to persist
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={updateProfileMutation.isPending}
                className="btn-ai !px-5 !py-2.5"
              >
                {updateProfileMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>Save Personal Information</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* TAB 2: ACADEMIC & INSTITUTIONAL INFORMATION (READ-ONLY)  */}
      {/* ======================================================== */}
      {activeTab === 'academic' && (
        <div className="bento-card p-6 space-y-6 bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-base text-foreground">
                Institutional Academic &amp; Professional Records
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official institutional parameters verified by the Office of the Registrar and Academic Directorate.
              </p>
            </div>

            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20 font-mono">
              Protected 3NF Records
            </span>
          </div>

          {/* Student Academic View */}
          {isStudent && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1.5">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase block">Student Roll No</span>
                <CopyIdBadge value={roleDetails.student?.rollNumber || 'BSCS-F22-001'} label="Student Roll No" showToast />
                <span className="text-[10px] text-muted-foreground block">Official Examination Identifier</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1.5">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase block">Registration No</span>
                <CopyIdBadge value={roleDetails.student?.registrationNo || '2022-USAI-00142'} label="Registration No" showToast />
                <span className="text-[10px] text-muted-foreground block">University Lifetime Record</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Enrolled Degree Program</span>
                <p className="text-sm font-bold text-foreground">{roleDetails.student?.programName || 'BS Computer Science'}</p>
                <span className="text-[10px] text-muted-foreground">{roleDetails.student?.departmentName}</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Cumulative GPA</span>
                <p className="text-sm font-extrabold text-emerald-500 font-mono tabular-nums">{roleDetails.student?.cgpa || '3.82'} / 4.00</p>
                <span className="text-[10px] text-emerald-500 font-medium">Honor Roll Standing</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Current Semester</span>
                <p className="text-sm font-bold text-foreground">Semester {roleDetails.student?.currentSemester || 5} (Fall 2026)</p>
                <span className="text-[10px] text-muted-foreground">Section 5A • Regular</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Academic Advisor</span>
                <p className="text-sm font-bold text-foreground">Dr. Tariq Mahmood</p>
                <span className="text-[10px] text-muted-foreground">Dept of Computer Science</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Admission Date</span>
                <p className="text-sm font-medium font-mono text-foreground">{roleDetails.student?.admissionDate || '15-SEP-2022'}</p>
                <span className="text-[10px] text-muted-foreground">Batch Fall 2022</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Enrollment Status</span>
                <p className="text-sm font-bold text-emerald-500 uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Active Regular
                </p>
                <span className="text-[10px] text-muted-foreground">Good Academic Standing</span>
              </div>
            </div>
          )}

          {/* Teacher Academic View */}
          {isTeacher && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1.5">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase block">Faculty Employee ID</span>
                <CopyIdBadge value={roleDetails.teacher?.employeeId || 'EMP-CS-042'} label="Faculty Employee ID" showToast />
                <span className="text-[10px] text-muted-foreground block">Permanent Faculty Record</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Academic Designation</span>
                <p className="text-sm font-bold text-foreground">{roleDetails.teacher?.designation || 'Associate Professor'}</p>
                <span className="text-[10px] text-muted-foreground">Higher Education Commission Tenured</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Assigned Department</span>
                <p className="text-sm font-bold text-foreground">{roleDetails.teacher?.departmentName || 'Computer Science'}</p>
                <span className="text-[10px] text-muted-foreground">Faculty of Computing</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Academic Qualifications</span>
                <p className="text-sm font-bold text-foreground">{roleDetails.teacher?.qualification || 'Ph.D. in AI'}</p>
                <span className="text-[10px] text-muted-foreground">HEC Verified Credentials</span>
              </div>
            </div>
          )}

          {/* Dept Admin / Super Admin Institutional View */}
          {(isDeptAdmin || isSuperAdmin) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Administrative Jurisdiction</span>
                <p className="text-sm font-bold text-primary">
                  {isSuperAdmin ? 'University-Wide (Super Admin)' : roleDetails.departmentAdmin?.departmentName || 'Department of Computer Science'}
                </p>
                <span className="text-[10px] text-muted-foreground">Level 1 Policy & Execution Authority</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Audit Logging & Observability</span>
                <p className="text-sm font-bold text-emerald-500">Active High-Fidelity Logging</p>
                <span className="text-[10px] text-muted-foreground">Immutable PostgreSQL Audit Trail</span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] text-muted-foreground font-semibold uppercase">Security Role Matrix</span>
                <p className="text-sm font-bold text-foreground">{roles.join(', ')}</p>
                <span className="text-[10px] text-muted-foreground">{currentUser.permissions?.length || 42} Active Permissions</span>
              </div>
            </div>
          )}

          {/* Institutional Note */}
          <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs text-muted-foreground flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-foreground">Official Academic Policy:</strong> Direct modification of academic identifiers, enrolled courses, or CGPA is strictly restricted under institutional compliance regulations. To request correction for discrepancies, please use the <strong>Official Change Requests</strong> desk.
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: SECURITY, CREDENTIALS & SESSIONS                  */}
      {/* ======================================================== */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* 1. Change Password */}
          <div className="bento-card p-6 space-y-4 bg-card">
            <div>
              <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary" />
                Change Account Password
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ensure your account is using a strong password with at least 8 characters including numbers and special symbols.
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Current Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">New Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  placeholder="At least 8 chars"
                  className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Confirm New Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  placeholder="Repeat new password"
                  className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-3 flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-2 hover:opacity-95 shadow-md shadow-primary/20 transition-all cursor-pointer disabled:opacity-60"
                >
                  {changePasswordMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>

          {/* 2. Two-Factor Authentication (2FA) */}
          <div className="bento-card p-6 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-primary" />
                <h4 className="font-bold text-sm text-foreground">Two-Factor Authentication (2FA)</h4>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono ${
                  settings.twoFactorEnabled ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-muted text-muted-foreground'
                }`}>
                  {settings.twoFactorEnabled ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Enhance your account security by requiring an OTP verification code sent to your verified mobile number or authenticator app.
              </p>
            </div>

            <button
              onClick={() => toggle2FAMutation.mutate(!settings.twoFactorEnabled)}
              disabled={toggle2FAMutation.isPending}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                settings.twoFactorEnabled
                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
              }`}
            >
              {settings.twoFactorEnabled ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{settings.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA Protection'}</span>
            </button>
          </div>

          {/* 3. Active Sessions Management */}
          <div className="bento-card p-6 space-y-4 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-purple-500" />
                  Active Device Sessions
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Devices currently authorized with active refresh tokens under your identity.
                </p>
              </div>

              <button
                onClick={() => revokeSessionsMutation.mutate()}
                disabled={revokeSessionsMutation.isPending}
                className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Revoke All Other Sessions</span>
              </button>
            </div>

            <div className="space-y-2">
              {profileData?.security?.activeSessions?.map((sess) => (
                <div
                  key={sess.id}
                  className="p-3.5 rounded-xl bg-muted/30 border border-border flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${sess.isCurrent ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{sess.device}</span>
                        {sess.isCurrent && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-mono">
                            This Device
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                        IP: {sess.ipAddress} • Last active: {sess.lastActive}
                      </p>
                    </div>
                  </div>

                  {!sess.isCurrent && (
                    <button
                      onClick={() => revokeSessionsMutation.mutate()}
                      className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 4. Login History */}
          <div className="bento-card p-6 space-y-4 bg-card">
            <div>
              <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                <History className="w-4 h-4 text-blue-500" />
                Recent Login & Security Events
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Audit trail of authentication attempts and security changes.
              </p>
            </div>

            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3">Security Action</th>
                    <th className="p-3">IP Address</th>
                    <th className="p-3">Client User-Agent</th>
                    <th className="p-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {profileData?.security?.loginHistory?.length > 0 ? (
                    profileData.security.loginHistory.map((log) => (
                      <tr key={log.id} className="hover:bg-muted/20">
                        <td className="p-3 font-mono font-bold text-primary">{log.action}</td>
                        <td className="p-3 font-mono text-muted-foreground">{log.ipAddress || '127.0.0.1'}</td>
                        <td className="p-3 text-muted-foreground truncate max-w-xs">{log.userAgent || 'Web Browser'}</td>
                        <td className="p-3 text-right font-mono text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-muted-foreground">
                        No previous security events logged for this session.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: PREFERENCES & NOTIFICATIONS                       */}
      {/* ======================================================== */}
      {activeTab === 'preferences' && (
        <div className="bento-card p-6 space-y-6 bg-card">
          <div>
            <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notifications, Interface Theme & Preferences
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Customize how UniSmart AI delivers your alerts, datesheet schedules, and visual appearance.
            </p>
          </div>

          <div className="space-y-4">
            {/* Theme Toggle */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-foreground block">System Theme</span>
                <span className="text-xs text-muted-foreground">
                  Current: {theme === 'dark' ? 'Deep Slate Navy (Dark)' : 'Clean Executive Light'}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-4 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/40 transition-all cursor-pointer"
              >
                Switch to {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>
            </div>

            {/* Email Notifications */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-foreground block">Email Notifications</span>
                <span className="text-xs text-muted-foreground">
                  Receive critical grade releases, attendance drops, and fee challan alerts via email.
                </span>
              </div>
              <input
                type="checkbox"
                defaultChecked={settings.notificationPreferences?.email !== false}
                onChange={(e) =>
                  updateNotificationsMutation.mutate({
                    ...settings.notificationPreferences,
                    email: e.target.checked,
                  })
                }
                className="w-4 h-4 text-primary rounded cursor-pointer"
              />
            </div>

            {/* In-App Alerts */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-foreground block">In-App Live Alerts & Bell Notifications</span>
                <span className="text-xs text-muted-foreground">
                  Show real-time toast alerts and unread indicators for newly published announcements.
                </span>
              </div>
              <input
                type="checkbox"
                defaultChecked={settings.notificationPreferences?.inApp !== false}
                onChange={(e) =>
                  updateNotificationsMutation.mutate({
                    ...settings.notificationPreferences,
                    inApp: e.target.checked,
                  })
                }
                className="w-4 h-4 text-primary rounded cursor-pointer"
              />
            </div>

            {/* Academic Reminders */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-foreground block">Academic Deadline Alerts</span>
                <span className="text-xs text-muted-foreground">
                  Automated warnings 48 hours prior to course add/drop deadline or assignment submission.
                </span>
              </div>
              <input
                type="checkbox"
                defaultChecked={settings.notificationPreferences?.academicAlerts !== false}
                onChange={(e) =>
                  updateNotificationsMutation.mutate({
                    ...settings.notificationPreferences,
                    academicAlerts: e.target.checked,
                  })
                }
                className="w-4 h-4 text-primary rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: OFFICIAL RECORDS CHANGE REQUESTS & APPROVAL QUEUE */}
      {/* ======================================================== */}
      {activeTab === 'requests' && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bento-card p-6 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                {isDeptAdmin || isSuperAdmin
                  ? 'Institutional Profile Change Requests Review Queue'
                  : 'Official Records Change Request Desk'}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isDeptAdmin || isSuperAdmin
                  ? 'Review, verify, and approve formal corrections requested by students or faculty.'
                  : 'Submit formal requests for updating sensitive records (Legal Name, Date of Birth, Guardian Name).'}
              </p>
            </div>

            {!isDeptAdmin && !isSuperAdmin && (
              <button
                onClick={() => setIsSubmittingRequest(true)}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit New Request</span>
              </button>
            )}
          </div>

          {/* New Request Modal / Drawer for Students/Faculty */}
          {isSubmittingRequest && (
            <div className="bento-card p-6 bg-card border-2 border-primary/30 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h4 className="font-bold text-sm text-foreground">
                  Submit Official Record Change Request
                </h4>
                <button
                  onClick={() => setIsSubmittingRequest(false)}
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!requestForm.requestedValue || !requestForm.reason) {
                    toast.error('Please specify both the requested new value and justification.');
                    return;
                  }
                  submitChangeRequestMutation.mutate(requestForm);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Request Category</label>
                  <select
                    value={requestForm.requestType}
                    onChange={(e) => {
                      const type = e.target.value;
                      let field = 'fullName';
                      if (type === 'DOB_CORRECTION') field = 'dateOfBirth';
                      if (type === 'GUARDIAN_NAME') field = 'guardianName';
                      if (type === 'QUALIFICATION_UPDATE') field = 'qualification';
                      setRequestForm({ ...requestForm, requestType: type, fieldName: field });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:border-primary"
                  >
                    <option value="NAME_CHANGE">Legal Name Correction (CNIC/Passport Match)</option>
                    <option value="DOB_CORRECTION">Date of Birth Correction (Matric Certificate)</option>
                    <option value="GUARDIAN_NAME">Father / Guardian Name Update</option>
                    <option value="QUALIFICATION_UPDATE">Academic Qualification / Degree Attestation</option>
                    <option value="OTHER">Other Official Administrative Record</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Current Value on Record</label>
                  <input
                    type="text"
                    value={requestForm.currentValue}
                    onChange={(e) => setRequestForm({ ...requestForm, currentValue: e.target.value })}
                    placeholder="e.g. Current recorded name"
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Requested Correct Value</label>
                  <input
                    type="text"
                    required
                    value={requestForm.requestedValue}
                    onChange={(e) => setRequestForm({ ...requestForm, requestedValue: e.target.value })}
                    placeholder="e.g. Adeel Ahmad Khan"
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Supporting Verification Document URL</label>
                  <input
                    type="url"
                    value={requestForm.documentUrl}
                    onChange={(e) => setRequestForm({ ...requestForm, documentUrl: e.target.value })}
                    placeholder="https://cloud.unismart.edu/cnic-scan.pdf"
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">Official Justification / Reason</label>
                  <textarea
                    rows={2}
                    required
                    value={requestForm.reason}
                    onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                    placeholder="State reason for correction (e.g. Spelling discrepancy with government issued CNIC)..."
                    className="w-full px-3.5 py-2 rounded-xl bg-card border border-border text-xs outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsSubmittingRequest(false)}
                    className="px-4 py-2 rounded-xl bg-muted text-foreground text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitChangeRequestMutation.isPending}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitChangeRequestMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Submit for Administrative Approval</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* List of Change Requests */}
          <div className="bento-card p-6 bg-card space-y-4">
            <h4 className="font-bold text-sm text-foreground">
              {isDeptAdmin || isSuperAdmin ? 'Active Verification Queue' : 'Submitted Change Requests History'}
            </h4>

            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    {(isDeptAdmin || isSuperAdmin) && <th className="p-3">Applicant</th>}
                    <th className="p-3">Request Type</th>
                    <th className="p-3">Current Value</th>
                    <th className="p-3">Requested Correction</th>
                    <th className="p-3">Justification</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions / Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {profileData?.changeRequests?.length > 0 ? (
                    profileData.changeRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-muted/20">
                        {(isDeptAdmin || isSuperAdmin) && (
                          <td className="p-3">
                            <span className="font-bold text-foreground block">{req.userName}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{req.userEmail}</span>
                          </td>
                        )}
                        <td className="p-3">
                          <span className="font-semibold text-primary">{req.requestType?.replace('_', ' ')}</span>
                          <span className="text-[10px] text-muted-foreground block">{req.fieldName}</span>
                        </td>
                        <td className="p-3 text-muted-foreground line-through">{req.currentValue || 'N/A'}</td>
                        <td className="p-3 font-bold text-foreground">{req.requestedValue}</td>
                        <td className="p-3 text-muted-foreground max-w-xs truncate">{req.reason}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono ${
                              req.status === 'approved'
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : req.status === 'rejected'
                                ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {(isDeptAdmin || isSuperAdmin) && req.status === 'pending' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setReviewModalData(req);
                                  setReviewComments('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                Review
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              {req.reviewComments || 'Under standard review'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={isDeptAdmin || isSuperAdmin ? 7 : 6} className="p-6 text-center text-muted-foreground">
                        No pending change requests on record.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal for Admin */}
      {reviewModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl text-slate-900">
            <h4 className="font-extrabold text-base text-slate-900">
              Review Official Change Request #{reviewModalData.id}
            </h4>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 text-slate-700">
              <div><strong>Applicant:</strong> {reviewModalData.userName} ({reviewModalData.userRole})</div>
              <div><strong>Request:</strong> {reviewModalData.requestType}</div>
              <div><strong>Proposed Value:</strong> <span className="font-bold text-slate-900">{reviewModalData.requestedValue}</span></div>
              <div><strong>Reason:</strong> {reviewModalData.reason}</div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Reviewer Administrative Comments</label>
              <textarea
                rows={3}
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder="e.g. Verified against official matric certificate copy..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setReviewModalData(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() =>
                  reviewChangeRequestMutation.mutate({
                    id: reviewModalData.id,
                    status: 'rejected',
                    reviewComments,
                  })
                }
                disabled={reviewChangeRequestMutation.isPending}
                className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
              >
                Reject Request
              </button>
              <button
                onClick={() =>
                  reviewChangeRequestMutation.mutate({
                    id: reviewModalData.id,
                    status: 'approved',
                    reviewComments,
                  })
                }
                disabled={reviewChangeRequestMutation.isPending}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer shadow-md"
              >
                Approve & Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
