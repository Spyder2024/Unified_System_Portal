import jwt from 'jsonwebtoken';
import { prisma } from '../index.js';

// Use a shared fallback secret - MUST match the secret used in SIS/FIMS .env files
// In production all three servers must share the same JWT_SECRET
const JWT_SECRET = process.env.JWT_SECRET || 'dev-shared-secret-change-in-production';

export const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    const token   = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Try local NFS DB first
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, groups: true },
    });

    if (user) {
      req.user = user;
      return next();
    }

    // Cross-server admin: ADMIN tokens from SIS/FIMS accepted when JWT_SECRET matches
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
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token — ensure JWT_SECRET is the same across all servers' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    console.error('[NFS] Auth error:', err.message);
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access forbidden: insufficient permissions' });
  }
  next();
};

export const requireStaff = [authenticate, authorizeRoles('NFS_STAFF', 'NFS_ADMIN', 'ADMIN')];
export const requireAdmin  = [authenticate, authorizeRoles('NFS_ADMIN', 'ADMIN')];
