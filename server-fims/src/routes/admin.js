// routes/admin.js
import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { listFaculty, getFacultyMember, getDashboardStats, updateFacultyStatus, deleteFaculty } from '../controllers/adminController.js';
const r = Router();
r.use(requireAdmin);
r.get('/stats', getDashboardStats);
r.get('/faculty', listFaculty);
r.get('/faculty/:id', getFacultyMember);
r.patch('/faculty/:id/status', updateFacultyStatus);
r.delete('/faculty/:id', deleteFaculty);
export default r;
