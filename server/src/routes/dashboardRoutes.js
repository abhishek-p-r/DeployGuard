import { Router } from 'express';
import { getDashboardActivity, getDashboardStats } from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/activity', getDashboardActivity);

export default router;
