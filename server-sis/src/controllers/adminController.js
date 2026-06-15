import { prisma } from '../index.js';

// ─── List All Students ────────────────────────────────────────────────────────
export const listStudents = async (req, res) => {
  try {
    const {
      page = 1, limit = 20, search, department, program,
      status, admissionYear, group, sortBy = 'createdAt', order = 'desc',
    } = req.query;

    // Whitelist sortBy to prevent injection
    const ALLOWED_SORT = ['createdAt', 'email', 'updatedAt'];
    const safeSortBy = ALLOWED_SORT.includes(sortBy) ? sortBy : 'createdAt';
    const safeOrder  = order === 'asc' ? 'asc' : 'desc';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      student: {
        isNot: null,
        ...(department && { department }),
        ...(program && { program }),
        ...(status && { status }),
        ...(admissionYear && { admissionYear: parseInt(admissionYear) }),
        ...(search && {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { rollNo: { contains: search, mode: 'insensitive' } },
            { personalEmail: { contains: search, mode: 'insensitive' } },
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
          student: {
            include: {
              semesters: { orderBy: { semesterNo: 'desc' }, take: 1 },
              internships: { take: 1 },
            },
          },
        },
        orderBy: { [safeSortBy]: safeOrder },
      }),
      prisma.user.count({ where }),
    ]);

    const sanitized = users.map(({ systemUID, password, groups, ...u }) => u);

    res.json({
      students: sanitized,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch students', details: err.message });
  }
};

// ─── Get Single Student (Admin) ───────────────────────────────────────────────
export const getStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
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
    if (!user || !user.student) return res.status(404).json({ error: 'Student not found' });
    const { systemUID, password, groups, ...safe } = user;
    res.json({ student: safe });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student' });
  }
};

// ─── Stats Dashboard ──────────────────────────────────────────────────────────
export const getDashboardStats = async (req, res) => {
  try {
    const [totalStudents, byStatus, byProgram, byDept, recentJoins] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.studentProfile.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.studentProfile.groupBy({ by: ['program'], _count: { id: true } }),
      prisma.studentProfile.groupBy({ by: ['department'], _count: { id: true } }),
      // FIX: use select OR include, never both at top level
      prisma.user.findMany({
        where: { role: 'STUDENT' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          email: true,
          createdAt: true,
          student: { select: { firstName: true, lastName: true, department: true, rollNo: true } },
        },
      }),
    ]);

    res.json({
      totalStudents,
      byStatus: Object.fromEntries(byStatus.map(s => [s.status, s._count.id])),
      byProgram: Object.fromEntries(byProgram.map(s => [s.program, s._count.id])),
      byDepartment: Object.fromEntries(byDept.map(s => [s.department, s._count.id])),
      recentJoins,
    });
  } catch (err) {
    console.error('[SIS] getDashboardStats error:', err.message);
    res.status(500).json({ error: 'Failed to fetch stats', details: err.message });
  }
};

// ─── Update Student Status (Admin) ───────────────────────────────────────────
export const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const VALID_STATUSES = ['ACTIVE', 'GRADUATED', 'DROPPED', 'SUSPENDED'];
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }
    const profile = await prisma.studentProfile.update({
      where: { userId: id },
      data: { status },
    });
    res.json({ profile, message: `Student status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
};

// ─── Delete Student (Admin) ───────────────────────────────────────────────────
export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Student account deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete student' });
  }
};
