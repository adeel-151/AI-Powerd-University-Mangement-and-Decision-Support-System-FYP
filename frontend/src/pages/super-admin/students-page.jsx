import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  Users,
  Search,
  Filter,
  Plus,
  GraduationCap,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  X,
  Phone,
  Mail,
  Calendar,
  BookOpen,
  Award,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);

  // New Student Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '+92-300-',
    rollNumber: '',
    registrationNo: '',
    programId: 1,
    currentSemester: 1,
    cgpa: 3.5,
    password: 'Password123!',
  });

  // Query Students with dynamic filters
  const {
    data: responseData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['students-directory', page, search, selectedProgram, selectedSemester, selectedStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (selectedProgram) params.append('programId', selectedProgram);
      if (selectedSemester) params.append('semester', selectedSemester);
      if (selectedStatus) params.append('status', selectedStatus);

      const res = await api.get(`/students?${params.toString()}`);
      return res;
    },
    keepPreviousData: true,
  });

  // Query Programs for dropdown filter
  const { data: programsData } = useQuery({
    queryKey: ['programs-list'],
    queryFn: async () => {
      const res = await api.get('/programs');
      return res.data || [];
    },
  });

  // Query Academic Summary when student modal is opened
  const { data: academicSummary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['student-summary', selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return null;
      const res = await api.get(`/students/${selectedStudent.id}/academic-summary`);
      return res.data;
    },
    enabled: Boolean(selectedStudent?.id && isDetailsOpen),
  });

  const studentsList = responseData?.data || [];
  const pagination = responseData?.pagination || { total: 0, totalPages: 1 };
  const programs = programsData || [];

  const handleOpenDetails = (student) => {
    setSelectedStudent(student);
    setIsDetailsOpen(true);
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      // 1. Create Core User
      const userRes = await api.post('/users', {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phoneNumber: formData.phoneNumber,
        roles: ['student'],
      });

      const newUserId = userRes.data?.id;

      // 2. Create Student Academic Profile
      await api.post('/students', {
        userId: newUserId,
        rollNumber: formData.rollNumber,
        registrationNo: formData.registrationNo,
        programId: Number(formData.programId),
        currentSemester: Number(formData.currentSemester),
        cgpa: Number(formData.cgpa),
        status: 'active',
      });

      toast.success(`Student profile created successfully for ${formData.firstName} ${formData.lastName}!`);
      setIsEnrollModalOpen(false);
      queryClient.invalidateQueries(['students-directory']);
      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '+92-300-',
        rollNumber: '',
        registrationNo: '',
        programId: 1,
        currentSemester: 1,
        cgpa: 3.5,
        password: 'Password123!',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to enroll student.');
    }
  };

  const getCgpaBadge = (cgpa) => {
    const val = Number(cgpa) || 0;
    if (val >= 3.5) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    if (val >= 3.0) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    if (val >= 2.5) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
        {val.toFixed(2)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Student <span className="text-gradient-primary">Directory</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage student admissions, academic standing, and semester records. Total: {pagination.total} registered.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin text-primary' : ''}`} />
          </button>

          <button
            onClick={() => setIsEnrollModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll New Student</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bento-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input (5 cols) */}
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, roll no, registration or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
          />
        </div>

        {/* Program Filter (3 cols) */}
        <div className="lg:col-span-3">
          <select
            value={selectedProgram}
            onChange={(e) => {
              setSelectedProgram(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Degree Programs</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Semester Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedSemester}
            onChange={(e) => {
              setSelectedSemester(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={sem}>
                Semester {sem}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="graduated">Graduated</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bento-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/30 border-b border-border/80 text-muted-foreground uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Student Identity</th>
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Program & Term</th>
                <th className="py-3 px-4 text-center">CGPA</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading student records...</span>
                  </td>
                </tr>
              ) : studentsList.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    <Users className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="font-semibold text-sm">No students match current search filters</p>
                    <p className="text-xs">Try clearing filters or search keywords.</p>
                  </td>
                </tr>
              ) : (
                studentsList.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {student.firstName?.[0] || 'S'}
                          {student.lastName?.[0] || ''}
                        </div>
                        <div className="overflow-hidden">
                          <p className="font-bold text-foreground text-xs truncate">
                            {student.fullName || `${student.firstName} ${student.lastName}`}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate font-mono">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <div className="text-xs font-bold text-foreground">{student.rollNumber}</div>
                      <div className="text-[11px] text-muted-foreground">{student.registrationNo}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground text-xs">
                        {student.programCode || 'BSCS'}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Semester {student.currentSemester} • {student.departmentName || 'Computer Science'}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {getCgpaBadge(student.cgpa)}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize
                        ${
                          student.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : student.status === 'suspended'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetails(student)}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-semibold hover:border-primary hover:text-primary transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border/80 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing Page <span className="font-bold text-foreground">{page}</span> of{' '}
            <span className="font-bold text-foreground">{pagination.totalPages || 1}</span> ({pagination.total} records)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg bg-card border border-border hover:bg-muted disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= (pagination.totalPages || 1)}
              className="p-1.5 rounded-lg bg-card border border-border hover:bg-muted disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Student Details Slide-Over / Modal */}
      {isDetailsOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-6 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsDetailsOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Profile Overview */}
            <div className="flex items-center gap-4 border-b border-border/60 pb-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-primary/20">
                {selectedStudent.firstName?.[0]}
                {selectedStudent.lastName?.[0]}
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-foreground">{selectedStudent.fullName}</h3>
                <p className="text-xs text-muted-foreground font-mono">{selectedStudent.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-bold text-primary font-mono">{selectedStudent.rollNumber}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">{selectedStudent.programName || 'BS Computer Science'}</span>
                </div>
              </div>
            </div>

            {/* Key Academic Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-muted/30">
                <span className="text-[10px] text-muted-foreground font-semibold uppercase">Cumulative GPA</span>
                <div className="text-xl font-extrabold text-foreground mt-0.5">{selectedStudent.cgpa}</div>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <span className="text-[10px] text-muted-foreground font-semibold uppercase">Current Term</span>
                <div className="text-xl font-extrabold text-foreground mt-0.5">Semester {selectedStudent.currentSemester}</div>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <span className="text-[10px] text-muted-foreground font-semibold uppercase">Account Status</span>
                <div className="text-sm font-bold text-emerald-400 capitalize mt-1.5">{selectedStudent.status}</div>
              </div>
            </div>

            {/* Contact & Registration Information */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Institutional Records</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Registration Number:</span>
                  <p className="font-mono font-semibold mt-0.5">{selectedStudent.registrationNo}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Phone Contact:</span>
                  <p className="font-semibold mt-0.5">{selectedStudent.phoneNumber || '+92-300-XXXXXXX'}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Admission Date:</span>
                  <p className="font-semibold mt-0.5">{selectedStudent.admissionDate || '2022-09-01'}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Department:</span>
                  <p className="font-semibold mt-0.5">{selectedStudent.departmentName || 'Computer Science'}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="px-4 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enroll New Student Modal */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsEnrollModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight">Admit New Undergraduate Student</h3>
              <p className="text-xs text-muted-foreground">
                Creates the unified security user and binds their academic department profile.
              </p>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">First Name</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="e.g. Adeel"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Last Name</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="e.g. Ahmad"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">University Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. student.name@unismart.edu"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Roll Number</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                    placeholder="BSCS-F26-042"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Registration No.</label>
                  <input
                    type="text"
                    required
                    value={formData.registrationNo}
                    onChange={(e) => setFormData({ ...formData, registrationNo: e.target.value })}
                    placeholder="REG-2026-CS-042"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Degree Program</label>
                  <select
                    value={formData.programId}
                    onChange={(e) => setFormData({ ...formData, programId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none cursor-pointer"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Starting Semester</label>
                  <select
                    value={formData.currentSemester}
                    onChange={(e) => setFormData({ ...formData, currentSemester: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 transition-all cursor-pointer"
                >
                  Confirm & Admit Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
