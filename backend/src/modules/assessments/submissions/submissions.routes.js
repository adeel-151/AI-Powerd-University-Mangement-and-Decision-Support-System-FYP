const express = require('express');
const SubmissionsController = require('./submissions.controller');
const {
  createSubmissionSchema,
  gradeSubmissionSchema,
  querySubmissionSchema,
} = require('./submissions.validation');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List submissions (filtered for student, full for teachers/admins)
router.get(
  '/',
  validateRequest(querySubmissionSchema, 'query'),
  SubmissionsController.listSubmissions
);

// Get single submission
router.get('/:id', SubmissionsController.getSubmissionById);

// Submit work (Students, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  validateRequest(createSubmissionSchema),
  SubmissionsController.submitWork
);

// Grade submission (Teachers, Admins)
router.patch(
  '/:id/grade',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(gradeSubmissionSchema),
  SubmissionsController.gradeSubmission
);

module.exports = router;
