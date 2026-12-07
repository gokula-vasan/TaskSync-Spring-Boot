import { Client } from '@stomp/stompjs';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_KEY, WS_URL } from '../api/client';
import { queryKeys } from '../constants';

const WebSocketContext = createContext(null);

function decodeFrame(frame) {
  try { return JSON.parse(frame.body); } catch { return null; }
}

export function WebSocketProvider({ children }) {
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState(() => {
    const currentToken = localStorage.getItem(TOKEN_KEY);
    return { token: currentToken, status: currentToken && WS_URL ? 'connecting' : 'offline' };
  });
  const clientRef = useRef(null);
  const seenRef = useRef(new Set());
  const token = localStorage.getItem(TOKEN_KEY);
  const status = !token ? 'offline' : connection.token === token ? connection.status : 'connecting';

  useEffect(() => {
    if (!token || !WS_URL) return undefined;
    let alive = true;
    const report = (nextStatus) => { if (alive) setConnection({ token, status: nextStatus }); };
    const client = new Client({
      webSocketFactory: () => new WebSocket(WS_URL),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 4000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        if (!alive) return;
        report('live');
        client.subscribe('/user/queue/notifications', (frame) => {
          const event = decodeFrame(frame);
          if (!event || (event.eventId && seenRef.current.has(event.eventId))) return;
          if (event.eventId) {
            seenRef.current.add(event.eventId);
            if (seenRef.current.size > 300) seenRef.current.delete(seenRef.current.values().next().value);
          }
          queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
          queryClient.invalidateQueries({ queryKey: queryKeys.unread });
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
          const message = event.data?.message;
          if (event.eventType === 'NOTIFICATION_CREATED' && message) toast(message);
        });
        queryClient.invalidateQueries();
      },
      onWebSocketOpen: () => report('connecting'),
      onWebSocketClose: () => report(navigator.onLine ? 'reconnecting' : 'offline'),
      onWebSocketError: () => report('reconnecting'),
      onStompError: (frame) => {
        const message = frame.headers.message || 'The real-time connection reported an error.';
        if (/token|jwt|unknown user|authentication/i.test(message)) {
          localStorage.removeItem(TOKEN_KEY);
          window.dispatchEvent(new CustomEvent('tasksync:unauthorized'));
        } else toast.error(message);
      },
    });
    clientRef.current = client;
    client.activate();
    return () => {
      alive = false;
      clientRef.current = null;
      void client.deactivate();
    };
  }, [token, queryClient]);

  const value = useMemo(() => ({ status, client: clientRef }), [status]);
  return <WebSocketContext.Provider value={value}>{children}</WebSocketContext.Provider>;
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (!context) throw new Error('useWebSocket must be used within WebSocketProvider');
  return context;
}

export function useProjectRealtime(projectId) {
  const { client, status } = useWebSocket();
  const queryClient = useQueryClient();
  useEffect(() => {
    const stomp = client.current;
    if (!projectId || status !== 'live' || !stomp?.connected) return undefined;
    const subscription = stomp.subscribe(`/topic/projects/${projectId}`, (frame) => {
      const event = decodeFrame(frame);
      if (!event || (event.eventId && seenProjectEvents.has(event.eventId))) return;
      if (event.eventId) {
        seenProjectEvents.add(event.eventId);
        if (seenProjectEvents.size > 300) seenProjectEvents.delete(seenProjectEvents.values().next().value);
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      if (event.resourceId) queryClient.invalidateQueries({ queryKey: queryKeys.task(event.resourceId) });
      if (event.eventType?.startsWith('COMMENT_') && event.resourceId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.comments(event.resourceId) });
      }
      if (event.data?.taskId) queryClient.invalidateQueries({ queryKey: queryKeys.activities(event.data.taskId) });
    });
    return () => subscription.unsubscribe();
  }, [client, projectId, queryClient, status]);
}

const seenProjectEvents = new Set();
