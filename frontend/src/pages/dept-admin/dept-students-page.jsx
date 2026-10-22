import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import {
  GraduationCap,
  Search,
  RefreshCw,
  Award,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Sparkles,
} from 'lucide-react';

export default function DeptStudentsPage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Fetch Department Students
  const {
    data: studentsData,
    isLoading,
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
      return res?.data?.data || res?.data || { items: [], total: 0 };
    },
    staleTime: 30000,
  });

  const studentsList = Array.isArray(studentsData)
    ? studentsData
    : studentsData?.items || studentsData?.data || [];
  const totalStudents = studentsData?.total ?? studentsList.length;
  const totalPages = Math.max(1, Math.ceil(totalStudents / 10));

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const getAcademicStanding = (cgpa) => {
    const val = Number(cgpa) || 0;
    if (val >= 3.5) {
      return {
        label: "Dean's Honor Roll",
        badgeColor: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-200 dark:border-emerald-800',
        icon: Sparkles,
      };
    }
    if (val >= 2.0) {
      return {
        label: 'Good Standing',
        badgeColor: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 border-blue-200 dark:border-blue-800',
        icon: CheckCircle2,
      };
    }
    return {
      label: 'Academic Warning',
      badgeColor: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-800',
      icon: AlertCircle,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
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
              className="p-2.5 rounded-xl border border-border bg-white dark:bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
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

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
              className="px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                className="px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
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
                {studentsList.map((stu) => {
                  const standing = getAcademicStanding(stu.cgpa);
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
                        <div className="font-medium text-foreground">{stu.programName || 'BSCS'}</div>
                        <div className="text-[11px] text-muted-foreground">
                          Semester {stu.currentSemester}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold font-mono text-sm">
                        {stu.cgpa ? Number(stu.cgpa).toFixed(2) : '0.00'}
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
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            stu.status === 'active'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200 dark:border-rose-800'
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
          <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-white dark:bg-card">
            <span className="text-xs text-muted-foreground">
              Page <span className="font-semibold text-foreground">{page}</span> of{' '}
              <span className="font-semibold text-foreground">{totalPages}</span> ({totalStudents} students)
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
