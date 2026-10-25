import { useState, useMemo } from 'react';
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
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Clock,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

const SEMESTER_NAMES = {
  1: 'Semester 1 • Freshman Fall',
  2: 'Semester 2 • Freshman Spring',
  3: 'Semester 3 • Sophomore Fall',
  4: 'Semester 4 • Sophomore Spring',
  5: 'Semester 5 • Junior Fall',
  6: 'Semester 6 • Junior Spring',
  7: 'Semester 7 • Senior Fall',
  8: 'Semester 8 • Senior Spring',
};

export default function DeptSectionsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  // Navigation & Filtering States
  const [selectedSemester, setSelectedSemester] = useState('all'); // 'all' or 1..8
  const [selectedCourseId, setSelectedCourseId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [viewMode, setViewMode] = useState('roadmap'); // 'roadmap' | 'table'
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Collapsed Semesters in Roadmap View
  const [collapsedSemesters, setCollapsedSemesters] = useState({});

  const toggleSemesterCollapse = (sem) => {
    setCollapsedSemesters((prev) => ({
      ...prev,
      [sem]: !prev[sem],
    }));
  };

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [reassigningSection, setReassigningSection] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  // Create Form State
  const [sectionForm, setSectionForm] = useState({
    semester: 1,
    courseId: '',
    sessionId: '',
    teacherId: '',
    sectionName: '',
    maxCapacity: 50,
  });

  // 1. Fetch Semester Telemetry Summary
  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['dept-sections-summary', departmentId],
    queryFn: async () => {
      const res = await api.get(`/sections/semester-summary?departmentId=${departmentId}`);
      return res?.data?.data || res?.data || [];
    },
    staleTime: 30000,
  });

  const semesterSummaryList = Array.isArray(summaryData) ? summaryData : [];

  // Summary Metrics Aggregation
  const totalCapacityAll = useMemo(() => {
    return semesterSummaryList.reduce((acc, curr) => acc + (Number(curr.totalCapacity) || 0), 0);
  }, [semesterSummaryList]);

  const totalEnrolledAll = useMemo(() => {
    return semesterSummaryList.reduce((acc, curr) => acc + (Number(curr.totalEnrolled) || 0), 0);
  }, [semesterSummaryList]);

  const totalSectionsCount = useMemo(() => {
    return semesterSummaryList.reduce((acc, curr) => acc + (Number(curr.sectionCount) || 0), 0);
  }, [semesterSummaryList]);

  const overallOccupancyRate = totalCapacityAll > 0 ? Math.round((totalEnrolledAll / totalCapacityAll) * 100) : 0;

  // 2. Fetch Department Courses for select dropdown (with their semester)
  const { data: deptCourses } = useQuery({
    queryKey: ['dept-courses-dropdown', departmentId],
    queryFn: async () => {
      const res = await api.get(`/courses?departmentId=${departmentId}&limit=100`);
      const data = res?.data?.data || res?.data || [];
      return Array.isArray(data) ? data : data.items || [];
    },
    staleTime: 60000,
  });

  const coursesList = deptCourses || [];

  // Filter courses available for the selected semester in Create modal
  const filteredCoursesForModal = useMemo(() => {
    if (!sectionForm.semester) return coursesList;
    return coursesList.filter((c) => Number(c.semester) === Number(sectionForm.semester));
  }, [coursesList, sectionForm.semester]);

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

  // 5. Fetch Sections for this Department
  const {
    data: sectionsData,
    isLoading: isSectionsLoading,
    refetch: refetchSections,
    isFetching,
  } = useQuery({
    queryKey: ['dept-sections', departmentId, selectedSemester, selectedCourseId, selectedStatus, page, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
      });

      if (selectedSemester === 'all') {
        params.append('limit', '100');
        params.append('page', '1');
      } else {
        params.append('semester', String(selectedSemester));
        params.append('limit', '20');
        params.append('page', String(page));
      }

      if (selectedCourseId !== 'all') {
        params.append('courseId', String(selectedCourseId));
      }

      if (selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }

      if (search) {
        params.append('search', search);
      }

      const res = await api.get(`/sections?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const sectionsList = Array.isArray(sectionsData)
    ? sectionsData
    : sectionsData?.items || sectionsData?.data || [];
  const totalSections = sectionsData?.total ?? sectionsList.length;
  const totalPages = Math.max(1, Math.ceil(totalSections / 20));

  // Partition sections by semester for Roadmap view
  const sectionsBySemester = useMemo(() => {
    const map = {};
    for (let i = 1; i <= 8; i++) {
      map[i] = [];
    }
    sectionsList.forEach((s) => {
      const sem = s.semester || 1;
      if (!map[sem]) map[sem] = [];
      map[sem].push(s);
    });
    return map;
  }, [sectionsList]);

  // Create Section Mutation
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/sections', payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('New section established successfully!');
      setIsCreateModalOpen(false);
      resetSectionForm();
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-sections-summary'] });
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
      toast.success('Faculty assigned to section successfully!');
      setReassigningSection(null);
      queryClient.invalidateQueries({ queryKey: ['dept-sections'] });
      queryClient.invalidateQueries({ queryKey: ['dept-sections-summary'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to reassign faculty.');
    },
  });

  const resetSectionForm = () => {
    const defaultCourse = coursesList[0]?.id || '';
    const defaultSession = academicSessions?.[0]?.id || '';
    setSectionForm({
      semester: selectedSemester !== 'all' ? Number(selectedSemester) : 1,
      courseId: defaultCourse,
      sessionId: defaultSession,
      teacherId: '',
      sectionName: '',
      maxCapacity: 50,
    });
  };

  const openCreateModalForSemester = (sem = 1) => {
    const semNum = Number(sem) || 1;
    const coursesInSem = coursesList.filter((c) => Number(c.semester) === semNum);
    const defaultCourse = coursesInSem[0]?.id || coursesList[0]?.id || '';
    const defaultSession = academicSessions?.[0]?.id || '';

    setSectionForm({
      semester: semNum,
      courseId: defaultCourse,
      sessionId: defaultSession,
      teacherId: '',
      sectionName: 'A',
      maxCapacity: 50,
    });
    setIsCreateModalOpen(true);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!sectionForm.courseId || !sectionForm.sessionId || !sectionForm.sectionName) {
      toast.error('Course, Session, and Section Identifier are required.');
      return;
    }

    createMutation.mutate({
      courseId: Number(sectionForm.courseId),
      sessionId: Number(sectionForm.sessionId),
      teacherId: sectionForm.teacherId ? Number(sectionForm.teacherId) : null,
      sectionName: sectionForm.sectionName.toUpperCase().trim(),
      maxCapacity: Number(sectionForm.maxCapacity),
      semester: Number(sectionForm.semester),
    });
  };

  const handleRefreshAll = () => {
    refetchSections();
    refetchSummary();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Executive Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Department Operations & Class Allocations
            </span>
            <span className="text-xs text-foreground font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {deptName} • Active Term
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Class Sections <span className="text-gradient-primary">& Academic Cohorts</span>
          </h1>
          <p className="text-sm text-foreground/80 font-medium mt-0.5">
            Manage classroom sections, faculty teaching assignments, room capacity, and student enrollment per semester.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefreshAll}
            disabled={isFetching}
            className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            title="Sync Sections Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${isFetching ? 'animate-spin' : ''}`} />
            <span>{isFetching ? 'Syncing...' : 'Sync Telemetry'}</span>
          </button>

          <button
            onClick={() => openCreateModalForSemester(selectedSemester !== 'all' ? selectedSemester : 1)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Section</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Quick Metrics Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Active Sections
            </span>
            <span className="text-xl font-extrabold text-foreground">
              {totalSectionsCount || totalSections}{' '}
              <span className="text-xs text-muted-foreground font-semibold">Sections</span>
            </span>
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold block mt-0.5">
              Across 8 Semesters
            </span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Seat Capacity
            </span>
            <span className="text-xl font-extrabold text-foreground">
              {totalCapacityAll.toLocaleString()}{' '}
              <span className="text-xs text-muted-foreground font-semibold">Seats</span>
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
              {totalEnrolledAll.toLocaleString()} Students Enrolled
            </span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/20">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Faculty Coverage
            </span>
            <span className="text-xl font-extrabold text-foreground">
              {deptTeachers?.length || 11}{' '}
              <span className="text-xs text-muted-foreground font-semibold">Instructors</span>
            </span>
            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold block mt-0.5">
              Assigned to Class Sections
            </span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Seat Occupancy
            </span>
            <span className="text-xl font-extrabold text-foreground">
              {overallOccupancyRate}%{' '}
              <span className="text-xs text-muted-foreground font-semibold">Occupied</span>
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
              Optimal Utilization
            </span>
          </div>
        </div>
      </div>

      {/* 3. Interactive Semester Switcher & Filter Toolbar */}
      <div className="bento-card p-4 sm:p-5 space-y-4">
        {/* Semester Navigation Tabs */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                Select Academic Semester
              </span>
            </div>
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border">
              <button
                onClick={() => setViewMode('roadmap')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'roadmap'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Roadmap View
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Catalog Table
              </button>
            </div>
          </div>

          {/* Horizontal Semester Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin">
            <button
              onClick={() => {
                setSelectedSemester('all');
                setPage(1);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-2 ${
                selectedSemester === 'all'
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'bg-card border border-border text-foreground hover:border-primary/40 hover:bg-muted/40'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>All Semesters</span>
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                  selectedSemester === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {totalSectionsCount || totalSections}
              </span>
            </button>

            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const semSummary = semesterSummaryList.find((s) => Number(s.semester) === sem);
              const sectionCount = semSummary ? semSummary.sectionCount : 0;
              const totalCap = semSummary ? semSummary.totalCapacity : 0;
              const isSelected = selectedSemester === String(sem);

              return (
                <button
                  key={sem}
                  onClick={() => {
                    setSelectedSemester(String(sem));
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                      : 'bg-card border border-border text-foreground hover:border-primary/40 hover:bg-muted/40'
                  }`}
                >
                  <span className="whitespace-nowrap">Sem&nbsp;{sem}</span>
                  <div className="flex items-center gap-1">
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {sectionCount}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        isSelected ? 'text-primary-foreground/90' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {totalCap} seats
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Course Filter Bar */}
        <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search section (e.g. A, BSCS-1A) or course code..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors cursor-pointer shrink-0"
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
                className="px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
              >
                Clear
              </button>
            )}
          </form>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Status:
            </span>
            <button
              onClick={() => setSelectedStatus('all')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer shrink-0 ${
                selectedStatus === 'all'
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              All
            </button>
            {['open', 'closed', 'archived'].map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer capitalize shrink-0 ${
                  selectedStatus === status
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Main Content Area */}
      {isSectionsLoading ? (
        <div className="bento-card py-20 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          <span className="text-xs font-bold text-foreground">
            Loading departmental class sections...
          </span>
        </div>
      ) : sectionsList.length === 0 ? (
        <div className="bento-card py-16 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto border border-border">
            <Layers className="w-6 h-6" />
          </div>
          <div className="text-base font-bold text-foreground">No sections found</div>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search
              ? 'No class sections matched your filter query.'
              : `No class sections have been created for Semester ${selectedSemester} yet.`}
          </p>
          <button
            onClick={() => openCreateModalForSemester(selectedSemester !== 'all' ? selectedSemester : 1)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Section for Semester {selectedSemester !== 'all' ? selectedSemester : 1}</span>
          </button>
        </div>
      ) : selectedSemester === 'all' && viewMode === 'roadmap' ? (
        /* ========================================================================= */
        /* VIEW MODE A: SEMESTER-BY-SEMESTER ROADMAP VIEW                            */
        /* ========================================================================= */
        <div className="space-y-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const semSections = sectionsBySemester[sem] || [];
            const semSummary = semesterSummaryList.find((s) => Number(s.semester) === sem);
            const totalCapacity = semSections.reduce((acc, s) => acc + (s.maxCapacity || 0), 0);
            const totalEnrolled = semSections.reduce((acc, s) => acc + (Number(s.enrolledCount) || 0), 0);
            const isCollapsed = collapsedSemesters[sem];

            if (semSections.length === 0 && search) return null;

            return (
              <div key={sem} className="bento-card overflow-hidden">
                {/* Semester Header Strip */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/20 border-b border-border/80">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleSemesterCollapse(sem)}
                      className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>

                    <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0 border border-primary/20">
                      {sem}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm sm:text-base text-foreground">
                          {SEMESTER_NAMES[sem] || `Semester ${sem}`}
                        </h3>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          {semSections.length} Sections Active
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                        Capacity: {totalCapacity.toLocaleString()} seats • {totalEnrolled.toLocaleString()} Enrolled
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    <button
                      onClick={() => openCreateModalForSemester(sem)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Section</span>
                    </button>
                  </div>
                </div>

                {/* Semester Sections Table */}
                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/10 text-muted-foreground font-bold">
                          <th className="py-3 px-4">Section</th>
                          <th className="py-3 px-4">Course Details</th>
                          <th className="py-3 px-4">Assigned Instructor</th>
                          <th className="py-3 px-4">Academic Session</th>
                          <th className="py-3 px-4 text-center">Enrollment / Capacity</th>
                          <th className="py-3 px-4 text-center">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {semSections.map((sec) => {
                          const enrolled = Number(sec.enrolledCount) || 0;
                          const capacity = Number(sec.maxCapacity) || 50;
                          const percent = Math.min(100, Math.round((enrolled / capacity) * 100));

                          return (
                            <tr key={sec.id} className="hover:bg-muted/30 transition-colors group">
                              <td className="py-3.5 px-4">
                                <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-mono font-black text-xs border border-primary/20">
                                  {sec.sectionName}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-mono text-primary font-bold text-xs">
                                  {sec.courseCode}
                                </div>
                                <div className="font-bold text-foreground text-xs max-w-xs truncate mt-0.5">
                                  {sec.courseTitle}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                {sec.teacherName ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 font-bold text-[10px] flex items-center justify-center shrink-0">
                                      {sec.teacherName[0]}
                                    </div>
                                    <span className="font-bold text-foreground text-xs">
                                      {sec.teacherName}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-bold">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    <span>Unassigned</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-muted-foreground font-medium text-xs">
                                {sec.sessionName || 'Active Term'}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="w-36 mx-auto space-y-1">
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
                              <td className="py-3.5 px-4 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                    sec.status === 'open'
                                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                      : 'bg-muted text-muted-foreground border border-border'
                                  }`}
                                >
                                  {sec.status || 'open'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => {
                                    setReassigningSection(sec);
                                    setSelectedTeacherId(sec.teacherId ? String(sec.teacherId) : '');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5 text-primary" />
                                  <span>Faculty</span>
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
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* VIEW MODE B: CATALOG TABLE (OR SPECIFIC SEMESTER VIEW)                     */
        /* ========================================================================= */
        <div className="bento-card overflow-hidden">
          {/* Active Semester Banner if single semester is chosen */}
          {selectedSemester !== 'all' && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-primary/10 via-card to-card border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                  Selected Focus Semester
                </span>
                <h2 className="text-lg font-black text-foreground">
                  {SEMESTER_NAMES[selectedSemester] || `Semester ${selectedSemester}`}
                </h2>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  Showing all {sectionsList.length} sections registered for this academic cohort.
                </p>
              </div>

              <button
                onClick={() => openCreateModalForSemester(selectedSemester)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Add Section to Sem&nbsp;{selectedSemester}</span>
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-muted-foreground font-bold">
                  <th className="py-3.5 px-4 whitespace-nowrap w-24">Semester</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Section</th>
                  <th className="py-3.5 px-4">Course Details</th>
                  <th className="py-3.5 px-4">Assigned Instructor</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Academic Session</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Enrollment / Capacity</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sectionsList.map((sec) => {
                  const enrolled = Number(sec.enrolledCount) || 0;
                  const capacity = Number(sec.maxCapacity) || 50;
                  const percent = Math.min(100, Math.round((enrolled / capacity) * 100));

                  return (
                    <tr key={sec.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="py-3.5 px-4 font-bold text-foreground whitespace-nowrap w-24">
                        <span className="inline-flex items-center justify-center whitespace-nowrap px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-black text-xs border border-primary/20">
                          Sem&nbsp;{sec.semester || 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-foreground text-xs">
                          {sec.sectionName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-primary font-bold text-xs">
                          {sec.courseCode}
                        </div>
                        <div className="font-bold text-foreground text-xs max-w-xs truncate mt-0.5">
                          {sec.courseTitle}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {sec.teacherName ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 font-bold text-[10px] flex items-center justify-center shrink-0">
                              {sec.teacherName[0]}
                            </div>
                            <span className="font-bold text-foreground text-xs">
                              {sec.teacherName}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-bold">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Unassigned</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground font-medium text-xs">
                        {sec.sessionName || 'Active Term'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="w-36 mx-auto space-y-1">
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
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            sec.status === 'open'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-muted text-muted-foreground border border-border'
                          }`}
                        >
                          {sec.status || 'open'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setReassigningSection(sec);
                            setSelectedTeacherId(sec.teacherId ? String(sec.teacherId) : '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-primary" />
                          <span>Faculty</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-card">
              <span className="text-xs font-medium text-muted-foreground">
                Page <span className="font-bold text-foreground">{page}</span> of{' '}
                <span className="font-bold text-foreground">{totalPages}</span> ({totalSections} sections)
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
        </div>
      )}

      {/* 5. Create Section Modal - Intelligent Semester Course Filtering */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl space-y-6 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create Class Section</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {deptName} • Assigned to Semester {sectionForm.semester}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Semester Selector First */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  Target Semester Cohort
                </label>
                <select
                  value={sectionForm.semester}
                  onChange={(e) => {
                    const newSem = Number(e.target.value);
                    const matchingCourses = coursesList.filter((c) => Number(c.semester) === newSem);
                    setSectionForm({
                      ...sectionForm,
                      semester: newSem,
                      courseId: matchingCourses[0]?.id || '',
                    });
                  }}
                  className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s} ({s % 2 === 1 ? 'Fall Tier' : 'Spring Tier'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Course Selection (Filtered by Semester) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
                  <span>Course for Semester {sectionForm.semester}</span>
                  <span className="text-[10px] text-amber-600 font-bold">
                    {filteredCoursesForModal.length} courses available
                  </span>
                </label>
                <select
                  required
                  value={sectionForm.courseId}
                  onChange={(e) => setSectionForm({ ...sectionForm, courseId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                >
                  <option value="">-- Choose Course --</option>
                  {filteredCoursesForModal.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode} — {c.title} ({c.creditHours} Cr • {c.courseType || 'Core'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Section Identifier</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A, B, or BCS-1A"
                    value={sectionForm.sectionName}
                    onChange={(e) =>
                      setSectionForm({ ...sectionForm, sectionName: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Max Capacity (Seats)</label>
                  <input
                    type="number"
                    min="10"
                    max="150"
                    required
                    value={sectionForm.maxCapacity}
                    onChange={(e) =>
                      setSectionForm({ ...sectionForm, maxCapacity: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900">Academic Term / Session</label>
                <select
                  required
                  value={sectionForm.sessionId}
                  onChange={(e) => setSectionForm({ ...sectionForm, sessionId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                >
                  <option value="">-- Choose Academic Session --</option>
                  {(academicSessions || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) {s.isActive ? '• Active Live' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900">
                  Assign Faculty Instructor (Optional)
                </label>
                <select
                  value={sectionForm.teacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, teacherId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                >
                  <option value="">-- Leave Unassigned for Now --</option>
                  {(deptTeachers || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName || `${t.firstName} ${t.lastName}`} ({t.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Establishing...' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Reassign Faculty Modal - Pure White Dialogue */}
      {reassigningSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-5 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Assign Faculty Instructor</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Section {reassigningSection.sectionName} • Semester {reassigningSection.semester || 1}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReassigningSection(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-900">{reassigningSection.courseTitle}</div>
              <div className="text-slate-500 font-mono font-medium">{reassigningSection.courseCode}</div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900">Select Faculty Member</label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="">-- No Faculty / Unassigned --</option>
                {(deptTeachers || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName || `${t.firstName} ${t.lastName}`} ({t.designation})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setReassigningSection(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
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
                className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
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
