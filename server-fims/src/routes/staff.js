import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { getProfile, updateProfile } from '../controllers/staffController.js';

const router = Router();
const requireStaff = [authenticate, authorizeRoles('STAFF', 'ADMIN')];

router.get('/profile', requireStaff, getProfile);
router.put('/profile', requireStaff, updateProfile);

export default router;
