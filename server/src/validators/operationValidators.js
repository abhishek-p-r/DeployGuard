import { body } from 'express-validator';
import {
  ENVIRONMENTS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  SIMULATION_SCENARIOS,
} from '../models/index.js';

export const analyzeRiskValidator = [
  body('projectId')
    .notEmpty()
    .withMessage('projectId is required')
    .isMongoId()
    .withMessage('Invalid projectId'),
  body('configurationId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid configurationId'),
  body('environment').optional().isIn(ENVIRONMENTS),
  body('requiredEnvVars').optional().isArray(),
];

export const createDeploymentValidator = [
  body('projectId')
    .notEmpty()
    .withMessage('projectId is required')
    .isMongoId()
    .withMessage('Invalid projectId'),
  body('configurationId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid configurationId'),
  body('version').trim().notEmpty().withMessage('Version is required'),
  body('environment')
    .notEmpty()
    .withMessage('Environment is required')
    .isIn(ENVIRONMENTS),
  body('scenario')
    .optional()
    .isIn(SIMULATION_SCENARIOS)
    .withMessage(`Scenario must be one of: ${SIMULATION_SCENARIOS.join(', ')}`),
];

export const simulateDeploymentValidator = [
  body('scenario').optional().isIn(SIMULATION_SCENARIOS),
];

export const createRollbackValidator = [
  body('projectId').notEmpty().isMongoId().withMessage('Valid projectId is required'),
  body('environment').notEmpty().isIn(ENVIRONMENTS).withMessage('Valid environment is required'),
  body('targetDeploymentId')
    .notEmpty()
    .isMongoId()
    .withMessage('Valid targetDeploymentId is required'),
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Rollback reason is required')
    .isLength({ min: 5, max: 500 })
    .withMessage('Rollback reason must be between 5 and 500 characters'),
];

export const createIncidentValidator = [
  body('projectId').notEmpty().isMongoId().withMessage('Valid projectId is required'),
  body('deploymentId').optional({ values: 'falsy' }).isMongoId(),
  body('title').trim().notEmpty().isLength({ min: 3, max: 160 }),
  body('description').trim().notEmpty().isLength({ min: 5, max: 2000 }),
  body('severity').optional().isIn(INCIDENT_SEVERITIES),
];

export const updateIncidentValidator = [
  body('status').optional().isIn(INCIDENT_STATUSES),
  body('severity').optional().isIn(INCIDENT_SEVERITIES),
  body('resolutionNotes').optional().trim().isLength({ max: 2000 }),
];
