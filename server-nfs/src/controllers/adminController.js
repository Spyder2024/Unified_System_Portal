import { prisma } from '../index.js';

export const listStaff = async (req, res) => {
  try {
    const { page=1, limit=20, search, department, category, status } = req.query;
    const ALLOWED_SORT = ['createdAt','email'];
    const skip = (parseInt(page)-1) * parseInt(limit);

    const where = {
      staff: {
        isNot: null,
        ...(department && { department }),
        ...(category   && { category }),
        ...(status     && { status }),
        ...(search && {
          OR: [
            { firstName:  { contains: search, mode: 'insensitive' } },
            { lastName:   { contains: search, mode: 'insensitive' } },
            { employeeId: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take: parseInt(limit), include: { staff: true }, orderBy: { createdAt: 'desc' } }),
      prisma.user.count({ where }),
    ]);

    const safe = users.map(({ systemUID, password, groups, ...u }) => u);
    res.json({ staff: safe, pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total/parseInt(limit)) } });
  } catch (err) { res.status(500).json({ error: 'Failed', details: err.message }); }
};

export const getStats = async (req, res) => {
  try {
    const [total, byCategory, byStatus, byDept, recent] = await Promise.all([
      prisma.staffProfile.count(),
      prisma.staffProfile.groupBy({ by: ['category'],   _count: { id: true } }),
      prisma.staffProfile.groupBy({ by: ['status'],     _count: { id: true } }),
      prisma.staffProfile.groupBy({ by: ['department'], _count: { id: true } }),
      prisma.user.findMany({
        where: { role: 'NFS_STAFF' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        // FIX: select only, never mix include+select at top level
        select: {
          id: true,
          email: true,
          createdAt: true,
          staff: { select: { firstName: true, lastName: true, department: true, designation: true } },
        },
      }),
    ]);
    res.json({
      totalStaff: total,
      byCategory:   Object.fromEntries(byCategory.map(s => [s.category,   s._count.id])),
      byStatus:     Object.fromEntries(byStatus.map(s   => [s.status,     s._count.id])),
      byDepartment: Object.fromEntries(byDept.map(s     => [s.department, s._count.id])),
      recentJoins: recent,
    });
  } catch (err) { res.status(500).json({ error: 'Stats failed', details: err.message }); }
};

export const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await prisma.staffProfile.update({ where: { userId: id }, data: { status } });
    res.json({ message: `Status updated to ${status}` });
  } catch { res.status(500).json({ error: 'Failed' }); }
};

export const deleteStaff = async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ message: 'Staff deleted' });
  } catch { res.status(500).json({ error: 'Failed' }); }
};
