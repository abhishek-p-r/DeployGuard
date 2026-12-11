import { Router } from 'express';
import {
  changePassword,
  getMe,
  listUsers,
  login,
  logout,
  register,
  updateProfile,
  updateUserByAdmin,
} from '../controllers/authController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  changePasswordValidator,
  loginValidator,
  registerValidator,
  updateProfileValidator,
  updateUserByAdminValidator,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authRateLimiter, registerValidator, validateRequest, register);
router.post('/login', authRateLimiter, loginValidator, validateRequest, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfileValidator, validateRequest, updateProfile);
router.put('/password', protect, changePasswordValidator, validateRequest, changePassword);

// Admin user management endpoints
router.get('/users', protect, authorize('Admin'), listUsers);
router.patch(
  '/users/:id',
  protect,
  authorize('Admin'),
  updateUserByAdminValidator,
  validateRequest,
  updateUserByAdmin
);

export default router;
