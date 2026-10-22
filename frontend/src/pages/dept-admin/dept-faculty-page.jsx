import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  Phone,
  GraduationCap,
  Layers,
  Award,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export default function DeptFacultyPage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Fetch Department Faculty
  const {
    data: teachersData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-faculty', departmentId, page, search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      const res = await api.get(`/teachers?${params.toString()}`);
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const facultyList = Array.isArray(teachersData)
    ? teachersData
    : teachersData?.items || teachersData?.data || [];
  const totalFaculty = teachersData?.total ?? facultyList.length;
  const totalPages = Math.max(1, Math.ceil(totalFaculty / 10));

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                Department Faculty
              </span>
              <span className="text-xs text-muted-foreground font-mono">{deptName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Faculty Directory & Workload Monitor
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Active professors, lecturers, assigned section commitments, and statutory university workload hours.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl border border-border bg-white dark:bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
              title="Refresh Faculty List"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-6 pt-5 border-t border-border flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search faculty by name, employee ID, or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="on_leave">On Leave</option>
              <option value="resigned">Resigned</option>
            </select>

            {(search || statusFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchInput('');
                  setStatusFilter('');
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Faculty Cards / Table */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Loading faculty directory...</span>
          </div>
        ) : facultyList.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users className="w-8 h-8 text-muted-foreground mx-auto" />
            <div className="text-sm font-semibold text-foreground">No faculty records found</div>
            <div className="text-xs text-muted-foreground">
              {search || statusFilter
                ? 'Try adjusting your search filters.'
                : 'No teachers assigned to this department.'}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-medium">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Designation & ID</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4 text-center">Sections</th>
                  <th className="py-3 px-4">Workload Distribution</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {facultyList.map((faculty) => {
                  const currentHours = Number(faculty.currentWorkloadHours) || 0;
                  const maxHours = Number(faculty.maxWorkloadHours) || 15;
                  const percent = Math.min(100, Math.round((currentHours / maxHours) * 100));
                  const isOverloaded = currentHours > maxHours;

                  return (
                    <tr key={faculty.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800">
                            {faculty.firstName?.[0] || 'T'}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">
                              {faculty.fullName || `${faculty.firstName} ${faculty.lastName}`}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {faculty.specialization || faculty.qualification || 'Computer Science'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-foreground">{faculty.designation}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {faculty.employeeId}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span>{faculty.email}</span>
                        </div>
                        {faculty.phoneNumber && (
                          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] mt-0.5 font-mono">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{faculty.phoneNumber}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                          <Layers className="w-3 h-3" />
                          <span>{faculty.assignedSectionsCount || 0}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className={isOverloaded ? 'font-bold text-rose-600' : 'text-foreground'}>
                              {currentHours} hrs
                            </span>
                            <span className="text-muted-foreground">/ {maxHours} max hrs</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverloaded
                                  ? 'bg-rose-500'
                                  : percent >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(4, percent)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            faculty.status === 'active'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-muted text-muted-foreground border border-border'
                          }`}
                        >
                          {faculty.status === 'active' ? (
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          ) : (
                            <AlertTriangle className="w-2.5 h-2.5" />
                          )}
                          <span>{faculty.status}</span>
                        </span>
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
              <span className="font-semibold text-foreground">{totalPages}</span> ({totalFaculty} faculty)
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
    </div>
  );
}
