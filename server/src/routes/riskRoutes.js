import { Router } from 'express';
import {
  analyzeRisk,
  getRiskAssessmentById,
  getRiskHistory,
} from '../controllers/riskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { analyzeRiskValidator } from '../validators/operationValidators.js';

const router = Router();
router.use(protect);

router.post('/analyze', analyzeRiskValidator, validateRequest, analyzeRisk);
router.get('/history', getRiskHistory);
router.get('/:id', getRiskAssessmentById);

export default router;
