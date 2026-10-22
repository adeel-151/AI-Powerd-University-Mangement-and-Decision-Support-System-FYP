import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Layers,
  Plus,
  Search,
  RefreshCw,
  Users,
  BookOpen,
  UserCheck,
  Calendar,
  X,
  Edit2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

export default function DeptSectionsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [reassigningSection, setReassigningSection] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  // Create Form State
  const [sectionForm, setSectionForm] = useState({
    courseId: '',
    sessionId: '',
    teacherId: '',
    sectionName: '',
    maxCapacity: 50,
  });

  // 1. Fetch Sections for this Department
  const {
    data: sectionsData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-sections', departmentId, page, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      const res = await api.get(`/sections?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const sectionsList = Array.isArray(sectionsData)
    ? sectionsData
    : sectionsData?.items || sectionsData?.data || [];
  const totalSections = sectionsData?.total ?? sectionsList.length;
  const totalPages = Math.max(1, Math.ceil(totalSections / 10));

  // 2. Fetch Department Courses for select dropdown
  const { data: deptCourses } = useQuery({
    queryKey: ['dept-courses-dropdown', departmentId],
    queryFn: async () => {
      const res = await api.get(`/courses?departmentId=${departmentId}&limit=100`);
      const data = res?.data?.data || res?.data || [];
      return Array.isArray(data) ? data : data.items || [];
    },
    staleTime: 60000,
  });

  // 3. Fetch Department Faculty for select dropdown
  const { data: deptTeachers } = useQuery({
    queryKey: ['dept-teachers-dropdown', departmentId],
    queryFn: async () => {
      const res = await api.get(`/teachers?departmentId=${departmentId}&limit=100`);
      const data = res?.data?.data || res?.data || [];
      return Array.isArray(data) ? data : data.items || [];
    },
    staleTime: 60000,
  });

  // 4. Fetch Academic Sessions for select dropdown
  const { data: academicSessions } = useQuery({
    queryKey: ['academic-sessions-dropdown'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      const data = res?.data?.data || res?.data || [];
      return Array.isArray(data) ? data : data.items || [];
    },
    staleTime: 60000,
  });

  // Create Section Mutation
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/sections', payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('New section established successfully!');
      setIsCreateModalOpen(false);
      setSectionForm({
        courseId: '',
        sessionId: '',
        teacherId: '',
        sectionName: '',
        maxCapacity: 50,
      });
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-telemetry'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to create section.');
    },
  });

  // Reassign Faculty Mutation
  const reassignMutation = useMutation({
    mutationFn: async ({ sectionId, teacherId }) => {
      const res = await api.put(`/sections/${sectionId}`, {
        teacherId: teacherId ? Number(teacherId) : null,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Faculty reassigned to section successfully!');
      setReassigningSection(null);
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-faculty-workload'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to reassign faculty.');
    },
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!sectionForm.courseId || !sectionForm.sessionId || !sectionForm.sectionName) {
      toast.error('Course, Academic Session, and Section Name are required.');
      return;
    }
    createMutation.mutate({
      courseId: Number(sectionForm.courseId),
      sessionId: Number(sectionForm.sessionId),
      sectionName: sectionForm.sectionName.trim(),
      teacherId: sectionForm.teacherId ? Number(sectionForm.teacherId) : null,
      maxCapacity: Number(sectionForm.maxCapacity) || 50,
      status: 'open',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                Classroom Cohorts
              </span>
              <span className="text-xs text-muted-foreground font-mono">{deptName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Class Sections & Faculty Allocation
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Section cohort management, classroom capacity tracking, and faculty instructor assignment.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl border border-border bg-white dark:bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
              title="Refresh Sections"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                const defaultCourse = deptCourses?.[0]?.id || '';
                const defaultSession = academicSessions?.[0]?.id || '';
                setSectionForm({
                  courseId: defaultCourse,
                  sessionId: defaultSession,
                  teacherId: '',
                  sectionName: '',
                  maxCapacity: 50,
                });
                setIsCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Section</span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-6 pt-5 border-t border-border">
          <form onSubmit={handleSearchSubmit} className="flex gap-3 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by section name (e.g. BCS-1A) or course title..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors cursor-pointer"
            >
              Filter
            </button>
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchInput('');
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Sections Table */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Loading departmental class sections...</span>
          </div>
        ) : sectionsList.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Layers className="w-8 h-8 text-muted-foreground mx-auto" />
            <div className="text-sm font-semibold text-foreground">No sections found</div>
            <div className="text-xs text-muted-foreground">
              {search ? 'No sections matched your filter query.' : 'No classroom sections created yet.'}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-medium">
                  <th className="py-3 px-4">Section Name</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Assigned Instructor</th>
                  <th className="py-3 px-4">Academic Session</th>
                  <th className="py-3 px-4 text-center">Enrollment / Capacity</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sectionsList.map((sec) => {
                  const enrolled = Number(sec.enrolledCount) || 0;
                  const capacity = Number(sec.maxCapacity) || 50;
                  const percent = Math.min(100, Math.round((enrolled / capacity) * 100));

                  return (
                    <tr key={sec.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-mono text-[11px]">
                            {sec.sectionName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-primary font-semibold text-[11px]">
                          {sec.courseCode}
                        </div>
                        <div className="font-medium text-foreground text-[11px] max-w-xs truncate">
                          {sec.courseTitle}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {sec.teacherName ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 font-bold text-[10px] flex items-center justify-center shrink-0">
                              {sec.teacherName[0]}
                            </div>
                            <span className="font-medium text-foreground text-[11px]">
                              {sec.teacherName}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                            <AlertCircle className="w-3 h-3" />
                            <span>Unassigned</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground text-[11px]">
                        {sec.sessionName || 'Active Term'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="w-36 mx-auto space-y-1">
                          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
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
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setReassigningSection(sec);
                            setSelectedTeacherId(sec.teacherId ? String(sec.teacherId) : '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{sec.teacherId ? 'Reassign' : 'Assign Faculty'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-white dark:bg-card">
            <span className="text-xs text-muted-foreground">
              Page <span className="font-semibold text-foreground">{page}</span> of{' '}
              <span className="font-semibold text-foreground">{totalPages}</span> ({totalSections} sections)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-border bg-white dark:bg-card hover:bg-muted text-foreground disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-border bg-white dark:bg-card hover:bg-muted text-foreground disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Section Modal - Pure White Dialogue */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-card border border-border p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">Create Department Section</h3>
                  <p className="text-xs text-muted-foreground">{deptName}</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Select Department Course</label>
                <select
                  required
                  value={sectionForm.courseId}
                  onChange={(e) => setSectionForm({ ...sectionForm, courseId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">-- Choose Course --</option>
                  {(deptCourses || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode} — {c.title} ({c.creditHours} Cr)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Section Identifier</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BCS-4A or A"
                    value={sectionForm.sectionName}
                    onChange={(e) => setSectionForm({ ...sectionForm, sectionName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary uppercase font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Max Capacity</label>
                  <input
                    type="number"
                    min="10"
                    max="150"
                    required
                    value={sectionForm.maxCapacity}
                    onChange={(e) => setSectionForm({ ...sectionForm, maxCapacity: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Academic Term / Session</label>
                <select
                  required
                  value={sectionForm.sessionId}
                  onChange={(e) => setSectionForm({ ...sectionForm, sessionId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">-- Choose Academic Session --</option>
                  {(academicSessions || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) {s.isActive ? '• Active' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Assign Faculty Instructor (Optional)</label>
                <select
                  value={sectionForm.teacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, teacherId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">-- Leave Unassigned --</option>
                  {(deptTeachers || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName || `${t.firstName} ${t.lastName}`} ({t.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Establishing...' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Faculty Modal - Pure White Dialogue */}
      {reassigningSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-card border border-border p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">Assign Faculty</h3>
                  <p className="text-xs text-muted-foreground">
                    Section {reassigningSection.sectionName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReassigningSection(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs space-y-1">
              <div className="font-semibold text-foreground">{reassigningSection.courseTitle}</div>
              <div className="text-muted-foreground font-mono">{reassigningSection.courseCode}</div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Select Faculty Member</label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">-- No Faculty / Unassigned --</option>
                {(deptTeachers || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName || `${t.firstName} ${t.lastName}`} ({t.designation}) — {t.currentWorkloadHours || 0} hrs
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setReassigningSection(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reassignMutation.isPending}
                onClick={() => {
                  reassignMutation.mutate({
                    sectionId: reassigningSection.id,
                    teacherId: selectedTeacherId || null,
                  });
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                {reassignMutation.isPending ? 'Updating...' : 'Save Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
