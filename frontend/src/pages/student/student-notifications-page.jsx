import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { safeFormatDateTime } from '../../lib/formatters';
import { getErrorMessage } from '../../lib/error-utils';
import { QUERY_KEYS } from '../../lib/query-keys';
import {
  Bell,
  CheckCheck,
  Check,
  RefreshCw,
  AlertTriangle,
  GraduationCap,
  CalendarClock,
  MessageSquare,
  Megaphone,
  Inbox,
  ExternalLink,
} from 'lucide-react';

function getTypeStyle(type) {
  switch (type) {
    case 'attendance_warning':
      return { icon: AlertTriangle, badge: 'Attendance Alert', color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' };
    case 'result_published':
      return { icon: GraduationCap, badge: 'Result Published', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
    case 'assignment_due':
      return { icon: CalendarClock, badge: 'Assignment Deadline', color: 'bg-violet-500/10 text-violet-500 border-violet-500/20' };
    case 'complaint_update':
      return { icon: MessageSquare, badge: 'Grievance Update', color: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20' };
    case 'announcement':
      return { icon: Megaphone, badge: 'Announcement', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
    default:
      return { icon: Bell, badge: 'System Alert', color: 'bg-primary/10 text-primary border-primary/20' };
  }
}

export default function StudentNotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'

  const { data: notifications = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['student-notifications-page'],
    queryFn: async () => {
      const res = await api.get('/notifications?limit=50');
      const items = res?.data?.notifications || res?.data || [];
      return Array.isArray(items) ? items : [];
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-notifications-page'] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.NOTIFICATIONS_USER] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to mark notification as read')),
  });

  const markAllMutation = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      queryClient.invalidateQueries({ queryKey: ['student-notifications-page'] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.NOTIFICATIONS_USER] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to mark notifications as read')),
  });

  const filtered = useMemo(() => {
    if (filterMode === 'unread') {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, filterMode]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-primary" />
            <span>Notifications &amp; <span className="text-gradient-primary">Academic Alerts</span></span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time attendance shortage notices, published exam results, deadlines, and grievance resolutions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-icon"
            title="Refresh notifications"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="btn-primary"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read ({unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`btn-tab ${filterMode === 'all' ? 'btn-tab-active' : ''}`}
        >
          <span>All Notifications ({notifications.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('unread')}
          className={`btn-tab ${filterMode === 'unread' ? 'btn-tab-active' : ''}`}
        >
          <span>Unread ({unreadCount})</span>
        </button>
      </div>

      {isLoading ? (
        <div className="bento-card p-12 text-center text-xs text-muted-foreground">
          Loading notification feed...
        </div>
      ) : isError ? (
        <div className="bento-card p-12 text-center space-y-2 border border-rose-500/30">
          <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-semibold text-foreground">Unable to load notifications</p>
          <p className="text-xs text-muted-foreground">{getErrorMessage(error, 'Please try again.')}</p>
          <button type="button" onClick={() => refetch()} className="btn-secondary btn-sm mx-auto">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bento-card p-12 text-center space-y-2">
          <Inbox className="w-10 h-10 text-muted-foreground/40 mx-auto" />
          <p className="text-sm font-semibold text-foreground">You are all caught up</p>
          <p className="text-xs text-muted-foreground">
            {filterMode === 'unread' ? 'No unread alerts remaining.' : 'No notifications recorded yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta = getTypeStyle(item.type);
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                className={`bento-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                  item.isRead ? 'opacity-80' : 'border-primary/40 bg-primary/5'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${meta.color}`}>
                        {meta.badge}
                      </span>
                      {!item.isRead && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                          NEW
                        </span>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        {safeFormatDateTime(item.createdAt, 'Recently')}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.message}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {item.link && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.isRead) markReadMutation.mutate(item.id);
                        navigate(item.link);
                      }}
                      className="btn-secondary btn-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </button>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markReadMutation.mutate(item.id)}
                      className="btn-primary btn-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
