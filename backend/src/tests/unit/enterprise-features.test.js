const { MemoryCache } = require('../../utils/cache');
const { idempotency, idempotencyStore } = require('../../middleware/idempotency');
const { FeatureFlagService } = require('../../services/feature-flag.service');
const { requireFeatureFlag } = require('../../middleware/feature-flag');
const OptimisticLock = require('../../utils/optimistic-lock');
const WebhookService = require('../../services/webhook.service');
const { ConflictError } = require('../../errors/app-error');

describe('Enterprise Features Test Suite', () => {
  describe('MemoryCache Utility', () => {
    let testCache;

    beforeEach(() => {
      testCache = new MemoryCache(60, 50);
    });

    test('should store and retrieve data within TTL', () => {
      testCache.set('course:101', { name: 'Data Structures' }, 10, 'courses');
      const data = testCache.get('course:101');
      expect(data).toEqual({ name: 'Data Structures' });
    });

    test('should return null and increment misses for non-existent key', () => {
      const data = testCache.get('course:999');
      expect(data).toBeNull();
      const metrics = testCache.getMetrics();
      expect(metrics.misses).toBe(1);
    });

    test('should invalidate entries by tag', () => {
      testCache.set('course:1', { name: 'CS1' }, 60, 'courses');
      testCache.set('course:2', { name: 'CS2' }, 60, 'courses');
      testCache.set('dept:1', { name: 'CS Dept' }, 60, 'departments');

      const count = testCache.invalidateTag('courses');
      expect(count).toBe(2);
      expect(testCache.get('course:1')).toBeNull();
      expect(testCache.get('course:2')).toBeNull();
      expect(testCache.get('dept:1')).toEqual({ name: 'CS Dept' });
    });

    test('should report accurate hit rate metrics', () => {
      testCache.set('key1', 'val1');
      testCache.get('key1'); // hit
      testCache.get('key1'); // hit
      testCache.get('nonexistent'); // miss

      const metrics = testCache.getMetrics();
      expect(metrics.hits).toBe(2);
      expect(metrics.misses).toBe(1);
      expect(metrics.hitRate).toBe('66.67%');
    });
  });

  describe('Idempotency Middleware', () => {
    let middleware;

    beforeEach(() => {
      middleware = idempotency();
      idempotencyStore.clear();
    });

    test('should ignore GET requests without key', (done) => {
      const req = { method: 'GET', headers: {} };
      const res = {};
      middleware(req, res, () => {
        done();
      });
    });

    test('should process first request and save response for replay', () => {
      const req = {
        method: 'POST',
        headers: { 'idempotency-key': 'test-uuid-1' },
        user: { id: 10 },
      };

      const setHeaderMock = jest.fn();
      const jsonMock = jest.fn();
      const res = {
        statusCode: 201,
        setHeader: setHeaderMock,
        json: jsonMock,
      };

      let nextCalled = false;
      middleware(req, res, () => {
        nextCalled = true;
      });

      expect(nextCalled).toBe(true);

      // Simulate handler calling res.json
      res.json({ id: 99, status: 'enrolled' });
      expect(setHeaderMock).toHaveBeenCalledWith('X-Idempotency-Key', 'test-uuid-1');

      // Now simulate a duplicate request with the same idempotency key
      const duplicateReq = {
        method: 'POST',
        headers: { 'idempotency-key': 'test-uuid-1' },
        user: { id: 10 },
      };

      const dupSetHeader = jest.fn();
      const dupJson = jest.fn();
      const dupStatus = jest.fn().mockReturnValue({ json: dupJson });
      const dupRes = {
        setHeader: dupSetHeader,
        status: dupStatus,
      };

      middleware(duplicateReq, dupRes, () => {});

      expect(dupSetHeader).toHaveBeenCalledWith('X-Cache', 'HIT (Idempotent)');
      expect(dupStatus).toHaveBeenCalledWith(201);
      expect(dupJson).toHaveBeenCalledWith({ id: 99, status: 'enrolled' });
    });

    test('should return 409 Conflict if request is currently in-flight', () => {
      const req1 = {
        method: 'POST',
        headers: { 'idempotency-key': 'in-flight-key' },
        user: { id: 5 },
      };
      const res1 = { setHeader: jest.fn(), json: jest.fn() };
      middleware(req1, res1, () => {});

      // Concurrent request with same key before req1 completes
      const req2 = {
        method: 'POST',
        headers: { 'idempotency-key': 'in-flight-key' },
        user: { id: 5 },
      };
      const dupJson = jest.fn();
      const dupStatus = jest.fn().mockReturnValue({ json: dupJson });
      const res2 = { status: dupStatus };

      middleware(req2, res2, () => {});
      expect(dupStatus).toHaveBeenCalledWith(409);
      expect(dupJson).toHaveBeenCalledWith(
        expect.objectContaining({ errorCode: 'IDEMPOTENCY_KEY_IN_FLIGHT' })
      );
    });
  });

  describe('Dynamic Feature Flags', () => {
    let service;

    beforeEach(() => {
      service = new FeatureFlagService();
    });

    test('should check default flag states', () => {
      expect(service.isEnabled('ai_decision_support')).toBe(true);
      expect(service.isEnabled('grade_submission_freeze')).toBe(false);
      expect(service.isEnabled('non_existent')).toBe(false);
    });

    test('should dynamically toggle flag', async () => {
      await service.setFlag('grade_submission_freeze', true, 'dean@unismart.edu');
      expect(service.isEnabled('grade_submission_freeze')).toBe(true);

      const flag = service.getFlag('grade_submission_freeze');
      expect(flag.updatedBy).toBe('dean@unismart.edu');
    });

    test('requireFeatureFlag middleware should block disabled features', () => {
      const gate = requireFeatureFlag('grade_submission_freeze');
      const req = {};
      const jsonMock = jest.fn();
      const statusMock = jest.fn().mockReturnValue({ json: jsonMock });
      const res = { status: statusMock };
      const next = jest.fn();

      gate(req, res, next);
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ errorCode: 'FEATURE_DISABLED' })
      );
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('OptimisticLock Utility', () => {
    test('should pass verification when timestamps match', () => {
      const current = { id: 1, updated_at: '2026-10-15T10:00:00.000Z' };
      expect(() => {
        OptimisticLock.verify(current, '2026-10-15T10:00:00.000Z', 'StudentGrade');
      }).not.toThrow();
    });

    test('should throw ConflictError when versions mismatch', () => {
      const current = { id: 1, updated_at: '2026-10-15T12:00:00.000Z' };
      expect(() => {
        OptimisticLock.verify(current, '2026-10-15T10:00:00.000Z', 'StudentGrade');
      }).toThrow(ConflictError);
    });

    test('should construct SQL query with version check clause', () => {
      const { sql, values } = OptimisticLock.buildUpdateQuery(
        'course_sections',
        42,
        '2026-10-15T10:00:00.000Z',
        { capacity: 60 }
      );

      expect(sql).toContain('UPDATE course_sections');
      expect(sql).toContain('capacity = $1');
      expect(sql).toContain('updated_at = $3');
      expect(values[0]).toBe(60);
      expect(values[1]).toBe(42);
    });
  });

  describe('Webhook Service & Signature Security', () => {
    test('should generate and verify valid HMAC signatures', () => {
      const payload = { event: 'payment.received', data: { amount: 50000 } };
      const signature = WebhookService.signPayload(payload);

      expect(signature).toMatch(/^sha256=[a-f0-9]{64}$/);
      expect(WebhookService.verifySignature(payload, signature)).toBe(true);
    });

    test('should reject invalid or tampered signatures', () => {
      const payload = { event: 'payment.received', data: { amount: 50000 } };
      const badSig = 'sha256=1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
      expect(WebhookService.verifySignature(payload, badSig)).toBe(false);
      expect(WebhookService.verifySignature(payload, null)).toBe(false);
    });

    test('should process payment.received event', async () => {
      const result = await WebhookService.handleIncomingEvent({
        event: 'payment.received',
        data: {
          studentId: 101,
          amount: 75000,
          transactionId: 'TXN-998877',
          semester: 'Fall 2026',
        },
      });

      expect(result.processed).toBe(true);
      expect(result.message).toContain('PKR 75000');
    });
  });
});
