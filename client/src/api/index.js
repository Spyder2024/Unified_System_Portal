import axios from 'axios';

/**
 * API Router - routes calls to the correct backend server.
 * SIS  -> /api/sis  -> Vite proxy -> http://localhost:4001
 * FIMS -> /api/fims -> Vite proxy -> http://localhost:4002
 * NFS  -> /api/nfs  -> Vite proxy -> http://localhost:4003
 */

const createApiClient = (baseURL, serverKey) => {
  const client = axios.create({
    baseURL,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
  });

  // Attach the correct JWT on every request
  client.interceptors.request.use((config) => {
    const stored = localStorage.getItem('auth-storage');
    if (stored) {
      try {
        const { state } = JSON.parse(stored);
        let token;
        if (state?.user?.role === 'ADMIN') {
          if (serverKey === 'fims') {
            token = state.fimsToken;
            if (!token) console.warn('[API] Admin has no FIMS token, falling back to SIS token');
            token = token || state.sisToken || state.token;
          } else {
            token = state.sisToken;
            if (!token) console.warn('[API] Admin has no SIS token, falling back to FIMS token');
            token = token || state.fimsToken || state.token;
          }
        } else if (serverKey === 'nfs') {
          // NFS users have their JWT in state.token
          token = state?.token;
        } else {
          token = state?.token;
        }
        if (token) config.headers.Authorization = `Bearer ${token}`;
      } catch (_) {}
    }
    return config;
  });

  // Global 401 handler - redirect to auth page
  client.interceptors.response.use(
    (res) => res,
    (err) => {
      // Only force-logout on 401 from auth endpoints (not from stats/data endpoints)
      // This prevents a failing NFS stats call from logging out the admin
      const url = err.config?.url || '';
      const isAuthEndpoint = url.startsWith('/auth/');
      if (err.response?.status === 401 && isAuthEndpoint) {
        localStorage.removeItem('auth-storage');
        window.location.href = '/auth';
      }
      return Promise.reject(err);
    }
  );

  return client;
};

// ============================================================
// Base API clients
// ============================================================

export const sisAPI  = createApiClient('/api/sis',  'sis');
export const fimsAPI = createApiClient('/api/fims', 'fims');
export const nfsAPI  = createApiClient('/api/nfs',  'nfs');

// Returns the correct API client based on user role
export const getAPI = (role) => {
  if (role === 'STUDENT') return sisAPI;
  if (['FACULTY', 'STAFF'].includes(role)) return fimsAPI;
  if (role === 'NFS_STAFF' || role === 'NFS_ADMIN') return nfsAPI;
  return { sis: sisAPI, fims: fimsAPI };
};

// ============================================================
// Auth API
// ============================================================

export const authAPI = {
  loginStudent:    (data) => sisAPI.post('/auth/login',    data),
  loginFaculty:    (data) => fimsAPI.post('/auth/login',   data),
  loginStaff:      (data) => nfsAPI.post('/auth/login',    data),
  registerStudent: (data) => sisAPI.post('/auth/register', data),
  registerFaculty: (data) => fimsAPI.post('/auth/register',data),
  registerStaff:   (data) => nfsAPI.post('/auth/register', data),
  getMeSIS:        ()     => sisAPI.get('/auth/me'),
  getMeFIMS:       ()     => fimsAPI.get('/auth/me'),
};

// ============================================================
// Student API (SIS)
// ============================================================

export const studentAPI = {
  getProfile:        ()         => sisAPI.get('/student/profile'),
  updateProfile:     (data)     => sisAPI.put('/student/profile', data),
  getSemesters:      ()         => sisAPI.get('/student/semesters'),
  addSemester:       (data)     => sisAPI.post('/student/semesters', data),
  updateSemester:    (id, data) => sisAPI.put(`/student/semesters/${id}`, data),
  getCourses:        ()         => sisAPI.get('/student/courses'),
  setCourses:        (data)     => sisAPI.put('/student/courses', data),
  getInternships:    ()         => sisAPI.get('/student/internships'),
  addInternship:     (data)     => sisAPI.post('/student/internships', data),
  updateInternship:  (id, data) => sisAPI.put(`/student/internships/${id}`, data),
  deleteInternship:  (id)       => sisAPI.delete(`/student/internships/${id}`),
};

// ============================================================
// Faculty API (FIMS)
// ============================================================

