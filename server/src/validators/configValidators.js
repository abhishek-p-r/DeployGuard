import { body } from 'express-validator';
import { ENVIRONMENTS } from '../models/index.js';

const ENV_VAR_NAME_REGEX = /^[A-Z][A-Z0-9_]{1,63}$/;

function validateEnvVarNames(vars) {
  if (!Array.isArray(vars)) {
    throw new Error('requiredEnvVars must be an array of variable names');
  }
  for (const raw of vars) {
    const val = String(raw).trim();
    if (val.includes('=')) {
      throw new Error(
        `Invalid entry "${val}": Never store secret values or key=value pairs. Provide variable names only.`
      );
    }
    if (!ENV_VAR_NAME_REGEX.test(val)) {
      throw new Error(
        `Invalid environment variable name "${val}". Use uppercase letters, numbers, and underscores (e.g., DATABASE_URL).`
      );
    }
  }
  return true;
}

export const createConfigValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Configuration name is required')
    .isLength({ min: 2, max: 120 }),
  body('project').notEmpty().withMessage('Project is required').isMongoId().withMessage('Invalid project ID'),
  body('version').trim().notEmpty().withMessage('Version is required').isLength({ max: 40 }),
  body('environment')
    .notEmpty()
    .withMessage('Environment is required')
    .isIn(ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}`),
  body('buildCommand').optional().trim().isLength({ max: 300 }),
  body('testCommand').optional().trim().isLength({ max: 300 }),
  body('requiredEnvVars').optional().custom(validateEnvVarNames),
  body('healthCheckEndpoint').optional().trim().isLength({ max: 200 }),
  body('notes').optional().trim().isLength({ max: 2000 }),
  body('isVerified').optional().isBoolean(),
];

export const updateConfigValidator = [
  body('name').optional().trim().isLength({ min: 2, max: 120 }),
  body('version').optional().trim().notEmpty().isLength({ max: 40 }),
  body('environment').optional().isIn(ENVIRONMENTS),
  body('buildCommand').optional().trim().isLength({ max: 300 }),
  body('testCommand').optional().trim().isLength({ max: 300 }),
  body('requiredEnvVars').optional().custom(validateEnvVarNames),
  body('healthCheckEndpoint').optional().trim().isLength({ max: 200 }),
  body('notes').optional().trim().isLength({ max: 2000 }),
  body('isVerified').optional().isBoolean(),
];
