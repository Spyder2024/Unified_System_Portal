import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { getNBAStudentReport, getNBAStudentReportCSV } from '../controllers/nbaController.js';

const router = Router();
const adminOnly = [authenticate, authorizeRoles('ADMIN')];

router.get('/student/json', adminOnly, getNBAStudentReport);
router.get('/student/csv',  adminOnly, getNBAStudentReportCSV);

export default router;
