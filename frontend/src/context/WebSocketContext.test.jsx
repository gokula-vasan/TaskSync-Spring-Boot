import { act, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_KEY } from '../api/client';
import { WebSocketProvider, useProjectRealtime, useWebSocket } from './WebSocketContext';

const { socketMocks, toastMock } = vi.hoisted(() => {
  const toast = vi.fn();
  toast.error = vi.fn();
  toast.success = vi.fn();
  return { socketMocks: { clients: [] }, toastMock: toast };
});

vi.mock('@stomp/stompjs', () => ({ Client: class MockClient {
  constructor(config) { this.config = config; this.connected = false; this.subscriptions = []; this.deactivate = vi.fn(async () => {}); socketMocks.clients.push(this); }
  activate() { queueMicrotask(() => { this.config.onWebSocketOpen?.(); this.connected = true; this.config.onConnect?.(); }); }
  subscribe(destination, callback) { const subscription = { destination, callback, unsubscribe: vi.fn() }; this.subscriptions.push(subscription); return subscription; }
} }));
vi.mock('react-hot-toast', () => ({ default: toastMock }));

function ConnectionProbe() {
  const { status } = useWebSocket();
  useProjectRealtime(42);
  return <output>{status}</output>;
}

function renderProvider() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={queryClient}><WebSocketProvider><ConnectionProbe /></WebSocketProvider></QueryClientProvider>);
  return { ...view, queryClient };
}

describe('authenticated STOMP connection lifecycle', () => {
  beforeEach(() => { socketMocks.clients.length = 0; toastMock.mockClear(); localStorage.setItem(TOKEN_KEY, 'test-only-token'); });

  it('connects with the JWT, subscribes to personal and project destinations, and cleans up', async () => {
    const view = renderProvider();
    await waitFor(() => expect(screen.getByText('live')).toBeInTheDocument());
    const client = socketMocks.clients[0];
    expect(client.config.connectHeaders.Authorization).toBe('Bearer test-only-token');
    await waitFor(() => expect(client.subscriptions.some((subscription) => subscription.destination === '/topic/projects/42')).toBe(true));
    expect(client.subscriptions.map((subscription) => subscription.destination)).toEqual(expect.arrayContaining(['/user/queue/notifications', '/topic/projects/42']));

    const personal = client.subscriptions.find((subscription) => subscription.destination === '/user/queue/notifications');
    const frame = { body: JSON.stringify({ eventId: 'event-1', eventType: 'NOTIFICATION_CREATED', data: { message: 'Task assigned to you' } }) };
    act(() => { personal.callback(frame); personal.callback(frame); });
    expect(toastMock).toHaveBeenCalledTimes(1);

    view.unmount();
    expect(client.deactivate).toHaveBeenCalledOnce();
    expect(client.subscriptions.find((subscription) => subscription.destination === '/topic/projects/42').unsubscribe).toHaveBeenCalledOnce();
    view.queryClient.clear();
  });

  it('marks an interrupted connection as reconnecting and re-subscribes after reconnect', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByText('live')).toBeInTheDocument());
    const client = socketMocks.clients[0];
    act(() => client.config.onWebSocketClose());
    await waitFor(() => expect(screen.getByText('reconnecting')).toBeInTheDocument());
    act(() => { client.connected = true; client.config.onConnect(); });
    await waitFor(() => expect(client.subscriptions.filter((item) => item.destination === '/topic/projects/42')).toHaveLength(2));
  });
});
