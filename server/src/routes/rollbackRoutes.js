import { Router } from 'express';
import {
  createRollback,
  getRollbackCandidates,
  listRollbacks,
} from '../controllers/rollbackController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { createRollbackValidator } from '../validators/operationValidators.js';

const router = Router();
router.use(protect);

router.get('/', listRollbacks);
router.get('/candidates', getRollbackCandidates);
router.post('/', createRollbackValidator, validateRequest, createRollback);

export default router;
