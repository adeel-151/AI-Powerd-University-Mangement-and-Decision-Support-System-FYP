const request = require('supertest');
const crypto = require('crypto');

const MOCK_USERS = {
  1: {
    id: 1,
    email: 'admin@unismart.edu',
    first_name: 'Super',
    last_name: 'Admin',
    is_active: true,
    department_id: null,
    roles: ['super_admin'],
    permissions: ['users:read', 'users:create', 'roles:assign', 'audit:read'],
  },
  5: {
    id: 5,
    email: 'student@unismart.edu',
    first_name: 'Adeel',
    last_name: 'Student',
    is_active: true,
    department_id: 1,
    roles: ['student'],
    permissions: ['attendance:read', 'results:read'],
  },
};

function mockDbQuery(sql, params = []) {
  const s = String(sql);
  const uid = Number(params[0]);
  const user = MOCK_USERS[uid];
  if (s.includes('FROM users') && user) {
    return Promise.resolve({ rows: [user] });
  }
  if (s.includes('FROM roles') && user) {
    return Promise.resolve({ rows: user.roles.map((name) => ({ name })) });
  }
  if (s.includes('FROM permissions') && user) {
    return Promise.resolve({ rows: user.permissions.map((code) => ({ code })) });
  }
  return Promise.resolve({ rows: [] });
}

jest.mock('../../database/pool', () => ({
  query: jest.fn((sql, params) => mockDbQuery(sql, params)),
  pool: { query: jest.fn((sql, params) => mockDbQuery(sql, params)), totalCount: 1, idleCount: 1, waitingCount: 0 },
}));

jest.mock('../../services/audit.service', () => ({
  log: jest.fn().mockResolvedValue({}),
}));

jest.mock('../../modules/auth/auth.repository', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  getUserRoles: jest.fn().mockResolvedValue([]),
  getUserPermissions: jest.fn().mockResolvedValue([]),
  getUserTwoFactorEnabled: jest.fn().mockResolvedValue(false),
  updatePassword: jest.fn().mockResolvedValue({}),
  createSession: jest.fn().mockResolvedValue({ id: 10 }),
  findSessionByTokenHash: jest.fn(),
  revokeSessionByTokenHash: jest.fn().mockResolvedValue(true),
  revokeAllSessionsForUser: jest.fn().mockResolvedValue(1),
  listActiveSessionsForUser: jest.fn().mockResolvedValue([]),
  createPasswordResetToken: jest.fn().mockResolvedValue({ id: 1 }),
  findValidPasswordResetToken: jest.fn(),
  markPasswordResetTokenUsed: jest.fn().mockResolvedValue({}),
  createTwoFactorChallenge: jest.fn().mockResolvedValue({ id: 1 }),
  findValidTwoFactorChallenge: jest.fn(),
  markTwoFactorChallengeConsumed: jest.fn().mockResolvedValue({}),
}));

jest.mock('../../modules/users/users.service', () => ({
  listUsers: jest.fn().mockResolvedValue({ users: [], pagination: { page: 1, limit: 10, total: 0 } }),
  getUserById: jest.fn().mockResolvedValue({ id: 99, email: 'other@unismart.edu', roles: ['student'] }),
  createUser: jest.fn(),
  updateUser: jest.fn(),
  assignRoles: jest.fn(),
}));

const app = require('../../app');
const AuthRepository = require('../../modules/auth/auth.repository');
const AuditService = require('../../services/audit.service');
const { hashPassword } = require('../../utils/password');
const { generateAccessToken } = require('../../utils/token');

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

