import jwt from 'jsonwebtoken';
import { prisma } from '../index.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-shared-secret-change-in-production');

    // First try local FIMS DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, groups: true },
    });

    if (user) {
      req.user = user;
      return next();
    }

    // Cross-server admin: ADMIN tokens from SIS/NFS trusted if same JWT_SECRET
    if (decoded.role === 'ADMIN') {
      const validIssuers = ['sis', 'fims', 'nfs'];
      if (decoded.iss && !validIssuers.includes(decoded.iss)) {
        return res.status(401).json({ error: 'Invalid token issuer' });
      }
      req.user = { id: decoded.id, email: decoded.email || 'admin', role: 'ADMIN', groups: [] };
      return next();
    }

    return res.status(401).json({ error: 'User not found' });
  } catch (err) {
    if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expired' });
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access forbidden: insufficient permissions' });
  }
  next();
};

export const requireFaculty = [authenticate, authorizeRoles('FACULTY', 'ADMIN')];
export const requireStaff   = [authenticate, authorizeRoles('STAFF', 'ADMIN')];
export const requireFimsUser = [authenticate, authorizeRoles('FACULTY', 'STAFF', 'ADMIN')];
export const requireAdmin = [authenticate, authorizeRoles('ADMIN')];
