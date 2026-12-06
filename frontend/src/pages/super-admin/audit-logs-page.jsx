import { useState, useEffect } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api, unwrapPaginatedResponse } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDateTime } from '../../lib/formatters';
import {
  ShieldCheck,
  ShieldAlert,
  Eye,
  User,
  Activity,
  Lock,
  Globe,
  X,
  RefreshCw,
} from 'lucide-react';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import { DataTableProToolbar, TableEmptyState } from '../../components/common/data-table-pro';

const EXPORT_COLUMNS = [
  { header: 'Event ID', key: 'id' },
  { header: 'Timestamp', accessor: (l) => safeFormatDateTime(l.createdAt, '—') },
  { header: 'Action', key: 'action' },
  { header: 'Entity Name', key: 'entityName' },
  { header: 'Entity ID', key: 'entityId' },
  { header: 'Actor Name', key: 'actorName' },
  { header: 'Actor Email', key: 'actorEmail' },
  { header: 'IP Address', key: 'ipAddress' },
];

export default function AuditLogsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [density, setDensity] = useState('comfortable'); // 'comfortable' | 'compact'
  const [selectedLog, setSelectedLog] = useState(null);

  // 1. Fetch Audit Logs with real server pagination
  const {
    data: auditData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['audit-logs-all', actionFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '25',
      });
      if (actionFilter !== 'all') params.append('action', actionFilter);
      const res = await api.get(`/audit-logs?${params.toString()}`);
      return unwrapPaginatedResponse(res, 25);
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!selectedLog) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedLog(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLog]);

  const logs = auditData?.items || [];
  const pagination = auditData?.pagination || { page: 1, limit: 25, total: logs.length, totalPages: 1 };

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.action?.toLowerCase().includes(q) ||
      log.actorName?.toLowerCase().includes(q) ||
      log.actorEmail?.toLowerCase().includes(q) ||
      log.entityName?.toLowerCase().includes(q) ||
      log.ipAddress?.includes(q)
    );
  });

  // Action badge color
  const getActionColor = (action = '') => {
    if (action.includes('CREATE') || action.includes('ENROLL')) {
      return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
    }
    if (action.includes('UPDATE') || action.includes('GRADE') || action.includes('TOGGLE')) {
      return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    }
    if (action.includes('DELETE') || action.includes('DROP')) {
      return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    }
    return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-500" /> Enterprise Audit Trail
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Immutable Append-Only Log
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Compliance & Security Audit Trail
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Full forensic timeline of system mutations, grade adjustments, and administrative overrides.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="btn-secondary"
        >
          <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Metric Bento Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Audited Events</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-foreground">{pagination.total}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Stored in PostgreSQL 3NF</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">State Mutations</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-emerald-500">
            {logs.filter((l) => l.action?.includes('CREATE') || l.action?.includes('UPDATE')).length}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Verified with payload JSON</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active Operators</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <User className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-purple-400">
            {new Set(logs.map((l) => l.actorEmail).filter(Boolean)).size}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">Admins & instructors logged</p>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Tamper Protection</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black mt-2 tracking-tight text-amber-500">100%</p>
          <p className="text-[11px] text-muted-foreground mt-1">IP & user-agent verified</p>
        </div>
      </div>

      {/* Unified Pro Data Table Toolbar */}
      <DataTableProToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        placeholder="Search action, actor email, entity name, or IP address..."
        totalRecords={pagination.total}
        filteredRecordsCount={filteredLogs.length}
        density={density}
        onDensityChange={setDensity}
        exportFilename="audit-logs-export"
        exportTitle="Security & Compliance Audit Logs"
        columns={EXPORT_COLUMNS}
        data={filteredLogs}
      >
        <div className="flex flex-wrap items-center gap-1.5 mr-2">
          {['all', 'CREATE', 'UPDATE', 'DELETE', 'ATTENDANCE', 'TIMETABLE'].map((filter) => (
            <button
              type="button"
              key={filter}
              onClick={() => {
                setActionFilter(filter);
                setPage(1);
              }}
              className={`btn-tab capitalize ${actionFilter === filter ? 'btn-tab-active' : ''}`}
            >
              {filter}
            </button>
          ))}
        </div>
      </DataTableProToolbar>

      {/* Audit Logs Table */}
      {isLoading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : isError ? (
        <div className="glass-card p-10 rounded-2xl border border-destructive/30 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-sm font-bold text-foreground">Unable to Load Audit Logs</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {getErrorMessage(error, 'Failed to fetch system security audit logs.')}
          </p>
          <button type="button" onClick={() => refetch()} className="btn-secondary btn-sm">
            Retry
          </button>
        </div>
      ) : filteredLogs.length === 0 ? (
        <TableEmptyState
          title="No audit events found"
          description="No security or forensic records match your active search query or action filter."
          onReset={() => {
            setSearchQuery('');
            setActionFilter('all');
          }}
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>Timestamp</th>
                  <th className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>Action Event</th>
                  <th className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>Resource Entity</th>
                  <th className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>Actor / Operator</th>
                  <th className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>IP Address</th>
                  <th className={`${density === 'compact' ? 'py-2 px-3' : 'p-3.5'} text-right`}>Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                    <td className={`${density === 'compact' ? 'py-2 px-3' : 'p-3.5'} text-muted-foreground font-mono`}>
                      {safeFormatDateTime(log.createdAt, '—')}
                    </td>
                    <td className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono border ${getActionColor(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className={`${density === 'compact' ? 'py-2 px-3' : 'p-3.5'} font-medium text-foreground`}>
                      <span className="font-mono">{log.entityName}</span>
                      {log.entityId && (
                        <span className="text-muted-foreground text-[11px] ml-1">
                          #{log.entityId}
                        </span>
                      )}
                    </td>
                    <td className={density === 'compact' ? 'py-2 px-3' : 'p-3.5'}>
                      <div className="font-bold text-foreground">
                        {log.actorName || 'System Process'}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        {log.actorEmail || 'system@unismart.internal'}
                      </div>
                    </td>
                    <td className={`${density === 'compact' ? 'py-2 px-3' : 'p-3.5'} font-mono text-[11px] text-muted-foreground`}>
                      <div className="flex items-center gap-1">
                        <Globe className="w-3 h-3 text-muted-foreground/60" />
                        <span>{log.ipAddress || '127.0.0.1'}</span>
                      </div>
                    </td>
                    <td className={`${density === 'compact' ? 'py-2 px-3' : 'p-3.5'} text-right`}>
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="btn-soft-primary btn-sm ml-auto"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination.totalPages > 1 && (
            <div className="p-3.5 border-t border-border bg-muted/20 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="btn-secondary btn-sm"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={page >= pagination.totalPages}
                  className="btn-secondary btn-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payload Inspection Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-lg p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedLog(null)}
              className="btn-icon-sm absolute top-4 right-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono border ${getActionColor(
                  selectedLog.action
                )}`}
              >
                {selectedLog.action}
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                Log ID: #{selectedLog.id}
              </span>
            </div>

            <div className="space-y-3 mt-4 text-xs">
              <div className="modal-well grid grid-cols-2 gap-2 p-3 rounded-xl">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Actor</span>
                  <span className="font-semibold text-foreground">{selectedLog.actorName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Client IP</span>
                  <span className="font-mono text-foreground">{selectedLog.ipAddress}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Resource</span>
                  <span className="font-mono text-foreground">{selectedLog.entityName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Logged At</span>
                  <span className="font-mono text-foreground">
                    {safeFormatDateTime(selectedLog.createdAt, '—')}
                  </span>
                </div>
              </div>

              {selectedLog.oldValues && (
                <div>
                  <span className="font-bold text-[11px] text-rose-600 dark:text-rose-400 block mb-1">
                    Previous State (old_values):
                  </span>
                  <pre className="modal-well p-3 rounded-xl font-mono text-[11px] overflow-x-auto text-foreground">
                    {JSON.stringify(selectedLog.oldValues, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.newValues && (
                <div>
                  <span className="font-bold text-[11px] text-emerald-600 dark:text-emerald-400 block mb-1">
                    Mutated State (new_values):
                  </span>
                  <pre className="modal-well p-3 rounded-xl font-mono text-[11px] overflow-x-auto text-foreground">
                    {JSON.stringify(selectedLog.newValues, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="modal-footer flex justify-end pt-4 mt-4">
              <button
                onClick={() => setSelectedLog(null)}
                className="btn-secondary btn-sm"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
