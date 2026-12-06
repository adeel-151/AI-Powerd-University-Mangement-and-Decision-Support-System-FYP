import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth.store';
import { useRealtimeStore } from '../store/realtime.store';
import { QUERY_KEYS } from '../lib/query-keys';
import { toast } from 'sonner';

/**
 * useWebSocket Hook
 * Connects cleanly to UniSmart AI real-time event bus (first-frame auth without URL token leak),
 * synchronizes React Query caches using canonical keys, and replays missed updates on reconnect.
 */
export function useWebSocket() {
  const { user, isAuthenticated } = useAuthStore();
  const isConnected = useRealtimeStore((s) => s.isWsConnected);
  const setWsConnected = useRealtimeStore((s) => s.setWsConnected);
  const touchEvent = useRealtimeStore((s) => s.touchEvent);
  const pushProctoringAlert = useRealtimeStore((s) => s.pushProctoringAlert);
  const setLiveSystemMetrics = useRealtimeStore((s) => s.setLiveSystemMetrics);

  const queryClient = useQueryClient();

  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const hasAuthenticatedOnceRef = useRef(false);
  const connectRef = useRef(null);

  const connect = useCallback(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      hasAuthenticatedOnceRef.current = false;
      setWsConnected(false);
      return;
    }

    const token = localStorage.getItem('unismart_access_token');
    if (!token) return;

    // Never leak JWT access tokens in query params or server access logs
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    try {
      if (socketRef.current) {
        socketRef.current.close();
      }

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        reconnectAttemptsRef.current = 0;
        ws.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          switch (payload.type) {
            case 'connected':
            case 'pong':
            case 'subscribed':
              break;

            case 'auth_success': {
              setWsConnected(true);
              const roles = payload.user?.roles || user?.roles || [];
              if (roles.includes('super_admin') || roles.includes('department_admin')) {
                ws.send(JSON.stringify({ type: 'subscribe', channel: 'system:metrics' }));
                ws.send(JSON.stringify({ type: 'subscribe', channel: 'system:jobs' }));
                ws.send(JSON.stringify({ type: 'subscribe', channel: 'proctoring' }));
              } else if (roles.includes('teacher')) {
                ws.send(JSON.stringify({ type: 'subscribe', channel: 'proctoring' }));
              }

              // Reconnect catch-up sync for any updates missed while offline
              if (hasAuthenticatedOnceRef.current) {
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS_USER });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS_PAGE });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ANNOUNCEMENTS_LIST });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TIMETABLE_STUDIO });
              }
              hasAuthenticatedOnceRef.current = true;
              break;
            }

            case 'auth_error':
              setWsConnected(false);
              break;

            case 'notification': {
              const notif = payload.data || {};
              touchEvent();

              // Optimistically prepend to notification popover cache if present
              queryClient.setQueryData(QUERY_KEYS.NOTIFICATIONS_USER, (old) => {
                if (!Array.isArray(old)) return old;
                if (old.some((item) => item.id === notif.id)) return old;
                return [notif, ...old].slice(0, 30);
              });

              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS_USER });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS_PAGE });

              if (notif.type === 'attendance_warning') {
                toast.error(notif.title || 'Attendance Alert', {
                  description: notif.message,
                  duration: 8000,
                });
              } else if (notif.type === 'result_published') {
                toast.success(notif.title || 'Result Published', {
                  description: notif.message,
                  duration: 6000,
                });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STUDENT_RESULTS });
              } else if (notif.type === 'assignment_due') {
                toast.info(notif.title || 'New Assessment', {
                  description: notif.message,
                  duration: 6000,
                });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STUDENT_ASSESSMENTS });
              } else if (notif.type === 'complaint_update') {
                toast.info(notif.title || 'Grievance Update', {
                  description: notif.message,
                  duration: 6000,
                });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STUDENT_COMPLAINTS });
              } else {
                toast(notif.title || 'New Notification', {
                  description: notif.message,
                  duration: 5000,
                });
              }
              break;
            }

            case 'announcement': {
              const ann = payload.data || {};
              touchEvent();
              queryClient.setQueryData(QUERY_KEYS.ANNOUNCEMENTS_LIST, (old) => {
                if (!Array.isArray(old)) return old;
                if (old.some((item) => item.id === ann.id)) return old;
                return [ann, ...old];
              });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ANNOUNCEMENTS_LIST });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ANNOUNCEMENTS_TEACHER });

              toast.info(`${ann.title || 'Announcement'}`, {
                description: ann.content?.length > 120 ? `${ann.content.slice(0, 120)}...` : ann.content,
                duration: 7000,
              });
              break;
            }

            case 'complaint_new':
            case 'complaint_updated': {
              const comp = payload.data || {};
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DEPT_COMPLAINTS_LIST });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DEPT_COMPLAINTS_SUMMARY });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STUDENT_COMPLAINTS });

              if (payload.type === 'complaint_new') {
                toast.warning(`New Grievance Registered (#${comp.id})`, {
                  description: `${comp.title || ''} [Priority: ${comp.priority || 'medium'}]`,
                  duration: 6000,
                });
              }
              break;
            }

            case 'timetable_updated':
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TIMETABLE_STUDIO });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TIMETABLE_SLOTS });
              queryClient.invalidateQueries({ queryKey: ['student-timetable-slots'] });
              queryClient.invalidateQueries({ queryKey: ['student-full-timetable'] });
              queryClient.invalidateQueries({ queryKey: ['student-weekly-schedule'] });
              break;

            case 'attendance_updated':
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ATTENDANCE_SESSIONS });
              queryClient.invalidateQueries({ queryKey: ['student-attendance-summary'] });
              queryClient.invalidateQueries({ queryKey: ['student-attendance-page'] });
              queryClient.invalidateQueries({ queryKey: ['teacher-attendance-risk-cockpit'] });
              break;

            case 'proctoring_alert': {
              const alert = payload.data || {};
              pushProctoringAlert(alert);
              window.dispatchEvent(new CustomEvent('unismart:proctoring-alert', { detail: alert }));
              if (alert.risk_level === 'high_risk' || alert.risk_level === 'disqualified') {
                toast.error(`Live Proctoring Alert: Exam #${alert.exam_id} / Student #${alert.student_id}`, {
                  description: `${alert.audit_verdict || 'Integrity violation detected'} (Score: ${alert.integrity_score}/100)`,
                  duration: 8000,
                });
              }
              break;
            }

            case 'feature_flag_updated':
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FEATURE_FLAGS });
              break;

            case 'settings_updated':
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SYSTEM_SETTINGS });
              break;

            case 'job_update':
              touchEvent();
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SYSTEM_JOBS });
              queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SYSTEM_BACKUPS });
              if (payload.data?.status === 'completed') {
                toast.success(`Background Job Completed: ${payload.data.type}`);
              } else if (payload.data?.status === 'failed') {
                toast.error(`Background Job Failed: ${payload.data.type}`);
              }
              break;

            case 'system_metrics':
              setLiveSystemMetrics(payload.data);
              break;

            default:
              break;
          }
        } catch (err) {
          console.debug('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (isAuthenticated && reconnectAttemptsRef.current < 10) {
          const timeout = Math.min(1000 * Math.pow(1.5, reconnectAttemptsRef.current), 15000);
          reconnectAttemptsRef.current += 1;
          reconnectTimeoutRef.current = setTimeout(() => {
            connectRef.current?.();
          }, timeout);
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
      };
    } catch (err) {
      console.debug('WebSocket connection initialization error:', err);
    }
  }, [
    isAuthenticated,
    user,
    queryClient,
    setWsConnected,
    touchEvent,
    pushProctoringAlert,
    setLiveSystemMetrics,
  ]);

  useEffect(() => {
    connectRef.current = connect;
    connect();

    const pingInterval = setInterval(() => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    return () => {
      clearInterval(pingInterval);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [connect]);

  const sendMessage = useCallback((data) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(typeof data === 'string' ? data : JSON.stringify(data));
      return true;
    }
    return false;
  }, []);

  return { isConnected, sendMessage };
}
