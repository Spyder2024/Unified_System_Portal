import { prisma } from '../index.js';
import { GroupService } from '../services/groupService.js';

const FULL_STUDENT_INCLUDE = {
  semesters: {
    orderBy: { semesterNo: 'asc' },
    include: { subjects: true },
  },
  currentCourses: true,
  internships: { orderBy: { startDate: 'desc' } },
};

// ─── Get Student Profile ──────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
      include: FULL_STUDENT_INCLUDE,
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// ─── Update Basic Profile ─────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const {
      firstName, middleName, lastName, photoUrl, gender, dob,
      bloodGroup, caste, contactNo, parentContactNo, personalEmail,
      address, permanentAddress, aadharNo, aadharUrl,
    } = req.body;

    const profile = await prisma.studentProfile.update({
      where: { userId: req.user.id },
      data: {
        firstName, middleName, lastName, photoUrl, gender,
        dob: dob ? new Date(dob) : undefined,
        bloodGroup, caste, contactNo, parentContactNo, personalEmail,
        address, permanentAddress, aadharNo, aadharUrl,
      },
      include: FULL_STUDENT_INCLUDE,
    });

    await GroupService.updateGroups(req.user.id, profile, prisma);
    res.json({ profile, message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile', details: err.message });
  }
};

// ─── Semesters ────────────────────────────────────────────────────────────────
export const getSemesters = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const semesters = await prisma.semester.findMany({
      where: { studentId: profile.id },
      orderBy: { semesterNo: 'asc' },
      include: { subjects: true },
    });
    res.json({ semesters });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch semesters' });
  }
};

export const addSemester = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const { semesterNo, academicYear, sgpa, cgpa, totalCredits, earnedCredits, backlogs, subjects } = req.body;

    const semester = await prisma.semester.create({
      data: {
        studentId: profile.id,
        semesterNo,
        academicYear,
        sgpa: sgpa ? parseFloat(sgpa) : null,
        cgpa: cgpa ? parseFloat(cgpa) : null,
        totalCredits: totalCredits || 0,
        earnedCredits: earnedCredits || 0,
        backlogs: backlogs || 0,
        subjects: {
          create: (subjects || []).map(s => ({
            subjectCode: s.subjectCode,
            subjectName: s.subjectName,
            credits: parseFloat(s.credits),
            gradeObtained: s.gradeObtained,
            gradePoints: parseFloat(s.gradePoints),
          })),
        },
      },
      include: { subjects: true },
    });

    // Recompute groups after new semester
    const fullProfile = await prisma.studentProfile.findUnique({
      where: { id: profile.id },
      include: FULL_STUDENT_INCLUDE,
    });
    await GroupService.updateGroups(req.user.id, fullProfile, prisma);

    res.status(201).json({ semester, message: 'Semester added successfully' });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: `Semester ${req.body.semesterNo} already exists for this student` });
    }
    res.status(500).json({ error: 'Failed to add semester', details: err.message });
  }
};

export const updateSemester = async (req, res) => {
  try {
    const { id } = req.params;
    // Only pick safe fields - strip studentId, id to prevent spoofing
    const { sgpa, cgpa, totalCredits, earnedCredits, backlogs, subjects } = req.body;

    const semester = await prisma.semester.update({
      where: { id },
      data: {
        sgpa: sgpa ? parseFloat(sgpa) : undefined,
        cgpa: cgpa ? parseFloat(cgpa) : undefined,
        totalCredits, earnedCredits, backlogs,
        subjects: subjects ? {
          deleteMany: {},
          create: subjects.map(s => ({
            subjectCode: s.subjectCode,
            subjectName: s.subjectName,
            credits: parseFloat(s.credits),
            gradeObtained: s.gradeObtained,
            gradePoints: parseFloat(s.gradePoints),
          })),
        } : undefined,
      },
      include: { subjects: true },
    });

    res.json({ semester, message: 'Semester updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update semester' });
  }
};

// ─── Current Courses ──────────────────────────────────────────────────────────
export const getCurrentCourses = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    const courses = await prisma.currentCourse.findMany({ where: { studentId: profile.id } });
    res.json({ courses });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
};

export const setCourses = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const { courses } = req.body;
    await prisma.currentCourse.deleteMany({ where: { studentId: profile.id } });
    const created = await prisma.currentCourse.createMany({
      data: courses.map(c => ({
        studentId: profile.id,
        subjectCode: c.subjectCode,
        subjectName: c.subjectName,
        credits: parseFloat(c.credits),
        instructor: c.instructor,
        type: c.type,
      })),
    });
    res.json({ count: created.count, message: 'Courses updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update courses' });
  }
};

// ─── Internships ──────────────────────────────────────────────────────────────
export const getInternships = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    const internships = await prisma.internship.findMany({
      where: { studentId: profile.id },
      orderBy: { startDate: 'desc' },
    });
    res.json({ internships });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch internships' });
  }
};

export const addInternship = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const {
      companyName, role, type, location, startDate, endDate,
      stipend, description, offerLetterUrl, certificateUrl,
    } = req.body;

    const internship = await prisma.internship.create({
      data: {
        studentId: profile.id,
        companyName, role, type, location,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        stipend: stipend ? parseFloat(stipend) : null,
        description, offerLetterUrl, certificateUrl,
      },
    });

    // Recompute groups
    const fullProfile = await prisma.studentProfile.findUnique({
      where: { id: profile.id },
      include: FULL_STUDENT_INCLUDE,
    });
    await GroupService.updateGroups(req.user.id, fullProfile, prisma);

    res.status(201).json({ internship, message: 'Internship added' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add internship' });
  }
};

export const updateInternship = async (req, res) => {
  try {
    const { id } = req.params;
    // Strip relational/pk fields to prevent spoofing
    const { studentId: _sid, id: _id, ...safeBody } = req.body;
    const data = { ...safeBody };
    if (data.startDate) data.startDate = new Date(data.startDate);
    if (data.endDate) data.endDate = new Date(data.endDate);
    if (data.stipend) data.stipend = parseFloat(data.stipend);
    const internship = await prisma.internship.update({ where: { id }, data });
    res.json({ internship, message: 'Internship updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update internship' });
  }
};

export const deleteInternship = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.internship.delete({ where: { id } });
    res.json({ message: 'Internship deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete internship' });
  }
};
