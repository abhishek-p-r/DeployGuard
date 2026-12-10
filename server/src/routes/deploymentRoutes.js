import { Router } from 'express';
import {
  cancelDeployment,
  createDeployment,
  getDeploymentById,
  listDeployments,
  simulateDeployment,
} from '../controllers/deploymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createDeploymentValidator,
  simulateDeploymentValidator,
} from '../validators/operationValidators.js';

const router = Router();
router.use(protect);

router.get('/', listDeployments);
router.post('/', createDeploymentValidator, validateRequest, createDeployment);
router.get('/:id', getDeploymentById);
router.post('/:id/simulate', simulateDeploymentValidator, validateRequest, simulateDeployment);
router.post('/:id/cancel', cancelDeployment);

export default router;
