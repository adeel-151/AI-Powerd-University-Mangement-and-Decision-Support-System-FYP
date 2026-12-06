import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { QUERY_KEYS } from '../../lib/query-keys';
import { getErrorMessage } from '../../lib/error-utils';
import { safeFormatDateTime } from '../../lib/formatters';
import { useRealtimeStore } from '../../store/realtime.store';
import {
  Database,
  Sliders,
  HardDriveDownload,
  Activity,
  RefreshCw,
  Settings2,
  RotateCcw,
  Download,
  Save,
  X,
  AlertTriangle,
  Radio,
  Cpu,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

export default function SystemPage() {
  const queryClient = useQueryClient();
  const isWsConnected = useRealtimeStore((s) => s.isWsConnected);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isQueueingBackup, setIsQueueingBackup] = useState(false);

  // Local draft overrides (avoids overwriting unsaved edits on query refetch)
  const [draftRules, setDraftRules] = useState({});

  // Restore confirmation modal state
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoreReplaceMode, setRestoreReplaceMode] = useState(false);

  // 1. Fetch Dynamic Feature Flags
  const {
    data: flagsData,
    refetch: refetchFlags,
  } = useQuery({
    queryKey: QUERY_KEYS.FEATURE_FLAGS,
    queryFn: async () => {
      const res = await api.get('/system/feature-flags');
      return res.data || [];
    },
  });

  // 2. Fetch Institutional Rules (Attendance Threshold & Grading Scale)
  const {
    data: settingsData,
    isLoading: isSettingsLoading,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: QUERY_KEYS.SYSTEM_SETTINGS,
    queryFn: async () => {
      const res = await api.get('/system/settings');
      return res.data || {};
    },
  });

  const minAttendancePct =
    draftRules.minAttendancePct ??
    Number(settingsData?.attendance_threshold?.minimumPercentage ?? 75);
  const criticalAttendancePct =
    draftRules.criticalAttendancePct ??
    Number(settingsData?.attendance_threshold?.criticalPercentage ?? 65);
  const minSessionsWarning =
    draftRules.minSessionsWarning ??
    Number(settingsData?.attendance_threshold?.minimumSessionsForWarning ?? 2);
  const passingGradePct =
    draftRules.passingGradePct ??
    Number(settingsData?.grading_scale?.passingPercentage ?? 50);

  useEffect(() => {
    if (!restoreTarget) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setRestoreTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [restoreTarget]);

  // 3. Fetch Available Database Backups
  const {
    data: backupsData,
    refetch: refetchBackups,
  } = useQuery({
    queryKey: QUERY_KEYS.SYSTEM_BACKUPS,
    queryFn: async () => {
      const res = await api.get('/system/backup');
      return Array.isArray(res?.data) ? res.data : [];
    },
  });

  // 4. Fetch Live System Metrics (reduced poll cadence when WebSocket link is active)
  const {
    data: metricsData,
    refetch: refetchMetrics,
  } = useQuery({
    queryKey: QUERY_KEYS.SYSTEM_METRICS,
    queryFn: async () => {
      const res = await api.get('/metrics');
      return res.data;
    },
    refetchInterval: isWsConnected ? 30000 : 15000,
  });

  // 5. Fetch Durable Background Jobs Queue (synced via WebSocket job_update)
  const {
    data: jobsData,
    refetch: refetchJobs,
  } = useQuery({
    queryKey: QUERY_KEYS.SYSTEM_JOBS,
    queryFn: async () => {
      const res = await api.get('/system/jobs?limit=8');
      return Array.isArray(res?.data) ? res.data : [];
    },
    refetchInterval: isWsConnected ? 20000 : 6000,
  });

  // Toggle Feature Flag Mutation
  const toggleFlagMutation = useMutation({
    mutationFn: async ({ key, enabled }) => {
      return api.patch(`/system/feature-flags/${key}`, { enabled });
    },
    onSuccess: (_data, variables) => {
      toast.success(`Feature '${variables.key}' is now ${variables.enabled ? 'ENABLED' : 'DISABLED'}`);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FEATURE_FLAGS });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update feature flag.');
    },
  });

  // Save Attendance Threshold Setting
  const saveAttendanceMutation = useMutation({
    mutationFn: async () =>
      api.patch('/system/settings/attendance_threshold', {
        value: {
          minimumPercentage: Number(minAttendancePct),
          criticalPercentage: Number(criticalAttendancePct),
          minimumSessionsForWarning: Number(minSessionsWarning),
        },
      }),
    onSuccess: () => {
      toast.success('Attendance threshold rules updated and persisted.');
      setDraftRules((prev) => {
        const next = { ...prev };
        delete next.minAttendancePct;
        delete next.criticalAttendancePct;
        delete next.minSessionsWarning;
        return next;
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SYSTEM_SETTINGS });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save attendance rules.')),
  });

  // Save Grading Scale Passing Threshold
  const saveGradingMutation = useMutation({
    mutationFn: async () => {
      const existingScale = settingsData?.grading_scale?.scale || [];
      const updatedScale = existingScale.map((band) =>
        band.grade === 'D' ? { ...band, minPct: Number(passingGradePct) } : band
      );
      return api.patch('/system/settings/grading_scale', {
        value: {
          passingPercentage: Number(passingGradePct),
          scale: updatedScale,
        },
      });
    },
    onSuccess: () => {
      toast.success('Institutional grading passing threshold updated.');
      setDraftRules((prev) => {
        const next = { ...prev };
        delete next.passingGradePct;
        return next;
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SYSTEM_SETTINGS });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update grading scale.')),
  });

  // Restore Snapshot Mutation
  const restoreBackupMutation = useMutation({
    mutationFn: async ({ filename, replace }) =>
      api.post('/system/backup/restore', { filename, replace }),
    onSuccess: (res) => {
      toast.success(res.message || 'Snapshot restored successfully.');
      setRestoreTarget(null);
      setRestoreReplaceMode(false);
      refetchBackups();
      refetchSettings();
      refetchFlags();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Snapshot restore failed.')),
  });

  const handleToggle = (key, currentStatus) => {
    toggleFlagMutation.mutate({ key, enabled: !currentStatus });
  };

  const handleSaveAttendanceRules = () => {
    const min = Number(minAttendancePct);
    const crit = Number(criticalAttendancePct);
    const sess = Number(minSessionsWarning);
    if (!Number.isFinite(min) || min < 40 || min > 100) {
      toast.error('Minimum attendance % must be between 40 and 100.');
      return;
    }
    if (!Number.isFinite(crit) || crit < 0 || crit >= min) {
      toast.error('Critical risk % must be between 0 and strictly less than Minimum %.');
      return;
    }
    if (!Number.isFinite(sess) || sess < 1 || sess > 20) {
      toast.error('Minimum sessions alert must be between 1 and 20.');
      return;
    }
    saveAttendanceMutation.mutate();
  };

  const handleSaveGradingRules = () => {
    const pass = Number(passingGradePct);
    if (!Number.isFinite(pass) || pass < 30 || pass > 75) {
      toast.error('Minimum passing % must be between 30 and 75.');
      return;
    }
    saveGradingMutation.mutate();
  };

  const handleManualBackup = async () => {
    setIsBackingUp(true);
    try {
      const res = await api.post('/system/backup');
      const result = res.data || {};
      toast.success(
        `Snapshot '${result.filename}' created (${result.tablesCount || 0} tables, ${result.totalRecordsCount || 0} records).`
      );
      refetchBackups();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Database snapshot failed.'));
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleQueueAsyncBackup = async () => {
    setIsQueueingBackup(true);
    try {
      const res = await api.post('/system/backup?async=true');
      const job = res?.data?.job;
      toast.success(`Async backup job ${job?.id ? `#${String(job.id).slice(0, 8)}` : ''} queued cleanly.`);
      refetchJobs();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to queue background backup job.'));
    } finally {
      setIsQueueingBackup(false);
    }
  };

  const handleDownloadBackup = async (filename) => {
    try {
      const response = await api.get(`/system/backup/download/${encodeURIComponent(filename)}`, {
        responseType: 'blob',
      });
      const blob = response instanceof Blob ? response : new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          toast.error(parsed?.error?.message || parsed?.message || 'Unable to download backup file.');
          return;
        } catch {
          // fall through to standard message helper
        }
      }
      toast.error(getErrorMessage(err, 'Unable to download backup file.'));
    }
  };

  const flags = flagsData || [];
  const metrics = metricsData || {};
  const backups = backupsData || [];
  const jobs = jobsData || [];
  const circuit = metrics.aiCircuitBreaker || {};
  const wsStats = metrics.websocket || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            System Control &amp; <span className="text-gradient-primary">Observability</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            DB-persisted feature flags, institutional policy rules, cluster telemetry, and gzip backup/restore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
              isWsConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{isWsConnected ? 'Live WS Sync' : 'Polling Fallback'}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              refetchFlags();
              refetchSettings();
              refetchBackups();
              refetchMetrics();
              refetchJobs();
            }}
            className="btn-icon"
            title="Refresh System Status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleQueueAsyncBackup}
            disabled={isQueueingBackup || isBackingUp}
            className="btn-secondary"
          >
            <Layers className="w-4 h-4" />
            <span>{isQueueingBackup ? 'Queueing...' : 'Queue Async Backup'}</span>
          </button>

          <button
            type="button"
            onClick={handleManualBackup}
            disabled={isBackingUp}
            className="btn-primary"
          >
            <HardDriveDownload className="w-4 h-4" />
            <span>{isBackingUp ? 'Snapshotting...' : 'Trigger PostgreSQL Backup'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: INSTITUTIONAL GOVERNANCE RULES (Configurable without code changes) */}
      <div className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Settings2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base">Institutional Academic Rules &amp; Thresholds</h3>
              <p className="text-xs text-muted-foreground">
                Live rules stored in PostgreSQL governing attendance eligibility warnings and grade boundaries.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Attendance Threshold Card */}
          <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Attendance Threshold Policy
              </h4>
              <span className="text-[11px] font-mono text-primary">key: attendance_threshold</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Minimum %</label>
                <input
                  type="number"
                  min={40}
                  max={100}
                  value={minAttendancePct}
                  disabled={isSettingsLoading || !settingsData}
                  onChange={(e) => setDraftRules((prev) => ({ ...prev, minAttendancePct: e.target.value }))}
                  className="input-pro font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Critical Risk %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={criticalAttendancePct}
                  disabled={isSettingsLoading || !settingsData}
                  onChange={(e) => setDraftRules((prev) => ({ ...prev, criticalAttendancePct: e.target.value }))}
                  className="input-pro font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Min Sessions Alert</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={minSessionsWarning}
                  disabled={isSettingsLoading || !settingsData}
                  onChange={(e) => setDraftRules((prev) => ({ ...prev, minSessionsWarning: e.target.value }))}
                  className="input-pro font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={isSettingsLoading || !settingsData || saveAttendanceMutation.isPending}
                onClick={handleSaveAttendanceRules}
                className="btn-primary btn-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saveAttendanceMutation.isPending ? 'Saving...' : 'Save Attendance Rules'}</span>
              </button>
            </div>
          </div>

          {/* Grading Scale Card */}
          <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Grading Scale &amp; Passing Threshold
              </h4>
              <span className="text-[11px] font-mono text-primary">key: grading_scale</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Minimum Passing % (Grade D Cutoff)
                </label>
                <input
                  type="number"
                  min={30}
                  max={75}
                  value={passingGradePct}
                  disabled={isSettingsLoading || !settingsData}
                  onChange={(e) => setDraftRules((prev) => ({ ...prev, passingGradePct: e.target.value }))}
                  className="input-pro font-mono"
                />
              </div>

              <div className="text-xs text-muted-foreground bg-card/60 border border-border rounded-xl p-2.5">
                Active scale bands:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {(settingsData?.grading_scale?.scale || []).map((b) => `${b.grade}≥${b.minPct}%`).slice(0, 5).join(', ')}...
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={isSettingsLoading || !settingsData || saveGradingMutation.isPending}
                onClick={handleSaveGradingRules}
                className="btn-primary btn-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saveGradingMutation.isPending ? 'Saving...' : 'Save Grading Policy'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: DYNAMIC FEATURE FLAGS SWITCHBOARD */}
      <div className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base">Dynamic Feature Flags Switchboard</h3>
              <p className="text-xs text-muted-foreground">
                DB-persisted institutional toggles active immediately across restarts.
              </p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {flags.filter((f) => f.enabled).length} of {flags.length} Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {flags.map((flag) => (
            <div
              key={flag.key}
              className={`p-4 rounded-xl border transition-all space-y-3 ${
                flag.enabled
                  ? 'bg-card border-primary/30 shadow-sm'
                  : 'bg-muted/20 border-border opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-xs text-foreground">{flag.name}</h4>
                  <span className="text-[10px] text-muted-foreground font-mono">{flag.key}</span>
                </div>

                {/* Custom Toggle Switch */}
                <button
                  type="button"
                  onClick={() => handleToggle(flag.key, flag.enabled)}
                  disabled={toggleFlagMutation.isPending}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus:outline-none shrink-0 ${
                    flag.enabled ? 'bg-primary' : 'bg-muted-foreground/30'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-md transform transition-transform absolute top-1 ${
                      flag.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {flag.description}
              </p>

              <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                <span>By: {flag.updatedBy}</span>
                <span className={flag.enabled ? 'text-emerald-400 font-bold' : 'text-muted-foreground'}>
                  {flag.enabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: SNAPSHOTS & RESTORE */}
      <div className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <HardDriveDownload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base">Database Backup Snapshots &amp; Recovery</h3>
              <p className="text-xs text-muted-foreground">
                Full multi-table JSON backups stored in <span className="font-mono">database/backups/</span> with transactional restore.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-muted-foreground">{backups.length} Snapshot(s)</span>
        </div>

        {backups.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No snapshots created yet. Click &ldquo;Trigger PostgreSQL Backup&rdquo; above to create one.
          </p>
        ) : (
          <div className="divide-y divide-border/50 max-h-64 overflow-y-auto">
            {backups.map((b) => (
              <div key={b.filename} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-semibold text-foreground">{b.filename}</p>
                    {b.compressed && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                        GZIP
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    Size: {b.sizeKb} KB · Created {safeFormatDateTime(b.createdAt, 'Unknown')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadBackup(b.filename)}
                    className="btn-secondary btn-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestoreTarget(b.filename)}
                    className="btn-primary btn-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 4: LIVE CLUSTER & DATABASE METRICS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-base">PostgreSQL 18 Connection Pool</h3>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Active Pool Clients</span>
              <p className="text-2xl font-extrabold text-foreground mt-0.5 font-mono">
                {metrics.database?.totalConnections || 1}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Idle Connections</span>
              <p className="text-2xl font-extrabold text-emerald-400 mt-0.5 font-mono">
                {metrics.database?.idleConnections || 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Waiting Queue</span>
              <p className="text-2xl font-extrabold text-foreground mt-0.5 font-mono">
                {metrics.database?.waitingClients || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-500" />
            <h3 className="font-bold text-base">Traffic Throughput &amp; Latency (P95)</h3>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Total Requests</span>
              <p className="text-2xl font-extrabold text-foreground mt-0.5 font-mono">
                {metrics.traffic?.totalRequests || 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Avg Latency</span>
              <p className="text-2xl font-extrabold text-blue-400 mt-0.5 font-mono">
                {metrics.traffic?.averageLatencyMs || 0} ms
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">P95 Tail Latency</span>
              <p className="text-2xl font-extrabold text-purple-400 mt-0.5 font-mono">
                {metrics.traffic?.p95LatencyMs || 0} ms
              </p>
            </div>
          </div>
        </div>

        {/* WebSocket Hub & AI Circuit Breaker */}
        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-base">WebSocket Hub &amp; AI Circuit Breaker</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                circuit.state === 'OPEN'
                  ? 'bg-rose-500/15 text-rose-400'
                  : circuit.state === 'HALF_OPEN'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              <span>AI Circuit: {circuit.state || 'CLOSED'}</span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Auth WS Sockets</span>
              <p className="text-2xl font-extrabold text-emerald-400 mt-0.5 font-mono">
                {wsStats.authenticatedConnections ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Topic Channels</span>
              <p className="text-2xl font-extrabold text-primary mt-0.5 font-mono">
                {wsStats.subscribedChannelsCount ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-muted/30">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Breaker Trips</span>
              <p className="text-2xl font-extrabold text-foreground mt-0.5 font-mono">
                {circuit.totalTrips ?? 0}
              </p>
            </div>
          </div>
        </div>

        {/* Durable Background Jobs Queue */}
        <div className="lg:col-span-6 bento-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-base">Durable Background Jobs Queue</h3>
            </div>
            <span className="text-xs font-mono text-muted-foreground">{jobs.length} Recent</span>
          </div>

          {jobs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No asynchronous jobs recorded yet. Click &ldquo;Queue Async Backup&rdquo; to enqueue a durable job.
            </p>
          ) : (
            <div className="divide-y divide-border/50 max-h-48 overflow-y-auto pr-1">
              {jobs.map((job) => {
                const isDone = job.status === 'completed';
                const isFailed = job.status === 'failed';
                return (
                  <div key={job.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-foreground truncate">{job.type}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          #{String(job.id).slice(0, 8)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {job.errorMessage ? job.errorMessage : `Progress: ${job.progress ?? 0}%`}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : isFailed
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-blue-500/15 text-blue-400'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : isFailed ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{job.status}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Restore Confirmation Modal */}
      {restoreTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setRestoreTarget(null)}
        >
          <div
            className="modal-surface w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Restore Database Snapshot</h3>
                  <p className="text-xs text-muted-foreground font-mono truncate max-w-[260px]">{restoreTarget}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRestoreTarget(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-muted-foreground leading-relaxed">
                This runs inside a single PostgreSQL transaction respecting foreign-key table order. Choose safe merge mode (inserts missing records without deleting newer records) or full replace mode.
              </p>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-secondary/40 border border-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={restoreReplaceMode}
                  onChange={(e) => setRestoreReplaceMode(e.target.checked)}
                  className="mt-0.5 accent-amber-500 cursor-pointer"
                />
                <span>
                  <strong className="text-foreground block">Full Replace Mode (Destructive)</strong>
                  <span className="text-muted-foreground">
                    Truncate current tables before replaying snapshot rows. Leave unchecked for safe merge-missing restore.
                  </span>
                </span>
              </label>

              <div className="modal-footer pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestoreTarget(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={restoreBackupMutation.isPending}
                  onClick={() =>
                    restoreBackupMutation.mutate({
                      filename: restoreTarget,
                      replace: restoreReplaceMode,
                    })
                  }
                  className={restoreReplaceMode ? 'btn-danger' : 'btn-primary'}
                >
                  {restoreBackupMutation.isPending ? 'Restoring...' : 'Execute Restore'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
