import { Router } from 'express';
import { requireStaff } from '../middleware/auth.js';
import { getProfile, updateProfile } from '../controllers/staffController.js';
const router = Router();
router.get('/profile', requireStaff, getProfile);
router.put('/profile',  requireStaff, updateProfile);
export default router;
