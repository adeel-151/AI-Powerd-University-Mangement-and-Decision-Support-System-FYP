import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  BookOpen,
  Search,
  Plus,
  GraduationCap,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Mail,
  Phone,
  Briefcase,
  Layers,
  X,
  Eye,
  Building,
} from 'lucide-react';
import { toast } from 'sonner';

export default function TeachersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDesignation, setSelectedDesignation] = useState('');
  const [page, setPage] = useState(1);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);

  // New Faculty Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '+92-300-',
    employeeId: '',
    departmentId: 1,
    designation: 'Assistant Professor',
    qualification: 'Ph.D. in Computer Science',
    specialization: 'Artificial Intelligence & Data Systems',
    password: 'Password123!',
  });

  // Query Teachers
  const {
    data: responseData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['teachers-directory', page, search, selectedDept, selectedDesignation],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (selectedDept) params.append('departmentId', selectedDept);
      if (selectedDesignation) params.append('designation', selectedDesignation);

      const res = await api.get(`/teachers?${params.toString()}`);
      return res;
    },
    keepPreviousData: true,
  });

  // Query Departments for dropdown filter
  const { data: departmentsData } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data || [];
    },
  });

  const teachersList = responseData?.data || [];
  const pagination = responseData?.pagination || { total: 0, totalPages: 1 };
  const departments = departmentsData || [];

  const handleOpenDetails = (teacher) => {
    setSelectedTeacher(teacher);
    setIsDetailsOpen(true);
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    try {
      // 1. Create User
      const userRes = await api.post('/users', {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phoneNumber: formData.phoneNumber,
        roles: ['teacher'],
      });

      const newUserId = userRes.data?.id;

      // 2. Create Faculty Profile
      await api.post('/teachers', {
        userId: newUserId,
        employeeId: formData.employeeId,
        departmentId: Number(formData.departmentId),
        designation: formData.designation,
        qualification: formData.qualification,
        specialization: formData.specialization,
        status: 'active',
      });

      toast.success(`Faculty profile created for Prof. ${formData.firstName} ${formData.lastName}!`);
      setIsOnboardModalOpen(false);
      queryClient.invalidateQueries(['teachers-directory']);

      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '+92-300-',
        employeeId: '',
        departmentId: 1,
        designation: 'Assistant Professor',
        qualification: 'Ph.D. in Computer Science',
        specialization: 'Artificial Intelligence & Data Systems',
        password: 'Password123!',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to onboard faculty member.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Faculty <span className="text-gradient-primary">Directory</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Academic professors, department allocations, and teaching specializations. Total: {pagination.total} faculty members.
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
            onClick={() => setIsOnboardModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Onboard Faculty Member</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bento-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input (6 cols) */}
        <div className="lg:col-span-6 relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by professor name, employee ID, or specialization..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
          />
        </div>

        {/* Department Filter (3 cols) */}
        <div className="lg:col-span-3">
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Academic Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Designation Filter (3 cols) */}
        <div className="lg:col-span-3">
          <select
            value={selectedDesignation}
            onChange={(e) => {
              setSelectedDesignation(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Designations</option>
            <option value="Professor">Professor</option>
            <option value="Associate Professor">Associate Professor</option>
            <option value="Assistant Professor">Assistant Professor</option>
            <option value="Lecturer">Lecturer</option>
          </select>
        </div>
      </div>

      {/* Teachers Data Table */}
      <div className="bento-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/30 border-b border-border/80 text-muted-foreground uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Faculty Member</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Department & Rank</th>
                <th className="py-3 px-4">Research Specialization</th>
                <th className="py-3 px-4 text-center">Assigned Sections</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading faculty records...</span>
                  </td>
                </tr>
              ) : teachersList.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted-foreground">
                    <BookOpen className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="font-semibold text-sm">No faculty members found</p>
                    <p className="text-xs">Adjust search filters or onboard new professors.</p>
                  </td>
                </tr>
              ) : (
                teachersList.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {teacher.firstName?.[0] || 'T'}
                          {teacher.lastName?.[0] || ''}
                        </div>
                        <div className="overflow-hidden">
                          <p className="font-bold text-foreground text-xs truncate">
                            {teacher.designation?.startsWith('Prof') ? '' : 'Prof. '}
                            {teacher.fullName || `${teacher.firstName} ${teacher.lastName}`}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate font-mono">
                            {teacher.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-foreground">
                      {teacher.employeeId}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground text-xs">
                        {teacher.designation || 'Professor'}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {teacher.departmentName || 'Computer Science'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[11px] bg-card border border-border text-foreground/90 truncate max-w-[200px]">
                        {teacher.specialization || 'Distributed Systems'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 font-mono">
                        {teacher.assignedSectionsCount || 1} Active
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetails(teacher)}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-semibold hover:border-primary hover:text-primary transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Profile</span>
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

      {/* Faculty Details Modal */}
      {isDetailsOpen && selectedTeacher && (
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
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-purple-500/20">
                {selectedTeacher.firstName?.[0]}
                {selectedTeacher.lastName?.[0]}
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-foreground">{selectedTeacher.fullName}</h3>
                <p className="text-xs text-muted-foreground font-mono">{selectedTeacher.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-bold text-primary font-mono">{selectedTeacher.employeeId}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">{selectedTeacher.designation}</span>
                </div>
              </div>
            </div>

            {/* Academic Credentials */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Academic Profile</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Highest Qualification:</span>
                  <p className="font-semibold mt-0.5">{selectedTeacher.qualification || 'Ph.D. in Computer Science'}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Specialization:</span>
                  <p className="font-semibold mt-0.5">{selectedTeacher.specialization || 'Distributed Computing'}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Assigned Department:</span>
                  <p className="font-semibold mt-0.5">{selectedTeacher.departmentName || 'Computer Science'}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-card border border-border">
                  <span className="text-muted-foreground">Teaching Status:</span>
                  <p className="font-semibold text-emerald-400 capitalize mt-0.5">{selectedTeacher.status || 'Active'}</p>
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

      {/* Onboard Faculty Member Modal */}
      {isOnboardModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsOnboardModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight">Onboard New Faculty Member</h3>
              <p className="text-xs text-muted-foreground">
                Registers user identity, security role, and academic departmental allocation.
              </p>
            </div>

            <form onSubmit={handleCreateTeacher} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">First Name</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="e.g. Tariq"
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
                    placeholder="e.g. Mahmood"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Faculty Institutional Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. dr.tariq@unismart.edu"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    placeholder="EMP-CS-105"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Academic Rank / Designation</label>
                  <select
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none cursor-pointer"
                  >
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Lecturer">Lecturer</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Highest Degree</label>
                  <input
                    type="text"
                    required
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="Ph.D. in Computer Science"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Research Specialization</label>
                <input
                  type="text"
                  required
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  placeholder="e.g. Distributed Databases, Machine Learning"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 transition-all cursor-pointer"
                >
                  Confirm & Onboard Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
