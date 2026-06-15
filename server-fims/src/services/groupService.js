export class GroupService {
  static computeGroups(profile) {
    const groups = [];
    if (!profile) return groups;

    if (profile.department) groups.push(`GROUP_DEPT_${profile.department.toUpperCase().replace(/\s+/g, '_')}`);
    if (profile.designation) groups.push(`GROUP_DESIGNATION_${profile.designation.toUpperCase().replace(/\s+/g, '_')}`);
    if (profile.natureOfAssociation) groups.push(`GROUP_ASSOC_${profile.natureOfAssociation}`);
    if (profile.status) groups.push(`GROUP_STATUS_${profile.status}`);
    if (profile.currentlyAssociated) groups.push('GROUP_CURRENTLY_ACTIVE');
    if (profile.gender === 'FEMALE') groups.push('GROUP_FEMALE_FACULTY');

    // Research groups
    const pubCount = profile.publications?.length || 0;
    if (pubCount >= 5) groups.push('GROUP_ACTIVE_RESEARCHER');
    if (pubCount >= 10) groups.push('GROUP_PROLIFIC_RESEARCHER');

    // Scopus/SCI indexed authors
    const hasIndexed = profile.publications?.some(p => ['SCI', 'SCOPUS'].includes(p.indexing));
    if (hasIndexed) groups.push('GROUP_INDEXED_AUTHOR');

    // Patent holders
    if ((profile.patents?.length || 0) > 0) groups.push('GROUP_PATENT_HOLDER');

    // Project PIs
    const isPi = profile.projects?.some(p => p.role === 'PI');
    if (isPi) groups.push('GROUP_PROJECT_PI');

    // PhD supervisors
    if ((profile.thesisSupervisions?.length || 0) > 0) groups.push('GROUP_PHD_SUPERVISOR');

    // Award winners
    if ((profile.awards?.length || 0) > 0) groups.push('GROUP_AWARD_WINNER');

    return [...new Set(groups)];
  }

  static async updateGroups(userId, profile, prisma) {
    const groups = this.computeGroups(profile);
    await prisma.user.update({ where: { id: userId }, data: { groups } });
    return groups;
  }
}
