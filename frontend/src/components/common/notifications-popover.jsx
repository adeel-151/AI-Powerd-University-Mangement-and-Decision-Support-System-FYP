import { useState, useRef, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Sparkles,
  AlertTriangle,
  GraduationCap,
  CalendarClock,
  MessageSquare,
  Megaphone,
  Server,
  RefreshCw,
  Inbox,
  Filter,
} from 'lucide-react';

// Format relative timestamps cleanly
function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Map notification type to icon and theme colors
function getNotificationMeta(type) {
  switch (type) {
    case 'attendance_warning':
      return {
        icon: AlertTriangle,
        bg: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
        badge: 'Attendance Alert',
      };
    case 'result_published':
      return {
        icon: GraduationCap,
        bg: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
        badge: 'Result Published',
      };
    case 'assignment_due':
      return {
        icon: CalendarClock,
        bg: 'bg-violet-500/10 text-violet-500 border-violet-500/20',
        badge: 'Deadline / Assignment',
      };
    case 'complaint_update':
      return {
        icon: MessageSquare,
        bg: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
        badge: 'Grievance Desk',
      };
    case 'announcement':
      return {
        icon: Megaphone,
        bg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
        badge: 'Circular Notice',
      };
    case 'system':
    default:
      return {
        icon: Server,
        bg: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
        badge: 'System Notice',
      };
  }
}

export default function NotificationsPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'unread', 'alerts', 'academic'
  const popoverRef = useRef(null);
  const queryClient = useQueryClient();

  // 1. Fetch Real-time Notifications from Database
  const {
    data: notificationsResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['notifications-user'],
    queryFn: async () => {
      const res = await api.get('/notifications?limit=30');
      // Axios interceptor returns response.data
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : res?.data?.data || [];
      return list;
    },
    refetchInterval: 12000, // Real-time poll every 12 seconds
    refetchOnWindowFocus: true,
  });

  const notifications = notificationsResponse || [];
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  // Mark All Read Mutation
  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      return api.patch('/notifications/read-all');
    },
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      queryClient.invalidateQueries({ queryKey: ['notifications-user'] });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to mark all as read.');
    },
  });

  // Mark Single Read Mutation
  const markSingleReadMutation = useMutation({
    mutationFn: async (id) => {
      return api.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-user'] });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update notification status.');
    },
  });

  // Filtered notifications based on active tab
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (activeTab === 'unread') return !n.isRead;
      if (activeTab === 'alerts')
        return n.type === 'attendance_warning' || n.type === 'system';
      if (activeTab === 'academic')
        return (
          n.type === 'result_published' ||
          n.type === 'assignment_due' ||
          n.type === 'announcement'
        );
      return true; // 'all'
    });
  }, [notifications, activeTab]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative" ref={popoverRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all cursor-pointer group focus:outline-none focus:ring-2 focus:ring-primary/20"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4 transition-transform group-hover:scale-110" />

        {unreadCount > 0 ? (
          <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center absolute -top-1 -right-1 shadow-sm ring-2 ring-background animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-2 right-2 ring-1 ring-background" />
        )}
      </button>

      {/* Popover Card */}
      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-84 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 flex flex-col text-slate-900 dark:text-slate-100">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-xs text-slate-900 dark:text-white">Notifications</span>
              {unreadCount > 0 ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/40">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/40">
                  All caught up
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refetch()}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Refresh notifications"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-primary' : ''}`}
                />
              </button>

              <button
                type="button"
                onClick={() => markAllReadMutation.mutate()}
                disabled={unreadCount === 0 || markAllReadMutation.isPending}
                className="text-[11px] font-semibold text-primary hover:text-primary/80 disabled:opacity-40 disabled:hover:text-primary flex items-center gap-1 cursor-pointer transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 overflow-x-auto text-[11px]">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'alerts', label: 'Alerts' },
              { id: 'academic', label: 'Academic' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notifications Feed */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900 dashboard-scrollbar">
            {isLoading ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-primary" />
                <p>Loading live activity...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Inbox className="w-5 h-5" />
                </div>
                <p className="font-semibold text-slate-900 dark:text-white">No notifications</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeTab === 'unread'
                    ? 'You have read all pending notifications.'
                    : 'Your activity feed is completely up to date.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const meta = getNotificationMeta(n.type);
                const IconComponent = meta.icon;

                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (!n.isRead) markSingleReadMutation.mutate(n.id);
                    }}
                    className={`p-3.5 text-xs transition-all cursor-pointer flex items-start gap-3 relative group ${
                      n.isRead
                        ? 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                        : 'bg-blue-50/70 hover:bg-blue-50 dark:bg-blue-950/20 dark:hover:bg-blue-950/30 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {/* Category Icon Badge */}
                    <div
                      className={`p-2 rounded-xl border shrink-0 mt-0.5 transition-transform group-hover:scale-105 ${meta.bg}`}
                    >
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                          {meta.badge}
                        </span>
                        {!n.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 animate-pulse" />
                        )}
                      </div>

                      <p
                        className={`text-xs leading-snug line-clamp-1 ${
                          n.isRead
                            ? 'font-medium text-slate-700 dark:text-slate-300'
                            : 'font-bold text-slate-900 dark:text-white'
                        }`}
                      >
                        {n.title}
                      </p>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {n.message}
                      </p>

                      <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                        <Clock className="w-3 h-3" />
                        <span>{formatRelativeTime(n.createdAt)}</span>
                      </div>
                    </div>

                    {/* Unread Indicator / Quick Action */}
                    <div className="shrink-0 flex items-center self-center">
                      {!n.isRead ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markSingleReadMutation.mutate(n.id);
                          }}
                          className="p-1 rounded-md text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Mark as read"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Live Status */}
          <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>PostgreSQL Real-Time Feed</span>
            </div>
            <span>{notifications.length} total</span>
          </div>
        </div>
      )}
    </div>
  );
}
