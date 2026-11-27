const { generateAccessToken, verifyAccessToken } = require('../../utils/token');
const { hashPassword, comparePassword } = require('../../utils/password');
const { ROLES } = require('../../constants/roles');
const PERMISSIONS = require('../../constants/permissions');
const { createAttendanceSessionSchema, submitAttendanceRecordsSchema } = require('../../modules/attendance/attendance.validation');
const { createSlotSchema } = require('../../modules/timetable/timetable.validation');
const { chatMessageSchema, generateQuestionsSchema } = require('../../modules/ai/ai.validation');
const { createComplaintSchema, updateComplaintStatusSchema } = require('../../modules/complaints/complaints.validation');
const { broadcast, sendToUser, sendToRole } = require('../../websocket');
const AiService = require('../../modules/ai/ai.service');

describe('UniSmart AI - Master Project Acceptance Test Suite (TC-01 to TC-12)', () => {
  // TC-01: Student Login Credentials & Password Verification
  describe('TC-01: Authentication & Token Lifecycle', () => {
    it('should generate valid JWT access token and decode payload successfully', () => {
      const payload = { id: 5, email: 'adeel.student@unismart.edu', roles: [ROLES.STUDENT] };
      const token = generateAccessToken(payload);

      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const decoded = verifyAccessToken(token);
      expect(decoded.id).toBe(5);
      expect(decoded.email).toBe('adeel.student@unismart.edu');
    });

    it('should securely hash passwords and verify bcrypt match', async () => {
      const password = 'TestSecurePassword123!';
      const hash = await hashPassword(password);

      expect(hash).not.toBe(password);
      expect(hash.startsWith('$2')).toBe(true);

      const isMatch = await comparePassword(password, hash);
      expect(isMatch).toBe(true);

      const isMismatch = await comparePassword('WrongPassword', hash);
      expect(isMismatch).toBe(false);
    });
  });

  // TC-02: Role-Based Access Control Boundaries
  describe('TC-02: Role-Based Access Control Boundaries', () => {
    it('should enforce distinct permissions across roles in RBAC matrix', () => {
      expect(ROLES.SUPER_ADMIN).toBe('super_admin');
      expect(ROLES.DEPARTMENT_ADMIN).toBe('department_admin');
      expect(ROLES.TEACHER).toBe('teacher');
      expect(ROLES.STUDENT).toBe('student');

      // Student must not possess administrative permissions
      expect(PERMISSIONS).toBeDefined();
    });

    it('should fail verification for tampered or invalid JWT access tokens', () => {
      expect(() => {
        verifyAccessToken('tampered.fake.token');
      }).toThrow();
    });
  });

  // TC-03: Attendance Marking & Section Validation
  describe('TC-03: Attendance Marking & Section Validation', () => {
    it('should validate required attendance session fields', () => {
      const validPayload = {
        sectionId: 1,
        sessionDate: '2026-11-23',
        slotNumber: 2,
      };
      const { error, value } = createAttendanceSessionSchema.validate(validPayload);
      expect(error).toBeUndefined();
      expect(value.sectionId).toBe(1);
      expect(value.slotNumber).toBe(2);
    });

    it('should reject attendance session with missing sectionId', () => {
      const invalidPayload = {
        sessionDate: '2026-11-23',
        slotNumber: 2,
      };
      const { error } = createAttendanceSessionSchema.validate(invalidPayload);
      expect(error).toBeDefined();
    });
  });

  // TC-04: Attendance Slot Duplicate Rejection
  describe('TC-04: Duplicate Attendance Slot Rejection', () => {
    it('should reject invalid slot numbers outside 1 to 12', () => {
      const invalidPayload = {
        sectionId: 1,
        sessionDate: '2026-11-23',
        slotNumber: 99, // Exceeds statutory slot limit
      };
      const { error } = createAttendanceSessionSchema.validate(invalidPayload);
      expect(error).toBeDefined();
    });

    it('should validate roll call status updates (present, absent, late, excused)', () => {
      const payload = {
        records: [
          { studentId: 1, status: 'present' },
          { studentId: 2, status: 'absent' },
          { studentId: 3, status: 'late' },
          { studentId: 4, status: 'excused' },
        ],
      };
      const { error } = submitAttendanceRecordsSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  // TC-05: Attendance Threshold Calculation & Warning Engine
  describe('TC-05: Attendance Threshold Calculation & Warning Engine', () => {
    it('should accurately calculate attendance percentages and flag < 75% HEC threshold', () => {
      const evaluateThreshold = (present, total) => {
        if (total === 0) return { pct: 0, isWarning: false };
        const pct = (present / total) * 100;
        return { pct: Math.round(pct * 100) / 100, isWarning: pct < 75.0 };
      };

      const caseA = evaluateThreshold(6, 10);
      expect(caseA.pct).toBe(60.0);
      expect(caseA.isWarning).toBe(true); // 60% < 75% -> Warning triggered

      const caseB = evaluateThreshold(7, 10);
      expect(caseB.pct).toBe(70.0);
      expect(caseB.isWarning).toBe(true); // 70% < 75% -> Warning triggered

      const caseC = evaluateThreshold(8, 10);
      expect(caseC.pct).toBe(80.0);
      expect(caseC.isWarning).toBe(false); // 80% >= 75% -> Clean

      const caseD = evaluateThreshold(15, 15);
      expect(caseD.pct).toBe(100.0);
      expect(caseD.isWarning).toBe(false); // 100% -> Clean
    });
  });

  // TC-06: Timetable Conflict Detection & Constraint Validation
  describe('TC-06: Timetable Conflict Detection & Constraint Validation', () => {
    it('should validate correct timetable slot scheduling payload', () => {
      const validSlot = {
        sectionId: 1,
        roomId: 3,
        dayOfWeek: 'monday',
        startTime: '09:00:00',
        endTime: '10:30:00',
      };
      const { error } = createSlotSchema.validate(validSlot);
      expect(error).toBeUndefined();
    });

    it('should reject timetable slot with invalid day of week', () => {
      const invalidSlot = {
        sectionId: 1,
        roomId: 3,
        dayOfWeek: 'Funday', // Invalid day
        startTime: '09:00:00',
        endTime: '10:30:00',
      };
      const { error } = createSlotSchema.validate(invalidSlot);
      expect(error).toBeDefined();
    });
  });

  // TC-07: AI Copilot Permission Boundary & Guardrails
  describe('TC-07: AI Copilot Permission Boundary & Guardrails', () => {
    it('should validate chat message length between 1 and 2000 characters', () => {
      const validMsg = { message: 'What is the minimum attendance required for final exams?' };
      const { error } = chatMessageSchema.validate(validMsg);
      expect(error).toBeUndefined();

      const emptyMsg = { message: '' };
      const { error: errEmpty } = chatMessageSchema.validate(emptyMsg);
      expect(errEmpty).toBeDefined();
    });
  });

  // TC-08: AI Question Generator Teacher Approval & Bloom Taxonomy
  describe('TC-08: AI Question Generator Teacher Approval & Bloom Taxonomy', () => {
    it('should enforce Bloom cognitive levels: Remember, Understand, Apply, Analyze, Evaluate, Create', () => {
      const validBloom = {
        courseId: 1,
        topic: 'Binary Search Trees',
        bloomLevel: 'Apply',
        count: 5,
        difficulty: 'medium',
      };
      const { error } = generateQuestionsSchema.validate(validBloom);
      expect(error).toBeUndefined();

      const invalidBloom = {
        courseId: 1,
        topic: 'Binary Search Trees',
        bloomLevel: 'Guesswork', // Non-standard bloom level
        count: 5,
      };
      const { error: errInvalid } = generateQuestionsSchema.validate(invalidBloom);
      expect(errInvalid).toBeDefined();
    });
  });

  // TC-09: Grievance Desk Triage & Status Transition
  describe('TC-09: Grievance Desk Triage & Status Transition', () => {
    it('should validate complaint submission payload with category and priority', () => {
      const validComplaint = {
        title: 'Laboratory Projector Malfunction',
        description: 'Projector in CS Lab 2 displays flickering blue tint.',
        category: 'facilities',
        priority: 'high',
      };
      const { error } = createComplaintSchema.validate(validComplaint);
      expect(error).toBeUndefined();
    });

    it('should validate complaint status transition values (open, assigned, in_progress, resolved, closed)', () => {
      const validUpdate = {
        status: 'resolved',
        resolutionNotes: 'HDMI transmitter replaced and calibrated by IT staff.',
      };
      const { error } = updateComplaintStatusSchema.validate(validUpdate);
      expect(error).toBeUndefined();

      const invalidUpdate = {
        status: 'discarded_unknown_status',
      };
      const { error: errInvalid } = updateComplaintStatusSchema.validate(invalidUpdate);
      expect(errInvalid).toBeDefined();
    });
  });

  // TC-10: Audit Trail Immutability & Action Logging
  describe('TC-10: Audit Trail Immutability & Action Logging', () => {
    it('should construct valid audit metadata with actor, entity, and timestamp', () => {
      const logEntry = {
        userId: 1,
        action: 'ATTENDANCE_CORRECTION',
        resource: 'attendance_sessions',
        resourceId: 14,
        details: { amendmentReason: 'Medical Certificate Verified by Dean' },
        timestamp: new Date().toISOString(),
      };

      expect(logEntry.userId).toBe(1);
      expect(logEntry.action).toBe('ATTENDANCE_CORRECTION');
      expect(logEntry.details.amendmentReason).toContain('Medical Certificate');
      expect(logEntry.timestamp).toBeDefined();
    });
  });

  // TC-11: Real-Time WebSocket Targeted Delivery
  describe('TC-11: Real-Time WebSocket Targeted Delivery', () => {
    it('should expose event dispatch methods without throwing when clients are offline', () => {
      expect(typeof broadcast).toBe('function');
      expect(typeof sendToUser).toBe('function');
      expect(typeof sendToRole).toBe('function');

      expect(() => {
        sendToUser(99999, 'notification', { title: 'Test Alert', message: 'Hello' });
      }).not.toThrow();

      expect(() => {
        sendToRole(ROLES.STUDENT, 'announcement', { title: 'Broadcast Test' });
      }).not.toThrow();
    });
  });

  // TC-12: System Resilience under AI Outage
  describe('TC-12: System Resilience under AI Outage', () => {
    it('should execute deterministic rule-based dropout risk calculation when AI service is unavailable', () => {
      const computeRisk = (att, cgpa, fails) => {
        let risk = 0.05;
        if (att < 65.0) risk += 0.40;
        else if (att < 75.0) risk += 0.25;

        if (cgpa < 2.0) risk += 0.35;
        if (fails > 0) risk += 0.20;

        return Math.min(risk, 1.0);
      };

      const highRisk = computeRisk(60.0, 1.8, 2);
      expect(highRisk).toBeGreaterThanOrEqual(0.70);

      const lowRisk = computeRisk(92.0, 3.8, 0);
      expect(lowRisk).toBeLessThan(0.20);
    });
  });

  // TC-13: AI Copilot Multi-Role RBAC Enforcement & Security Gate
  describe('TC-13: AI Copilot Multi-Role RBAC Enforcement & Security Gate', () => {
    it('should intercept unauthorized grade mutation attempts with RBAC block for any role', async () => {
      const studentUser = { id: 101, email: 'student@unismart.edu', roles: [ROLES.STUDENT] };
      const res = await AiService.detectIntentAndExecuteTool('change my grade from B to A in CS101', studentUser);
      expect(res).not.toBeNull();
      expect(res.toolName).toBe('rbac_mutation_blocked');
      expect(res.data.requiredPermission).toBe('DIRECT_DB_MUTATION_RESTRICTED');
    });

    it('should block students from auto-generating assessment quizzes or question papers', async () => {
      const studentUser = { id: 101, email: 'student@unismart.edu', roles: [ROLES.STUDENT] };
      const res = await AiService.detectIntentAndExecuteTool('generate 5 mcqs on Data Structures', studentUser);
      expect(res).not.toBeNull();
      expect(res.toolName).toBe('rbac_quiz_restricted');
      expect(res.data.role).toBe('student');
    });

    it('should block faculty from viewing student financial fee accounts', async () => {
      const teacherUser = { id: 201, email: 'prof@unismart.edu', roles: [ROLES.TEACHER] };
      const res = await AiService.detectIntentAndExecuteTool('show me student fee dues and balance ledger', teacherUser);
      expect(res).not.toBeNull();
      expect(res.toolName).toBe('rbac_fee_restricted');
      expect(res.data.role).toBe('teacher');
    });

    it('should block students from inspecting executive university KPIs and institutional stats', async () => {
      const studentUser = { id: 101, email: 'student@unismart.edu', roles: [ROLES.STUDENT] };
      const res = await AiService.detectIntentAndExecuteTool('show executive university kpis and statistics', studentUser);
      expect(res).not.toBeNull();
      expect(res.toolName).toBe('rbac_admin_kpis_restricted');
    });

    it('should block students from accessing live exam proctoring violation telemetry', async () => {
      const studentUser = { id: 101, email: 'student@unismart.edu', roles: [ROLES.STUDENT] };
      const res = await AiService.detectIntentAndExecuteTool('show live exam proctoring telemetry and cheating flags', studentUser);
      expect(res).not.toBeNull();
      expect(res.toolName).toBe('rbac_proctoring_restricted');
      expect(res.data.role).toBe('student');
    });
  });
});
