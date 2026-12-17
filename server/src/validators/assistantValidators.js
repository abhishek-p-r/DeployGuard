import { body } from 'express-validator';

export const assistantChatValidator = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Please enter a question for the DeployGuard assistant.')
    .isLength({ max: 1000 })
    .withMessage('Question must be 1,000 characters or fewer.'),
  body('history')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Conversation history can include at most 10 messages.'),
  body('history.*.role')
    .optional()
    .isIn(['user', 'model'])
    .withMessage('History role must be user or model.'),
  body('history.*.text')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('History entries must be non-empty strings up to 2,000 characters.'),
];
