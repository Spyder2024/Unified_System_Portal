/**
 * GroupService — automatically assigns backend group tags to students
 * based on their profile data. Tags are stored in User.groups[].
 * Groups remain invisible to end-users in the UI.
 */

export class GroupService {
  /**
   * Compute all applicable groups for a student profile.
   * @param {object} profile - Full StudentProfile with relations
   * @returns {string[]} Array of group tag strings
   */
  static computeGroups(profile) {
    const groups = [];
    if (!profile) return groups;

    if (profile.department) {
      groups.push(`GROUP_DEPT_${profile.department.toUpperCase().replace(/\s+/g, '_')}`);
    }
    if (profile.program) groups.push(`GROUP_PROGRAM_${profile.program}`);
    if (profile.status === 'GRADUATED') groups.push('GROUP_ALUMNI');
    if (profile.status === 'ACTIVE') groups.push('GROUP_ACTIVE_STUDENTS');
    if (profile.admissionYear) groups.push(`GROUP_BATCH_${profile.admissionYear}`);

    // Safe access - semesters may be undefined at registration time
    const semesters = profile.semesters ?? [];
    const internships = profile.internships ?? [];

    const currentYear = new Date().getFullYear();
    const isPlacementYear = profile.expectedGraduationYear === currentYear
      || profile.expectedGraduationYear === currentYear + 1;

    const sortedSems = [...semesters].sort((a, b) => b.semesterNo - a.semesterNo);
    const latestSemester = sortedSems[0];
    const cgpa = latestSemester?.cgpa;

    if (isPlacementYear && cgpa && cgpa >= 7.0) groups.push('GROUP_PLACEMENT_READY');
    if (isPlacementYear && cgpa && cgpa >= 8.5) groups.push('GROUP_PLACEMENT_PREMIUM');

    const hasBacklogs = semesters.some(s => s.backlogs > 0);
    if (hasBacklogs) groups.push('GROUP_HAS_BACKLOGS');

    if (internships.length > 0) groups.push('GROUP_HAS_INTERNSHIP');
    if (internships.length >= 2) groups.push('GROUP_MULTI_INTERNSHIP');

    if (cgpa) {
      if (cgpa >= 9.0) groups.push('GROUP_CGPA_DISTINCTION');
      else if (cgpa >= 8.0) groups.push('GROUP_CGPA_FIRST');
      else if (cgpa >= 6.0) groups.push('GROUP_CGPA_SECOND');
      else groups.push('GROUP_CGPA_PASS');
    }

    if (profile.gender === 'FEMALE') groups.push('GROUP_FEMALE_STUDENTS');

    return [...new Set(groups)];
  }

  /**
   * Recompute and persist groups for a student.
   * @param {string} userId - User ID
   * @param {object} profile - Full profile with relations
   * @param {object} prisma - Prisma client instance
   */
  static async updateGroups(userId, profile, prisma) {
    const groups = this.computeGroups(profile);
    await prisma.user.update({
      where: { id: userId },
      data: { groups },
    });
    return groups;
  }
}
