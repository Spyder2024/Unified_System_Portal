import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index.js';
import { GroupService } from '../services/groupService.js';

const generateSystemUID = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `UID-${year}-F${rand}`;
};

const signToken = (user, issuer = 'fims') => jwt.sign(
  { id: user.id, role: user.role, iss: issuer },
  process.env.JWT_SECRET || 'dev-fims-secret-change-in-production',
  { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
);

const sanitizeUser = (user) => {
  const { systemUID, password, groups, ...safe } = user;
  return safe;
};

// ─── Role-lock: prevent wrong-server registrations ────────────────────────────
// FIMS only handles FACULTY, STAFF, ADMIN
// If a STUDENT tries to register here, reject immediately.
const VALID_FIMS_ROLES = ['FACULTY', 'STAFF', 'ADMIN'];

export const register = async (req, res) => {
  try {
    const { email, password, role, profile } = req.body;

    // Domain restriction
    const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'coeptech.ac.in';
    if (!email?.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)) {
      return res.status(403).json({
        error: `Registration is restricted to @${ALLOWED_DOMAIN} email addresses. Your email "${email}" is not permitted.`,
        code: 'DOMAIN_NOT_ALLOWED',
      });
    }

    // ── Role lock ──────────────────────────────────────────────────────────────
    if (!VALID_FIMS_ROLES.includes(role)) {
      return res.status(400).json({
        error: `Role "${role}" cannot register on the Faculty/Staff portal. Students must register on the Student portal.`,
        code: 'WRONG_PORTAL',
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Extra guard: if same email exists with different role type, give clear message
      if (!VALID_FIMS_ROLES.includes(existing.role)) {
        return res.status(409).json({ error: 'This email is already registered as a Student. Use the Student portal.' });
      }
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Check employee ID uniqueness
    if ((role === 'FACULTY' || role === 'STAFF') && profile?.employeeId) {
      const [facEmp, stfEmp] = await Promise.all([
        prisma.facultyProfile.findUnique({ where: { employeeId: profile.employeeId } }),
        prisma.staffProfile.findUnique({ where: { employeeId: profile.employeeId } }),
      ]);
      if (facEmp || stfEmp) return res.status(409).json({ error: 'Employee ID already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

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

    // ── Build user data based on role ─────────────────────────────────────────
    const facultyCreate = role === 'FACULTY' && profile ? {
      faculty: {
        create: {
          employeeId: profile.employeeId,
          firstName: profile.firstName,
          middleName: profile.middleName || null,
          lastName: profile.lastName,
          spouseName: profile.spouseName || null,
          motherName: profile.motherName || null,
          gender: profile.gender,
          dob: new Date(profile.dob),
          bloodGroup: profile.bloodGroup || null,
          caste: profile.caste || null,
          maritalStatus: profile.maritalStatus || null,
          phoneNo: profile.phoneNo,
          intercomNo: profile.intercomNo || null,
          universityEmail: profile.universityEmail || email,
          gmail: profile.gmail || null,
          generalAddress: profile.generalAddress || null,
          presentAddress: profile.presentAddress || null,
          permanentAddress: profile.permanentAddress || null,
          misNo: profile.misNo || null,
          aicteId: profile.aicteId || null,
          dteId: profile.dteId || null,
          gpfNpsNo: profile.gpfNpsNo || null,
          aadharNo: profile.aadharNo || null,
          panNo: profile.panNo || null,
          epicNo: profile.epicNo || null,
          passportNo: profile.passportNo || null,
          department: profile.department,
          designation: profile.designation,
          areaOfSpecialization: profile.areaOfSpecialization || null,
          highestQualification: profile.highestQualification || null,
          highestQualYear: profile.highestQualYear ? parseInt(profile.highestQualYear) : null,
          dateOfJoiningInitial: profile.dateOfJoiningInitial ? new Date(profile.dateOfJoiningInitial) : null,
          dateOfJoiningCOEP: profile.dateOfJoiningCOEP ? new Date(profile.dateOfJoiningCOEP) : null,
          retirementDate: profile.retirementDate ? new Date(profile.retirementDate) : null,
          payScale: profile.payScale || null,
          status: 'ACTIVE',
          natureOfAssociation: profile.natureOfAssociation || null,
          contractType: profile.contractType || null,
          currentlyAssociated: true,
          apaarId: profile.apaarId || null,
          designationAtJoining: profile.designationAtJoining || null,
        },
      },
    } : {};

    const staffCreate = role === 'STAFF' && profile ? {
      staff: {
        create: {
          employeeId: profile.employeeId,
          firstName: profile.firstName,
          middleName: profile.middleName || null,
          lastName: profile.lastName,
          gender: profile.gender,
          dob: new Date(profile.dob),
          bloodGroup: profile.bloodGroup || null,
          caste: profile.caste || null,
          maritalStatus: profile.maritalStatus || null,
          phoneNo: profile.phoneNo,
          alternatePhoneNo: profile.alternatePhoneNo || null,
          universityEmail: profile.universityEmail || email,
          personalEmail: profile.personalEmail || null,
          presentAddress: profile.presentAddress || null,
          permanentAddress: profile.permanentAddress || null,
          department: profile.department,
          designation: profile.designation,
          category: profile.category || 'ADMINISTRATIVE',
          dateOfJoining: profile.dateOfJoining ? new Date(profile.dateOfJoining) : null,
          payScale: profile.payScale || null,
          status: 'ACTIVE',
          natureOfAppointment: profile.natureOfAppointment || null,
          highestQualification: profile.highestQualification || null,
          highestQualYear: profile.highestQualYear ? parseInt(profile.highestQualYear) : null,
          aadharNo: profile.aadharNo || null,
          panNo: profile.panNo || null,
          misNo: profile.misNo || null,
          gpfNpsNo: profile.gpfNpsNo || null,
        },
      },
    } : {};

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        systemUID,
        ...facultyCreate,
        ...staffCreate,
      },
      include: { faculty: true, staff: true },
    });

    if (role === 'FACULTY' && user.faculty) {
      try { await GroupService.updateGroups(user.id, user.faculty, prisma); } catch (err) {
        console.error('[GroupService Error - non-fatal]:', err.message);
      }
    }

    const token = signToken(user, 'fims');
    res.status(201).json({ message: 'Registration successful', token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('FIMS Register error:', err);
    res.status(500).json({ error: 'Registration failed', details: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { faculty: true, staff: true },
    });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    // Role-lock on login: if user registered as STUDENT on SIS, reject FIMS login
    if (!VALID_FIMS_ROLES.includes(user.role)) {
      return res.status(403).json({
        error: 'This account is registered as a Student. Please use the Student portal to log in.',
        code: 'WRONG_PORTAL',
      });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = signToken(user, 'fims');
    res.json({ message: 'Login successful', token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        faculty: {
          include: {
            qualifications: true, experiences: true, publications: true,
            projects: true, patents: true, events: true,
            thesisSupervisions: true, memberships: true, awards: true,
          },
        },
        staff: true,
      },
    });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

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
