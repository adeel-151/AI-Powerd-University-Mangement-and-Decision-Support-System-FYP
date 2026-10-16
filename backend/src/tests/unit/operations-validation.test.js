const {
  createStudentSchema,
  updateStudentSchema,
  queryStudentSchema,
} = require('../../modules/students/students.validation');

const {
  createTeacherSchema,
  updateTeacherSchema,
  queryTeacherSchema,
} = require('../../modules/teachers/teachers.validation');

const {
  createEnrollmentSchema,
  bulkEnrollSchema,
  gradeEnrollmentSchema,
  queryEnrollmentSchema,
} = require('../../modules/enrollments/enrollments.validation');

const {
  createAttendanceSessionSchema,
  submitAttendanceRecordsSchema,
  queryAttendanceSessionSchema,
} = require('../../modules/attendance/attendance.validation');

const {
  createSlotSchema,
  updateSlotSchema,
  queryWeeklyScheduleSchema,
} = require('../../modules/timetable/timetable.validation');

describe('Phase 4: Operations & Profiles Validation Test Suite', () => {
  describe('Students Validation Schemas', () => {
    it('should validate a valid student creation payload', () => {
      const payload = {
        userId: 10,
        rollNumber: 'FA22-BCS-042',
        registrationNo: 'CIIT/FA22-BCS-042/ISB',
        programId: 1,
        currentSemester: 3,
        cgpa: 3.45,
        admissionDate: '2022-09-01',
        status: 'active',
      };
      const { error, value } = createStudentSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.rollNumber).toBe('FA22-BCS-042');
      expect(value.currentSemester).toBe(3);
    });

    it('should assign default admissionDate and status when omitted in student creation', () => {
      const payload = {
        userId: 11,
        rollNumber: 'FA22-BCS-043',
        registrationNo: 'CIIT/FA22-BCS-043/ISB',
        programId: 1,
      };
      const { error, value } = createStudentSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.currentSemester).toBe(1);
      expect(value.status).toBe('active');
      expect(value.admissionDate).toBeDefined();
    });

    it('should fail when required fields are missing in student creation', () => {
      const payload = {
        rollNumber: 'FA22-BCS-042',
      };
      const { error } = createStudentSchema.validate(payload);
      expect(error).toBeDefined();
      expect(error.details[0].message).toMatch(/required/i);
    });

    it('should fail when student semester is out of 1-12 bounds', () => {
      const payload = {
        userId: 10,
        rollNumber: 'FA22-BCS-042',
        registrationNo: 'CIIT/FA22-BCS-042/ISB',
        programId: 1,
        currentSemester: 15,
      };
      const { error } = createStudentSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate student update with valid partial fields', () => {
      const payload = { currentSemester: 4, cgpa: 3.65 };
      const { error } = updateStudentSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject empty student update payload', () => {
      const { error } = updateStudentSchema.validate({});
      expect(error).toBeDefined();
    });
  });

  describe('Teachers Validation Schemas', () => {
    it('should validate a valid teacher creation payload', () => {
      const payload = {
        userId: 25,
        employeeId: 'EMP-CS-108',
        departmentId: 1,
        designation: 'Associate Professor',
        qualification: 'PhD in Computer Science',
        specialization: 'Artificial Intelligence & Machine Learning',
        status: 'active',
      };
      const { error, value } = createTeacherSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.employeeId).toBe('EMP-CS-108');
    });

    it('should reject invalid teacher status enum', () => {
      const payload = {
        userId: 25,
        employeeId: 'EMP-CS-108',
        departmentId: 1,
        designation: 'Lecturer',
        status: 'fired', // Invalid enum
      };
      const { error } = createTeacherSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate teacher update payload', () => {
      const payload = { designation: 'Full Professor', specialization: 'Deep Learning' };
      const { error } = updateTeacherSchema.validate(payload);
      expect(error).toBeUndefined();
    });
  });

  describe('Enrollments Validation Schemas', () => {
    it('should validate a valid student enrollment payload', () => {
      const payload = { studentId: 5, sectionId: 12 };
      const { error } = createEnrollmentSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should validate bulk enrollment payload with unique student IDs', () => {
      const payload = { sectionId: 8, studentIds: [1, 2, 3, 4, 5] };
      const { error } = bulkEnrollSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject bulk enrollment payload with duplicate student IDs', () => {
      const payload = { sectionId: 8, studentIds: [1, 2, 3, 2] };
      const { error } = bulkEnrollSchema.validate(payload);
      expect(error).toBeDefined();
      expect(error.details[0].message).toMatch(/unique/i);
    });

    it('should validate grade enrollment payload', () => {
      const payload = { finalNumericScore: 88.5, grade: 'A', gradePoints: 4.0 };
      const { error } = gradeEnrollmentSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject numeric score greater than 100', () => {
      const payload = { finalNumericScore: 105.0 };
      const { error } = gradeEnrollmentSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('Attendance Validation Schemas', () => {
    it('should validate an attendance session creation payload', () => {
      const payload = {
        sectionId: 4,
        teacherId: 2,
        roomId: 3,
        sessionDate: '2026-10-20',
        slotNumber: 2,
        topicCovered: 'Relational Database Normalization and BCNF',
      };
      const { error } = createAttendanceSessionSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject invalid slot number in attendance session', () => {
      const payload = {
        sectionId: 4,
        sessionDate: '2026-10-20',
        slotNumber: 15, // Out of 1-12 range
      };
      const { error } = createAttendanceSessionSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate attendance record batch submission', () => {
      const payload = {
        records: [
          { studentId: 1, status: 'present' },
          { studentId: 2, status: 'late', remarks: 'Arrived 10 minutes late' },
          { studentId: 3, status: 'absent' },
          { studentId: 4, status: 'excused', remarks: 'Medical appointment' },
        ],
      };
      const { error } = submitAttendanceRecordsSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject attendance record with invalid status enum', () => {
      const payload = {
        records: [{ studentId: 1, status: 'skipping' }],
      };
      const { error } = submitAttendanceRecordsSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('Timetable Validation Schemas', () => {
    it('should validate timetable slot creation payload with valid 24hr times', () => {
      const payload = {
        sectionId: 5,
        roomId: 3,
        dayOfWeek: 'monday',
        startTime: '08:30:00',
        endTime: '10:00:00',
      };
      const { error } = createSlotSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should validate timetable slot creation with HH:MM format', () => {
      const payload = {
        sectionId: 5,
        roomId: 3,
        dayOfWeek: 'wednesday',
        startTime: '13:00',
        endTime: '14:30',
      };
      const { error } = createSlotSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject invalid day of week', () => {
      const payload = {
        sectionId: 5,
        roomId: 3,
        dayOfWeek: 'funday',
        startTime: '09:00',
        endTime: '10:30',
      };
      const { error } = createSlotSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject malformed time strings', () => {
      const payload = {
        sectionId: 5,
        roomId: 3,
        dayOfWeek: 'tuesday',
        startTime: '25:99',
        endTime: '10:00',
      };
      const { error } = createSlotSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should validate weekly schedule query requiring at least one target filter', () => {
      const validQuery = { sectionId: 2 };
      expect(queryWeeklyScheduleSchema.validate(validQuery).error).toBeUndefined();

      const invalidQuery = {};
      expect(queryWeeklyScheduleSchema.validate(invalidQuery).error).toBeDefined();
    });
  });
});