describe('Security, Auth, IDOR & RBAC Verification (Supertest)', () => {
  const studentToken = generateAccessToken({
    id: 5,
    email: 'student@unismart.edu',
    roles: ['student'],
    permissions: ['attendance:read', 'results:read'],
  });

  const adminToken = generateAccessToken({
    id: 1,
    email: 'admin@unismart.edu',
    roles: ['super_admin'],
    permissions: ['users:read', 'users:create', 'roles:assign', 'audit:read'],
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sets X-Request-ID on responses and health endpoint', async () => {
    const res = await request(app)
      .get('/health')
      .set('X-Request-ID', 'trace-abc-123');

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-request-id']).toBe('trace-abc-123');
    expect(res.body.success).toBe(true);
  });

  it('rejects unauthenticated requests to protected endpoints with 401 and standard error envelope', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBeDefined();
    expect(res.body.meta?.requestId).toBeDefined();
  });

  it('prevents IDOR when a student tries to view another user via GET /api/v1/users/:id', async () => {
    const res = await request(app)
      .get('/api/v1/users/99')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows an admin with users:read permission to access GET /api/v1/users/:id', async () => {
    const res = await request(app)
      .get('/api/v1/users/99')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.id).toBe(99);
  });

  it('blocks students from admin-only endpoints (settings, audit logs, timetable approve, backup restore)', async () => {
    const paths = [
      { method: 'get', url: '/api/v1/audit-logs' },
      { method: 'patch', url: '/api/v1/system/settings/attendance_threshold', body: { value: { minimumPercentage: 75 } } },
      { method: 'post', url: '/api/v1/timetable/approve', body: { approvalStatus: 'approved' } },
      { method: 'post', url: '/api/v1/system/backup/restore', body: { filename: 'x.json' } },
    ];

    for (const p of paths) {
      const req = request(app)[p.method](p.url).set('Authorization', `Bearer ${studentToken}`);
      if (p.body) req.send(p.body);
      const res = await req;
      expect(res.statusCode).toBe(403);
    }
  });

  it('audits failed logins with LOGIN_FAILED and returns 401', async () => {
    const passwordHash = await hashPassword('CorrectPass123!');
    AuthRepository.findByEmail.mockResolvedValue({
      id: 7,
      email: 'user@unismart.edu',
      password_hash: passwordHash,
      is_active: true,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user@unismart.edu', password: 'WrongPassword!' });

    expect(res.statusCode).toBe(401);
    expect(AuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'LOGIN_FAILED',
        actorId: 7,
      })
    );
  });

  it('issues 2FA challenge instead of session tokens when 2FA is enabled, then verifies OTP', async () => {
    const passwordHash = await hashPassword('CorrectPass123!');
    AuthRepository.findByEmail.mockResolvedValue({
      id: 8,
      email: '2fa@unismart.edu',
      first_name: 'Two',
      last_name: 'Factor',
      password_hash: passwordHash,
      is_active: true,
    });
    AuthRepository.findById.mockResolvedValue({
      id: 8,
      email: '2fa@unismart.edu',
      first_name: 'Two',
      last_name: 'Factor',
      is_active: true,
    });
    AuthRepository.getUserTwoFactorEnabled.mockResolvedValueOnce(true);
    AuthRepository.getUserRoles.mockResolvedValue(['teacher']);
    AuthRepository.getUserPermissions.mockResolvedValue(['questions:manage']);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: '2fa@unismart.edu', password: 'CorrectPass123!' });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.data.requiresTwoFactor).toBe(true);
    expect(loginRes.body.data.accessToken).toBeUndefined();
    expect(loginRes.body.data.challengeToken).toBeDefined();

    const otpCode = loginRes.body.data.devOtpPreview;
    AuthRepository.findValidTwoFactorChallenge.mockResolvedValue({
      id: 1,
      userId: 8,
      codeHash: hashToken(otpCode),
    });

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-2fa')
      .send({
        challengeToken: loginRes.body.data.challengeToken,
        otpCode,
      });

    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.data.accessToken).toBeDefined();
    expect(verifyRes.body.data.refreshToken).toBeDefined();
  });

  it('rejects students from teacher/admin Sec. 10.2 AI question draft and analytics aliases', async () => {
    const qDraftRes = await request(app)
      .post('/api/v1/ai/question-draft')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: 1, topic: 'Sorting' });
    expect(qDraftRes.statusCode).toBe(403);

    const perfRes = await request(app)
      .get('/api/v1/analytics/performance')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(perfRes.statusCode).toBe(403);
  });
});
