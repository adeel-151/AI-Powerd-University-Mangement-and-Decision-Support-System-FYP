import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDate, safeFormatDateTime } from '../../lib/formatters';
import { toast } from 'sonner';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  ShieldAlert,
  Loader2,
  X,
  FileText,
  RefreshCw,
  Building2,
  Check,
  Eye,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'academic', label: 'Academic & Curriculum' },
  { id: 'facilities', label: 'Campus Facilities & Labs' },
  { id: 'examination', label: 'Examination & Grading' },
  { id: 'administrative', label: 'Administrative & Registrar' },
  { id: 'library', label: 'Library & Online Access' },
  { id: 'harassment', label: 'Harassment & Safety (Urgent)' },
  { id: 'other', label: 'Other General Inquiries' },
];

const STATUS_OPTIONS = [
  { id: 'all', label: 'All Statuses' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'closed', label: 'Closed' },
  { id: 'rejected', label: 'Rejected' },
];

const PRIORITY_OPTIONS = [
  { id: 'all', label: 'All Priorities' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

export default function DeptComplaintsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const departmentId = user?.departmentId ?? null;
  const deptName = user?.departmentName || 'Department';

  // Filters & Pagination State
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  // Resolution Modal State
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [resolutionStatus, setResolutionStatus] = useState('in_progress');
  const [resolutionCategory, setResolutionCategory] = useState('academic');
  const [resolutionPriority, setResolutionPriority] = useState('medium');
  const [resolutionNotes, setResolutionNotes] = useState('');

  // 1. Fetch Department Telemetry / Summary
  const {
    data: summaryData,
    isLoading: isLoadingSummary,
    refetch: refetchSummary,
    isFetching: isFetchingSummary,
  } = useQuery({
    queryKey: ['dept-complaints-summary', departmentId],
    queryFn: async () => {
      const res = await api.get('/complaints/analytics/summary');
      return res?.data?.data || res?.data || {};
    },
    staleTime: 20000,
  });

  // 2. Fetch Scoped Grievances List
  const {
    data: listData,
    isLoading: isLoadingList,
    isError: isListError,
    error: listError,
    refetch: refetchList,
    isFetching: isFetchingList,
  } = useQuery({
    queryKey: [
      'dept-complaints-list',
      departmentId,
      page,
      statusFilter,
      priorityFilter,
      categoryFilter,
      activeSearch,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (activeSearch) params.append('search', activeSearch);

      const res = await api.get(`/complaints?${params.toString()}`);
      const items = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data?.complaints)
        ? res.data.complaints
        : [];
      const pagination = res?.pagination || res?.data?.pagination || {
        page: 1,
        limit: 15,
        total: items.length,
        totalPages: 1,
      };
      return { items, pagination };
    },
    staleTime: 20000,
  });

  // 3. Fetch Single Ticket with Full Audit History when Selected
  const {
    data: activeTicketDetail,
    isLoading: isLoadingDetail,
    isError: isDetailError,
    error: detailError,
  } = useQuery({
    queryKey: ['dept-complaint-detail', activeTicketId],
    queryFn: async () => {
      if (!activeTicketId) return null;
      const res = await api.get(`/complaints/${activeTicketId}`);
      return res?.data?.data || res?.data || null;
    },
    enabled: Boolean(activeTicketId),
  });

  useEffect(() => {
    if (!activeTicketId) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveTicketId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTicketId]);

  // 4. Update Status & Resolution Mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, category, priority, resolutionNotes }) => {
      return api.patch(`/complaints/${id}/status`, {
        status,
        category,
        priority,
        resolutionNotes,
      });
    },
    onSuccess: () => {
      toast.success('Grievance status and audit history recorded successfully!');
      queryClient.invalidateQueries({ queryKey: ['dept-complaints-list'] });
      queryClient.invalidateQueries({ queryKey: ['dept-complaints-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dept-complaint-detail', activeTicketId] });
      setActiveTicketId(null);
      setResolutionNotes('');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update grievance ticket'));
    },
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setSearchInput('');
    setActiveSearch('');
    setPage(1);
  };

  const openResolutionModal = (ticket) => {
    setActiveTicketId(ticket.id);
    setResolutionStatus(ticket.status === 'open' ? 'in_progress' : ticket.status);
    setResolutionCategory(ticket.category || 'academic');
    setResolutionPriority(ticket.priority || 'medium');
    setResolutionNotes(ticket.resolutionNotes || '');
  };

  const handleSaveResolution = (e) => {
    e.preventDefault();
    if (!activeTicketId) return;
    if (!resolutionNotes.trim()) {
      toast.warning('Please provide administrative remarks or resolution notes for the student.');
      return;
    }
    updateStatusMutation.mutate({
      id: activeTicketId,
      status: resolutionStatus,
      category: resolutionCategory,
      priority: resolutionPriority,
      resolutionNotes: resolutionNotes.trim(),
    });
  };

  const complaints = listData?.items || [];
  const pagination = listData?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 };

  const totalCount = summaryData?.totalComplaints ?? 0;
  const activeCount = summaryData?.activeComplaints ?? 0;
  const resolvedCount = summaryData?.resolvedComplaints ?? 0;
  const urgentCount = summaryData?.urgentActive ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-500" />
              {deptName} Desk
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> AI NLP Automated Triage
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Department Grievance & Student Welfare Desk
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Department-scoped student issue queue with automated AI sentiment classification, urgency scores, and administrative audit logging.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => {
              refetchSummary();
              refetchList();
            }}
            disabled={isFetchingSummary || isFetchingList}
            className="px-3.5 py-2 rounded-xl border border-border bg-card/60 hover:bg-muted text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingSummary || isFetchingList ? 'animate-spin' : ''}`} />
            <span>Sync Live Queue</span>
          </button>
        </div>
      </div>

      {/* Telemetry Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Grievances */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Grievances
            </p>
            <h3 className="text-2xl font-extrabold text-foreground mt-1">
              {isLoadingSummary ? '...' : totalCount}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Department registry total</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* Active & In Progress */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
              Active Cases
            </p>
            <h3 className="text-2xl font-extrabold text-amber-500 mt-1">
              {isLoadingSummary ? '...' : activeCount}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Open or in-investigation</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Resolved Cases */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
              Resolved & Closed
            </p>
            <h3 className="text-2xl font-extrabold text-emerald-500 mt-1">
              {isLoadingSummary ? '...' : resolvedCount}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Satisfactorily concluded</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Urgent AI Escalations */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-500">
                AI Urgent Escalations
              </p>
              {urgentCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              )}
            </div>
            <h3 className="text-2xl font-extrabold text-rose-500 mt-1">
              {isLoadingSummary ? '...' : urgentCount}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">High urgency or harassment</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by student name, roll number, or title..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <button
              type="submit"
              className="btn-primary"
            >
              Search
            </button>
          </form>

          {/* Status Quick Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st.id}
                onClick={() => {
                  setStatusFilter(st.id);
                  setPage(1);
                }}
                className={`btn-tab capitalize ${statusFilter === st.id ? 'btn-tab-active' : ''}`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Secondary Select Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Priority
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn-secondary w-full"
            >
              Clear All Filters
            </button>
          </div>
        </div>
      </div>

      {/* Complaints Table */}
      {isLoadingList ? (
        <TableSkeleton rows={8} cols={7} />
      ) : isListError ? (
        <div className="p-12 rounded-2xl bg-card border border-destructive/30 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-destructive mx-auto" />
          <h3 className="text-base font-bold text-foreground">Unable to Load Grievances</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {getErrorMessage(listError, 'Failed to fetch department complaints.')}
          </p>
          <button type="button" onClick={() => refetchList()} className="btn-secondary btn-sm">
            Retry
          </button>
        </div>
      ) : complaints.length === 0 ? (
        <div className="p-12 rounded-2xl bg-card border border-border text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No Grievances Found</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            {activeSearch || statusFilter !== 'all' || categoryFilter !== 'all' || priorityFilter !== 'all'
              ? 'No tickets match your specific filter criteria. Try clearing filters to see all departmental cases.'
              : 'There are currently no registered student grievances in your department queue.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Title & Category</th>
                  <th className="p-3.5">Priority & Urgency</th>
                  <th className="p-3.5">AI Triage Insights</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Submitted</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {complaints.map((item) => {
                  const urgency = Number(item.aiUrgencyScore ?? 0.5);

                  return (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      {/* Student */}
                      <td className="p-3.5">
                        <div className="font-bold text-foreground">{item.studentName}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {item.studentRollNumber}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate max-w-[140px]">
                          {item.studentEmail}
                        </div>
                      </td>

                      {/* Title & Category */}
                      <td className="p-3.5 max-w-xs">
                        <div className="font-semibold text-foreground line-clamp-1" title={item.title}>
                          {item.title}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary/10 text-primary capitalize">
                            {item.category?.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize inline-flex items-center gap-1.5 ${
                            item.priority === 'urgent'
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              : item.priority === 'high'
                              ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20'
                              : item.priority === 'medium'
                              ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                              : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.priority === 'urgent'
                                ? 'bg-rose-500 animate-pulse'
                                : item.priority === 'high'
                                ? 'bg-orange-500'
                                : item.priority === 'medium'
                                ? 'bg-amber-500'
                                : 'bg-slate-500'
                            }`}
                          />
                          {item.priority}
                        </span>
                      </td>

                      {/* AI Triage */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold font-mono text-foreground">
                              {(urgency * 100).toFixed(0)}%
                            </span>
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  urgency >= 0.75
                                    ? 'bg-rose-500'
                                    : urgency >= 0.5
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(urgency * 100, 100)}%` }}
                              />
                            </div>
                          </div>
                          {item.aiPredictedCategory && (
                            <span className="text-[10px] text-purple-400 font-semibold block truncate max-w-[130px]">
                              AI: {item.aiPredictedCategory}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize inline-flex items-center gap-1 ${
                            item.status === 'resolved'
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              : item.status === 'in_progress'
                              ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                              : item.status === 'open'
                              ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                              : item.status === 'rejected'
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                          }`}
                        >
                          {item.status?.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Submitted */}
                      <td className="p-3.5 text-muted-foreground text-[11px] whitespace-nowrap">
                        {safeFormatDate(item.createdAt, '—')}
                      </td>

                      {/* Action */}
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => openResolutionModal(item)}
                          className="btn-soft-primary btn-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review & Resolve</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-3.5 border-t border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Showing {complaints.length} of {pagination.total} complaints (Page {pagination.page} of{' '}
              {pagination.totalPages})
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-secondary btn-sm"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages}
                className="btn-secondary btn-sm"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review & Resolve Modal */}
      {activeTicketId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveTicketId(null)}
        >
          <div
            className="modal-surface w-full max-w-2xl rounded-2xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header p-5 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Grievance Investigation &amp; Resolution
                </span>
                <h3 className="text-lg font-bold text-foreground">Ticket #{activeTicketId}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicketId(null)}
                className="btn-icon-sm"
                aria-label="Close complaint modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingDetail ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs text-muted-foreground">Loading ticket lifecycle data...</p>
              </div>
            ) : isDetailError ? (
              <div className="p-10 text-center space-y-2">
                <ShieldAlert className="w-8 h-8 text-destructive mx-auto" />
                <p className="text-sm font-bold text-foreground">Unable to load ticket details</p>
                <p className="text-xs text-muted-foreground">
                  {getErrorMessage(detailError, 'Failed to fetch ticket detail record.')}
                </p>
              </div>
            ) : activeTicketDetail ? (
              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto bg-card text-foreground">
                {/* Student Info Card */}
                <div className="modal-well p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                      Student Name
                    </span>
                    <span className="font-bold text-foreground">{activeTicketDetail.studentName}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                      Roll Number
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {activeTicketDetail.studentRollNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                      Department
                    </span>
                    <span className="font-semibold text-foreground">
                      {activeTicketDetail.departmentName || deptName}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                      Current Priority
                    </span>
                    <span className="font-bold capitalize text-blue-600 dark:text-blue-400">
                      {activeTicketDetail.priority}
                    </span>
                  </div>
                </div>

                {/* Complaint Title, Location, Evidence & Description */}
                <div className="space-y-2">
                  <h4 className="text-base font-bold text-foreground">{activeTicketDetail.title}</h4>
                  <div className="modal-well p-4 text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                    {activeTicketDetail.description}
                  </div>
                  {(activeTicketDetail.location || activeTicketDetail.evidenceUrl) && (
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                      {activeTicketDetail.location && (
                        <span className="px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground">
                          Location: <strong>{activeTicketDetail.location}</strong>
                        </span>
                      )}
                      {activeTicketDetail.evidenceUrl && (
                        <a
                          href={activeTicketDetail.evidenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/30 text-primary font-semibold hover:underline"
                        >
                          View Uploaded Evidence Attachment
                        </a>
                      )}
                    </div>
                  )}
                  {activeTicketDetail.feedbackRating && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                      <span className="font-bold text-emerald-500">
                        Student Resolution Rating: {activeTicketDetail.feedbackRating}/5
                      </span>
                      {activeTicketDetail.feedbackComment && (
                        <p className="text-muted-foreground mt-1 italic">
                          &ldquo;{activeTicketDetail.feedbackComment}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* AI Triage Insights Banner */}
                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wide">
                      UniSmart AI Sentiment & Urgency Assessment
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-muted-foreground block text-[11px]">
                        Predicted Academic Category:
                      </span>
                      <span className="font-bold text-foreground capitalize">
                        {activeTicketDetail.aiPredictedCategory || activeTicketDetail.category}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[11px]">Urgency Score:</span>
                      <span className="font-bold text-purple-700 dark:text-purple-300 font-mono">
                        {(Number(activeTicketDetail.aiUrgencyScore ?? 0.5) * 100).toFixed(0)}% / 100%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status History Timeline */}
                {Array.isArray(activeTicketDetail.statusHistory) &&
                  activeTicketDetail.statusHistory.length > 0 && (
                    <div className="space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Ticket Lifecycle History
                      </h5>
                      <div className="space-y-2">
                        {activeTicketDetail.statusHistory.map((hist, idx) => (
                          <div
                            key={hist.id || idx}
                            className="modal-well p-3 text-xs flex items-start gap-2.5"
                          >
                            <Clock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-foreground">
                                  {hist.oldStatus} &rarr;{' '}
                                  <span className="text-blue-600 dark:text-blue-400 font-bold">{hist.newStatus}</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {safeFormatDateTime(hist.createdAt, '—')}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5">
                                By: {hist.changedByName || 'Administrator'}
                              </p>
                              {hist.comment && (
                                <p className="text-xs text-foreground mt-1 italic bg-card p-2 rounded-lg border border-border">
                                  "{hist.comment}"
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Resolution Form with Admin Classification Override */}
                <form onSubmit={handleSaveResolution} className="space-y-4 pt-3 border-t border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-foreground">
                        Set New Grievance Status
                      </label>
                      <select
                        value={resolutionStatus}
                        onChange={(e) => setResolutionStatus(e.target.value)}
                        className="input-pro text-xs font-semibold cursor-pointer"
                      >
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-foreground">
                        Override Category
                      </label>
                      <select
                        value={resolutionCategory}
                        onChange={(e) => setResolutionCategory(e.target.value)}
                        className="input-pro text-xs font-semibold cursor-pointer capitalize"
                      >
                        <option value="academic">Academic</option>
                        <option value="facilities">Facilities</option>
                        <option value="administrative">Administrative</option>
                        <option value="harassment">Harassment</option>
                        <option value="examination">Examination</option>
                        <option value="library">Library</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-foreground">
                        Override Priority
                      </label>
                      <select
                        value={resolutionPriority}
                        onChange={(e) => setResolutionPriority(e.target.value)}
                        className="input-pro text-xs font-semibold cursor-pointer capitalize"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-foreground">
                      Administrative Resolution Notes / Response to Student
                    </label>
                    <textarea
                      rows={4}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Enter formal findings, actions taken, or instructions for the student..."
                      className="input-pro h-auto py-2 text-xs resize-y"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      These remarks are permanently recorded into the audit trail and visible to the student.
                    </p>
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTicketId(null)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateStatusMutation.isPending}
                      className="btn-primary"
                    >
                      {updateStatusMutation.isPending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving Resolution...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Submit Official Resolution</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
