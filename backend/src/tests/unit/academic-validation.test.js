const { createFacultySchema } = require('../../modules/university/faculties/faculties.validation');
const { createDepartmentSchema } = require('../../modules/university/departments/departments.validation');
const { createProgramSchema } = require('../../modules/university/programs/programs.validation');
const { createAcademicSessionSchema } = require('../../modules/academic-sessions/academic-sessions.validation');
const { createRoomSchema } = require('../../modules/university/rooms/rooms.validation');
const { createCourseSchema } = require('../../modules/university/courses/courses.validation');
const { createSectionSchema } = require('../../modules/university/sections/sections.validation');

describe('Academic Modules Validation Schemas', () => {
  it('should validate valid faculty payload', () => {
    const { error } = createFacultySchema.validate({
      name: 'Faculty of Computing & Information Technology',
      code: 'FCIT',
      description: 'Computing sciences',
    });
    expect(error).toBeUndefined();
  });

  it('should reject invalid faculty payload missing name', () => {
    const { error } = createFacultySchema.validate({
      code: 'FCIT',
    });
    expect(error).toBeDefined();
  });

  it('should validate valid department payload', () => {
    const { error } = createDepartmentSchema.validate({
      facultyId: 1,
      name: 'Department of Computer Science',
      code: 'CS',
      contactEmail: 'cs@unismart.edu',
    });
    expect(error).toBeUndefined();
  });

  it('should validate valid program payload with degree level', () => {
    const { error } = createProgramSchema.validate({
      departmentId: 1,
      name: 'Bachelor of Science in Computer Science',
      code: 'BSCS',
      degreeLevel: 'Undergraduate',
      totalSemesters: 8,
      totalCreditHours: 134,
    });
    expect(error).toBeUndefined();
  });

  it('should reject program with invalid degree level', () => {
    const { error } = createProgramSchema.validate({
      departmentId: 1,
      name: 'BSCS',
      code: 'BSCS',
      degreeLevel: 'InvalidDegreeLevel',
      totalSemesters: 8,
      totalCreditHours: 134,
    });
    expect(error).toBeDefined();
  });

  it('should validate valid academic session with chronologically valid dates', () => {
    const { error } = createAcademicSessionSchema.validate({
      name: 'Fall 2026',
      code: 'F26',
      startDate: '2026-09-01',
      endDate: '2027-01-31',
      isActive: true,
    });
    expect(error).toBeUndefined();
  });

  it('should reject academic session where end date is before start date', () => {
    const { error } = createAcademicSessionSchema.validate({
      name: 'Fall 2026',
      code: 'F26',
      startDate: '2026-09-01',
      endDate: '2026-08-01',
    });
    expect(error).toBeDefined();
  });

  it('should validate valid room payload', () => {
    const { error } = createRoomSchema.validate({
      roomNumber: 'Lab-101',
      building: 'Computing Complex',
      capacity: 40,
      roomType: 'lab',
    });
    expect(error).toBeUndefined();
  });

  it('should validate valid course payload with lecture and lab hours', () => {
    const { error } = createCourseSchema.validate({
      departmentId: 1,
      courseCode: 'CS-201',
      title: 'Data Structures and Algorithms',
      creditHours: 4,
      lectureHours: 3,
      labHours: 3,
    });
    expect(error).toBeUndefined();
  });

  it('should reject course with zero lecture and zero lab hours', () => {
    const { error } = createCourseSchema.validate({
      departmentId: 1,
      courseCode: 'CS-201',
      title: 'Zero Hour Course',
      creditHours: 3,
      lectureHours: 0,
      labHours: 0,
    });
    expect(error).toBeDefined();
  });

  it('should validate valid section payload', () => {
    const { error } = createSectionSchema.validate({
      courseId: 1,
      sessionId: 1,
      teacherId: 2,
      sectionName: 'BSCS-5A',
      maxCapacity: 45,
      status: 'open',
    });
    expect(error).toBeUndefined();
  });
});
