import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { getNBAFacultyReport, getNBAFacultyReportCSV } from '../controllers/nbaController.js';

const router = Router();
const adminOnly = [authenticate, authorizeRoles('ADMIN')];

router.get('/faculty/json', adminOnly, getNBAFacultyReport);
router.get('/faculty/csv',  adminOnly, getNBAFacultyReportCSV);

export default router;