export const facultyAPI = {
  getProfile:           ()         => fimsAPI.get('/faculty/profile'),
  updateProfile:        (data)     => fimsAPI.put('/faculty/profile', data),
  getQualifications:    ()         => fimsAPI.get('/faculty/qualifications'),
  addQualification:     (data)     => fimsAPI.post('/faculty/qualifications', data),
  updateQualification:  (id, data) => fimsAPI.put(`/faculty/qualifications/${id}`, data),
  deleteQualification:  (id)       => fimsAPI.delete(`/faculty/qualifications/${id}`),
  getExperiences:       ()         => fimsAPI.get('/faculty/experiences'),
  addExperience:        (data)     => fimsAPI.post('/faculty/experiences', data),
  updateExperience:     (id, data) => fimsAPI.put(`/faculty/experiences/${id}`, data),
  deleteExperience:     (id)       => fimsAPI.delete(`/faculty/experiences/${id}`),
  getPublications:      ()         => fimsAPI.get('/faculty/publications'),
  addPublication:       (data)     => fimsAPI.post('/faculty/publications', data),
  updatePublication:    (id, data) => fimsAPI.put(`/faculty/publications/${id}`, data),
  deletePublication:    (id)       => fimsAPI.delete(`/faculty/publications/${id}`),
  getProjects:          ()         => fimsAPI.get('/faculty/projects'),
  addProject:           (data)     => fimsAPI.post('/faculty/projects', data),
  updateProject:        (id, data) => fimsAPI.put(`/faculty/projects/${id}`, data),
  deleteProject:        (id)       => fimsAPI.delete(`/faculty/projects/${id}`),
  getPatents:           ()         => fimsAPI.get('/faculty/patents'),
  addPatent:            (data)     => fimsAPI.post('/faculty/patents', data),
  updatePatent:         (id, data) => fimsAPI.put(`/faculty/patents/${id}`, data),
  deletePatent:         (id)       => fimsAPI.delete(`/faculty/patents/${id}`),
  getEvents:            ()         => fimsAPI.get('/faculty/events'),
  addEvent:             (data)     => fimsAPI.post('/faculty/events', data),
  updateEvent:          (id, data) => fimsAPI.put(`/faculty/events/${id}`, data),
  deleteEvent:          (id)       => fimsAPI.delete(`/faculty/events/${id}`),
  getTheses:            ()         => fimsAPI.get('/faculty/theses'),
  addThesis:            (data)     => fimsAPI.post('/faculty/theses', data),
  updateThesis:         (id, data) => fimsAPI.put(`/faculty/theses/${id}`, data),
  deleteThesis:         (id)       => fimsAPI.delete(`/faculty/theses/${id}`),
  getMemberships:       ()         => fimsAPI.get('/faculty/memberships'),
  addMembership:        (data)     => fimsAPI.post('/faculty/memberships', data),
  updateMembership:     (id, data) => fimsAPI.put(`/faculty/memberships/${id}`, data),
  deleteMembership:     (id)       => fimsAPI.delete(`/faculty/memberships/${id}`),
  getAwards:            ()         => fimsAPI.get('/faculty/awards'),
  addAward:             (data)     => fimsAPI.post('/faculty/awards', data),
  updateAward:          (id, data) => fimsAPI.put(`/faculty/awards/${id}`, data),
  deleteAward:          (id)       => fimsAPI.delete(`/faculty/awards/${id}`),
};

// ============================================================
// NFS API (Non-Teaching Staff, port 4003)
// ============================================================

export const nfsAuthAPI = {
  login:    (data) => nfsAPI.post('/auth/login',    data),
  register: (data) => nfsAPI.post('/auth/register', data),
  getMe:    ()     => nfsAPI.get('/auth/me'),
};

export const nfsStaffAPI = {
  getProfile:    ()     => nfsAPI.get('/staff/profile'),
  updateProfile: (data) => nfsAPI.put('/staff/profile', data),
};

// staffAPI alias - StaffLayout.jsx imports { staffAPI }
export const staffAPI = nfsStaffAPI;

export const nfsAdminAPI = {
  getStats:     ()           => nfsAPI.get('/admin/stats'),
  listStaff:    (params)     => nfsAPI.get('/admin/staff', { params }),
  updateStatus: (id, status) => nfsAPI.patch(`/admin/staff/${id}/status`, { status }),
  deleteStaff:  (id)         => nfsAPI.delete(`/admin/staff/${id}`),
};

// ============================================================
// Admin API - FastAPI service (port 4004)
// Single service aggregates all three DBs with parallel async queries.
// Token: the admin's JWT (from SIS or FIMS login) is forwarded as-is.
// ============================================================

const adminAPI = createApiClient('/api/admin', 'sis'); // 'sis' key = uses sisToken for ADMIN

export const adminSisAPI = {
  getStats:            ()            => adminAPI.get('/stats'),
  listStudents:        (params)      => adminAPI.get('/students', { params }),
  updateStatus:        (id, status)  => sisAPI.patch(`/admin/students/${id}/status`, { status }),
  deleteStudent:       (id)          => sisAPI.delete(`/admin/students/${id}`),
  getNBAStudentReport: (params)      => sisAPI.get('/nba/student/json', { params }),
  getNBAStudentCSVUrl: (params) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return `/api/sis/nba/student/csv${qs}`;
  },
};

export const adminFimsAPI = {
  getStats:            ()            => adminAPI.get('/stats'),
  listFaculty:         (params)      => adminAPI.get('/faculty', { params }),
  updateStatus:        (id, status)  => fimsAPI.patch(`/admin/faculty/${id}/status`, { status }),
  deleteFaculty:       (id)          => fimsAPI.delete(`/admin/faculty/${id}`),
  getNBAFacultyReport: (params)      => fimsAPI.get('/nba/faculty/json', { params }),
  getNBAFacultyCSVUrl: (params) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return `/api/fims/nba/faculty/csv${qs}`;
  },
};


// ============================================================
// Domain validation helper
// ============================================================

export const ALLOWED_EMAIL_DOMAIN = 'coeptech.ac.in';
export const isEmailDomainAllowed = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`);
