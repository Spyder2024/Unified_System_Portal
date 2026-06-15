import { Router } from 'express';
import {
  listStudents, getStudent, getDashboardStats,
  updateStudentStatus, deleteStudent,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/students', listStudents);
router.get('/students/:id', getStudent);
router.patch('/students/:id/status', updateStudentStatus);
router.delete('/students/:id', deleteStudent);

export default router;
