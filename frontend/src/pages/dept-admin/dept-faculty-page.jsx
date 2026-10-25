import { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  Phone,
  GraduationCap,
  Layers,
  Award,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  LayoutGrid,
  Table as TableIcon,
  Download,
  Filter,
  ExternalLink,
  Edit3,
  X,
  Sparkles,
  UserPlus,
} from 'lucide-react';

const DESIGNATION_PILLS = [
  { label: 'All Faculty', value: '' },
  { label: 'Professors', value: 'Professor' },
  { label: 'Associate Prof', value: 'Associate Professor' },
  { label: 'Assistant Prof', value: 'Assistant Professor' },
  { label: 'Lecturers', value: 'Lecturer' },
  { label: 'Lab Instructors', value: 'Lab Instructor' },
];

export default function DeptFacultyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  // Navigation & Filter States
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [designationFilter, setDesignationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [workloadFilter, setWorkloadFilter] = useState(''); // '' | 'optimal' | 'near_max' | 'overloaded'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Modal States
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);

  // Onboard Form State
  const [onboardForm, setOnboardForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: 'Password123!',
    employeeId: '',
    designation: 'Lecturer',
    qualification: 'MS in Computer Science',
    specialization: '',
  });

  // Quick Edit Form State
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    designation: 'Lecturer',
    qualification: '',
    specialization: '',
    status: 'active',
  });

  // 1. Fetch Department Faculty
  const {
    data: teachersData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-faculty', departmentId, page, search, designationFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        page: String(page),
        limit: '30',
      });
      if (search) params.append('search', search);
      if (designationFilter) params.append('designation', designationFilter);
      if (statusFilter) params.append('status', statusFilter);
      const res = await api.get(`/teachers?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const rawFacultyList = Array.isArray(teachersData)
    ? teachersData
    : teachersData?.items || teachersData?.data || [];
  const totalFaculty = teachersData?.total ?? rawFacultyList.length;
  const totalPages = Math.max(1, Math.ceil(totalFaculty / 30));

  // Client-side workload filtering if requested
  const facultyList = useMemo(() => {
    if (!workloadFilter) return rawFacultyList;
    return rawFacultyList.filter((f) => {
      const current = Number(f.currentWorkloadHours) || 0;
      const max = Number(f.maxWorkloadHours) || 15;
      const ratio = current / max;
      if (workloadFilter === 'overloaded') return ratio > 1;
      if (workloadFilter === 'near_max') return ratio >= 0.8 && ratio <= 1;
      if (workloadFilter === 'optimal') return ratio < 0.8;
      return true;
    });
  }, [rawFacultyList, workloadFilter]);

  // Aggregate Metrics for Department Cockpit
  const metrics = useMemo(() => {
    const list = rawFacultyList;
    const total = list.length;
    const active = list.filter((f) => f.status === 'active').length;
    const onLeave = list.filter((f) => f.status === 'on_leave').length;
    const totalAssignedHours = list.reduce(
      (acc, f) => acc + (Number(f.currentWorkloadHours) || 0),
      0
    );
    const totalCapacityHours = list.reduce(
      (acc, f) => acc + (Number(f.maxWorkloadHours) || 15),
      0
    );
    const totalSectionsAssigned = list.reduce(
      (acc, f) => acc + (Number(f.assignedSectionsCount) || Number(f.activeSectionsCount) || 0),
      0
    );
    const seniorFaculty = list.filter(
      (f) =>
        f.designation?.toLowerCase().includes('professor') ||
        f.designation?.toLowerCase().includes('associate')
    ).length;

    return {
      total,
      active,
      onLeave,
      totalAssignedHours,
      totalCapacityHours,
      workloadPercent:
        totalCapacityHours > 0
          ? Math.min(100, Math.round((totalAssignedHours / totalCapacityHours) * 100))
          : 0,
      totalSectionsAssigned,
      seniorFaculty,
      juniorFaculty: Math.max(0, total - seniorFaculty),
    };
  }, [rawFacultyList]);

  // Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  // Quick Edit Mutation
  const editMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await api.put(`/teachers/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Faculty profile updated successfully!');
      setEditingTeacher(null);
      queryClient.invalidateQueries({ queryKey: ['dept-faculty'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update profile.');
    },
  });

  // Onboard Mutation
  const onboardMutation = useMutation({
    mutationFn: async (data) => {
      // 1. Create user
      const userRes = await api.post('/users', {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber,
        roles: ['teacher'],
      });
      const newUserId = userRes?.data?.data?.id || userRes?.data?.id;

      // 2. Create teacher profile
      const teacherRes = await api.post('/teachers', {
        userId: newUserId,
        employeeId: data.employeeId,
        departmentId: Number(departmentId),
        designation: data.designation,
        qualification: data.qualification,
        specialization: data.specialization,
        status: 'active',
      });
      return teacherRes.data;
    },
    onSuccess: () => {
      toast.success('New faculty member onboarded into department successfully!');
      setIsOnboardModalOpen(false);
      setOnboardForm({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: 'Password123!',
        employeeId: '',
        designation: 'Lecturer',
        qualification: 'MS in Computer Science',
        specialization: '',
      });
      queryClient.invalidateQueries({ queryKey: ['dept-faculty'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to onboard faculty member.');
    },
  });

  // Export Directory to CSV
  const handleExportCSV = () => {
    if (!facultyList.length) {
      toast.error('No faculty records to export.');
      return;
    }

    const headers = [
      'Employee ID',
      'Full Name',
      'Email',
      'Phone Number',
      'Designation',
      'Department',
      'Qualification',
      'Specialization',
      'Current Workload (Cr Hrs)',
      'Max Workload (Cr Hrs)',
      'Assigned Sections',
      'Status',
    ];

    const rows = facultyList.map((f) => [
      `"${f.employeeId || ''}"`,
      `"${f.fullName || `${f.firstName} ${f.lastName}`}"`,
      `"${f.email || ''}"`,
      `"${f.phoneNumber || ''}"`,
      `"${f.designation || ''}"`,
      `"${f.departmentName || deptName}"`,
      `"${f.qualification || ''}"`,
      `"${f.specialization || ''}"`,
      f.currentWorkloadHours || 0,
      f.maxWorkloadHours || 15,
      f.assignedSectionsCount || 0,
      f.status || 'active',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `faculty_directory_${deptName.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${facultyList.length} faculty records to CSV!`);
  };

  return (
    <div className="space-y-6">
      {/* 1. Executive Cockpit Header Banner */}
      <div className="bento-card p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-primary/10 text-primary border border-primary/20">
                Academic Faculty Operations
              </span>
              <span className="text-xs text-muted-foreground font-mono font-bold">
                Department of {deptName}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Faculty Directory & Workload Command
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl leading-relaxed">
              Institutional instructional roster, classroom section allocations, teaching load distribution, and credential security governance.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start lg:self-center flex-wrap">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              title="Sync Telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-primary ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Syncing...' : 'Sync Telemetry'}</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Export to CSV"
            >
              <Download className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => {
                const randomId = `EMP-${deptName.substring(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
                setOnboardForm((prev) => ({ ...prev, employeeId: randomId }));
                setIsOnboardModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Onboard Faculty</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Executive Quick Metrics Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Faculty */}
        {/* Metric 1: Total Faculty */}
        <div className="bento-card p-4 space-y-2 shadow-sm shadow-slate-900/5 dark:shadow-black/30 border border-border/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Faculty
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{metrics.total}</span>
            <span className="text-xs font-bold text-muted-foreground">Faculty Members</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-blue-500" style={{ width: '100%' }} />
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
            <span className="text-emerald-600">{metrics.active} Active</span>
            <span className="text-amber-600">{metrics.onLeave} On Leave</span>
          </div>
        </div>

        {/* Metric 2: Department Workload Hours */}
        <div className="bento-card p-4 space-y-2 shadow-sm shadow-slate-900/5 dark:shadow-black/30 border border-border/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Teaching Workload
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{metrics.totalAssignedHours}</span>
            <span className="text-xs font-bold text-muted-foreground">/ {metrics.totalCapacityHours} Cr Hrs</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                metrics.workloadPercent >= 90
                  ? 'bg-amber-500'
                  : 'bg-purple-500'
              }`}
              style={{ width: `${Math.max(5, metrics.workloadPercent)}%` }}
            />
          </div>
          <span className="text-[10px] text-purple-600 font-bold block">
            {metrics.workloadPercent}% Statutory Department Load
          </span>
        </div>

        {/* Metric 3: Section Coverage */}
        <div className="bento-card p-4 space-y-2 shadow-sm shadow-slate-900/5 dark:shadow-black/30 border border-border/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Assigned Sections
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{metrics.totalSectionsAssigned}</span>
            <span className="text-xs font-bold text-muted-foreground">Class Sections</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: '85%' }} />
          </div>
          <span className="text-[10px] text-emerald-600 font-bold block">
            Instructors Active in Term
          </span>
        </div>

        {/* Metric 4: Academic Hierarchy */}
        <div className="bento-card p-4 space-y-2 shadow-sm shadow-slate-900/5 dark:shadow-black/30 border border-border/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Instructional Hierarchy
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-foreground">{metrics.seniorFaculty}</span>
            <span className="text-xs font-bold text-muted-foreground">Senior Rank (Prof/Assoc)</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-amber-500" style={{ width: '60%' }} />
          </div>
          <span className="text-[10px] text-amber-600 font-bold block">
            {metrics.juniorFaculty} Lecturers & Instructors
          </span>
        </div>
      </div>

      {/* 3. Filter, Search & View Switcher Bar */}
      <div className="bento-card p-4 sm:p-5 space-y-4 shadow-sm shadow-slate-900/5 dark:shadow-black/30 border border-border/80">
        {/* Designation Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin">
          {DESIGNATION_PILLS.map((pill) => {
            const isSelected = designationFilter === pill.value;
            return (
              <button
                key={pill.value}
                onClick={() => {
                  setDesignationFilter(pill.value);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                    : 'bg-card border border-border text-foreground hover:border-primary/40 hover:bg-muted/40'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Search, Status & View Mode */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-border">
          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search faculty by name, employee ID, or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-95 transition-colors cursor-pointer shadow-xs"
            >
              Search
            </button>
          </form>

          {/* Filters & View Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-bold rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="on_leave">On Sabbatical / Leave</option>
              <option value="resigned">Resigned</option>
              <option value="retired">Retired</option>
            </select>

            {/* Workload Filter */}
            <select
              value={workloadFilter}
              onChange={(e) => setWorkloadFilter(e.target.value)}
              className="px-3 py-2 text-xs font-bold rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Workloads</option>
              <option value="optimal">Optimal Load (&lt;80%)</option>
              <option value="near_max">Near Max (80-100%)</option>
              <option value="overloaded">Overloaded (&gt;100%)</option>
            </select>

            {/* Clear Filters */}
            {(search || designationFilter || statusFilter || workloadFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchInput('');
                  setDesignationFilter('');
                  setStatusFilter('');
                  setWorkloadFilter('');
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}

            {/* View Mode Toggle */}
            <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Grid / Roster Cards View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Catalog Table View"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Faculty Cards or Table */}
      {isLoading ? (
        <div className="bento-card py-20 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-primary" />
          <span className="text-xs font-bold text-foreground">Loading faculty directory...</span>
        </div>
      ) : facultyList.length === 0 ? (
        <div className="bento-card py-16 text-center space-y-3">
          <Users className="w-10 h-10 text-muted-foreground mx-auto" />
          <div className="text-sm font-bold text-foreground">No Faculty Records Found</div>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search || designationFilter || statusFilter || workloadFilter
              ? 'Try adjusting your search query or criteria filters.'
              : 'No faculty instructors currently registered in this department.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* ========================================================================= */
        /* MODE A: GRID / ROSTER CARDS VIEW                                          */
        /* ========================================================================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {facultyList.map((faculty) => {
            const currentHours = Number(faculty.currentWorkloadHours) || 0;
            const maxHours = Number(faculty.maxWorkloadHours) || 15;
            const percent = Math.min(100, Math.round((currentHours / maxHours) * 100));
            const isOverloaded = currentHours > maxHours;

            return (
              <div
                key={faculty.id}
                className="bento-card p-5 shadow-md hover:shadow-xl shadow-slate-900/5 dark:shadow-black/40 border border-border/80 hover:border-primary/50 transition-all space-y-4 relative group flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  {/* Card Header: Avatar, Name & Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-blue-600 flex items-center justify-center text-white text-base font-black shadow-md shadow-primary/20 shrink-0 border border-white/20">
                        {faculty.firstName?.[0] || 'T'}
                        {faculty.lastName?.[0] || ''}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/dept-admin/faculty/${faculty.id}`}
                          className="font-extrabold text-foreground text-sm hover:text-primary transition-colors truncate block"
                        >
                          {faculty.designation?.startsWith('Prof') ? '' : 'Prof. '}
                          {faculty.fullName || `${faculty.firstName} ${faculty.lastName}`}
                        </Link>
                        <span className="text-[11px] font-bold text-muted-foreground block truncate">
                          {faculty.designation}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
                        faculty.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      }`}
                    >
                      {faculty.status || 'Active'}
                    </span>
                  </div>

                  {/* ID & Qualification */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono font-bold text-[11px] border border-primary/20">
                      {faculty.employeeId}
                    </span>
                    <span className="text-muted-foreground truncate text-[11px] font-medium">
                      {faculty.qualification || 'PhD Computer Science'}
                    </span>
                  </div>

                  {/* Direct Contact Links */}
                  <div className="space-y-1 text-xs text-muted-foreground pt-1">
                    <a
                      href={`mailto:${faculty.email}`}
                      className="flex items-center gap-1.5 hover:text-primary transition-colors truncate font-medium"
                    >
                      <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{faculty.email}</span>
                    </a>
                    {faculty.phoneNumber && (
                      <a
                        href={`tel:${faculty.phoneNumber}`}
                        className="flex items-center gap-1.5 hover:text-primary transition-colors font-mono font-medium"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>{faculty.phoneNumber}</span>
                      </a>
                    )}
                  </div>

                  {/* Workload Progress Bar */}
                  <div className="pt-2 border-t border-border space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] font-bold text-muted-foreground">
                        Teaching Workload
                      </span>
                      <span
                        className={`text-xs font-black ${
                          isOverloaded
                            ? 'text-rose-600'
                            : percent >= 80
                            ? 'text-amber-600'
                            : 'text-foreground'
                        }`}
                      >
                        {currentHours} / {maxHours} Cr Hrs
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOverloaded
                            ? 'bg-rose-500'
                            : percent >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, percent)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-muted text-foreground">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span>{faculty.assignedSectionsCount || 0} Sections</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingTeacher(faculty);
                        setEditForm({
                          firstName: faculty.firstName || '',
                          lastName: faculty.lastName || '',
                          phoneNumber: faculty.phoneNumber || '',
                          designation: faculty.designation || 'Lecturer',
                          qualification: faculty.qualification || '',
                          specialization: faculty.specialization || '',
                          status: faculty.status || 'active',
                        });
                      }}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                      title="Quick Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <Link
                      to={`/dept-admin/faculty/${faculty.id}`}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-xs hover:opacity-95 transition-all inline-flex items-center gap-1"
                    >
                      <span>View Dossier</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* MODE B: CATALOG TABLE VIEW                                                */
        /* ========================================================================= */
        <div className="bento-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-muted-foreground font-bold">
                  <th className="py-3 px-3">Faculty Member</th>
                  <th className="py-3 px-3">Rank & ID</th>
                  <th className="py-3 px-3">Contact Information</th>
                  <th className="py-3 px-3 text-center">Sections</th>
                  <th className="py-3 px-3">Workload Distribution</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {facultyList.map((faculty) => {
                  const currentHours = Number(faculty.currentWorkloadHours) || 0;
                  const maxHours = Number(faculty.maxWorkloadHours) || 15;
                  const percent = Math.min(100, Math.round((currentHours / maxHours) * 100));
                  const isOverloaded = currentHours > maxHours;

                  return (
                    <tr key={faculty.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-black text-xs flex items-center justify-center shrink-0 border border-primary/20">
                            {faculty.firstName?.[0] || 'T'}
                          </div>
                          <div>
                            <Link
                              to={`/dept-admin/faculty/${faculty.id}`}
                              className="font-extrabold text-foreground hover:text-primary transition-colors text-xs block"
                            >
                              {faculty.fullName || `${faculty.firstName} ${faculty.lastName}`}
                            </Link>
                            <span className="text-[11px] text-muted-foreground font-medium truncate block max-w-[180px]">
                              {faculty.specialization || faculty.qualification || 'Computer Science'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-foreground text-xs">{faculty.designation}</div>
                        <div className="text-[11px] text-primary font-mono font-bold">
                          {faculty.employeeId}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                          <Mail className="w-3 h-3 text-primary shrink-0" />
                          <span className="truncate max-w-[160px]">{faculty.email}</span>
                        </div>
                        {faculty.phoneNumber && (
                          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] mt-0.5 font-mono">
                            <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{faculty.phoneNumber}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-muted text-foreground">
                          <Layers className="w-3 h-3 text-primary" />
                          <span>{faculty.assignedSectionsCount || 0}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 min-w-[160px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-black ${
                                isOverloaded ? 'text-rose-600' : 'text-foreground'
                              }`}
                            >
                              {currentHours} hrs
                            </span>
                            <span className="text-muted-foreground">/ {maxHours} max</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverloaded
                                  ? 'bg-rose-500'
                                  : percent >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(4, percent)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            faculty.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-muted text-muted-foreground border-border'
                          }`}
                        >
                          {faculty.status === 'active' ? (
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          ) : (
                            <AlertTriangle className="w-2.5 h-2.5" />
                          )}
                          <span>{faculty.status || 'Active'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          to={`/dept-admin/faculty/${faculty.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
                        >
                          <span>Dossier</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Pagination Footer */}
      {totalPages > 1 && (
        <div className="bento-card px-6 py-4 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Page <span className="font-bold text-foreground">{page}</span> of{' '}
            <span className="font-bold text-foreground">{totalPages}</span> ({totalFaculty} faculty)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* MODAL 1: ONBOARD FACULTY MEMBER (SOLID WHITE BG & BLACK TEXT)             */}
      {/* ========================================================================= */}
      {isOnboardModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsOnboardModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary" />
                  <span>Onboard Faculty Member</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Create instructor user credentials and register their departmental teaching profile.
                </p>
              </div>
              <button
                onClick={() => setIsOnboardModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onboardMutation.mutate(onboardForm);
              }}
              className="space-y-4"
            >
              {/* Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tariq"
                    value={onboardForm.firstName}
                    onChange={(e) => setOnboardForm({ ...onboardForm, firstName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahmood"
                    value={onboardForm.lastName}
                    onChange={(e) => setOnboardForm({ ...onboardForm, lastName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Institutional Email</label>
                  <input
                    type="email"
                    required
                    placeholder="tariq.mahmood@unismart.edu"
                    value={onboardForm.email}
                    onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+92 300 1234567"
                    value={onboardForm.phoneNumber}
                    onChange={(e) => setOnboardForm({ ...onboardForm, phoneNumber: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-mono font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Employee ID & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={onboardForm.employeeId}
                    onChange={(e) => setOnboardForm({ ...onboardForm, employeeId: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Academic Rank / Designation</label>
                  <select
                    value={onboardForm.designation}
                    onChange={(e) => setOnboardForm({ ...onboardForm, designation: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Senior Lecturer">Senior Lecturer</option>
                    <option value="Lecturer">Lecturer</option>
                    <option value="Visiting Faculty">Visiting Faculty</option>
                    <option value="Lab Instructor">Lab Instructor</option>
                  </select>
                </div>
              </div>

              {/* Qualification & Specialization */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Highest Degree</label>
                  <input
                    type="text"
                    placeholder="e.g. Ph.D. in Computer Science"
                    value={onboardForm.qualification}
                    onChange={(e) => setOnboardForm({ ...onboardForm, qualification: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Specialization</label>
                  <input
                    type="text"
                    placeholder="e.g. Artificial Intelligence, Data Science"
                    value={onboardForm.specialization}
                    onChange={(e) => setOnboardForm({ ...onboardForm, specialization: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Default Password */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Initial Account Password</label>
                <input
                  type="text"
                  required
                  value={onboardForm.password}
                  onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-mono font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <span className="text-[10px] text-slate-500 font-medium block">
                  Default initial password for institutional portal login.
                </span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={onboardMutation.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-primary text-white shadow-md shadow-primary/20 hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {onboardMutation.isPending ? 'Onboarding...' : 'Onboard Faculty Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: QUICK EDIT MODAL (SOLID WHITE BG & BLACK TEXT)                   */}
      {/* ========================================================================= */}
      {editingTeacher && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setEditingTeacher(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-primary" />
                  <span>Quick Edit Faculty Profile</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Update credentials for {editingTeacher.fullName}.
                </p>
              </div>
              <button
                onClick={() => setEditingTeacher(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                editMutation.mutate({ id: editingTeacher.id, data: editForm });
              }}
              className="space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">First Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Academic Rank</label>
                  <select
                    value={editForm.designation}
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Senior Lecturer">Senior Lecturer</option>
                    <option value="Lecturer">Lecturer</option>
                    <option value="Visiting Faculty">Visiting Faculty</option>
                    <option value="Lab Instructor">Lab Instructor</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="active">Active</option>
                    <option value="on_leave">On Sabbatical / Leave</option>
                    <option value="resigned">Resigned</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Phone Number</label>
                <input
                  type="text"
                  value={editForm.phoneNumber}
                  onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-mono font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Specialization</label>
                <input
                  type="text"
                  value={editForm.specialization}
                  onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editMutation.isPending}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-primary text-white shadow-xs hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {editMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
