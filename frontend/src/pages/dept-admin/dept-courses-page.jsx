import { useState } from 'react';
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
} from 'lucide-react';
import { toast } from 'sonner';

export default function DeptCoursesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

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
    description: '',
  });

  // Query Courses for this Department
  const {
    data: coursesData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-courses', departmentId, page, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      const res = await api.get(`/courses?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const coursesList = Array.isArray(coursesData)
    ? coursesData
    : coursesData?.items || coursesData?.data || [];
  const totalCourses = coursesData?.total ?? coursesList.length;
  const totalPages = Math.max(1, Math.ceil(totalCourses / 10));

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
      toast.success('Course created and added to department curriculum!');
      setIsAddModalOpen(false);
      setCourseForm({
        courseCode: '',
        title: '',
        creditHours: 3,
        lectureHours: 3,
        labHours: 0,
        description: '',
      });
      queryClient.invalidateQueries({ queryKey: ['dept-courses'] });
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
      toast.success('Course specifications updated successfully!');
      setEditingCourse(null);
      queryClient.invalidateQueries({ queryKey: ['dept-courses'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update course.');
    },
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setCourseForm({
      courseCode: course.courseCode,
      title: course.title,
      creditHours: course.creditHours,
      lectureHours: course.lectureHours,
      labHours: course.labHours,
      description: course.description || '',
    });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!courseForm.courseCode || !courseForm.title) {
      toast.error('Course Code and Title are required.');
      return;
    }
    if (editingCourse) {
      updateMutation.mutate({
        id: editingCourse.id,
        payload: {
          title: courseForm.title,
          creditHours: Number(courseForm.creditHours),
          lectureHours: Number(courseForm.lectureHours),
          labHours: Number(courseForm.labHours),
          description: courseForm.description,
        },
      });
    } else {
      createMutation.mutate({
        courseCode: courseForm.courseCode.toUpperCase().trim(),
        title: courseForm.title.trim(),
        creditHours: Number(courseForm.creditHours),
        lectureHours: Number(courseForm.lectureHours),
        labHours: Number(courseForm.labHours),
        description: courseForm.description,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-600 border border-purple-200 dark:border-purple-800">
                Department Curriculum
              </span>
              <span className="text-xs text-muted-foreground font-mono">{deptName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Department Courses
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Accredited degree courses, syllabus schemas, and section allocations for {deptName}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl border border-border bg-white dark:bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
              title="Refresh Courses"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                setEditingCourse(null);
                setCourseForm({
                  courseCode: '',
                  title: '',
                  creditHours: 3,
                  lectureHours: 3,
                  labHours: 0,
                  description: '',
                });
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Department Course</span>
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
                placeholder="Search by code (e.g. CS-101) or title..."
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

      {/* Courses Table */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Loading department course catalog...</span>
          </div>
        ) : coursesList.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-muted-foreground mx-auto" />
            <div className="text-sm font-semibold text-foreground">No courses found</div>
            <div className="text-xs text-muted-foreground">
              {search ? 'Try adjusting your search criteria.' : 'No courses have been added to this department yet.'}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-medium">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Course Title</th>
                  <th className="py-3 px-4 text-center">Credit Hours</th>
                  <th className="py-3 px-4 text-center">Lec / Lab</th>
                  <th className="py-3 px-4 text-center">Active Sections</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {coursesList.map((course) => (
                  <tr key={course.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-primary">
                      {course.courseCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-foreground">{course.title}</div>
                      {course.description && (
                        <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-md">
                          {course.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-foreground">
                      {course.creditHours} Cr
                    </td>
                    <td className="py-3.5 px-4 text-center text-muted-foreground font-mono">
                      {course.lectureHours}L / {course.labHours}P
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                        <Layers className="w-3 h-3" />
                        <span>{course.sectionCount ?? 0}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openEditModal(course)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-white dark:bg-card">
            <span className="text-xs text-muted-foreground">
              Page <span className="font-semibold text-foreground">{page}</span> of{' '}
              <span className="font-semibold text-foreground">{totalPages}</span> ({totalCourses} courses)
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

      {/* Add / Edit Course Modal - Pure White Dialogue */}
      {(isAddModalOpen || editingCourse) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-card border border-border p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    {editingCourse ? 'Edit Department Course' : 'Add Department Course'}
                  </h3>
                  <p className="text-xs text-muted-foreground">{deptName}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingCourse(null);
                }}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Course Code</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingCourse}
                    placeholder="e.g. CS-310"
                    value={courseForm.courseCode}
                    onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Credit Hours</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.creditHours}
                    onChange={(e) => setCourseForm({ ...courseForm, creditHours: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Artificial Intelligence & Expert Systems"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Lecture Hours / Week</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={courseForm.lectureHours}
                    onChange={(e) => setCourseForm({ ...courseForm, lectureHours: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Lab Hours / Week</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={courseForm.labHours}
                    onChange={(e) => setCourseForm({ ...courseForm, labHours: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Course Description & Syllabus Scope</label>
                <textarea
                  rows="3"
                  placeholder="Detailed course scope, foundational topics, and laboratory work..."
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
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
