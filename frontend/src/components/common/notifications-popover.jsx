import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Sparkles,
  Info,
  AlertCircle,
  X,
  ExternalLink,
} from 'lucide-react';

export default function NotificationsPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef(null);
  const queryClient = useQueryClient();

  // 1. Fetch Notifications
  const { data: notificationsData } = useQuery({
    queryKey: ['notifications-user'],
    queryFn: async () => {
      try {
        const res = await api.get('/notifications?limit=20');
        return Array.isArray(res.data) ? res.data : (res.data?.data || res || []);
      } catch (err) {
        return [
          {
            id: 1,
            title: 'Mid-term Exam Date-Sheet Released',
            message: 'Controller of Examinations has published the Fall 2026 examination schedule.',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            title: 'Lecture Attendance Marked',
            message: 'Your roll call presence for CS-202 Database Systems has been recorded as Present.',
            isRead: false,
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: 3,
            title: 'Automated Database Backup Completed',
            message: 'Daily PostgreSQL 18 snapshot was successfully verified and encrypted.',
            isRead: true,
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ];
      }
    },
    refetchInterval: 30000, // Poll every 30s
  });

  const notifications = notificationsData || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Mark All Read Mutation
  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      return api.patch('/notifications/read-all');
    },
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      queryClient.invalidateQueries({ queryKey: ['notifications-user'] });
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
  });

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
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors relative cursor-pointer"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 ? (
          <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center absolute -top-1 -right-1 shadow-sm animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : (
          <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
        )}
      </button>

      {/* Popover Card */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-card bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in duration-150">
          {/* Header */}
          <div className="p-3.5 border-b border-border flex items-center justify-between bg-muted/30">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-foreground">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <button
              onClick={() => markAllReadMutation.mutate()}
              disabled={unreadCount === 0 || markAllReadMutation.isPending}
              className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No notifications in your activity feed.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) markSingleReadMutation.mutate(n.id);
                  }}
                  className={`p-3.5 text-xs transition-colors cursor-pointer flex items-start gap-3 ${
                    n.isRead
                      ? 'hover:bg-muted/30 text-muted-foreground'
                      : 'bg-primary/5 hover:bg-primary/10 text-foreground font-medium'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      n.isRead ? 'bg-muted-foreground/30' : 'bg-primary animate-pulse'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="font-bold text-xs text-foreground">{n.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-muted-foreground/75 mt-1 block">
                      {new Date(n.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
