import { prisma } from '../index.js';

export const getProfile = async (req, res) => {
  try {
    const p = await prisma.staffProfile.findUnique({ where: { userId: req.user.id } });
    if (!p) return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile: p });
  } catch { res.status(500).json({ error: 'Failed to fetch profile' }); }
};

export const updateProfile = async (req, res) => {
  try {
    const { id: _id, userId: _uid, employeeId: _eid, ...body } = req.body;
    const dates = ['dob','dateOfJoining','dateOfRetirement','dateOfLeaving'];
    dates.forEach(f => { if (body[f]) body[f] = new Date(body[f]); });
    if (body.highestQualYear) body.highestQualYear = parseInt(body.highestQualYear);
    if (body.basicSalary)     body.basicSalary     = parseFloat(body.basicSalary);

    const profile = await prisma.staffProfile.update({ where: { userId: req.user.id }, data: body });
    res.json({ profile, message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile', details: err.message });
  }
};
