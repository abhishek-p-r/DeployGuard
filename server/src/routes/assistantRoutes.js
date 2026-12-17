import { Router } from 'express';
import { chat, getStatus } from '../controllers/assistantController.js';
import { assistantRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { assistantChatValidator } from '../validators/assistantValidators.js';

const router = Router();

router.get('/status', getStatus);
router.post('/chat', assistantRateLimiter, assistantChatValidator, validateRequest, chat);

export default router;
