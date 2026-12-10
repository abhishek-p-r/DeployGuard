import { Router } from 'express';
import {
  createConfiguration,
  deleteConfiguration,
  listConfigurations,
  updateConfiguration,
} from '../controllers/configurationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { createConfigValidator, updateConfigValidator } from '../validators/configValidators.js';

const router = Router();
router.use(protect);

router.get('/', listConfigurations);
router.post('/', createConfigValidator, validateRequest, createConfiguration);
router.put('/:id', updateConfigValidator, validateRequest, updateConfiguration);
router.delete('/:id', deleteConfiguration);

export default router;
