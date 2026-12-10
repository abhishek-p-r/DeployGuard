import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { createProjectValidator, updateProjectValidator } from '../validators/projectValidators.js';

const router = Router();
router.use(protect);

router.get('/', listProjects);
router.post('/', createProjectValidator, validateRequest, createProject);
router.get('/:id', getProjectById);
router.put('/:id', updateProjectValidator, validateRequest, updateProject);
router.delete('/:id', deleteProject);

export default router;
