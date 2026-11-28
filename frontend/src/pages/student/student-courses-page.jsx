import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
import { confirmAction } from '../../components/common/confirm-dialog';
import { CardGridSkeleton } from '../../components/common/skeleton-loaders';
import {
  BookOpen,
  GraduationCap,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Calendar,
  Clock,
  Info,
} from 'lucide-react';

export default function StudentCoursesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('enrolled'); // 'enrolled' | 'catalog'
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // 1. Fetch Student Profile
  const { data: studentProfile } = useQuery({
    queryKey: ['student-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/students/me');
        return res?.data ?? res ?? {};
      } catch (err) {
        return {
          id: user?.studentId || user?.id || 1,
          currentSemester: 5,
          cgpa: 3.82,
          maxCredits: 18,
        };
      }
    },
  });

  const studentId = studentProfile?.id || user?.studentId || user?.id || 1;

  // 2. Fetch Student Enrolled Courses
  const { data: enrollmentsData, isLoading: isLoadingEnrollments } = useQuery({
    queryKey: ['student-enrollments', studentId],
    queryFn: async () => {
      const res = await api.get(`/enrollments?studentId=${studentId}&status=enrolled`);
      const raw = res?.data ?? res;
      return Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.enrollments)
        ? raw.enrollments
        : [];
    },
    enabled: Boolean(studentId),
  });

  // 3. Fetch Available Open Sections for Registration (Active Fall 2026 Session)
  const { data: openSectionsData, isLoading: isLoadingSections } = useQuery({
    queryKey: ['available-open-sections'],
    queryFn: async () => {
      const res = await api.get('/sections?status=open&limit=100');
      const raw = res?.data ?? res;
      return Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.sections)
        ? raw.sections
        : [];
    },
  });

  const enrollments = enrollmentsData || [];
  const openSections = openSectionsData || [];

  // Enroll Mutation
  const enrollMutation = useMutation({
    mutationFn: async (sectionId) => {
      return api.post('/enrollments', {
        sectionId: Number(sectionId),
        studentId: Number(studentId),
      });
    },
    onSuccess: () => {
      toast.success('Successfully registered for course section!');
      queryClient.invalidateQueries({ queryKey: ['student-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['available-open-sections'] });
      queryClient.invalidateQueries({ queryKey: ['student-timetable'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance-summary'] });
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.message || 'Failed to register for section';
      toast.error(msg);
    },
  });

  // Drop Mutation
  const dropMutation = useMutation({
    mutationFn: async (enrollmentId) => {
      return api.patch(`/enrollments/${enrollmentId}/drop`);
    },
    onSuccess: () => {
      toast.success('Course dropped successfully.');
      queryClient.invalidateQueries({ queryKey: ['student-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['available-open-sections'] });
      queryClient.invalidateQueries({ queryKey: ['student-timetable'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance-summary'] });
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.message || 'Failed to drop course';
      toast.error(msg);
    },
  });

  // Calculations
  const enrolledSectionIds = useMemo(
    () => new Set(enrollments.map((e) => Number(e.sectionId))),
    [enrollments]
  );
  const enrolledCourseCodes = useMemo(
    () => new Set(enrollments.map((e) => e.courseCode?.trim().toUpperCase()).filter(Boolean)),
    [enrollments]
  );

  const totalEnrolledCredits = enrollments.reduce(
    (sum, e) => sum + (Number(e.creditHours) || 3),
    0
  );
  const maxCreditsAllowed = Number(studentProfile?.maxCredits || 18);
  const creditPercentage = Math.min(100, Math.round((totalEnrolledCredits / maxCreditsAllowed) * 100));

  // Filtered Open Sections
  const availableSectionsToRegister = useMemo(() => {
    return openSections.filter((sec) => {
      // Exclude already enrolled section or same course code
      if (enrolledSectionIds.has(Number(sec.id))) return false;
      if (sec.courseCode && enrolledCourseCodes.has(sec.courseCode.trim().toUpperCase())) return false;

      // Department filter
      if (departmentFilter !== 'all') {
        const prefix = sec.courseCode?.split('-')[0]?.toUpperCase();
        if (departmentFilter === 'CS' && !['CS', 'SE', 'AI', 'DS', 'CY', 'IT'].includes(prefix)) return false;
        if (departmentFilter === 'GEN' && ['CS', 'SE', 'AI', 'DS', 'CY', 'IT'].includes(prefix)) return false;
      }

      // Search query
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        sec.courseTitle?.toLowerCase().includes(q) ||
        sec.courseCode?.toLowerCase().includes(q) ||
        sec.sectionName?.toLowerCase().includes(q) ||
        sec.teacherName?.toLowerCase().includes(q)
      );
    });
  }, [openSections, enrolledSectionIds, enrolledCourseCodes, searchQuery, departmentFilter]);

  return (
    <div className="space-y-6">
      {/* Page Title & Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Student Registration Portal
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Fall 2026 Active Semester
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Course Enrollment & Registration
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your registered coursework, browse available open elective sections, and monitor semester credit load.
          </p>
        </div>

        {/* Credit Limit Badge & Progress Meter */}
        <div className="glass-card px-4 py-3 rounded-2xl flex items-center gap-4 border-blue-500/20 self-start sm:self-auto min-w-[240px]">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-muted-foreground font-semibold">Registered Credits</span>
              <span className="font-bold text-foreground">
                {totalEnrolledCredits} / {maxCreditsAllowed} CH
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  creditPercentage >= 100
                    ? 'bg-rose-500'
                    : creditPercentage >= 75
                    ? 'bg-blue-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${creditPercentage}%` }}
              />
            </div>
            <span className="text-[10px] text-muted-foreground mt-1 block">
              {maxCreditsAllowed - totalEnrolledCredits} CH remaining limit
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('enrolled')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'enrolled'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>My Enrolled Courses ({enrollments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>Browse Open Sections & Electives ({availableSectionsToRegister.length})</span>
        </button>
      </div>

      {activeTab === 'enrolled' ? (
        /* Enrolled Courses Tab */
        <div className="space-y-4">
          {isLoadingEnrollments ? (
            <CardGridSkeleton count={6} cols={3} />
          ) : enrollments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
              <h3 className="font-bold text-base text-foreground">No Active Courses Enrolled</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                You have not registered for any course sections in Fall 2026. Browse open sections to enroll.
              </p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <span>Browse Available Sections</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="glass-card p-5 rounded-2xl space-y-4 hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold font-mono text-primary px-2 py-0.5 rounded-md bg-primary/10">
                        {enr.courseCode}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Enrolled
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-foreground line-clamp-1">
                      {enr.courseTitle}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>Section: <strong className="text-foreground">{enr.sectionName}</strong></span>
                      <span>•</span>
                      <span>Term: <strong className="text-foreground">{enr.sessionName || 'Fall 2026'}</strong></span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Assigned Instructor:</span>
                      <span className="font-semibold text-foreground">
                        {enr.teacherName || 'Faculty Assigned'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Credit Allocation:</span>
                      <span className="font-bold text-foreground">
                        {enr.creditHours || 3} Credit Hours
                      </span>
                    </div>

                    <button
                      onClick={async () => {
                        if (
                          await confirmAction({
                            title: 'Drop Enrolled Course',
                            description: `Are you sure you want to drop ${enr.courseCode} (${enr.courseTitle}) from your active semester enrollment?`,
                            confirmText: 'Drop Course',
                            variant: 'danger',
                          })
                        ) {
                          dropMutation.mutate(enr.id);
                        }
                      }}
                      disabled={dropMutation.isPending}
                      className="w-full py-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive border border-border/60 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {dropMutation.isPending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Drop Course</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Open Sections Catalog Tab */
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search course code, title, or instructor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-semibold">Filter:</span>
              <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border">
                {[
                  { id: 'all', label: 'All Sections' },
                  { id: 'CS', label: 'Computing & Tech' },
                  { id: 'GEN', label: 'General & Humanities' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setDepartmentFilter(item.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      departmentFilter === item.id
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isLoadingSections ? (
            <CardGridSkeleton count={6} cols={3} />
          ) : availableSectionsToRegister.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              No open sections available matching your filter criteria.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableSectionsToRegister.map((sec) => {
                const maxCap = Number(sec.maxCapacity ?? sec.capacity ?? 40);
                const enrolled = Number(sec.enrolledCount ?? sec.currentEnrollment ?? 0);
                const remainingSeats = Math.max(0, maxCap - enrolled);
                const courseCredits = Number(sec.creditHours || 3);
                const wouldExceedCreditLimit = totalEnrolledCredits + courseCredits > maxCreditsAllowed;

                return (
                  <div
                    key={sec.id}
                    className="glass-card p-5 rounded-2xl space-y-4 hover:border-emerald-500/40 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold font-mono text-primary px-2 py-0.5 rounded-md bg-primary/10">
                          {sec.courseCode}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          Section {sec.sectionName}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-foreground line-clamp-1">
                        {sec.courseTitle}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Instructor: <span className="text-foreground font-medium">{sec.teacherName || 'Faculty Assigned'}</span>
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> Available Seats:
                        </span>
                        <span className={`font-bold ${remainingSeats > 5 ? 'text-emerald-500' : 'text-amber-500'}`}>
                          {remainingSeats} / {maxCap} Seats Open
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Credit Load:</span>
                        <span className="font-bold text-foreground">
                          {courseCredits} Credit Hours
                        </span>
                      </div>

                      <button
                        onClick={() => enrollMutation.mutate(sec.id)}
                        disabled={
                          enrollMutation.isPending ||
                          remainingSeats <= 0 ||
                          wouldExceedCreditLimit
                        }
                        className={`w-full py-2.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                          wouldExceedCreditLimit || remainingSeats <= 0
                            ? 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-500/20'
                        }`}
                      >
                        {enrollMutation.isPending ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {wouldExceedCreditLimit
                            ? 'Credit Limit Exceeded'
                            : remainingSeats <= 0
                            ? 'Section Full'
                            : 'Enroll in Section'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
