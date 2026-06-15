import { prisma } from '../index.js';

const FULL_STAFF_INCLUDE = {};  // StaffProfile has no sub-relations

// ─── Get Profile ──────────────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const profile = await prisma.staffProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) return res.status(404).json({ error: 'Staff profile not found' });
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch staff profile' });
  }
};

// ─── Update Profile ───────────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    // Strip immutable fields
    const { id: _id, userId: _uid, employeeId: _eid, ...safeBody } = req.body;

    const dateFields = ['dob', 'dateOfJoining', 'retirementDate'];
    dateFields.forEach(f => { if (safeBody[f]) safeBody[f] = new Date(safeBody[f]); });
    if (safeBody.highestQualYear) safeBody.highestQualYear = parseInt(safeBody.highestQualYear);

    const profile = await prisma.staffProfile.update({
      where: { userId: req.user.id },
      data: safeBody,
    });

    res.json({ profile, message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile', details: err.message });
  }
};
