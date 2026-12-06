import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api, { unwrapApiData, unwrapPaginatedResponse } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import {
  BookOpen,
  Layers,
  Building,
  Plus,
  Search,
  Users,
  CheckCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export default function AcademicsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('courses'); // 'courses' | 'sections' | 'departments' | 'faculties'
  const [search, setSearch] = useState('');

  // Modals state
  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);

  // New Course Form State
  const [courseForm, setCourseForm] = useState({
    departmentId: '',
    courseCode: '',
    title: '',
    creditHours: 3,
    lectureHours: 3,
    labHours: 0,
    description: '',
  });

  // New Section Form State
  const [sectionForm, setSectionForm] = useState({
    courseId: '',
    sessionId: '',
    teacherId: '',
    sectionName: 'A',
    maxCapacity: 50,
    status: 'open',
  });

  // 1. Fetch Courses
  const {
    data: coursesData,
    isLoading: isCoursesLoading,
    isError: isCoursesError,
    error: coursesError,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['admin-courses', search],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '50' });
      if (search) params.append('search', search);
      const res = await api.get(`/courses?${params.toString()}`);
      return unwrapPaginatedResponse(res, 50).items;
    },
  });

  // 2. Fetch Sections
  const {
    data: sectionsData,
    isLoading: isSectionsLoading,
    isError: isSectionsError,
    error: sectionsError,
    refetch: refetchSections,
  } = useQuery({
    queryKey: ['admin-sections'],
    queryFn: async () => {
      const res = await api.get('/sections?limit=50');
      return unwrapPaginatedResponse(res, 50).items;
    },
  });

  // 3. Fetch Departments
  const { data: departmentsData } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
  });

  // 4. Fetch Faculties
  const { data: facultiesData } = useQuery({
    queryKey: ['admin-faculties'],
    queryFn: async () => {
      const res = await api.get('/faculties');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
  });

  // 5. Fetch Teachers & Academic Sessions (for section assignment)
  const { data: teachersData } = useQuery({
    queryKey: ['teachers-simple-list'],
    queryFn: async () => {
      const res = await api.get('/teachers?limit=100');
      return unwrapPaginatedResponse(res, 100).items;
    },
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['admin-sessions-list'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      const items = unwrapApiData(res, []);
      return Array.isArray(items) ? items : items?.items || [];
    },
  });

  const courses = coursesData || [];
  const sections = sectionsData || [];
  const departments = departmentsData || [];
  const faculties = facultiesData || [];
  const teachers = teachersData || [];
  const sessions = sessionsData || [];

  useEffect(() => {
    if (!isAddCourseModalOpen && !isAddSectionModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsAddCourseModalOpen(false);
        setIsAddSectionModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddCourseModalOpen, isAddSectionModalOpen]);

  const handleOpenCourseModal = () => {
    setCourseForm({
      departmentId: departments[0]?.id ? String(departments[0].id) : '',
      courseCode: '',
      title: '',
      creditHours: 3,
      lectureHours: 3,
      labHours: 0,
      description: '',
    });
    setIsAddCourseModalOpen(true);
  };

  const handleOpenSectionModal = () => {
    const activeSession = sessions.find((s) => s.isActive ?? s.is_active) || sessions[0];
    setSectionForm({
      courseId: courses[0]?.id ? String(courses[0].id) : '',
      sessionId: activeSession?.id ? String(activeSession.id) : '',
      teacherId: teachers[0]?.id ? String(teachers[0].id) : '',
      sectionName: 'A',
      maxCapacity: 50,
      status: 'open',
    });
    setIsAddSectionModalOpen(true);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseForm.departmentId) {
      toast.error('Please select a department.');
      return;
    }
    try {
      await api.post('/courses', {
        ...courseForm,
        departmentId: Number(courseForm.departmentId),
        creditHours: Number(courseForm.creditHours),
        lectureHours: Number(courseForm.lectureHours),
        labHours: Number(courseForm.labHours),
      });
      toast.success(`Course ${courseForm.courseCode} created successfully!`);
      setIsAddCourseModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      setCourseForm({
        departmentId: departments[0]?.id ? String(departments[0].id) : '',
        courseCode: '',
        title: '',
        creditHours: 3,
        lectureHours: 3,
        labHours: 0,
        description: '',
      });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create course.'));
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    if (!sectionForm.courseId || !sectionForm.sessionId) {
      toast.error('Please select both a course and an academic session.');
      return;
    }
    try {
      const payload = {
        courseId: Number(sectionForm.courseId),
        sessionId: Number(sectionForm.sessionId),
        sectionName: sectionForm.sectionName.trim().toUpperCase(),
        maxCapacity: Number(sectionForm.maxCapacity),
        status: sectionForm.status || 'open',
      };
      if (sectionForm.teacherId) {
        payload.teacherId = Number(sectionForm.teacherId);
      }
      await api.post('/sections', payload);
      toast.success(`Section ${payload.sectionName} created successfully!`);
      setIsAddSectionModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-sections'] });
      setSectionForm((prev) => ({
        ...prev,
        sectionName: 'A',
        maxCapacity: 50,
        status: 'open',
      }));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create section.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Catalog & <span className="text-gradient-primary">Curriculum</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage degree faculties, departments, accredited courses, and classroom sections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'courses' && (
            <button
              type="button"
              onClick={handleOpenCourseModal}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Add Accredited Course</span>
            </button>
          )}

          {activeTab === 'sections' && (
            <button
              type="button"
              onClick={handleOpenSectionModal}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Create Course Section</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-border/80 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className={`btn-tab ${activeTab === 'courses' ? 'btn-tab-active' : ''}`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Courses Catalog ({courses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sections')}
          className={`btn-tab ${activeTab === 'sections' ? 'btn-tab-active' : ''}`}
        >
          <Users className="w-4 h-4" />
          <span>Sections &amp; Capacity ({sections.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('departments')}
          className={`btn-tab ${activeTab === 'departments' ? 'btn-tab-active' : ''}`}
        >
          <Layers className="w-4 h-4" />
          <span>Departments ({departments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('faculties')}
          className={`btn-tab ${activeTab === 'faculties' ? 'btn-tab-active' : ''}`}
        >
          <Building className="w-4 h-4" />
          <span>Faculties ({faculties.length})</span>
        </button>
      </div>

      {/* TAB 1: COURSES CATALOG */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="bento-card p-4 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by course code (CS-201) or title..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>
            <span className="text-xs text-muted-foreground">
              Loaded with in-memory response caching
            </span>
          </div>

          <div className="bento-card overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/30 border-b border-border/80 text-muted-foreground uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Course Code</th>
                  <th className="py-3 px-4">Title & Syllabus</th>
                  <th className="py-3 px-4">Credit Hours</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Sections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {isCoursesLoading ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-muted-foreground">
                      <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2" />
                      <span>Loading courses...</span>
                    </td>
                  </tr>
                ) : isCoursesError ? (
                  <tr>
                    <td colSpan="5" className="py-10 text-center space-y-2 text-destructive">
                      <p className="font-semibold">{getErrorMessage(coursesError, 'Failed to load courses.')}</p>
                      <button type="button" onClick={() => refetchCourses()} className="btn-secondary btn-sm">
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-muted-foreground">
                      No courses found. Add a course to start.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => (
                    <tr key={course.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-primary">
                        {course.courseCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground text-xs">{course.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-md">
                          {course.description || 'No description provided'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted text-foreground font-mono text-[11px]">
                          <span>{course.creditHours} CR</span>
                          <span className="text-muted-foreground">({course.lectureHours}L - {course.labHours}Lab)</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {course.departmentName || '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 font-mono">
                          {course.sectionCount ?? 0} Active
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SECTIONS & CAPACITY */}
      {activeTab === 'sections' && (
        <div className="bento-card overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/30 border-b border-border/80 text-muted-foreground uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Section Name</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Assigned Instructor</th>
                <th className="py-3 px-4">Academic Session</th>
                <th className="py-3 px-4 text-center">Enrolled / Capacity</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {isSectionsLoading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading section allocations...</span>
                  </td>
                </tr>
              ) : isSectionsError ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center space-y-2 text-destructive">
                    <p className="font-semibold">{getErrorMessage(sectionsError, 'Failed to load sections.')}</p>
                    <button type="button" onClick={() => refetchSections()} className="btn-secondary btn-sm">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : sections.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    No active course sections created yet.
                  </td>
                </tr>
              ) : (
                sections.map((section) => (
                  <tr key={section.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4 font-bold font-mono text-foreground">
                      Section {section.sectionName}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-foreground text-xs">{section.courseCode}</div>
                      <div className="text-[11px] text-muted-foreground">{section.courseTitle}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground text-xs">
                        {section.teacherName || 'Unassigned'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono">
                      {section.sessionName || '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                        <span className="text-primary">{section.enrolledCount ?? 0}</span>
                        <span className="text-muted-foreground">/</span>
                        <span>{section.maxCapacity ?? 50}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 capitalize">
                        {section.status || 'open'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept) => (
            <div key={dept.id} className="bento-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-bold font-mono">
                  {dept.code}
                </span>
                <span className="text-xs text-muted-foreground">Dept ID: #{dept.id}</span>
              </div>
              <div>
                <h4 className="font-extrabold text-base text-foreground">{dept.name}</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {dept.description || 'Department under Faculty of Computing & IT'}
                </p>
              </div>
              <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                <span>Faculty: {dept.facultyName || 'Computing & IT'}</span>
                <span className="text-emerald-500 font-semibold font-mono">Active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: FACULTIES */}
      {activeTab === 'faculties' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {faculties.map((fac) => (
            <div key={fac.id} className="bento-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-400 text-xs font-bold font-mono border border-purple-500/20">
                  {fac.code}
                </span>
                <span className="text-xs text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>HEC Recognized</span>
                </span>
              </div>
              <div>
                <h4 className="font-extrabold text-lg text-foreground">{fac.name}</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {fac.description || 'Apex academic division governing technological degree programs.'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Course Modal */}
      {isAddCourseModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddCourseModalOpen(false)}
        >
          <div
            className="modal-surface w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAddCourseModalOpen(false)}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Add Accredited Course</h3>
              <p className="text-xs text-muted-foreground">
                Registers new curriculum course into university catalog with credit allocation.
              </p>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Course Code</label>
                  <input
                    type="text"
                    required
                    value={courseForm.courseCode}
                    onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. CS-305"
                    className="input-pro text-xs font-mono uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Department</label>
                  <select
                    required
                    value={courseForm.departmentId}
                    onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })}
                    className="input-pro text-xs cursor-pointer"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Course Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  placeholder="e.g. Distributed Cloud Computing"
                  className="input-pro text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Credit Hours</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.creditHours}
                    onChange={(e) => setCourseForm({ ...courseForm, creditHours: Number(e.target.value) })}
                    className="input-pro text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Lecture Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    required
                    value={courseForm.lectureHours}
                    onChange={(e) => setCourseForm({ ...courseForm, lectureHours: Number(e.target.value) })}
                    className="input-pro text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Lab Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    required
                    value={courseForm.labHours}
                    onChange={(e) => setCourseForm({ ...courseForm, labHours: Number(e.target.value) })}
                    className="input-pro text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Course Description & Syllabus</label>
                <textarea
                  rows="3"
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Outline course learning outcomes and syllabus topics..."
                  className="input-pro h-auto py-2 text-xs resize-y"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Save &amp; Publish Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Section Modal */}
      {isAddSectionModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddSectionModalOpen(false)}
        >
          <div
            className="modal-surface w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAddSectionModalOpen(false)}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Create Classroom Section</h3>
              <p className="text-xs text-muted-foreground">
                Assigns course section name, instructor allocation, and maximum student seating capacity.
              </p>
            </div>

            <form onSubmit={handleCreateSection} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Target Course</label>
                <select
                  required
                  value={sectionForm.courseId}
                  onChange={(e) => setSectionForm({ ...sectionForm, courseId: e.target.value })}
                  className="input-pro text-xs cursor-pointer"
                >
                  <option value="">Select Course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode} - {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Academic Session</label>
                <select
                  required
                  value={sectionForm.sessionId}
                  onChange={(e) => setSectionForm({ ...sectionForm, sessionId: e.target.value })}
                  className="input-pro text-xs cursor-pointer"
                >
                  <option value="">Select Academic Session</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Section Identifier</label>
                  <input
                    type="text"
                    required
                    value={sectionForm.sectionName}
                    onChange={(e) => setSectionForm({ ...sectionForm, sectionName: e.target.value.toUpperCase() })}
                    placeholder="e.g. A, B, or CS-5A"
                    className="input-pro text-xs font-mono uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Max Capacity</label>
                  <input
                    type="number"
                    min="10"
                    max="150"
                    required
                    value={sectionForm.maxCapacity}
                    onChange={(e) => setSectionForm({ ...sectionForm, maxCapacity: Number(e.target.value) })}
                    className="input-pro text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Assigned Instructor</label>
                <select
                  value={sectionForm.teacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, teacherId: e.target.value })}
                  className="input-pro text-xs cursor-pointer"
                >
                  <option value="">Unassigned (Assign Later)</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.employeeId}) - {t.designation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSectionModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Create Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
