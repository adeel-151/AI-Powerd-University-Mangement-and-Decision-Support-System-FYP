jest.mock('../../database/pool', () => ({
  query: jest.fn().mockRejectedValue(new Error('No DB connection in unit test')),
  pool: { query: jest.fn(), totalCount: 0, idleCount: 0, waitingCount: 0 },
}));

const { CircuitBreaker, CIRCUIT_STATES } = require('../../utils/circuit-breaker');
const { JobQueueService } = require('../../services/job-queue.service');
const {
  sendToUser,
  sendToDepartment,
  sendToRole,
  _internals,
} = require('../../websocket');
const { ROLES } = require('../../constants/roles');

describe('Resilience & Real-Time Architecture Unit Tests', () => {
  describe('CircuitBreaker State Machine', () => {
    it('opens after failureThreshold and recovers through HALF_OPEN -> CLOSED', async () => {
      const breaker = new CircuitBreaker('test-ai', {
        failureThreshold: 2,
        resetTimeoutMs: 30,
      });

      expect(breaker.getStatus().state).toBe(CIRCUIT_STATES.CLOSED);

      await expect(
        breaker.execute(() => Promise.reject(new Error('timeout 1')))
      ).rejects.toThrow('timeout 1');
      expect(breaker.getStatus().state).toBe(CIRCUIT_STATES.CLOSED);

      await expect(
        breaker.execute(() => Promise.reject(new Error('timeout 2')))
      ).rejects.toThrow('timeout 2');
      expect(breaker.getStatus().state).toBe(CIRCUIT_STATES.OPEN);
      expect(breaker.getStatus().totalTrips).toBe(1);

      // While OPEN, fallback executes immediately without calling primary fn
      const actionSpy = jest.fn();
      const fbResult = await breaker.execute(actionSpy, () => ({ degraded: true }));
      expect(actionSpy).not.toHaveBeenCalled();
      expect(fbResult).toEqual({ degraded: true });

      // Wait for cooldown so HALF_OPEN trial succeeds and closes breaker
      await new Promise((resolve) => setTimeout(resolve, 45));
      const recovered = await breaker.execute(() => Promise.resolve({ ok: true }));
      expect(recovered).toEqual({ ok: true });
      expect(breaker.getStatus().state).toBe(CIRCUIT_STATES.CLOSED);
    });
  });

  describe('Durable JobQueueService Lifecycle', () => {
    it('runs registered async handlers, updates progress, and records completed/failed states', async () => {
      const queue = new JobQueueService();

      queue.registerHandler('sample_task', async (payload, reportProgress) => {
        await reportProgress(50);
        return { echoed: payload.value };
      });
      queue.registerHandler('failing_task', async () => {
        throw new Error('simulated worker failure');
      });

      const okJob = await queue.enqueue('sample_task', { value: 'abc' }, 1);
      expect(okJob.status).toBe('queued');

      await new Promise((resolve) => setTimeout(resolve, 35));
      const completed = await queue.getJobById(okJob.id);
      expect(completed.status).toBe('completed');
      expect(completed.progress).toBe(100);
      expect(completed.result).toEqual({ echoed: 'abc' });

      const errJob = await queue.enqueue('failing_task', {}, 1);
      await new Promise((resolve) => setTimeout(resolve, 35));
      const failed = await queue.getJobById(errJob.id);
      expect(failed.status).toBe('failed');
      expect(failed.errorMessage).toContain('simulated worker failure');
    });
  });

  describe('WebSocket O(1) Room Indexing & RBAC Channel Guards', () => {
    const teacherSocket = {
      userId: 901,
      departmentId: 12,
      roles: [ROLES.TEACHER],
      isAuthenticated: true,
      readyState: 1,
      send: jest.fn(),
      subscribedChannels: new Set(['proctoring']),
    };

    const studentSocket = {
      userId: 902,
      departmentId: 12,
      roles: [ROLES.STUDENT],
      isAuthenticated: true,
      readyState: 1,
      send: jest.fn(),
      subscribedChannels: new Set(),
    };

    const adminSocket = {
      userId: 903,
      departmentId: null,
      roles: [ROLES.SUPER_ADMIN],
      isAuthenticated: true,
      readyState: 1,
      send: jest.fn(),
      subscribedChannels: new Set(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
      _internals.registerClientRooms(teacherSocket);
      _internals.registerClientRooms(studentSocket);
      _internals.registerClientRooms(adminSocket);
    });

    afterEach(() => {
      _internals.unregisterClientRooms(teacherSocket);
      _internals.unregisterClientRooms(studentSocket);
      _internals.unregisterClientRooms(adminSocket);
    });

    it('delivers targeted events via O(1) user, department, and role rooms and unregisters cleanly', () => {
      expect(sendToUser(902, 'new_notification', { title: 'Quiz Graded' })).toBe(1);
      expect(studentSocket.send).toHaveBeenCalledTimes(1);
      expect(teacherSocket.send).not.toHaveBeenCalled();

      expect(sendToDepartment(12, 'timetable_updated', { version: 2 })).toBe(2);
      expect(teacherSocket.send).toHaveBeenCalledTimes(1);
      expect(adminSocket.send).not.toHaveBeenCalled();

      expect(sendToRole(ROLES.SUPER_ADMIN, 'system_alert', { level: 'info' })).toBe(1);
      expect(adminSocket.send).toHaveBeenCalledTimes(1);

      _internals.unregisterClientRooms(studentSocket);
      expect(sendToUser(902, 'new_notification', { title: 'After Disconnect' })).toBe(0);
    });

    it('enforces RBAC channel subscription permissions', () => {
      expect(_internals.canSubscribeChannel(studentSocket, 'notifications')).toBe(true);
      expect(_internals.canSubscribeChannel(studentSocket, 'proctoring')).toBe(false);
      expect(_internals.canSubscribeChannel(studentSocket, 'system:jobs')).toBe(false);

      expect(_internals.canSubscribeChannel(teacherSocket, 'proctoring')).toBe(true);
      expect(_internals.canSubscribeChannel(teacherSocket, 'system:metrics')).toBe(false);

      expect(_internals.canSubscribeChannel(adminSocket, 'system:metrics')).toBe(true);
      expect(_internals.canSubscribeChannel(adminSocket, 'system:jobs')).toBe(true);
      expect(_internals.canSubscribeChannel(adminSocket, 'proctoring')).toBe(true);
    });
  });
});
