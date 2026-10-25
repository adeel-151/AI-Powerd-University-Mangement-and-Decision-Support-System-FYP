import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  GraduationCap,
  BookOpen,
  Layers,
  Building,
  Plus,
  Search,
  RefreshCw,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
  FileText,
  ChevronRight,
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
    departmentId: 1,
    courseCode: '',
    title: '',
    creditHours: 3,
    lectureHours: 3,
    labHours: 0,
    description: '',
  });

  // New Section Form State
  const [sectionForm, setSectionForm] = useState({
    courseId: 1,
    sessionId: 1,
    teacherId: 1,
    sectionName: 'A',
    maxCapacity: 50,
    status: 'active',
  });

  // 1. Fetch Courses
  const {
    data: coursesData,
    isLoading: isCoursesLoading,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['admin-courses', search],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '20' });
      if (search) params.append('search', search);
      const res = await api.get(`/courses?${params.toString()}`);
      return res.data || [];
    },
  });

  // 2. Fetch Sections
  const {
    data: sectionsData,
    isLoading: isSectionsLoading,
    refetch: refetchSections,
  } = useQuery({
    queryKey: ['admin-sections'],
    queryFn: async () => {
      const res = await api.get('/sections?limit=20');
      return res.data || [];
    },
  });

  // 3. Fetch Departments
  const { data: departmentsData } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data || [];
    },
  });

  // 4. Fetch Faculties
  const { data: facultiesData } = useQuery({
    queryKey: ['admin-faculties'],
    queryFn: async () => {
      const res = await api.get('/faculties');
      return res.data || [];
    },
  });

  // 5. Fetch Teachers (for section assignment)
  const { data: teachersData } = useQuery({
    queryKey: ['teachers-simple-list'],
    queryFn: async () => {
      const res = await api.get('/teachers?limit=50');
      return res.data || [];
    },
  });

  const courses = coursesData || [];
  const sections = sectionsData || [];
  const departments = departmentsData || [];
  const faculties = facultiesData || [];
  const teachers = teachersData || [];

  const handleCreateCourse = async (e) => {
    e.preventDefault();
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
      queryClient.invalidateQueries(['admin-courses']);
      setCourseForm({
        departmentId: 1,
        courseCode: '',
        title: '',
        creditHours: 3,
        lectureHours: 3,
        labHours: 0,
        description: '',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to create course.');
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sections', {
        ...sectionForm,
        courseId: Number(sectionForm.courseId),
        sessionId: Number(sectionForm.sessionId),
        teacherId: Number(sectionForm.teacherId),
        maxCapacity: Number(sectionForm.maxCapacity),
      });
      toast.success(`Section ${sectionForm.sectionName} created successfully!`);
      setIsAddSectionModalOpen(false);
      queryClient.invalidateQueries(['admin-sections']);
    } catch (err) {
      toast.error(err.message || 'Failed to create section.');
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
              onClick={() => setIsAddCourseModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Accredited Course</span>
            </button>
          )}

          {activeTab === 'sections' && (
            <button
              onClick={() => setIsAddSectionModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Course Section</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-border/80 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('courses')}
          className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'courses'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Courses Catalog ({courses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('sections')}
          className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'sections'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Sections & Capacity ({sections.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('departments')}
          className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'departments'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Departments ({departments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('faculties')}
          className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'faculties'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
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
                          {course.description || 'Core Computer Science Curriculum'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted text-foreground font-mono text-[11px]">
                          <span>{course.creditHours} CR</span>
                          <span className="text-muted-foreground">({course.lectureHours}L - {course.labHours}Lab)</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {course.departmentName || 'Computer Science'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 font-mono">
                          {course.sectionCount || 1} Active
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

      {/* TAB 2: SECTIONS & CAPACITY */}
      {activeTab === 'sections' && (
        <div className="bento-card overflow-hidden">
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
                        {section.teacherName || 'Faculty Assigned'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono">
                      {section.sessionName || 'Fall 2026'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                        <span className="text-primary">{section.enrolledCount || 3}</span>
                        <span className="text-muted-foreground">/</span>
                        <span>{section.maxCapacity || 50}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 capitalize">
                        {section.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl relative border border-slate-200 text-slate-900">
            <button
              onClick={() => setIsAddCourseModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight text-slate-900">Add Accredited Course</h3>
              <p className="text-xs text-slate-500">
                Registers new curriculum course into university catalog with credit allocation.
              </p>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Course Code</label>
                  <input
                    type="text"
                    required
                    value={courseForm.courseCode}
                    onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. CS-305"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800 uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Department</label>
                  <select
                    value={courseForm.departmentId}
                    onChange={(e) => setCourseForm({ ...courseForm, departmentId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800 cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Course Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  placeholder="e.g. Distributed Cloud Computing"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Credit Hours</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.creditHours}
                    onChange={(e) => setCourseForm({ ...courseForm, creditHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Lecture Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    required
                    value={courseForm.lectureHours}
                    onChange={(e) => setCourseForm({ ...courseForm, lectureHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Lab Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    required
                    value={courseForm.labHours}
                    onChange={(e) => setCourseForm({ ...courseForm, labHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Course Description & Syllabus</label>
                <textarea
                  rows="3"
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Outline course learning outcomes and syllabus topics..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
                >
                  Save & Publish Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Section Modal */}
      {isAddSectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl relative border border-slate-200 text-slate-900">
            <button
              onClick={() => setIsAddSectionModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight text-slate-900">Create Classroom Section</h3>
              <p className="text-xs text-slate-500">
                Assigns course section name, instructor allocation, and maximum student seating capacity.
              </p>
            </div>

            <form onSubmit={handleCreateSection} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Target Course</label>
                <select
                  value={sectionForm.courseId}
                  onChange={(e) => setSectionForm({ ...sectionForm, courseId: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800 cursor-pointer"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode} - {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Section Identifier</label>
                  <input
                    type="text"
                    required
                    value={sectionForm.sectionName}
                    onChange={(e) => setSectionForm({ ...sectionForm, sectionName: e.target.value.toUpperCase() })}
                    placeholder="e.g. A, B, or CS-5A"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800 uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Max Capacity</label>
                  <input
                    type="number"
                    min="10"
                    max="150"
                    required
                    value={sectionForm.maxCapacity}
                    onChange={(e) => setSectionForm({ ...sectionForm, maxCapacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Assigned Professor</label>
                <select
                  value={sectionForm.teacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, teacherId: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs outline-none focus:border-slate-800 cursor-pointer"
                >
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
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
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
