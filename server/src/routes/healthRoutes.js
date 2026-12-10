import { Router } from 'express';
import {
  getHealthMetrics,
  getHealthStatus,
  triggerSimulatedHealthCheck,
} from '../controllers/healthController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/metrics', getHealthMetrics);
router.get('/status', getHealthStatus);
router.post('/simulate', triggerSimulatedHealthCheck);

export default router;
