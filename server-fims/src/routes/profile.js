import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { generateProfilePDF } from '../controllers/reportController.js';

const router = Router();
router.get('/report/pdf', authenticate, generateProfilePDF);

export default router;
