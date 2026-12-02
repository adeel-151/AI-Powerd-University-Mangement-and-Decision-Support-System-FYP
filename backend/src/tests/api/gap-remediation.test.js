const request = require('supertest');

const MOCK_USERS = {
  3: {
    id: 3,
    email: 'cs.admin@unismart.edu',
    first_name: 'Department',
    last_name: 'Admin',
    is_active: true,
    department_id: 1,
    roles: ['department_admin'],
    permissions: ['timetable:manage', 'complaints:resolve'],
  },
  5: {
    id: 5,
    email: 'student@unismart.edu',
    first_name: 'Adeel',
    last_name: 'Student',
    is_active: true,
    department_id: 1,
    roles: ['student'],
    permissions: [],
  },
  12: {
    id: 12,
    email: 'dr.tariq@unismart.edu',
    first_name: 'Tariq',
    last_name: 'Mehmood',
    is_active: true,
    department_id: 1,
    roles: ['teacher'],
    permissions: ['questions:manage', 'ai:generate_questions'],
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

jest.mock('../../modules/assessments/questions/questions.service', () => ({
  approveQuestion: jest.fn(),
  listQuestions: jest.fn(),
  getQuestionById: jest.fn(),
  createQuestion: jest.fn(),
  updateQuestion: jest.fn(),
  deleteQuestion: jest.fn(),
}));

jest.mock('../../modules/complaints/complaints.service', () => ({
  listComplaints: jest.fn(),
  getComplaintById: jest.fn(),
  createComplaint: jest.fn(),
  updateStatus: jest.fn(),
  submitFeedback: jest.fn(),
  getSummaryStats: jest.fn(),
}));

jest.mock('../../modules/timetable/timetable.service', () => ({
  listSlots: jest.fn(),
  getSlotById: jest.fn(),
  createSlot: jest.fn(),
  updateSlot: jest.fn(),
  deleteSlot: jest.fn(),
  getWeeklySchedule: jest.fn(),
  checkCollision: jest.fn(),
  autoGenerateTimetable: jest.fn(),
  approveTimetable: jest.fn(),
}));

jest.mock('../../modules/ai/ai.service', () => ({
  listConversations: jest.fn(),
  getConversationMessages: jest.fn(),
  chatWithCopilot: jest.fn(),
  streamCopilotChat: jest.fn(),
  generateQuestions: jest.fn(),
  triageComplaint: jest.fn(),
  submitMessageFeedback: jest.fn(),
  getGovernanceMetrics: jest.fn(),
  getEvaluationReport: jest.fn(),
}));

jest.mock('../../services/job-queue.service', () => ({
  jobQueueService: {
    registerHandler: jest.fn(),
    enqueue: jest.fn(),
    listRecentJobs: jest.fn(),
    getJobById: jest.fn(),
  },
}));

const app = require('../../app');
const QuestionsService = require('../../modules/assessments/questions/questions.service');
const ComplaintsService = require('../../modules/complaints/complaints.service');
const TimetableService = require('../../modules/timetable/timetable.service');
const AiService = require('../../modules/ai/ai.service');
const { jobQueueService } = require('../../services/job-queue.service');
const { generateAccessToken } = require('../../utils/token');

describe('Core Academic Workflows & AI Governance API Contracts (Supertest)', () => {
  const teacherToken = generateAccessToken({
    id: 12,
    email: 'dr.tariq@unismart.edu',
    roles: ['teacher'],
    permissions: ['questions:manage', 'ai:generate_questions'],
  });

  const studentToken = generateAccessToken({
    id: 5,
    email: 'student@unismart.edu',
    roles: ['student'],
    permissions: [],
  });

  const deptAdminToken = generateAccessToken({
    id: 3,
    email: 'cs.admin@unismart.edu',
    roles: ['department_admin'],
    departmentId: 1,
    permissions: ['timetable:manage', 'complaints:resolve'],
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows teachers to approve/reject draft questions via PATCH /api/v1/questions/:id/approve', async () => {
    QuestionsService.approveQuestion.mockResolvedValue({
      id: 42,
      approvalStatus: 'approved',
    });

    const res = await request(app)
      .patch('/api/v1/questions/42/approve')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ approvalStatus: 'approved', reviewNotes: 'Verified Bloom Apply level' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.approvalStatus).toBe('approved');
    expect(QuestionsService.approveQuestion).toHaveBeenCalledWith(
      '42',
      'approved',
      'Verified Bloom Apply level',
      expect.objectContaining({ id: 12 }),
      expect.any(Object)
    );
  });

  it('accepts location and evidenceUrl when submitting a complaint via POST /api/v1/complaints', async () => {
    ComplaintsService.createComplaint.mockResolvedValue({
      id: 101,
      title: 'Projector flickering in Lab 2',
      location: 'CS Block Lab 2',
      evidenceUrl: '/uploads/170000-proof.png',
    });

    const res = await request(app)
      .post('/api/v1/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        category: 'facilities',
        title: 'Projector flickering in Lab 2',
        description: 'Screen loses signal every 5 minutes during lab.',
        location: 'CS Block Lab 2',
        evidenceUrl: '/uploads/170000-proof.png',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.location).toBe('CS Block Lab 2');
    expect(res.body.data.evidenceUrl).toBe('/uploads/170000-proof.png');
  });

  it('records requester feedback on resolved complaints via POST /api/v1/complaints/:id/feedback', async () => {
    ComplaintsService.submitFeedback.mockResolvedValue({
      id: 101,
      feedbackRating: 5,
      feedbackComment: 'Fixed within 12 hours!',
    });

    const res = await request(app)
      .post('/api/v1/complaints/101/feedback')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 5, comment: 'Fixed within 12 hours!' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.feedbackRating).toBe(5);
  });

  it('supports draft timetable generation and batch approval workflow', async () => {
    TimetableService.autoGenerateTimetable.mockResolvedValue({
      summary: { scheduledCount: 4, mode: 'draft', approvalStatus: 'draft' },
      scheduled: [],
      skipped: [],
    });
    TimetableService.approveTimetable.mockResolvedValue({
      updatedCount: 4,
      approvalStatus: 'approved',
    });

    const genRes = await request(app)
      .post('/api/v1/timetable/generate')
      .set('Authorization', `Bearer ${deptAdminToken}`)
      .send({ departmentId: 1, mode: 'draft' });

    expect(genRes.statusCode).toBe(200);
    expect(genRes.body.data.summary.approvalStatus).toBe('draft');

    const appRes = await request(app)
      .post('/api/v1/timetable/approve')
      .set('Authorization', `Bearer ${deptAdminToken}`)
      .send({ departmentId: 1, approvalStatus: 'approved' });

    expect(appRes.statusCode).toBe(200);
    expect(appRes.body.data.updatedCount).toBe(4);
  });

  it('records AI assistant message feedback (1/-1) and exposes metrics & evaluation endpoints to admins', async () => {
    AiService.submitMessageFeedback.mockResolvedValue({ id: 77, feedbackRating: 1 });
    AiService.getGovernanceMetrics.mockResolvedValue({ summary: { totalCalls: 10, fallbackRatePct: 0 } });
    AiService.getEvaluationReport.mockResolvedValue({ status: 'executed', groundednessPct: 100 });

    const fbRes = await request(app)
      .post('/api/v1/ai/messages/77/feedback')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 1 });
    expect(fbRes.statusCode).toBe(200);
    expect(fbRes.body.data.feedbackRating).toBe(1);

    const metricsRes = await request(app)
      .get('/api/v1/ai/metrics')
      .set('Authorization', `Bearer ${deptAdminToken}`);
    expect(metricsRes.statusCode).toBe(200);
    expect(metricsRes.body.meta?.requestId).toBeDefined();

    const evalRes = await request(app)
      .get('/api/v1/ai/evaluation')
      .set('Authorization', `Bearer ${deptAdminToken}`);
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.data.groundednessPct).toBe(100);
  });

  it('exposes OpenMetrics text exposition at GET /metrics/prometheus', async () => {
    const res = await request(app).get('/metrics/prometheus');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('# TYPE unismart_http_requests_total counter');
    expect(res.text).toContain('unismart_ai_circuit_state');
  });

  it('streams AI Copilot SSE events via POST /api/v1/ai/chat/stream', async () => {
    AiService.streamCopilotChat.mockImplementation(async (_body, _user, _req, emit) => {
      emit('status', { stage: 'Retrieving policies...' });
      emit('delta', { text: 'Minimum HEC attendance is 75%.' });
      emit('done', { reply: 'Minimum HEC attendance is 75%.' });
    });

    const res = await request(app)
      .post('/api/v1/ai/chat/stream')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: 'What is minimum attendance?' });

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('event: status');
    expect(res.text).toContain('event: delta');
    expect(res.text).toContain('event: done');
  });

  it('queues async AI risk recalculation (202) and enforces admin RBAC on /api/v1/system/jobs', async () => {
    jobQueueService.enqueue.mockResolvedValue({
      id: 404,
      type: 'risk_recalculation',
      status: 'queued',
      progress: 0,
    });
    jobQueueService.listRecentJobs.mockResolvedValue([
      { id: 404, type: 'risk_recalculation', status: 'completed', progress: 100 },
    ]);

    const qRes = await request(app)
      .post('/api/v1/ai/risk/recalculate')
      .set('Authorization', `Bearer ${deptAdminToken}`)
      .send({ async: true });

    expect(qRes.statusCode).toBe(202);
    expect(qRes.body.data.job.status).toBe('queued');

    const deniedRes = await request(app)
      .get('/api/v1/system/jobs')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(deniedRes.statusCode).toBe(403);

    const jobsRes = await request(app)
      .get('/api/v1/system/jobs')
      .set('Authorization', `Bearer ${deptAdminToken}`);
    expect(jobsRes.statusCode).toBe(200);
    expect(jobsRes.body.data[0].id).toBe(404);
  });
});
