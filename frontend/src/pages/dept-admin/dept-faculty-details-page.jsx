import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { confirmAction } from '../../components/common/confirm-dialog';
import {
  ArrowLeft,
  Mail,
  Phone,
  GraduationCap,
  Award,
  Layers,
  Clock,
  Users,
  Shield,
  Key,
  Edit3,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Printer,
  Copy,
  Check,
  Plus,
  Trash2,
  UserCheck,
  BookOpen,
  MapPin,
  ExternalLink,
  X,
  Lock,
  Sparkles,
} from 'lucide-react';

const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Lecturer',
  'Lecturer',
  'Visiting Faculty',
  'Lab Instructor',
  'Research Associate',
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active Service', color: 'emerald' },
  { value: 'on_leave', label: 'On Sabbatical / Leave', color: 'amber' },
  { value: 'resigned', label: 'Resigned', color: 'slate' },
  { value: 'retired', label: 'Retired Faculty', color: 'purple' },
];

export default function DeptFacultyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;

  // Active Tab
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'sections' | 'allocate' | 'security'

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [copiedPassword, setCopiedPassword] = useState(false);

  // Edit Form State
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    designation: '',
    qualification: '',
    specialization: '',
    joiningDate: '',
    status: 'active',
  });

  // Password Reset Form State
  const [passwordMode, setPasswordMode] = useState('auto'); // 'auto' | 'custom'
  const [customPassword, setCustomPassword] = useState('');

  // 1. Fetch Teacher Details
  const {
    data: teacher,
    isLoading: isTeacherLoading,
    refetch: refetchTeacher,
    isFetching: isTeacherFetching,
  } = useQuery({
    queryKey: ['teacher-details', id],
    queryFn: async () => {
      const res = await api.get(`/teachers/${id}`);
      return res?.data?.data || res?.data;
    },
    staleTime: 30000,
  });

  // 2. Fetch Teacher's Assigned Sections
  const {
    data: assignedSections = [],
    isLoading: isSectionsLoading,
    refetch: refetchSections,
  } = useQuery({
    queryKey: ['teacher-assigned-sections', id],
    queryFn: async () => {
      const res = await api.get(`/teachers/${id}/sections`);
      return res?.data?.data || res?.data || [];
    },
    staleTime: 30000,
  });

  // 3. Fetch Unassigned Sections (for allocation tab)
  const { data: unassignedSections = [], isLoading: isUnassignedLoading } = useQuery({
    queryKey: ['unassigned-sections', departmentId],
    queryFn: async () => {
      const res = await api.get('/teachers/unassigned-sections');
      return res?.data?.data || res?.data || [];
    },
    enabled: activeTab === 'allocate',
    staleTime: 30000,
  });

  // Mutations
  // A. Update Profile Mutation
  const updateMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.put(`/teachers/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Faculty profile updated successfully!');
      setIsEditModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['teacher-details', id] });
      queryClient.invalidateQueries({ queryKey: ['dept-faculty'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update profile.');
    },
  });

  // B. Reset Password Mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post(`/teachers/${id}/reset-password`, payload);
      return res.data;
    },
    onSuccess: (data) => {
      const pass = data?.data?.temporaryPassword || data?.temporaryPassword;
      setGeneratedPassword(pass);
      toast.success(data?.message || 'Password reset successfully!');
      queryClient.invalidateQueries({ queryKey: ['teacher-details', id] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset password.');
    },
  });

  // C. Allocate Section Mutation
  const allocateMutation = useMutation({
    mutationFn: async (sectionId) => {
      const res = await api.post(`/teachers/${id}/allocate-section`, { sectionId });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Course section allocated to faculty member successfully!');
      queryClient.invalidateQueries({ queryKey: ['teacher-assigned-sections', id] });
      queryClient.invalidateQueries({ queryKey: ['teacher-details', id] });
      queryClient.invalidateQueries({ queryKey: ['unassigned-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to allocate section.');
    },
  });

  // D. Deallocate Section Mutation
  const deallocateMutation = useMutation({
    mutationFn: async (sectionId) => {
      const res = await api.delete(`/teachers/${id}/sections/${sectionId}`);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Section deallocated from instructor successfully.');
      queryClient.invalidateQueries({ queryKey: ['teacher-assigned-sections', id] });
      queryClient.invalidateQueries({ queryKey: ['teacher-details', id] });
      queryClient.invalidateQueries({ queryKey: ['unassigned-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to deallocate section.');
    },
  });

  // Handle Edit Open
  const handleOpenEditModal = () => {
    if (!teacher) return;
    setEditForm({
      firstName: teacher.firstName || '',
      lastName: teacher.lastName || '',
      phoneNumber: teacher.phoneNumber || '',
      designation: teacher.designation || 'Lecturer',
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || '',
      joiningDate: teacher.joiningDate ? teacher.joiningDate.split('T')[0] : '',
      status: teacher.status || 'active',
    });
    setIsEditModalOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(editForm);
  };

  // Handle Password Submit
  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwordMode === 'custom') {
      if (!customPassword || customPassword.length < 8) {
        toast.error('Password must be at least 8 characters long.');
        return;
      }
      resetPasswordMutation.mutate({ newPassword: customPassword, autoGenerate: false });
    } else {
      resetPasswordMutation.mutate({ autoGenerate: true });
    }
  };

  // Handle Copy Password
  const handleCopyPassword = () => {
    if (!generatedPassword) return;
    navigator.clipboard.writeText(generatedPassword);
    setCopiedPassword(true);
    toast.success('Temporary password copied to clipboard!');
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  if (isTeacherLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
        <span className="text-sm font-bold text-foreground">Loading faculty profile dossier...</span>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="bento-card py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-black text-foreground">Faculty Record Not Found</h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          The requested faculty profile either does not exist or you do not have administrative permissions to view it.
        </p>
        <button
          onClick={() => navigate('/dept-admin/faculty')}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground inline-flex items-center gap-2 cursor-pointer shadow-md shadow-primary/20"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Faculty Directory</span>
        </button>
      </div>
    );
  }

  // Workload calculations
  const currentHours = Number(teacher.currentWorkloadHours) || 0;
  const maxHours = Number(teacher.maxWorkloadHours) || 15;
  const workloadPercent = Math.min(100, Math.round((currentHours / maxHours) * 100));
  const isOverloaded = currentHours > maxHours;

  // Student enrollments total
  const totalStudentsEnrolled = assignedSections.reduce(
    (acc, s) => acc + (Number(s.enrolledCount) || Number(s.studentsCount) || 0),
    0
  );
  const totalSeatCapacity = assignedSections.reduce(
    (acc, s) => acc + (Number(s.maxCapacity) || Number(s.capacity) || 50),
    0
  );

  return (
    <div className="space-y-6">
      {/* 1. Navigation Breadcrumb & Back Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
          <Link
            to="/dept-admin/faculty"
            className="hover:text-foreground flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Faculty Directory</span>
          </Link>
          <span>/</span>
          <span className="text-foreground font-extrabold">{teacher.fullName}</span>
          <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-mono font-black">
            {teacher.employeeId}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetchTeacher()}
            disabled={isTeacherFetching}
            className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            title="Sync Profile Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${isTeacherFetching ? 'animate-spin' : ''}`} />
            <span>{isTeacherFetching ? 'Syncing...' : 'Sync'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Print Executive Dossier"
          >
            <Printer className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Print Dossier</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Hero Banner */}
      <div className="bento-card p-6 sm:p-7 relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Faculty Avatar */}
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-primary to-blue-600 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-primary/25 shrink-0 border-2 border-white/20">
                {teacher.firstName?.[0] || 'T'}
                {teacher.lastName?.[0] || ''}
              </div>
              <span
                className={`absolute bottom-0 right-0 w-5 h-5 rounded-full border-2 border-card ${
                  teacher.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={`Status: ${teacher.status}`}
              />
            </div>

            {/* Faculty Identity */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  {teacher.designation?.startsWith('Prof') ? '' : 'Prof. '}
                  {teacher.fullName}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    teacher.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  }`}
                >
                  {teacher.status || 'Active'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold flex-wrap">
                <span className="text-foreground font-bold">{teacher.designation}</span>
                <span>•</span>
                <span>{teacher.departmentName || 'Department of Computer Science'}</span>
                <span>•</span>
                <span className="font-mono text-primary font-bold">{teacher.employeeId}</span>
              </div>

              {/* Direct Contact Chips */}
              <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground flex-wrap">
                <a
                  href={`mailto:${teacher.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-primary transition-colors font-medium"
                >
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  <span>{teacher.email}</span>
                </a>
                {teacher.phoneNumber && (
                  <>
                    <span className="text-border">•</span>
                    <a
                      href={`tel:${teacher.phoneNumber}`}
                      className="inline-flex items-center gap-1.5 hover:text-primary transition-colors font-mono font-medium"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{teacher.phoneNumber}</span>
                    </a>
                  </>
                )}
                {teacher.qualification && (
                  <>
                    <span className="text-border">•</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <GraduationCap className="w-3.5 h-3.5 text-purple-500" />
                      <span>{teacher.qualification}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Button Deck */}
          <div className="flex items-center gap-2.5 self-start lg:self-center flex-wrap">
            <button
              onClick={handleOpenEditModal}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>

            <button
              onClick={() => {
                setGeneratedPassword('');
                setPasswordMode('auto');
                setCustomPassword('');
                setIsPasswordModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-card border border-border hover:border-primary/40 text-foreground flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Key className="w-4 h-4 text-amber-500" />
              <span>Reset Password</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Quick Workload & Teaching Analytics Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Credit Hours Load */}
        <div className="bento-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Teaching Workload
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{currentHours}</span>
            <span className="text-xs font-bold text-muted-foreground">/ {maxHours} Cr Hrs</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isOverloaded
                  ? 'bg-rose-500'
                  : workloadPercent >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(5, workloadPercent)}%` }}
            />
          </div>
          <span
            className={`text-[10px] font-bold block ${
              isOverloaded
                ? 'text-rose-600'
                : workloadPercent >= 80
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            {isOverloaded
              ? 'Statutory Load Limit Exceeded'
              : workloadPercent >= 80
              ? 'Near Maximum Institutional Load'
              : 'Optimal Teaching Capacity'}
          </span>
        </div>

        {/* Metric 2: Assigned Sections */}
        <div className="bento-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Active Sections
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{assignedSections.length}</span>
            <span className="text-xs font-bold text-muted-foreground">Sections Assigned</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-purple-500" style={{ width: '70%' }} />
          </div>
          <span className="text-[10px] text-purple-600 font-bold block">
            Across Departmental Courses
          </span>
        </div>

        {/* Metric 3: Total Students Taught */}
        <div className="bento-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Student Reach
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{totalStudentsEnrolled}</span>
            <span className="text-xs font-bold text-muted-foreground">Students</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.round((totalStudentsEnrolled / Math.max(1, totalSeatCapacity)) * 100)
                )}%`,
              }}
            />
          </div>
          <span className="text-[10px] text-emerald-600 font-bold block">
            {totalSeatCapacity} Total Seat Capacity
          </span>
        </div>

        {/* Metric 4: Academic Standing & Seniority */}
        <div className="bento-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Institutional Tenure
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-black text-foreground truncate">
              {teacher.joiningDate ? teacher.joiningDate.split('T')[0] : '2024-01-15'}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-amber-500" style={{ width: '100%' }} />
          </div>
          <span className="text-[10px] text-amber-600 font-bold block truncate">
            {teacher.specialization || 'Computer Science Faculty'}
          </span>
        </div>
      </div>

      {/* 4. Tab Navigation Strip */}
      <div className="bento-card p-2 flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
        {[
          { id: 'overview', label: 'Credentials & Dossier', icon: Award },
          { id: 'sections', label: `Allocated Sections (${assignedSections.length})`, icon: Layers },
          { id: 'allocate', label: 'Course Allocation Engine', icon: Plus },
          { id: 'security', label: 'Security & Governance', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-2 ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5. Tab Content Areas */}
      {/* ========================================================================= */}
      {/* TAB 1: CREDENTIALS & DOSSIER                                              */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Personal & Employment Dossier */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-primary" />
                <span>Personal & Employment Profile</span>
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground">ID: {teacher.id}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Legal Full Name
                </span>
                <span className="font-extrabold text-foreground text-sm mt-0.5 block">
                  {teacher.fullName}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Employee ID
                </span>
                <span className="font-mono font-bold text-primary text-sm mt-0.5 block">
                  {teacher.employeeId}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Academic Rank
                </span>
                <span className="font-bold text-foreground mt-0.5 block">{teacher.designation}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Department
                </span>
                <span className="font-bold text-foreground mt-0.5 block">{teacher.departmentName}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Official Email
                </span>
                <span className="font-medium text-foreground mt-0.5 block truncate">
                  {teacher.email}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Phone Number
                </span>
                <span className="font-mono font-bold text-foreground mt-0.5 block">
                  {teacher.phoneNumber || 'Not Registered'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Date of Joining
                </span>
                <span className="font-medium text-foreground mt-0.5 block">
                  {teacher.joiningDate ? teacher.joiningDate.split('T')[0] : '2024-01-15'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Employment Status
                </span>
                <span className="font-bold text-emerald-600 mt-0.5 block capitalize">
                  {teacher.status || 'Active'}
                </span>
              </div>
            </div>
          </div>

          {/* Academic Qualifications & Specializations */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-purple-500" />
                <span>Academic Qualifications & Research</span>
              </h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Terminal Degree / Highest Qualification
                </span>
                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-300 font-bold mt-1.5 flex items-center gap-2">
                  <Award className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>{teacher.qualification || 'Ph.D. in Computer Science'}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Specialization & Teaching Competencies
                </span>
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-foreground font-medium mt-1.5 leading-relaxed">
                  {teacher.specialization ||
                    'Advanced Algorithms, Machine Learning Systems, Distributed Computing, Software Engineering.'}
                </div>
              </div>

              <div className="pt-2 border-t border-border flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Institutional Faculty Wing
                  </span>
                  <span className="font-bold text-foreground mt-0.5 block">
                    {teacher.facultyName || 'Faculty of Computing & Information Technology'}
                  </span>
                </div>
                <button
                  onClick={handleOpenEditModal}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-muted hover:bg-muted/80 text-foreground transition-colors cursor-pointer"
                >
                  Edit Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ALLOCATED COURSE SECTIONS                                          */}
      {/* ========================================================================= */}
      {activeTab === 'sections' && (
        <div className="bento-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-foreground">
                Assigned Teaching Sections
              </h3>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                All classroom sections currently allocated to {teacher.fullName} for active academic sessions.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('allocate')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Allocate More Sections</span>
            </button>
          </div>

          {isSectionsLoading ? (
            <div className="py-16 text-center">
              <RefreshCw className="w-6 h-6 animate-spin text-primary mx-auto" />
            </div>
          ) : assignedSections.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <Layers className="w-10 h-10 text-muted-foreground mx-auto" />
              <div className="font-bold text-sm text-foreground">No Sections Currently Assigned</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                This faculty member has 0 credit hours allocated for the active session. Use the Allocation Engine to assign classroom sections.
              </p>
              <button
                onClick={() => setActiveTab('allocate')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Open Allocation Engine</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-muted-foreground font-bold">
                    <th className="py-3 px-3">Semester</th>
                    <th className="py-3 px-3">Section</th>
                    <th className="py-3 px-3">Course Code & Title</th>
                    <th className="py-3 px-3 text-center">Cr Hrs</th>
                    <th className="py-3 px-3">Academic Session</th>
                    <th className="py-3 px-3 text-center">Enrollment / Capacity</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignedSections.map((sec) => {
                    const enrolled = Number(sec.enrolledCount) || Number(sec.studentsCount) || 0;
                    const capacity = Number(sec.maxCapacity) || Number(sec.capacity) || 50;
                    const percent = Math.min(100, Math.round((enrolled / capacity) * 100));

                    return (
                      <tr key={sec.id || sec.sectionId} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-3 font-bold text-foreground">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-black text-xs border border-primary/20 whitespace-nowrap">
                            Sem&nbsp;{sec.semester || 1}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-foreground text-xs">
                            {sec.sectionName}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono text-primary font-bold text-xs">
                            {sec.courseCode}
                          </div>
                          <div className="font-bold text-foreground text-xs max-w-[220px] truncate mt-0.5">
                            {sec.courseTitle}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-extrabold text-foreground">
                          {sec.creditHours || 3}
                        </td>
                        <td className="py-3 px-3 text-muted-foreground font-medium text-xs">
                          {sec.sessionName || 'Spring 2026'}
                        </td>
                        <td className="py-3 px-3">
                          <div className="w-28 mx-auto space-y-1">
                            <div className="flex justify-between text-[10px] text-muted-foreground font-mono font-medium">
                              <span>{enrolled} enrolled</span>
                              <span>{capacity} max</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  percent >= 90
                                    ? 'bg-rose-500'
                                    : percent >= 70
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.max(5, percent)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold capitalize bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            {sec.sectionStatus || sec.status || 'open'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={async () => {
                              if (
                                await confirmAction({
                                  title: 'Deallocate Teaching Section',
                                  description: `Are you sure you want to deallocate section ${sec.sectionName} (${sec.courseCode}) from Prof. ${teacher.fullName}?`,
                                  confirmText: 'Deallocate Section',
                                  variant: 'danger',
                                })
                              ) {
                                deallocateMutation.mutate(sec.id || sec.sectionId);
                              }
                            }}
                            disabled={deallocateMutation.isPending}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Deallocate Section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Deallocate</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: COURSE ALLOCATION ENGINE                                           */}
      {/* ========================================================================= */}
      {activeTab === 'allocate' && (
        <div className="bento-card p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                <Plus className="w-4 h-4 text-primary" />
                <span>Unassigned Course Sections in Department</span>
              </h3>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Allocate open sections directly to {teacher.fullName}. Teaching capacity:{' '}
                <strong className={isOverloaded ? 'text-rose-600' : 'text-foreground'}>
                  {currentHours} / {maxHours} Cr Hrs
                </strong>
                .
              </p>
            </div>
          </div>

          {isUnassignedLoading ? (
            <div className="py-16 text-center">
              <RefreshCw className="w-6 h-6 animate-spin text-primary mx-auto" />
            </div>
          ) : unassignedSections.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <div className="font-bold text-sm text-foreground">All Sections Assigned</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                There are currently no unassigned course sections in this department for active sessions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {unassignedSections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl border border-border bg-card/60 hover:border-primary/40 transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-black text-xs border border-primary/20">
                      Sem {sec.semester || 1}
                    </span>
                    <span className="font-mono font-bold text-foreground text-xs">
                      Sec {sec.sectionName}
                    </span>
                  </div>

                  <div>
                    <div className="font-mono text-primary font-bold text-xs">{sec.courseCode}</div>
                    <div className="font-extrabold text-foreground text-xs truncate mt-0.5">
                      {sec.courseTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {sec.creditHours || 3} Credit Hours • {sec.sessionName || 'Active Term'}
                    </div>
                  </div>

                  <button
                    onClick={() => allocateMutation.mutate(sec.id)}
                    disabled={allocateMutation.isPending}
                    className="w-full py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-95 shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Allocate to {teacher.firstName}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: SECURITY & GOVERNANCE                                              */}
      {/* ========================================================================= */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Password Reset Engine */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Key className="w-4 h-4 text-amber-500" />
              <h3 className="font-extrabold text-sm text-foreground">
                Institutional Credential Governance
              </h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              As Department Administrator, you have authorization to generate a secure temporary password or set a custom initial password for this faculty member.
            </p>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 space-y-1">
              <span className="font-bold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> Security Protocol
              </span>
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Resetting will immediately update the teacher’s password in institutional records. All current sessions will be terminated.
              </p>
            </div>

            <button
              onClick={() => {
                setGeneratedPassword('');
                setPasswordMode('auto');
                setCustomPassword('');
                setIsPasswordModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Key className="w-4 h-4" />
              <span>Initiate Password Reset</span>
            </button>
          </div>

          {/* Account Status Governance */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Shield className="w-4 h-4 text-primary" />
              <h3 className="font-extrabold text-sm text-foreground">
                Account Status & Service Standing
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Current Status
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mt-1 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 capitalize">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{teacher.status || 'Active'}</span>
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Quick Status Transition
                </span>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => updateMutation.mutate({ status: opt.value })}
                      disabled={teacher.status === opt.value || updateMutation.isPending}
                      className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left ${
                        teacher.status === opt.value
                          ? 'bg-primary/10 border-primary text-primary font-black'
                          : 'bg-card border-border text-foreground hover:border-primary/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* MODAL 1: EDIT FACULTY PROFILE MODAL (SOLID WHITE BG & BLACK TEXT)         */}
      {/* ========================================================================= */}
      {isEditModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-primary" />
                  <span>Edit Faculty Profile</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Update personal, academic rank, or service status for {teacher.fullName}.
                </p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">First Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Phone & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+92 300 1234567"
                    value={editForm.phoneNumber}
                    onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-mono font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Academic Rank</label>
                  <select
                    value={editForm.designation}
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {DESIGNATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Qualification & Joining Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Highest Degree</label>
                  <input
                    type="text"
                    placeholder="e.g. Ph.D. in Computer Science"
                    value={editForm.qualification}
                    onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Joining Date</label>
                  <input
                    type="date"
                    value={editForm.joiningDate}
                    onChange={(e) => setEditForm({ ...editForm, joiningDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Specialization */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Area of Specialization</label>
                <input
                  type="text"
                  placeholder="e.g. Machine Learning, Distributed Systems"
                  value={editForm.specialization}
                  onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Employment Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-primary text-white shadow-md shadow-primary/20 hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Saving Updates...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: PASSWORD RESET MODAL (SOLID WHITE BG & BLACK TEXT)               */}
      {/* ========================================================================= */}
      {isPasswordModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsPasswordModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-500" />
                  <span>Reset Faculty Password</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Target Account: <span className="font-bold text-slate-900">{teacher.email}</span>
                </p>
              </div>
              <button
                onClick={() => setIsPasswordModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Generated Password Result Banner */}
            {generatedPassword ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>New Password Created Successfully!</span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between font-mono font-bold text-sm text-slate-900 shadow-xs">
                  <span>{generatedPassword}</span>
                  <button
                    onClick={handleCopyPassword}
                    className="p-1.5 rounded-md hover:bg-slate-100 text-primary cursor-pointer transition-colors"
                    title="Copy Password"
                  >
                    {copiedPassword ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  Please securely share this temporary password with Prof. {teacher.fullName}. They can change it upon next login.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-primary text-white cursor-pointer shadow-xs hover:opacity-95"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">Password Generation Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPasswordMode('auto')}
                      className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                        passwordMode === 'auto'
                          ? 'bg-primary/10 border-primary text-primary font-black'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      Auto-Generate Secure
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasswordMode('custom')}
                      className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                        passwordMode === 'custom'
                          ? 'bg-primary/10 border-primary text-primary font-black'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      Set Custom Password
                    </button>
                  </div>
                </div>

                {passwordMode === 'custom' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">New Password (Min 8 characters)</label>
                    <input
                      type="text"
                      placeholder="Enter new secure password..."
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-mono font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetPasswordMutation.isPending}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {resetPasswordMutation.isPending ? 'Resetting Password...' : 'Execute Password Reset'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
