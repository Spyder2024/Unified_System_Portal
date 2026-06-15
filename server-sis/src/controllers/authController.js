import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index.js';
import { GroupService } from '../services/groupService.js';

const generateSystemUID = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `UID-${year}-${rand}`;
};

const signToken = (user, issuer = 'sis') => jwt.sign(
  { id: user.id, role: user.role, iss: issuer },
  process.env.JWT_SECRET || 'dev-sis-secret-change-in-production',
  { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
);

const sanitizeUser = (user) => {
  // systemUID is NEVER returned to the client
  const { systemUID, password, groups, ...safe } = user;
  return safe;
};

// ─── Role-lock: SIS only handles STUDENT, ADMIN ──────────────────────────────
// FACULTY and STAFF must register on the FIMS portal
const VALID_SIS_ROLES = ['STUDENT', 'ADMIN'];

// ─── Register ─────────────────────────────────────────────────────────────────
export const register = async (req, res) => {
  try {
    const { email, password, role, profile } = req.body;

    // Domain restriction – only @coeptech.ac.in emails allowed
    const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'coeptech.ac.in';
    if (!email?.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)) {
      return res.status(403).json({
        error: `Registration is restricted to @${ALLOWED_DOMAIN} email addresses. Your email "${email}" is not permitted.`,
        code: 'DOMAIN_NOT_ALLOWED',
      });
    }

    // Role-lock check
    if (!VALID_SIS_ROLES.includes(role)) {
      return res.status(400).json({
        error: `Role "${role}" cannot register on the Student portal. Faculty and Staff must use the Faculty/Staff portal.`,
        code: 'WRONG_PORTAL',
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    // Ensure unique rollNo for students
    if (role === 'STUDENT' && profile?.rollNo) {
      const rollExists = await prisma.studentProfile.findUnique({
        where: { rollNo: profile.rollNo },
      });
      if (rollExists) return res.status(409).json({ error: 'Roll number already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate unique SystemUID with retry limit (Fix 2.3)
    let systemUID, retries = 0;
    const MAX_RETRIES = 100;
    while (retries < MAX_RETRIES) {
      systemUID = generateSystemUID();
      const exists = await prisma.user.findUnique({ where: { systemUID } });
      if (!exists) break;
      retries++;
    }
    if (retries === MAX_RETRIES) {
      return res.status(500).json({ error: 'Failed to generate unique user ID' });
    }

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        systemUID,
        ...(role === 'STUDENT' && profile ? {
          student: {
            create: {
              rollNo: profile.rollNo,
              firstName: profile.firstName,
              middleName: profile.middleName || null,
              lastName: profile.lastName,
              gender: profile.gender,
              dob: new Date(profile.dob),
              bloodGroup: profile.bloodGroup || null,
              caste: profile.caste || null,
              contactNo: profile.contactNo,
              parentContactNo: profile.parentContactNo,
              personalEmail: profile.personalEmail || email,
              address: profile.address,
              permanentAddress: profile.permanentAddress || null,
              department: profile.department,
              program: profile.program,
              admissionYear: parseInt(profile.admissionYear),
              expectedGraduationYear: parseInt(profile.expectedGraduationYear),
              status: 'ACTIVE',
              aadharNo: profile.aadharNo || null,
            },
          },
        } : {}),
      },
      include: {
        student: true,
      },
    });

    // Auto-assign groups (non-fatal - registration succeeds even if this fails)
    if (role === 'STUDENT' && user.student) {
      try {
        await GroupService.updateGroups(user.id, user.student, prisma);
      } catch (groupErr) {
        console.warn('GroupService failed (non-fatal):', groupErr.message);
      }
    }

    const token = signToken(user, 'sis');
    res.status(201).json({
      message: 'Registration successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed', details: err.message });
  }
};

// ─── Login ────────────────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: { student: true },
    });

    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    // Role-lock on login: reject Faculty/Staff from logging into student portal
    if (!VALID_SIS_ROLES.includes(user.role)) {
      return res.status(403).json({
        error: 'This account is registered as Faculty or Staff. Please use the Faculty/Staff portal to log in.',
        code: 'WRONG_PORTAL',
      });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user, 'sis');
    res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
};

// ─── Get Current User ─────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        student: {
          include: {
            semesters: { include: { subjects: true } },
            currentCourses: true,
            internships: true,
          },
        },
      },
    });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

// ─── Change Password ──────────────────────────────────────────────────────────
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) return res.status(400).json({ error: 'Current password is incorrect' });
    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password' });
  }
};
