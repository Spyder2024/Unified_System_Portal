// routes/auth.js
import { Router } from 'express';
import { register, login, getMe, changePassword } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
const r = Router();
r.post('/register', register);
r.post('/login', login);
r.get('/me', authenticate, getMe);
r.patch('/change-password', authenticate, changePassword);
export default r;
