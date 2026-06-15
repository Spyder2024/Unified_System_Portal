import { prisma } from '../index.js';

export const listFaculty = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, department, designation, status, group, sortBy = 'createdAt', order = 'desc' } = req.query;

    const ALLOWED_SORT = ['createdAt', 'email', 'updatedAt'];
    const safeSortBy = ALLOWED_SORT.includes(sortBy) ? sortBy : 'createdAt';
    const safeOrder  = order === 'asc' ? 'asc' : 'desc';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      faculty: {
        isNot: null,
        ...(department && { department }),
        ...(designation && { designation }),
        ...(status && { status }),
        ...(search && {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { employeeId: { contains: search, mode: 'insensitive' } },
            { universityEmail: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      ...(group && { groups: { has: group } }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        include: {
          faculty: {
            include: {
              publications: { select: { id: true } },
              patents: { select: { id: true } },
              projects: { select: { id: true } },
            },
          },
        },
        orderBy: { [safeSortBy]: safeOrder },
      }),
      prisma.user.count({ where }),
    ]);

    const sanitized = users.map(({ systemUID, password, groups, ...u }) => u);
    res.json({
      faculty: sanitized,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch faculty', details: err.message });
  }
};

export const getFacultyMember = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        faculty: {
          include: {
            qualifications: true, experiences: true, publications: true,
            projects: true, patents: true, events: true,
            thesisSupervisions: true, memberships: true, awards: true,
          },
        },
      },
    });
    if (!user || !user.faculty) return res.status(404).json({ error: 'Faculty not found' });
    const { systemUID, password, groups, ...safe } = user;
    res.json({ faculty: safe });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch faculty member' });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const [total, byDept, byDesignation, byStatus, byAssociation, recentJoins] = await Promise.all([
      prisma.facultyProfile.count(),
      prisma.facultyProfile.groupBy({ by: ['department'], _count: { id: true } }),
      prisma.facultyProfile.groupBy({ by: ['designation'], _count: { id: true } }),
      prisma.facultyProfile.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.facultyProfile.groupBy({ by: ['natureOfAssociation'], _count: { id: true } }),
      // FIX: use select only, never mix include+select at top level
      prisma.user.findMany({
        where: { role: 'FACULTY' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          email: true,
          createdAt: true,
          faculty: { select: { firstName: true, lastName: true, department: true, designation: true, employeeId: true } },
        },
      }),
    ]);

    const [pubCount, patentCount, projectCount] = await Promise.all([
      prisma.publication.count(),
      prisma.patent.count(),
      prisma.project.count(),
    ]);

    res.json({
      totalFaculty: total,
      byDepartment: Object.fromEntries(byDept.map(s => [s.department, s._count.id])),
      byDesignation: Object.fromEntries(byDesignation.map(s => [s.designation, s._count.id])),
      byStatus: Object.fromEntries(byStatus.map(s => [s.status, s._count.id])),
      byAssociation: Object.fromEntries(byAssociation.filter(s => s.natureOfAssociation).map(s => [s.natureOfAssociation, s._count.id])),
      recentJoins,
      publications: pubCount,
      patents: patentCount,
      projects: projectCount,
    });
  } catch (err) {
    console.error('[FIMS] getDashboardStats error:', err.message);
    res.status(500).json({ error: 'Failed to fetch stats', details: err.message });
  }
};

export const updateFacultyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await prisma.facultyProfile.update({ where: { userId: id }, data: { status } });
    res.json({ message: `Faculty status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
};

export const deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Faculty account deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete faculty' });
  }
};
