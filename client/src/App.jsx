import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import PageLoader from './components/common/PageLoader';

// ── Lazy imports ────────────────────────────────────────────────────────────
const AuthPage         = lazy(() => import('./pages/auth/AuthPage'));
const StudentLayout    = lazy(() => import('./pages/student/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentProfile   = lazy(() => import('./pages/student/StudentProfile'));
const StudentGrades    = lazy(() => import('./pages/student/StudentGrades'));
const StudentCourses   = lazy(() => import('./pages/student/StudentCourses'));
const StudentInternships = lazy(() => import('./pages/student/StudentInternships'));
const FacultyLayout    = lazy(() => import('./pages/faculty/FacultyLayout'));
const FacultyDashboard = lazy(() => import('./pages/faculty/FacultyDashboard'));
const FacultyProfile   = lazy(() => import('./pages/faculty/FacultyProfile'));
const FacultyPublications = lazy(() => import('./pages/faculty/FacultyPublications'));
const FacultyResearch  = lazy(() => import('./pages/faculty/FacultyResearch'));
const FacultyCV        = lazy(() => import('./pages/faculty/FacultyCV'));
const StaffLayout      = lazy(() => import('./pages/staff/StaffLayout'));
const StaffDashboard   = lazy(() => import('./pages/staff/StaffDashboard'));
const StaffProfile     = lazy(() => import('./pages/staff/StaffProfile'));
const AdminLayout      = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard   = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminStudents    = lazy(() => import('./pages/admin/AdminStudents'));
const AdminFaculty     = lazy(() => import('./pages/admin/AdminFaculty'));
const AdminReports     = lazy(() => import('./pages/admin/AdminReports'));
const ResumePage       = lazy(() => import('./pages/ResumePage'));

// ── Protected route ─────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/auth" replace />;
  }
  return children;
};

// ── Role redirector ──────────────────────────────────────────────────────────
const RoleRedirect = () => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (user?.role === 'STUDENT') return <Navigate to="/student/dashboard" replace />;
  if (user?.role === 'FACULTY') return <Navigate to="/faculty/dashboard" replace />;
  if (user?.role === 'STAFF')     return <Navigate to="/staff/dashboard"   replace />;
  if (user?.role === 'NFS_STAFF' || user?.role === 'NFS_ADMIN') return <Navigate to="/nfs/dashboard" replace />;
  if (user?.role === 'ADMIN')   return <Navigate to="/admin/dashboard"   replace />;
  return <Navigate to="/auth" replace />;
};

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ── Public ───────────────────────────────────── */}
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/"     element={<RoleRedirect />} />

        {/* ── Student ──────────────────────────────────── */}
        <Route path="/student"
          element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard"   element={<StudentDashboard />} />
          <Route path="profile"     element={<StudentProfile />} />
          <Route path="grades"      element={<StudentGrades />} />
          <Route path="courses"     element={<StudentCourses />} />
          <Route path="internships" element={<StudentInternships />} />
          <Route path="resume"      element={<ResumePage role="STUDENT" />} />
        </Route>

        {/* ── Faculty ──────────────────────────────────── */}
        <Route path="/faculty"
          element={<ProtectedRoute allowedRoles={['FACULTY']}><FacultyLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard"    element={<FacultyDashboard />} />
          <Route path="profile"      element={<FacultyProfile />} />
          <Route path="publications" element={<FacultyPublications />} />
          <Route path="research"     element={<FacultyResearch />} />
          <Route path="cv"           element={<FacultyCV />} />
          <Route path="resume"       element={<ResumePage role="FACULTY" />} />
        </Route>

        {/* ── Non-Teaching Staff (FIMS STAFF role) ────── */}
        <Route path="/staff"
          element={<ProtectedRoute allowedRoles={['STAFF']}><StaffLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="profile"   element={<StaffProfile />} />
        </Route>

        {/* ── NFS Staff (NFS_STAFF / NFS_ADMIN roles) ── */}
        <Route path="/nfs"
          element={<ProtectedRoute allowedRoles={['NFS_STAFF','NFS_ADMIN']}><StaffLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="profile"   element={<StaffProfile />} />
        </Route>

        {/* ── Admin ────────────────────────────────────── */}
        <Route path="/admin"
          element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students"  element={<AdminStudents />} />
          <Route path="faculty"   element={<AdminFaculty />} />
          <Route path="reports"   element={<AdminReports />} />
        </Route>

        {/* ── Catch-all ────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
