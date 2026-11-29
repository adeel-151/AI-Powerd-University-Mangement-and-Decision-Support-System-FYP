import { useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth.store';
import { toast } from 'sonner';

/**
 * useWebSocket Hook
 * Manages WebSocket connection to UniSmart AI backend event bus,
 * authenticates with JWT, and triggers live notifications & toasts.
 */
export function useWebSocket() {
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const connectRef = useRef(null);

  const connect = useCallback(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setIsConnected(false);
      return;
    }

    const token = localStorage.getItem('unismart_access_token');
    if (!token) return;

    // Build WebSocket URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws?token=${encodeURIComponent(token)}`;

    try {
      if (socketRef.current) {
        socketRef.current.close();
      }

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
        // Send dynamic auth message as well for maximum compatibility
        ws.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          // Handle incoming events
          switch (payload.type) {
            case 'connected':
            case 'auth_success':
              break;

            case 'notification': {
              const notif = payload.data || {};
              queryClient.invalidateQueries({ queryKey: ['notifications'] });
              queryClient.invalidateQueries({ queryKey: ['notifications-all'] });
              queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });

              // Route styled toast alert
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
                queryClient.invalidateQueries({ queryKey: ['student-results'] });
              } else if (notif.type === 'assignment_due') {
                toast.info(notif.title || 'New Assessment', {
                  description: notif.message,
                  duration: 6000,
                });
                queryClient.invalidateQueries({ queryKey: ['student-assessments-all'] });
              } else if (notif.type === 'complaint_update') {
                toast.info(notif.title || 'Grievance Update', {
                  description: notif.message,
                  duration: 6000,
                });
                queryClient.invalidateQueries({ queryKey: ['student-complaints'] });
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
              queryClient.invalidateQueries({ queryKey: ['announcements'] });
              queryClient.invalidateQueries({ queryKey: ['announcements-all'] });
              toast.info(`📢 ${ann.title || 'Announcement'}`, {
                description: ann.content?.length > 120 ? `${ann.content.slice(0, 120)}...` : ann.content,
                duration: 7000,
              });
              break;
            }

            case 'complaint_new': {
              const comp = payload.data || {};
              queryClient.invalidateQueries({ queryKey: ['dept-complaints'] });
              queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
              toast.warning(`New Grievance Registered (#${comp.id})`, {
                description: `${comp.title || ''} [Priority: ${comp.priority || 'medium'}]`,
                duration: 6000,
              });
              break;
            }

            case 'pong':
              break;

            default:
              break;
          }
        } catch (err) {
          console.debug('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        // Exponential backoff reconnect
        if (isAuthenticated && reconnectAttemptsRef.current < 10) {
          const timeout = Math.min(1000 * Math.pow(1.5, reconnectAttemptsRef.current), 15000);
          reconnectAttemptsRef.current += 1;
          reconnectTimeoutRef.current = setTimeout(() => {
            connectRef.current?.();
          }, timeout);
        }
      };

      ws.onerror = () => {
        setIsConnected(false);
      };
    } catch (err) {
      console.debug('WebSocket connection initialization error:', err);
    }
  }, [isAuthenticated, user, queryClient]);

  useEffect(() => {
    connectRef.current = connect;
    connect();

    // Heartbeat ping interval every 25 seconds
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
