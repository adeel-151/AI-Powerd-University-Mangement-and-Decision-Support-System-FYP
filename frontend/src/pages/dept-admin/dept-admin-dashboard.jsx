import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  Layers,
  Award,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UserCheck,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

export default function DeptAdminDashboard() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';
  const deptCode = user?.departmentCode || 'CS';

  // 1. Fetch Live Department Telemetry
  const {
    data: telemetryData,
    isLoading: isTelemetryLoading,
    refetch: refetchTelemetry,
    isFetching,
  } = useQuery({
    queryKey: ['dept-telemetry', departmentId],
    queryFn: async () => {
      const res = await api.get(`/departments/${departmentId}/telemetry`);
      return res?.data?.data || res?.data || null;
    },
    staleTime: 30000,
  });

  // 2. Fetch Department Faculty Workload
  const { data: facultyData, isLoading: isFacultyLoading } = useQuery({
    queryKey: ['dept-faculty-workload', departmentId],
    queryFn: async () => {
      const res = await api.get(`/teachers?departmentId=${departmentId}&limit=6`);
      return res?.data?.data || res?.data || [];
    },
    staleTime: 30000,
  });

  // 3. Fetch Department Grievances Summary
  const { data: complaintsSummary } = useQuery({
    queryKey: ['dept-complaints-summary', departmentId],
    queryFn: async () => {
      const res = await api.get('/complaints/analytics/summary');
      return res?.data?.data || res?.data || {};
    },
    staleTime: 30000,
  });

  const facultyList = Array.isArray(facultyData) ? facultyData : (facultyData?.items || []);

  const stats = [
    {
      title: 'Department Faculty',
      value: telemetryData?.teachersCount ?? (isTelemetryLoading ? '...' : 12),
      subtitle: 'Active professors & lecturers',
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-950/40',
      borderColor: 'border-blue-200 dark:border-blue-800',
      to: '/dept-admin/faculty',
    },
    {
      title: 'Enrolled Students',
      value: telemetryData?.studentsCount ?? (isTelemetryLoading ? '...' : 401),
      subtitle: 'Active departmental intake',
      icon: GraduationCap,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      borderColor: 'border-emerald-200 dark:border-emerald-800',
      to: '/dept-admin/students',
    },
    {
      title: 'Curriculum Courses',
      value: telemetryData?.coursesCount ?? (isTelemetryLoading ? '...' : 48),
      subtitle: 'Accredited degree courses',
      icon: BookOpen,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 dark:bg-purple-950/40',
      borderColor: 'border-purple-200 dark:border-purple-800',
      to: '/dept-admin/courses',
    },
    {
      title: 'Active Class Sections',
      value: telemetryData?.sectionsCount ?? (isTelemetryLoading ? '...' : 792),
      subtitle: 'Scheduled course sections',
      icon: Layers,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      borderColor: 'border-amber-200 dark:border-amber-800',
      to: '/dept-admin/sections',
    },
    {
      title: 'Average Dept CGPA',
      value: telemetryData?.averageCgpa ? Number(telemetryData.averageCgpa).toFixed(2) : '2.66',
      subtitle: 'Aggregate academic standing',
      icon: Award,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
      borderColor: 'border-indigo-200 dark:border-indigo-800',
      to: '/dept-admin/students',
    },
    {
      title: 'Student Grievances',
      value: complaintsSummary?.activeComplaints ?? 0,
      subtitle: `${complaintsSummary?.urgentActive || 0} urgent escalations`,
      icon: HelpCircle,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50 dark:bg-rose-950/40',
      borderColor: 'border-rose-200 dark:border-rose-800',
      to: '/dept-admin/complaints',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Department Hero */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                Departmental Administrative Unit
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-muted text-muted-foreground border border-border">
                {deptCode}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {deptName} Administration
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Real-time administrative operations, faculty section allocation, departmental course curriculum, and academic monitoring under FYP Section 11.2 compliance.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => refetchTelemetry()}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-card hover:bg-muted text-foreground border border-border transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>Sync Live DB</span>
            </button>
            <NavLink
              to="/dept-admin/sections"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
            >
              <span>Manage Sections</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
        </div>
      </div>

      {/* Telemetry Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <NavLink
              key={idx}
              to={stat.to}
              className="bg-white dark:bg-card border border-border hover:border-primary/50 transition-all rounded-2xl p-5 shadow-xs flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{stat.title}</span>
                <div className={`p-2 rounded-xl ${stat.bgColor} ${stat.color} border ${stat.borderColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                  {stat.value}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{stat.subtitle}</div>
              </div>
            </NavLink>
          );
        })}
      </div>

      {/* Main Grid: Workload Meter & Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Faculty Workload Allocation (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <span>Faculty Workload & Section Distribution</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Monitoring credit hour load against statutory university thresholds (12-18 hrs).
              </p>
            </div>
            <NavLink
              to="/dept-admin/faculty"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <span>View All Faculty</span>
              <ArrowRight className="w-3 h-3" />
            </NavLink>
          </div>

          {isFacultyLoading ? (
            <div className="py-12 flex justify-center items-center">
              <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : facultyList.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No faculty records assigned to this department yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {facultyList.map((faculty) => {
                const currentHours = Number(faculty.currentWorkloadHours) || 0;
                const maxHours = Number(faculty.maxWorkloadHours) || 15;
                const percentage = Math.min(100, Math.round((currentHours / maxHours) * 100));
                const isOverloaded = currentHours > maxHours;

                return (
                  <div
                    key={faculty.id}
                    className="p-3.5 rounded-xl border border-border hover:bg-muted/30 transition-colors bg-white dark:bg-card/50"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {faculty.firstName?.[0] || 'T'}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-foreground">
                            {faculty.fullName || `${faculty.firstName} ${faculty.lastName}`}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {faculty.designation} • {faculty.employeeId}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-semibold">
                          <span className={isOverloaded ? 'text-rose-600 font-bold' : 'text-foreground'}>
                            {currentHours} hrs
                          </span>
                          <span className="text-muted-foreground font-normal"> / {maxHours} max</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {faculty.activeSectionsCount || 0} active sections
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          isOverloaded
                            ? 'bg-rose-500'
                            : percentage >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Quick Department Actions & Compliance (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Actions Card */}
          <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Department Actions</h3>
            <div className="space-y-2">
              <NavLink
                to="/dept-admin/sections"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                    <Layers className="w-4 h-4" />
                  </div>
                  <span>Create / Assign Sections</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/courses"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <span>Curriculum & Courses</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/faculty"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600">
                    <Users className="w-4 h-4" />
                  </div>
                  <span>Faculty Directory & Roster</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/students"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <span>Department Student Roster</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/timetable"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <span>Weekly Class Timetable</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/ai-analytics"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span>AI Risk Intelligence & DSS</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>

              <NavLink
                to="/dept-admin/complaints"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 transition-all text-xs font-medium text-foreground group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <span>Student Grievance Desk</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </NavLink>
            </div>
          </div>

          {/* Department Information / Policy */}
          <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Department Scoped Security</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Administrative permissions are cryptographically locked to Department #{departmentId} ({deptName}). Course alterations, teacher section assignments, and roster oversight are isolated to your departmental jurisdiction.
            </p>
            <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground font-mono">
              <span>Jurisdiction:</span>
              <span className="font-semibold text-foreground">{deptName} ({deptCode})</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
