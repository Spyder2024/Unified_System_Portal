import { Router } from 'express';
import {
  getProfile, updateProfile,
  getSemesters, addSemester, updateSemester,
  getCurrentCourses, setCourses,
  getInternships, addInternship, updateInternship, deleteInternship,
} from '../controllers/studentController.js';
import { requireStudent } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(requireStudent);

// Profile
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Semesters
router.get('/semesters', getSemesters);
router.post('/semesters', addSemester);
router.put('/semesters/:id', updateSemester);

// Current Courses
router.get('/courses', getCurrentCourses);
router.put('/courses', setCourses);

// Internships
router.get('/internships', getInternships);
router.post('/internships', addInternship);
router.put('/internships/:id', updateInternship);
router.delete('/internships/:id', deleteInternship);

export default router;
