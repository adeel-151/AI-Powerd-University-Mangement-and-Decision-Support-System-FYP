import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';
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
} from 'lucide-react';

export default function StudentCoursesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('enrolled'); // 'enrolled' | 'catalog'

  // 1. Fetch Student Profile
  const { data: studentProfile } = useQuery({
    queryKey: ['student-me'],
    queryFn: async () => {
      try {
        const res = await api.get('/students/me');
        return res.data || res || {};
      } catch (err) {
        return { id: 1, currentSemester: 5, cgpa: 3.82, maxCredits: 18 };
      }
    },
  });

  const studentId = studentProfile?.id || 1;

  // 2. Fetch Student Enrolled Courses
  const { data: enrollmentsData, isLoading: isLoadingEnrollments } = useQuery({
    queryKey: ['student-enrollments', studentId],
    queryFn: async () => {
      const res = await api.get(`/enrollments?studentId=${studentId}&status=enrolled`);
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
    },
    enabled: Boolean(studentId),
  });

  // 3. Fetch Available Open Sections for Registration
  const { data: openSectionsData, isLoading: isLoadingSections } = useQuery({
    queryKey: ['available-open-sections'],
    queryFn: async () => {
      const res = await api.get('/sections?status=open&limit=50');
      return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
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
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to register for section');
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
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to drop course');
    },
  });

  // Calculations
  const enrolledSectionIds = new Set(enrollments.map((e) => e.sectionId));
  const totalEnrolledCredits = enrollments.reduce((sum, e) => sum + (Number(e.creditHours) || 3), 0);
  const maxCreditsAllowed = 18;

  // Filtered Open Sections
  const availableSectionsToRegister = openSections.filter((sec) => {
    if (enrolledSectionIds.has(sec.id)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      sec.courseTitle?.toLowerCase().includes(q) ||
      sec.courseCode?.toLowerCase().includes(q) ||
      sec.sectionName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Student Registration
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Fall 2026 Academic Term
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Course Enrollment & Academic Registration
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your registered coursework, browse open elective sections, and inspect credit hour allocations.
          </p>
        </div>

        {/* Credit Limit Badge */}
        <div className="glass-card px-4 py-2.5 rounded-2xl flex items-center gap-3 border-blue-500/20 self-start sm:self-auto">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-semibold">Registered Credits</div>
            <div className="text-base font-black text-foreground">
              {totalEnrolledCredits} / {maxCreditsAllowed}{' '}
              <span className="text-xs font-normal text-muted-foreground">Credit Hours</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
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
          <span>Available Electives & Open Sections ({availableSectionsToRegister.length})</span>
        </button>
      </div>

      {activeTab === 'enrolled' ? (
        /* Enrolled Courses Tab */
        <div className="space-y-4">
          {isLoadingEnrollments ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading enrolled courses...</p>
            </div>
          ) : enrollments.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
              <h3 className="font-bold text-base text-foreground">No Enrolled Courses Found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                You are not registered in any course sections for Fall 2026. Browse the catalog to
                enroll.
              </p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Browse Open Sections</span>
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
                      <span className="text-xs font-bold text-primary tracking-wide">
                        {enr.courseCode}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        Enrolled
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-foreground line-clamp-1">
                      {enr.courseTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Section: <span className="font-semibold text-foreground">{enr.sectionName}</span>
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Instructor:</span>
                      <span className="font-semibold text-foreground">
                        {enr.teacherName || 'Faculty Assigned'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Credits:</span>
                      <span className="font-bold text-foreground">
                        {enr.creditHours || 3} Credit Hours
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to drop ${enr.courseCode}?`)) {
                          dropMutation.mutate(enr.id);
                        }
                      }}
                      disabled={dropMutation.isPending}
                      className="w-full py-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive border border-border/60 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
          <div className="glass-card p-4 rounded-2xl flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search open sections by code or course title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-background/60 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <span className="text-xs text-muted-foreground">
              Max credit limit: <strong className="text-foreground">{maxCreditsAllowed} CH</strong>
            </span>
          </div>

          {isLoadingSections ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
              Loading open sections catalog...
            </div>
          ) : availableSectionsToRegister.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-xs text-muted-foreground">
              No open sections available matching your search criteria.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableSectionsToRegister.map((sec) => (
                <div
                  key={sec.id}
                  className="glass-card p-5 rounded-2xl space-y-4 hover:border-emerald-500/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-primary">{sec.courseCode}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        Sec {sec.sectionName}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-foreground line-clamp-1">
                      {sec.courseTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Teacher: <span className="text-foreground">{sec.teacherName || 'Faculty Assigned'}</span>
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Remaining Seats:
                      </span>
                      <span className="font-bold text-emerald-500">
                        {(sec.capacity || 50) - (sec.currentEnrollment || 30)} Seats Available
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Credit Load:</span>
                      <span className="font-bold text-foreground">
                        {sec.creditHours || 3} Credit Hours
                      </span>
                    </div>

                    <button
                      onClick={() => enrollMutation.mutate(sec.id)}
                      disabled={
                        enrollMutation.isPending ||
                        totalEnrolledCredits + (Number(sec.creditHours) || 3) > maxCreditsAllowed
                      }
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {enrollMutation.isPending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Enroll in Section</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
