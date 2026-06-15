import { Router } from 'express';
import { requireFaculty } from '../middleware/auth.js';
import {
  getProfile, updateProfile,
  getQualifications, addQualification, updateQualification, deleteQualification,
  getExperiences, addExperience, updateExperience, deleteExperience,
  getPublications, addPublication, updatePublication, deletePublication,
  getProjects, addProject, updateProject, deleteProject,
  getPatents, addPatent, updatePatent, deletePatent,
  getEvents, addEvent, updateEvent, deleteEvent,
  getTheses, addThesis, updateThesis, deleteThesis,
  getMemberships, addMembership, updateMembership, deleteMembership,
  getAwards, addAward, updateAward, deleteAward,
} from '../controllers/facultyController.js';

const router = Router();
router.use(requireFaculty);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

const crudRoutes = (path, getAll, create, update, remove) => {
  router.get(path, getAll);
  router.post(path, create);
  router.put(`${path}/:id`, update);
  router.delete(`${path}/:id`, remove);
};

crudRoutes('/qualifications', getQualifications, addQualification, updateQualification, deleteQualification);
crudRoutes('/experiences', getExperiences, addExperience, updateExperience, deleteExperience);
crudRoutes('/publications', getPublications, addPublication, updatePublication, deletePublication);
crudRoutes('/projects', getProjects, addProject, updateProject, deleteProject);
crudRoutes('/patents', getPatents, addPatent, updatePatent, deletePatent);
crudRoutes('/events', getEvents, addEvent, updateEvent, deleteEvent);
crudRoutes('/theses', getTheses, addThesis, updateThesis, deleteThesis);
crudRoutes('/memberships', getMemberships, addMembership, updateMembership, deleteMembership);
crudRoutes('/awards', getAwards, addAward, updateAward, deleteAward);

export default router;
