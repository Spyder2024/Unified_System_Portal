import bcrypt from 'bcryptjs';
import jwt    from 'jsonwebtoken';
import { prisma } from '../index.js';

const genUID = () => `UID-${new Date().getFullYear()}-N${Math.floor(1000+Math.random()*9000)}`;
const sign   = (u, issuer = 'nfs') => jwt.sign(
  { id: u.id, role: u.role, iss: issuer },
  process.env.JWT_SECRET || 'dev-nfs-secret-change-in-production',
  { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
);
const clean  = ({ password, systemUID, groups, ...u }) => u;

const VALID_ROLES = ['NFS_STAFF', 'NFS_ADMIN'];

export const register = async (req, res) => {
  try {
    const { email, password, role = 'NFS_STAFF', profile } = req.body;

    // Domain restriction
    const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'coeptech.ac.in';
    if (!email?.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)) {
      return res.status(403).json({
        error: `Registration is restricted to @${ALLOWED_DOMAIN} email addresses.`,
        code: 'DOMAIN_NOT_ALLOWED',
      });
    }

    if (!VALID_ROLES.includes(role))
      return res.status(400).json({ error: `Role "${role}" is invalid for the NFS portal.`, code: 'WRONG_PORTAL' });

    if (await prisma.user.findUnique({ where: { email } }))
      return res.status(409).json({ error: 'Email already registered' });

    if (profile?.employeeId && await prisma.staffProfile.findUnique({ where: { employeeId: profile.employeeId } }))
      return res.status(409).json({ error: 'Employee ID already registered' });

    let uid, retries = 0;
    const MAX_RETRIES = 100;
    while (retries < MAX_RETRIES) {
      uid = genUID();
      if (!await prisma.user.findUnique({ where: { systemUID: uid } })) break;
      retries++;
    }
    if (retries === MAX_RETRIES) {
      return res.status(500).json({ error: 'Failed to generate unique user ID' });
    }

    const user = await prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(password, 12),
        role,
        systemUID: uid,
        ...(role === 'NFS_STAFF' && profile ? {
          staff: {
            create: {
              employeeId:          profile.employeeId,
              firstName:           profile.firstName,
              middleName:          profile.middleName  || null,
              lastName:            profile.lastName,
              gender:              profile.gender,
              dob:                 new Date(profile.dob),
              bloodGroup:          profile.bloodGroup  || null,
              caste:               profile.caste       || null,
              maritalStatus:       profile.maritalStatus || null,
              phoneNo:             profile.phoneNo,
              alternatePhoneNo:    profile.alternatePhoneNo || null,
              universityEmail:     profile.universityEmail || email,
              personalEmail:       profile.personalEmail  || null,
              presentAddress:      profile.presentAddress  || null,
              permanentAddress:    profile.permanentAddress || null,
              department:          profile.department,
              designation:         profile.designation,
              category:            profile.category           || 'ADMINISTRATIVE',
              natureOfAppointment: profile.natureOfAppointment || 'REGULAR',
              dateOfJoining:       profile.dateOfJoining ? new Date(profile.dateOfJoining) : null,
              payScale:            profile.payScale    || null,
              highestQualification: profile.highestQualification || null,
              highestQualYear:     profile.highestQualYear ? parseInt(profile.highestQualYear) : null,
              misNo:               profile.misNo  || null,
              aadharNo:            profile.aadharNo || null,
              panNo:               profile.panNo   || null,
            },
          },
        } : {}),
      },
      include: { staff: true },
    });

    res.status(201).json({ message: 'Registration successful', token: sign(user), user: clean(user) });
  } catch (err) {
    console.error('NFS Register error:', err);
    res.status(500).json({ error: 'Registration failed', details: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email }, include: { staff: true } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!VALID_ROLES.includes(user.role))
      return res.status(403).json({ error: 'This account is not registered on the NFS portal.', code: 'WRONG_PORTAL' });
    if (!await bcrypt.compare(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });
    res.json({ message: 'Login successful', token: sign(user), user: clean(user) });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { staff: true } });
    res.json({ user: clean(user) });
  } catch { res.status(500).json({ error: 'Failed to fetch user' }); }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!await bcrypt.compare(currentPassword, user.password)) return res.status(400).json({ error: 'Current password incorrect' });
    await prisma.user.update({ where: { id: req.user.id }, data: { password: await bcrypt.hash(newPassword, 12) } });
    res.json({ message: 'Password changed' });
  } catch (err) {
    console.error('[NFS changePassword]:', err.message);
    res.status(500).json({ error: 'Failed to change password' });
  }
};
