import { prisma } from '../index.js';
import { GroupService } from '../services/groupService.js';

const FULL_FACULTY_INCLUDE = {
  qualifications: true,
  experiences: { orderBy: { startDate: 'desc' } },
  publications: { orderBy: { year: 'desc' } },
  projects: true,
  patents: true,
  events: { orderBy: { startDate: 'desc' } },
  thesisSupervisions: true,
  memberships: true,
  awards: { orderBy: { year: 'desc' } },
};

// ─── Profile ──────────────────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const profile = await prisma.facultyProfile.findUnique({
      where: { userId: req.user.id },
      include: FULL_FACULTY_INCLUDE,
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const data = { ...req.body };
    const dateFields = ['dob', 'dateOfJoiningInitial', 'dateOfJoiningCOEP', 'retirementDate', 'promotionDate', 'professorDesignDate', 'dateOfLeaving'];
    dateFields.forEach(f => { if (data[f]) data[f] = new Date(data[f]); });
    if (data.highestQualYear) data.highestQualYear = parseInt(data.highestQualYear);
    // Remove relations from direct update
    delete data.qualifications; delete data.experiences; delete data.publications;
    delete data.projects; delete data.patents; delete data.events;
    delete data.thesisSupervisions; delete data.memberships; delete data.awards;

    const profile = await prisma.facultyProfile.update({
      where: { userId: req.user.id },
      data,
      include: FULL_FACULTY_INCLUDE,
    });
    await GroupService.updateGroups(req.user.id, profile, prisma);
    res.json({ profile, message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile', details: err.message });
  }
};

// ─── Generic Module Handler Factory ──────────────────────────────────────────
const makeModuleHandlers = (model, facultyRelation, prepareData = (d) => d) => ({
  getAll: async (req, res) => {
    try {
      const profile = await prisma.facultyProfile.findUnique({ where: { userId: req.user.id } });
      if (!profile) return res.status(404).json({ error: 'Profile not found' });
      const items = await prisma[model].findMany({ where: { facultyId: profile.id } });
      res.json({ items });
    } catch (err) {
      res.status(500).json({ error: `Failed to fetch ${model}` });
    }
  },
  create: async (req, res) => {
    try {
      const profile = await prisma.facultyProfile.findUnique({ where: { userId: req.user.id } });
      if (!profile) return res.status(404).json({ error: 'Profile not found' });
      const item = await prisma[model].create({ data: { ...prepareData(req.body), facultyId: profile.id } });
      // Recompute groups
      const full = await prisma.facultyProfile.findUnique({ where: { id: profile.id }, include: FULL_FACULTY_INCLUDE });
      await GroupService.updateGroups(req.user.id, full, prisma);
      res.status(201).json({ item, message: `${model} added successfully` });
    } catch (err) {
      res.status(500).json({ error: `Failed to add ${model}`, details: err.message });
    }
  },
  update: async (req, res) => {
    try {
      // Strip relational fields to prevent spoofing
      const { facultyId: _fid, id: _id, ...safeBody } = req.body;
      const item = await prisma[model].update({ where: { id: req.params.id }, data: prepareData(safeBody) });
      res.json({ item, message: `${model} updated` });
    } catch (err) {
      res.status(500).json({ error: `Failed to update ${model}` });
    }
  },
  remove: async (req, res) => {
    try {
      await prisma[model].delete({ where: { id: req.params.id } });
      res.json({ message: `${model} deleted` });
    } catch (err) {
      res.status(500).json({ error: `Failed to delete ${model}` });
    }
  },
});

// ─── Qualifications ───────────────────────────────────────────────────────────
const prepareQual = (d) => ({ ...d, yearOfPassing: parseInt(d.yearOfPassing) });
export const { getAll: getQualifications, create: addQualification, update: updateQualification, remove: deleteQualification } =
  makeModuleHandlers('qualification', 'qualifications', prepareQual);

// ─── Experiences ──────────────────────────────────────────────────────────────
const prepareExp = (d) => ({
  ...d,
  startDate: new Date(d.startDate),
  endDate: d.endDate ? new Date(d.endDate) : null,
});
export const { getAll: getExperiences, create: addExperience, update: updateExperience, remove: deleteExperience } =
  makeModuleHandlers('experience', 'experiences', prepareExp);

// ─── Publications ─────────────────────────────────────────────────────────────
const preparePub = (d) => ({
  ...d,
  year: parseInt(d.year),
  impactFactor: d.impactFactor ? parseFloat(d.impactFactor) : null,
  hIndex: d.hIndex ? parseInt(d.hIndex) : null,
  i10Index: d.i10Index ? parseInt(d.i10Index) : null,
  facultyNames: Array.isArray(d.facultyNames) ? d.facultyNames : [d.facultyNames],
  coAuthors: Array.isArray(d.coAuthors) ? d.coAuthors : (d.coAuthors ? [d.coAuthors] : []),
  dateOfPublication: d.dateOfPublication ? new Date(d.dateOfPublication) : null,
});
export const { getAll: getPublications, create: addPublication, update: updatePublication, remove: deletePublication } =
  makeModuleHandlers('publication', 'publications', preparePub);

// ─── Projects ─────────────────────────────────────────────────────────────────
const prepareProject = (d) => ({
  ...d,
  amount: d.amount ? parseFloat(d.amount) : null,
  durationMonths: d.durationMonths ? parseInt(d.durationMonths) : null,
  documentUrls: Array.isArray(d.documentUrls) ? d.documentUrls : (d.documentUrls ? [d.documentUrls] : []),
});
export const { getAll: getProjects, create: addProject, update: updateProject, remove: deleteProject } =
  makeModuleHandlers('project', 'projects', prepareProject);

// ─── Patents ──────────────────────────────────────────────────────────────────
const preparePatent = (d) => ({
  ...d,
  fileDate: d.fileDate ? new Date(d.fileDate) : null,
  publishDate: d.publishDate ? new Date(d.publishDate) : null,
  grantDate: d.grantDate ? new Date(d.grantDate) : null,
});
export const { getAll: getPatents, create: addPatent, update: updatePatent, remove: deletePatent } =
  makeModuleHandlers('patent', 'patents', preparePatent);

// ─── Events ───────────────────────────────────────────────────────────────────
const prepareEvent = (d) => ({
  ...d,
  startDate: new Date(d.startDate),
  endDate: new Date(d.endDate),
  durationDays: d.durationDays ? parseInt(d.durationDays) : null,
});
export const { getAll: getEvents, create: addEvent, update: updateEvent, remove: deleteEvent } =
  makeModuleHandlers('facultyEvent', 'events', prepareEvent);

// ─── Thesis Supervisions ──────────────────────────────────────────────────────
const prepareThesis = (d) => ({ ...d, year: parseInt(d.year) });
export const { getAll: getTheses, create: addThesis, update: updateThesis, remove: deleteThesis } =
  makeModuleHandlers('thesisSupervision', 'thesisSupervisions', prepareThesis);

// ─── Memberships ──────────────────────────────────────────────────────────────
export const { getAll: getMemberships, create: addMembership, update: updateMembership, remove: deleteMembership } =
  makeModuleHandlers('membership', 'memberships');

// ─── Awards ───────────────────────────────────────────────────────────────────
const prepareAward = (d) => ({ ...d, year: parseInt(d.year) });
export const { getAll: getAwards, create: addAward, update: updateAward, remove: deleteAward } =
  makeModuleHandlers('award', 'awards', prepareAward);
