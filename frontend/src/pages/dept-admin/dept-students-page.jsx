import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api, unwrapPaginatedResponse } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { getErrorMessage } from '../../lib/error-utils';
import {
  GraduationCap,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export default function DeptStudentsPage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId ?? null;
  const deptName = user?.departmentName || 'Department';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Fetch Department Students
  const {
    data: studentsData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dept-students', departmentId, page, search, semesterFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (semesterFilter) params.append('semester', semesterFilter);
      if (statusFilter) params.append('status', statusFilter);
      const res = await api.get(`/students?${params.toString()}`);
      return unwrapPaginatedResponse(res, 10);
    },
    enabled: Boolean(departmentId),
    placeholderData: keepPreviousData,
    staleTime: 30000,
  });

  const studentsList = studentsData?.items || [];
  const pagination = studentsData?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
  const totalStudents = pagination.total;
  const totalPages = pagination.totalPages;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const getAcademicStanding = (cgpa, currentSemester) => {
    const hasCgpa = cgpa !== null && cgpa !== undefined && Number(cgpa) > 0;
    const val = Number(cgpa) || 0;
    if (!hasCgpa && Number(currentSemester || 1) <= 1) {
      return {
        label: 'Fresh Intake',
        badgeColor: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
        icon: Sparkles,
      };
    }
    if (val >= 3.5) {
      return {
        label: "Dean's Honor Roll",
        badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        icon: Sparkles,
      };
    }
    if (val >= 2.0) {
      return {
        label: 'Good Standing',
        badgeColor: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
        icon: CheckCircle2,
      };
    }
    return {
      label: 'Academic Warning',
      badgeColor: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
      icon: AlertCircle,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bento-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Department Cohorts
              </span>
              <span className="text-xs text-muted-foreground font-mono">{deptName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Department Student Roster
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Active student enrollment, cumulative CGPA progression, and academic standing for {deptName}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="btn-icon"
              title="Refresh Student Roster"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-6 pt-5 border-t border-border flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by roll number, name, or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="input-pro pl-10 pr-4 text-xs"
              />
            </div>
            <button
              type="submit"
              className="btn-secondary"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value);
                setPage(1);
              }}
              className="input-pro w-auto text-xs cursor-pointer"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-pro w-auto text-xs cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="graduated">Graduated</option>
            </select>

            {(search || semesterFilter || statusFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchInput('');
                  setSemesterFilter('');
                  setStatusFilter('');
                  setPage(1);
                }}
                className="btn-ghost"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bento-card p-0 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Loading student roster...</span>
          </div>
        ) : studentsList.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-muted-foreground mx-auto" />
            <div className="text-sm font-semibold text-foreground">No student records found</div>
            <div className="text-xs text-muted-foreground">
              {search || semesterFilter || statusFilter
                ? 'Try adjusting your search criteria.'
                : 'No students enrolled in this department yet.'}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-medium">
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Program / Term</th>
                  <th className="py-3 px-4 text-center">CGPA</th>
                  <th className="py-3 px-4">Academic Standing</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isError && (
                  <tr>
                    <td colSpan={6} className="py-10 px-4 text-center space-y-2">
                      <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
                      <p className="text-sm font-bold text-foreground">Unable to load student roster</p>
                      <p className="text-xs text-muted-foreground">
                        {getErrorMessage(error, 'Failed to fetch department students.')}
                      </p>
                      <button type="button" onClick={() => refetch()} className="btn-secondary btn-sm">
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isError && studentsList.map((stu) => {
                  const standing = getAcademicStanding(stu.cgpa, stu.currentSemester);
                  const StandingIcon = standing.icon;

                  return (
                    <tr key={stu.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-primary">
                          {stu.rollNumber}
                        </span>
                        {stu.registrationNo && (
                          <div className="text-[10px] text-muted-foreground font-mono">
                            {stu.registrationNo}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground">
                          {stu.firstName} {stu.lastName}
                        </div>
                        <div className="text-[11px] text-muted-foreground">{stu.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-foreground">{stu.programName || 'Degree Program'}</div>
                        <div className="text-[11px] text-muted-foreground">
                          Semester {stu.currentSemester}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold font-mono text-sm">
                        {stu.cgpa !== null && stu.cgpa !== undefined && Number(stu.cgpa) > 0
                          ? Number(stu.cgpa).toFixed(2)
                          : Number(stu.currentSemester || 1) <= 1
                          ? 'New'
                          : '0.00'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${standing.badgeColor}`}
                        >
                          <StandingIcon className="w-3 h-3" />
                          <span>{standing.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                            stu.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {stu.status}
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
          <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-card">
            <span className="text-xs text-muted-foreground">
              Page <span className="font-semibold text-foreground">{page}</span> of{' '}
              <span className="font-semibold text-foreground">{totalPages}</span> ({totalStudents} students)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-icon-sm"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-icon-sm"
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
