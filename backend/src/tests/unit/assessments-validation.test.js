const {
  createAssignmentSchema,
  updateAssignmentSchema,
  queryAssignmentSchema,
} = require('../../modules/assessments/assignments/assignments.validation');

const {
  createSubmissionSchema,
  gradeSubmissionSchema,
} = require('../../modules/assessments/submissions/submissions.validation');

const {
  createQuestionSchema,
  updateQuestionSchema,
  approveQuestionSchema,
  queryQuestionSchema,
} = require('../../modules/assessments/questions/questions.validation');

const {
  createExamSchema,
  updateExamSchema,
  queryExamSchema,
} = require('../../modules/exams/exams.validation');

const {
  createResultSchema,
  bulkResultSchema,
  updateResultSchema,
} = require('../../modules/results/results.validation');

describe('Phase 5: Coursework, Question Bank & Examination Validation Test Suite', () => {
  describe('Assignments Validation', () => {
    it('should validate a valid assignment creation payload', () => {
      const payload = {
        sectionId: 1,
        title: 'Midterm Lab Project - Database Design',
        description: 'Design 3NF relational schema with constraints',
        dueDate: '2026-11-15T23:59:59Z',
        maxMarks: 50.0,
      };
      const { error, value } = createAssignmentSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.maxMarks).toBe(50.0);
    });

    it('should reject missing dueDate and sectionId', () => {
      const payload = { title: 'Assignment 1' };
      const { error } = createAssignmentSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate assignment update with partial fields', () => {
      const payload = { maxMarks: 75.0, title: 'Updated Title' };
      const { error } = updateAssignmentSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Submissions Validation', () => {
    it('should validate student submission with text', () => {
      const payload = {
        assignmentId: 2,
        submissionText: 'Here is my GitHub repository link and architecture summary.',
      };
      const { error } = createSubmissionSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should validate student submission with attachment URL', () => {
      const payload = {
        assignmentId: 2,
        attachmentUrl: 'https://storage.university.edu/submissions/report.pdf',
      };
      const { error } = createSubmissionSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject submission with neither text nor attachment URL', () => {
      const payload = { assignmentId: 2 };
      const { error } = createSubmissionSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate grading payload with positive marks', () => {
      const payload = { marksObtained: 48.5, feedback: 'Excellent schema design and relational integrity.' };
      const { error } = gradeSubmissionSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject negative marks in grading payload', () => {
      const payload = { marksObtained: -5.0 };
      const { error } = gradeSubmissionSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('Questions (Question Bank) Validation', () => {
    it('should validate MCQ question creation with options and Bloom taxonomy', () => {
      const payload = {
        courseId: 3,
        questionText: 'What normal form eliminates transitive functional dependencies?',
        questionType: 'mcq',
        bloomTaxonomyLevel: 'Understand',
        difficulty: 'medium',
        options: ['1NF', '2NF', '3NF', 'BCNF'],
        correctAnswer: '3NF',
        explanation: '3NF requires that no non-prime attribute is transitively dependent on any candidate key.',
      };
      const { error, value } = createQuestionSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.questionType).toBe('mcq');
      expect(value.bloomTaxonomyLevel).toBe('Understand');
    });

    it('should reject invalid Bloom taxonomy level', () => {
      const payload = {
        courseId: 3,
        questionText: 'Explain polymorphism.',
        bloomTaxonomyLevel: 'Memorize', // Invalid
      };
      const { error } = createQuestionSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate question approval status update', () => {
      const payload = { approvalStatus: 'approved', reviewNotes: 'Verified for Midterm Exam' };
      const { error } = approveQuestionSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Exams Validation', () => {
    it('should validate an exam creation payload with valid times', () => {
      const payload = {
        sectionId: 1,
        examType: 'midterm',
        title: 'Midterm Examination Fall 2026',
        examDate: '2026-11-20',
        startTime: '09:00',
        endTime: '11:00',
        totalMarks: 100.0,
        weightagePercent: 25.0,
      };
      const { error, value } = createExamSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.examType).toBe('midterm');
      expect(value.weightagePercent).toBe(25.0);
    });

    it('should reject invalid exam type enum', () => {
      const payload = {
        sectionId: 1,
        examType: 'surprise_test', // Invalid enum
        title: 'Pop Quiz',
        examDate: '2026-11-20',
        startTime: '09:00',
        endTime: '10:00',
      };
      const { error } = createExamSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject weightage exceeding 100%', () => {
      const payload = { weightagePercent: 120.0 };
      const { error } = updateExamSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('Results Validation', () => {
    it('should validate recording an exam score', () => {
      const payload = {
        examId: 1,
        studentId: 5,
        marksObtained: 87.5,
        gradeLetter: 'A',
        remarks: 'Outstanding performance',
      };
      const { error } = createResultSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should validate bulk exam score entry', () => {
      const payload = {
        examId: 1,
        results: [
          { studentId: 1, marksObtained: 92.0, gradeLetter: 'A+' },
          { studentId: 2, marksObtained: 78.5, gradeLetter: 'B+' },
          { studentId: 3, marksObtained: 64.0, gradeLetter: 'C+' },
        ],
      };
      const { error } = bulkResultSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject bulk exam score entry with empty results array', () => {
      const payload = { examId: 1, results: [] };
      const { error } = bulkResultSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject invalid grade letter', () => {
      const payload = { marksObtained: 70.0, gradeLetter: 'Z' };
      const { error } = updateResultSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });
});
