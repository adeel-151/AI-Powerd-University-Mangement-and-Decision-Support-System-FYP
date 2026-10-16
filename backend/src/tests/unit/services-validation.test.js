const {
  createComplaintSchema,
  updateComplaintStatusSchema,
  queryComplaintSchema,
} = require('../../modules/complaints/complaints.validation');

const {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  queryAnnouncementSchema,
} = require('../../modules/announcements/announcements.validation');

const {
  createNotificationSchema,
  queryNotificationSchema,
} = require('../../modules/notifications/notifications.validation');

const {
  createConversationSchema,
  chatMessageSchema,
  generateQuestionsSchema,
  triageComplaintSchema,
} = require('../../modules/ai/ai.validation');

const {
  queryAuditLogSchema,
} = require('../../modules/audit/audit.validation');

describe('Phase 6: Communication, Complaints, AI, & Audit Validation Test Suite', () => {
  describe('Complaints Validation', () => {
    it('should validate a valid grievance submission payload', () => {
      const payload = {
        category: 'academic',
        title: 'Grading discrepancy in Midterm paper',
        description: 'Question 3 marks were not included in the total score calculation.',
        priority: 'high',
      };
      const { error, value } = createComplaintSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.category).toBe('academic');
      expect(value.priority).toBe('high');
    });

    it('should reject invalid grievance category', () => {
      const payload = {
        category: 'non_existent_category',
        title: 'Complaint Title',
        description: 'Details of the issue',
      };
      const { error } = createComplaintSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate status change with resolution notes', () => {
      const payload = {
        status: 'resolved',
        assignedTo: 4,
        resolutionNotes: 'Paper re-evaluated and 5 marks added to midterm tally.',
      };
      const { error } = updateComplaintStatusSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Announcements Validation', () => {
    it('should validate campus broadcast announcement payload', () => {
      const payload = {
        title: 'Fall 2026 Midterm Examination Schedule Released',
        content: 'Midterm examinations will commence on Monday, November 16th. Check your portals.',
        targetAudience: 'students',
        priority: 'high',
        isPublished: true,
      };
      const { error, value } = createAnnouncementSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.targetAudience).toBe('students');
      expect(value.priority).toBe('high');
    });

    it('should reject announcement with invalid target audience', () => {
      const payload = {
        title: 'Title',
        content: 'Content',
        targetAudience: 'unknown_group',
      };
      const { error } = createAnnouncementSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate announcement update payload', () => {
      const payload = { priority: 'urgent', content: 'Updated broadcast text' };
      const { error } = updateAnnouncementSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Notifications Validation', () => {
    it('should validate a system alert notification dispatch', () => {
      const payload = {
        userId: 12,
        title: 'Low Attendance Warning',
        message: 'Your attendance in CS-301 is currently 68%, below the 75% required threshold.',
        type: 'attendance_warning',
        referenceEntity: 'sections',
        referenceId: 5,
      };
      const { error, value } = createNotificationSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.type).toBe('attendance_warning');
    });

    it('should reject notification with invalid type enum', () => {
      const payload = {
        userId: 12,
        title: 'Alert',
        message: 'Text',
        type: 'spam_alert',
      };
      const { error } = createNotificationSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('AI Copilot Validation', () => {
    it('should validate AI chat prompt payload', () => {
      const payload = {
        conversationId: 3,
        message: 'What is the required passing percentage for Database Systems?',
      };
      const { error } = chatMessageSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject empty chat message payload', () => {
      const payload = { conversationId: 3 };
      const { error } = chatMessageSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate AI question drafting schema with Bloom taxonomy', () => {
      const payload = {
        courseId: 2,
        topic: 'Binary Search Trees & Balancing Algorithms',
        bloomLevel: 'Apply',
        difficulty: 'hard',
        count: 5,
      };
      const { error, value } = generateQuestionsSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.bloomLevel).toBe('Apply');
      expect(value.count).toBe(5);
    });

    it('should validate automated grievance triage input schema', () => {
      const payload = {
        title: 'Broken air conditioner in Lab 3',
        description: 'Room 302 temperature is excessive during afternoon sessions.',
      };
      const { error } = triageComplaintSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Audit Log Query Validation', () => {
    it('should validate audit log search query filters', () => {
      const query = {
        page: 1,
        limit: 25,
        action: 'UPDATE_GRADE',
        entityName: 'enrollments',
      };
      const { error, value } = queryAuditLogSchema.validate(query);
      expect(error).toBeUndefined();
      expect(value.limit).toBe(25);
    });
  });
});
