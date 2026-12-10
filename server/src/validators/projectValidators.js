import { body } from 'express-validator';
import { ENVIRONMENTS, PROJECT_STATUSES } from '../models/index.js';

export const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ min: 5, max: 1000 })
    .withMessage('Description must be between 5 and 1000 characters'),
  body('repositoryUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid http or https URL'),
  body('technology')
    .trim()
    .notEmpty()
    .withMessage('Technology stack is required')
    .isLength({ max: 80 })
    .withMessage('Technology cannot exceed 80 characters'),
  body('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}`),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
];

export const updateProjectValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 5, max: 1000 })
    .withMessage('Description must be between 5 and 1000 characters'),
  body('repositoryUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid http or https URL'),
  body('technology')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Technology stack cannot be empty')
    .isLength({ max: 80 }),
  body('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}`),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
  body('configuredEnvironments')
    .optional()
    .isArray()
    .withMessage('configuredEnvironments must be an array'),
];
