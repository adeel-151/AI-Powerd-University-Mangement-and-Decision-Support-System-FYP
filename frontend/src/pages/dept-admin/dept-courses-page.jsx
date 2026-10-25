import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Clock,
  Layers,
  X,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Calendar,
  Filter,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Award,
  FlaskConical,
  FolderGit2,
  Compass,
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

const COURSE_TYPES = ['Core', 'Elective', 'General', 'Lab', 'Project'];

const getTypeBadge = (type) => {
  switch (type) {
    case 'Lab':
      return {
        label: 'Lab Practical',
        icon: FlaskConical,
        classes: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      };
    case 'Project':
      return {
        label: 'Capstone Project',
        icon: FolderGit2,
        classes: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      };
    case 'General':
      return {
        label: 'General Edu',
        icon: Compass,
        classes: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      };
    case 'Elective':
      return {
        label: 'Elective',
        icon: Award,
        classes: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    default:
      return {
        label: 'Core Academic',
        icon: BookOpen,
        classes: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      };
  }
};

export default function DeptCoursesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  // Navigation & Filtering States
  const [selectedSemester, setSelectedSemester] = useState('all'); // 'all' or 1..8
  const [selectedType, setSelectedType] = useState('all'); // 'all' or Core..Project
  const [viewMode, setViewMode] = useState('roadmap'); // 'roadmap' | 'table'
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);

  // Expanded Semesters in Roadmap View
  const [collapsedSemesters, setCollapsedSemesters] = useState({});

  const toggleSemesterCollapse = (sem) => {
    setCollapsedSemesters((prev) => ({
      ...prev,
      [sem]: !prev[sem],
    }));
  };

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);

  // Form State
  const [courseForm, setCourseForm] = useState({
    courseCode: '',
    title: '',
    creditHours: 3,
    lectureHours: 3,
    labHours: 0,
    semester: 1,
    courseType: 'Core',
    description: '',
  });

  // 1. Query Curriculum Summary (Telemetry breakdown across semesters)
  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['dept-courses-summary', departmentId],
    queryFn: async () => {
      const res = await api.get(`/courses/curriculum-summary?departmentId=${departmentId}`);
      return res?.data?.data || res?.data || [];
    },
    staleTime: 30000,
  });

  const semesterSummaryList = Array.isArray(summaryData) ? summaryData : [];

  // Summary Metrics
  const totalDegreeCredits = useMemo(() => {
    return semesterSummaryList.reduce((acc, curr) => acc + (Number(curr.totalCredits) || 0), 0);
  }, [semesterSummaryList]);

  const totalCatalogCourses = useMemo(() => {
    return semesterSummaryList.reduce((acc, curr) => acc + (Number(curr.courseCount) || 0), 0);
  }, [semesterSummaryList]);

  const activeSemestersCount = semesterSummaryList.length || 8;
  const avgCreditsPerSemester = activeSemestersCount > 0 ? (totalDegreeCredits / activeSemestersCount).toFixed(1) : 0;

  // 2. Query Courses List (Dynamically filtered by semester & search)
  const {
    data: coursesData,
    isLoading: isCoursesLoading,
    refetch: refetchCourses,
    isFetching,
  } = useQuery({
    queryKey: ['dept-courses', departmentId, selectedSemester, selectedType, search, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
      });

      // When in 'all' view with roadmap, fetch complete catalog up to 100 courses
      if (selectedSemester === 'all') {
        params.append('limit', '100');
        params.append('page', '1');
      } else {
        params.append('semester', String(selectedSemester));
        params.append('limit', '20');
        params.append('page', String(page));
      }

      if (selectedType !== 'all') {
        params.append('courseType', selectedType);
      }

      if (search) {
        params.append('search', search);
      }

      const res = await api.get(`/courses?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const coursesList = Array.isArray(coursesData)
    ? coursesData
    : coursesData?.items || coursesData?.data || [];
  const totalCourses = coursesData?.total ?? coursesList.length;
  const totalPages = Math.max(1, Math.ceil(totalCourses / 20));

  // Partition courses by semester for Roadmap view
  const coursesBySemester = useMemo(() => {
    const map = {};
    for (let i = 1; i <= 8; i++) {
      map[i] = [];
    }
    coursesList.forEach((c) => {
      const sem = c.semester || 1;
      if (!map[sem]) map[sem] = [];
      map[sem].push(c);
    });
    return map;
  }, [coursesList]);

  // Create Course Mutation
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/courses', {
        ...payload,
        departmentId: Number(departmentId),
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Course created and added to semester curriculum!');
      setIsAddModalOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['dept-courses'] });
      queryClient.invalidateQueries({ queryKey: ['dept-courses-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dept-telemetry'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to create course.');
    },
  });

  // Update Course Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.put(`/courses/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Course specifications and semester updated successfully!');
      setEditingCourse(null);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['dept-courses'] });
      queryClient.invalidateQueries({ queryKey: ['dept-courses-summary'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update course.');
    },
  });

  const resetForm = () => {
    setCourseForm({
      courseCode: '',
      title: '',
      creditHours: 3,
      lectureHours: 3,
      labHours: 0,
      semester: selectedSemester !== 'all' ? Number(selectedSemester) : 1,
      courseType: 'Core',
      description: '',
    });
  };

  const openAddModalForSemester = (sem = 1) => {
    setEditingCourse(null);
    setCourseForm({
      courseCode: '',
      title: '',
      creditHours: 3,
      lectureHours: 3,
      labHours: 0,
      semester: Number(sem) || 1,
      courseType: 'Core',
      description: '',
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setCourseForm({
      courseCode: course.courseCode,
      title: course.title,
      creditHours: course.creditHours,
      lectureHours: course.lectureHours,
      labHours: course.labHours,
      semester: course.semester || 1,
      courseType: course.courseType || 'Core',
      description: course.description || '',
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!courseForm.courseCode || !courseForm.title) {
      toast.error('Course Code and Title are required.');
      return;
    }

    const payload = {
      title: courseForm.title.trim(),
      creditHours: Number(courseForm.creditHours),
      lectureHours: Number(courseForm.lectureHours),
      labHours: Number(courseForm.labHours),
      semester: Number(courseForm.semester),
      courseType: courseForm.courseType,
      description: courseForm.description,
    };

    if (editingCourse) {
      updateMutation.mutate({
        id: editingCourse.id,
        payload,
      });
    } else {
      createMutation.mutate({
        ...payload,
        courseCode: courseForm.courseCode.toUpperCase().trim(),
      });
    }
  };

  const handleRefreshAll = () => {
    refetchCourses();
    refetchSummary();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Executive Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              Department Academic Curriculum
            </span>
            <span className="text-xs text-foreground font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {deptName} • HEC Accredited
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Semester Curriculum <span className="text-gradient-primary">& Course Roadmap</span>
          </h1>
          <p className="text-sm text-foreground/80 font-medium mt-0.5">
            Manage course catalog, semester credit distribution, prerequisites, and operational lab allocations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefreshAll}
            disabled={isFetching}
            className="px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:border-primary/40 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            title="Sync Courses"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${isFetching ? 'animate-spin' : ''}`} />
            <span>{isFetching ? 'Syncing...' : 'Sync Telemetry'}</span>
          </button>

          <button
            onClick={() => openAddModalForSemester(selectedSemester !== 'all' ? selectedSemester : 1)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Course</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Quick Metrics Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Degree Load</span>
            <span className="text-xl font-extrabold text-foreground">{totalDegreeCredits} <span className="text-xs text-muted-foreground font-semibold">Cr</span></span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">130-136 Cr Degree Standard</span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Curriculum Span</span>
            <span className="text-xl font-extrabold text-foreground">{activeSemestersCount} <span className="text-xs text-muted-foreground font-semibold">Semesters</span></span>
            <span className="text-[10px] text-foreground/80 font-bold block mt-0.5">4-Year Undergraduate BS</span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/20">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Total Courses</span>
            <span className="text-xl font-extrabold text-foreground">{totalCatalogCourses || totalCourses} <span className="text-xs text-muted-foreground font-semibold">Active</span></span>
            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold block mt-0.5">Partitioned by Semester</span>
          </div>
        </div>

        <div className="bento-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Semester Average</span>
            <span className="text-xl font-extrabold text-foreground">{avgCreditsPerSemester} <span className="text-xs text-muted-foreground font-semibold">Cr / Sem</span></span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">HEC Statutory Cap: 18 Cr</span>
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
                {totalCatalogCourses || totalCourses}
              </span>
            </button>

            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const semSummary = semesterSummaryList.find((s) => Number(s.semester) === sem);
              const courseCount = semSummary ? semSummary.courseCount : 6;
              const totalCredits = semSummary ? semSummary.totalCredits : 14;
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
                      {courseCount}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        isSelected ? 'text-primary-foreground/90' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {totalCredits}Cr
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Course Type Filter Bar */}
        <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search course code (e.g. CS-201) or title..."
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

          {/* Course Type Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Type:
            </span>
            <button
              onClick={() => setSelectedType('all')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer shrink-0 ${
                selectedType === 'all'
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              All
            </button>
            {COURSE_TYPES.map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer shrink-0 ${
                  selectedType === type
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Main Content Area */}
      {isCoursesLoading ? (
        <div className="bento-card py-20 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          <span className="text-xs font-bold text-foreground">
            Loading semester curriculum telemetry...
          </span>
        </div>
      ) : coursesList.length === 0 ? (
        <div className="bento-card py-16 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto border border-border">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="text-base font-bold text-foreground">No courses found</div>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search
              ? 'No courses matched your search criteria in this semester.'
              : `No courses have been assigned to Semester ${selectedSemester} yet.`}
          </p>
          <button
            onClick={() => openAddModalForSemester(selectedSemester !== 'all' ? selectedSemester : 1)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Course to Semester {selectedSemester !== 'all' ? selectedSemester : 1}</span>
          </button>
        </div>
      ) : selectedSemester === 'all' && viewMode === 'roadmap' ? (
        /* ========================================================================= */
        /* VIEW MODE A: SEMESTER-BY-SEMESTER ROADMAP VIEW                            */
        /* ========================================================================= */
        <div className="space-y-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const semCourses = coursesBySemester[sem] || [];
            const semSummary = semesterSummaryList.find((s) => Number(s.semester) === sem);
            const totalCredits = semCourses.reduce((acc, c) => acc + (c.creditHours || 0), 0);
            const isCollapsed = collapsedSemesters[sem];

            if (semCourses.length === 0 && search) return null;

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
                          {totalCredits} Credits Total
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                        {semCourses.length} accredited courses • Verified for degree progression
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    <button
                      onClick={() => openAddModalForSemester(sem)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Course</span>
                    </button>
                  </div>
                </div>

                {/* Semester Courses Table */}
                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/10 text-muted-foreground font-bold">
                          <th className="py-3 px-4">Code</th>
                          <th className="py-3 px-4">Course Title & Scope</th>
                          <th className="py-3 px-4 text-center">Type</th>
                          <th className="py-3 px-4 text-center">Credit Hours</th>
                          <th className="py-3 px-4 text-center">Lec / Lab</th>
                          <th className="py-3 px-4 text-center">Active Sections</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {semCourses.map((course) => {
                          const typeMeta = getTypeBadge(course.courseType);
                          const TypeIcon = typeMeta.icon;

                          return (
                            <tr
                              key={course.id}
                              className="hover:bg-muted/30 transition-colors group"
                            >
                              <td className="py-3.5 px-4 font-mono font-bold text-primary">
                                {course.courseCode}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-bold text-foreground text-xs">
                                  {course.title}
                                </div>
                                {course.description && (
                                  <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-md mt-0.5 font-medium">
                                    {course.description}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.classes}`}
                                >
                                  <TypeIcon className="w-3 h-3" />
                                  <span>{typeMeta.label}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-center font-extrabold text-foreground">
                                {course.creditHours} Cr
                              </td>
                              <td className="py-3.5 px-4 text-center text-muted-foreground font-mono font-medium">
                                {course.lectureHours}L / {course.labHours}P
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                  <Layers className="w-3 h-3" />
                                  <span>{course.sectionCount ?? 0}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => openEditModal(course)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-primary" />
                                  <span>Edit</span>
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
                  Showing all {coursesList.length} courses registered for this academic tier.
                </p>
              </div>

              <button
                onClick={() => openAddModalForSemester(selectedSemester)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground flex items-center gap-1.5 shadow-md shadow-primary/20 hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Add Course to Sem&nbsp;{selectedSemester}</span>
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-muted-foreground font-bold">
                  <th className="py-3.5 px-4 whitespace-nowrap w-24">Semester</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Code</th>
                  <th className="py-3.5 px-4">Course Title & Scope</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Type</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Credit Hours</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Lec / Lab</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Active Sections</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {coursesList.map((course) => {
                  const typeMeta = getTypeBadge(course.courseType);
                  const TypeIcon = typeMeta.icon;

                  return (
                    <tr key={course.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="py-3.5 px-4 font-bold text-foreground whitespace-nowrap w-24">
                        <span className="inline-flex items-center justify-center whitespace-nowrap px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-black text-xs border border-primary/20">
                          Sem&nbsp;{course.semester || 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-primary">
                        {course.courseCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground text-xs">{course.title}</div>
                        {course.description && (
                          <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-md mt-0.5 font-medium">
                            {course.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.classes}`}
                        >
                          <TypeIcon className="w-3 h-3" />
                          <span>{typeMeta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-extrabold text-foreground">
                        {course.creditHours} Cr
                      </td>
                      <td className="py-3.5 px-4 text-center text-muted-foreground font-mono font-medium">
                        {course.lectureHours}L / {course.labHours}P
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <Layers className="w-3 h-3" />
                          <span>{course.sectionCount ?? 0}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => openEditModal(course)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-primary" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer (for detailed table view) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-card">
              <span className="text-xs font-medium text-muted-foreground">
                Page <span className="font-bold text-foreground">{page}</span> of{' '}
                <span className="font-bold text-foreground">{totalPages}</span> ({totalCourses} courses)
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

      {/* 5. Add / Edit Course Modal - Pure White Dialogue with Semester Selector */}
      {(isAddModalOpen || editingCourse) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl space-y-6 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingCourse ? 'Edit Department Course' : 'Add Department Course'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {deptName} • Assigned to Semester {courseForm.semester}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingCourse(null);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Semester & Course Type Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-purple-600" />
                    Target Semester
                  </label>
                  <select
                    value={courseForm.semester}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, semester: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s} ({s % 2 === 1 ? 'Fall' : 'Spring'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-purple-600" />
                    Course Category
                  </label>
                  <select
                    value={courseForm.courseType}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, courseType: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  >
                    <option value="Core">Core Academic Discipline</option>
                    <option value="Lab">Practical / Laboratory</option>
                    <option value="General">General Education / Humanities</option>
                    <option value="Elective">Elective Specialization</option>
                    <option value="Project">Final Year Project / Capstone</option>
                  </select>
                </div>
              </div>

              {/* Code & Credit Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Course Code</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingCourse}
                    placeholder="e.g. CS-301"
                    value={courseForm.courseCode}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, courseCode: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 bg-white text-slate-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Credit Hours</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.creditHours}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, creditHours: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures and Algorithm Analysis"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Lecture Hours / Week</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={courseForm.lectureHours}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, lectureHours: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-900">Lab Hours / Week</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={courseForm.labHours}
                    onChange={(e) => setCourseForm({ ...courseForm, labHours: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900">
                  Course Description & Curriculum Scope
                </label>
                <textarea
                  rows="3"
                  placeholder="Foundational topics, lab practice outline, learning objectives..."
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 resize-none font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingCourse
                    ? 'Update Course'
                    : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
