const Joi = require('joi');

const createAssessmentSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  courseId: Joi.number().integer().positive().allow(null),
  teacherId: Joi.number().integer().positive().allow(null),
  title: Joi.string().trim().max(255).required().messages({
    'any.required': 'Assessment title is required',
  }),
  description: Joi.string().trim().allow('', null),
  topic: Joi.string().trim().max(255).allow('', null),
  assessmentType: Joi.string().valid('quiz', 'assignment', 'midterm', 'final').default('quiz'),
  totalMarks: Joi.number().positive().default(10.0),
  durationMinutes: Joi.number().integer().min(1).max(300).allow(null).default(15),
  startTime: Joi.date().iso().allow(null),
  dueDate: Joi.date().iso().required().messages({
    'any.required': 'Due date / submission deadline is required',
  }),
  allowedAttempts: Joi.number().integer().min(1).max(10).default(1),
  shuffleQuestions: Joi.boolean().default(true),
  shuffleOptions: Joi.boolean().default(true),
  resultVisibility: Joi.string().valid('immediate', 'after_deadline', 'manual').default('after_deadline'),
  allowLateSubmissions: Joi.boolean().default(false),
  latePenaltyPercent: Joi.number().min(0).max(100).default(0.0),
  language: Joi.string().valid('english', 'urdu', 'bilingual').default('english'),
  rubric: Joi.alternatives().try(Joi.object(), Joi.array()).allow(null),
  status: Joi.string().valid('draft', 'published', 'scheduled').default('draft'),
  questions: Joi.array()
    .items(
      Joi.object({
        questionId: Joi.number().integer().positive().allow(null),
        questionText: Joi.string().trim().required(),
        questionType: Joi.string().valid('mcq', 'short_answer', 'essay', 'true_false', 'code').default('mcq'),
        options: Joi.array().items(Joi.string()).min(2).max(6).allow(null),
        correctAnswer: Joi.string().trim().required(),
        explanation: Joi.string().trim().allow('', null),
        marks: Joi.number().positive().default(1.0),
        questionOrder: Joi.number().integer().min(1).default(1),
        topic: Joi.string().trim().allow('', null),
        difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
        bloomLevel: Joi.string().default('Understand'),
      })
    )
    .default([]),
});

const updateAssessmentSchema = Joi.object({
  title: Joi.string().trim().max(255),
  description: Joi.string().trim().allow('', null),
  topic: Joi.string().trim().max(255).allow('', null),
  totalMarks: Joi.number().positive(),
  durationMinutes: Joi.number().integer().min(1).max(300).allow(null),
  startTime: Joi.date().iso().allow(null),
  dueDate: Joi.date().iso(),
  allowedAttempts: Joi.number().integer().min(1).max(10),
  shuffleQuestions: Joi.boolean(),
  shuffleOptions: Joi.boolean(),
  resultVisibility: Joi.string().valid('immediate', 'after_deadline', 'manual'),
  allowLateSubmissions: Joi.boolean(),
  latePenaltyPercent: Joi.number().min(0).max(100),
  language: Joi.string().valid('english', 'urdu', 'bilingual'),
  rubric: Joi.alternatives().try(Joi.object(), Joi.array()).allow(null),
  status: Joi.string().valid('draft', 'published', 'scheduled', 'closed', 'archived'),
  questions: Joi.array().items(
    Joi.object({
      id: Joi.number().integer().positive().allow(null),
      questionId: Joi.number().integer().positive().allow(null),
      questionText: Joi.string().trim().required(),
      questionType: Joi.string().valid('mcq', 'short_answer', 'essay', 'true_false', 'code').default('mcq'),
      options: Joi.array().items(Joi.string()).min(2).max(6).allow(null),
      correctAnswer: Joi.string().trim().required(),
      explanation: Joi.string().trim().allow('', null),
      marks: Joi.number().positive().default(1.0),
      questionOrder: Joi.number().integer().min(1).default(1),
      topic: Joi.string().trim().allow('', null),
      difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
      bloomLevel: Joi.string().default('Understand'),
    })
  ),
}).min(1);

const saveAttemptAnswersSchema = Joi.object({
  answers: Joi.array()
    .items(
      Joi.object({
        assessmentQuestionId: Joi.number().integer().positive().required(),
        selectedOption: Joi.string().trim().allow('', null),
        textResponse: Joi.string().trim().allow('', null),
      })
    )
    .required(),
});

const submitAttemptAnswersSchema = Joi.object({
  answers: Joi.array()
    .items(
      Joi.object({
        assessmentQuestionId: Joi.number().integer().positive().required(),
        selectedOption: Joi.string().trim().allow('', null),
        textResponse: Joi.string().trim().allow('', null),
      })
    )
    .default([]),
});

const gradeSubmissionSchema = Joi.object({
  marksObtained: Joi.number().min(0).required().messages({
    'any.required': 'Marks obtained is required',
  }),
  feedback: Joi.string().trim().allow('', null),
  rubricScores: Joi.alternatives().try(Joi.object(), Joi.array()).allow(null),
});

const updateGradebookWeightsSchema = Joi.object({
  quizzesWeight: Joi.number().min(0).max(100).required(),
  assignmentsWeight: Joi.number().min(0).max(100).required(),
  midtermWeight: Joi.number().min(0).max(100).required(),
  finalWeight: Joi.number().min(0).max(100).required(),
  passingMarksPercent: Joi.number().min(0).max(100).default(50.0),
  isPublished: Joi.boolean().default(false),
});

const queryAssessmentsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sectionId: Joi.number().integer().positive(),
  teacherId: Joi.number().integer().positive(),
  courseId: Joi.number().integer().positive(),
  assessmentType: Joi.string().valid('quiz', 'assignment', 'midterm', 'final'),
  status: Joi.string().valid('draft', 'published', 'scheduled', 'closed', 'archived'),
  search: Joi.string().trim().allow('', null),
});

const recordViolationSchema = Joi.object({
  violationType: Joi.string()
    .valid(
      'tab_switch',
      'window_blur',
      'copy_attempt',
      'paste_attempt',
      'context_menu',
      'devtools_attempt',
      'shortcut_violation',
      'fullscreen_exit',
      'abnormal_activity'
    )
    .required()
    .messages({
      'any.required': 'Violation type is required',
    }),
  details: Joi.string().trim().max(500).allow('', null),
});

const overrideAntiCheatSchema = Joi.object({
  status: Joi.string().valid('graded', 'submitted', 'terminated', 'in_progress').required(),
  pardonViolations: Joi.boolean().default(false),
  reason: Joi.string().trim().max(500).allow('', null),
});

const submitAssignmentSchema = Joi.object({
  submissionText: Joi.string().trim().allow('', null),
  attachmentUrl: Joi.string().trim().max(1000).allow('', null),
})
  .or('submissionText', 'attachmentUrl')
  .messages({
    'object.missing': 'Either submission text or an attachment URL must be provided.',
  });

module.exports = {
  createAssessmentSchema,
  updateAssessmentSchema,
  saveAttemptAnswersSchema,
  submitAttemptAnswersSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
  updateGradebookWeightsSchema,
  queryAssessmentsSchema,
  recordViolationSchema,
  overrideAntiCheatSchema,
};
