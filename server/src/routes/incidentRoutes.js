import { Router } from 'express';
import {
  createIncident,
  listIncidents,
  updateIncident,
} from '../controllers/incidentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createIncidentValidator,
  updateIncidentValidator,
} from '../validators/operationValidators.js';

const router = Router();
router.use(protect);

router.get('/', listIncidents);
router.post('/', createIncidentValidator, validateRequest, createIncident);
router.put('/:id', updateIncidentValidator, validateRequest, updateIncident);

export default router;
