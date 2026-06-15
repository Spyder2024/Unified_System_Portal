import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { authAPI } from '../../api';
import StudentRegisterSteps from '../../components/auth/StudentRegisterSteps';
import FacultyRegisterSteps from '../../components/auth/FacultyRegisterSteps';
import StaffRegisterSteps   from '../../components/auth/StaffRegisterSteps';

// ── Role definitions ─────────────────────────────────────────────────────────
const ROLES = [
  {
    id: 'STUDENT', label: 'Student', icon: '🎓',
    desc: 'Access grades, courses & internships',
    portal: 'sis',   // which backend this role uses
  },
  {
    id: 'FACULTY', label: 'Faculty', icon: '🏛️',
    desc: 'Publications, projects & research portfolio',
    portal: 'fims',
  },
  {
    id: 'STAFF', label: 'Staff', icon: '🏢',
    desc: 'Non-teaching staff portal',
    portal: 'fims',
  },
  {
    id: 'ADMIN', label: 'Admin', icon: '⚙️',
    desc: 'Unified management panel',
    portal: 'both',
  },
];

// Role → Portal routing:
// SIS   (port 4001): STUDENT, ADMIN
// FIMS  (port 4002): FACULTY, STAFF, ADMIN
// NFS   (port 4003): NFS_STAFF, NFS_ADMIN
// Admin accesses all three via shared JWT_SECRET trust
export default function AuthPage() {
  const navigate = useNavigate();
  const { setAuth, setAdminAuth } = useAuthStore();

  const [mode, setMode]                   = useState('login');
  const [selectedRole, setSelectedRole]   = useState(null);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [loginData, setLoginData]         = useState({ email: '', password: '' });
  const [loading, setLoading]             = useState(false);

  // ── Login handler (with role-lock error surfacing) ───────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!selectedRole) return toast.error('Please select your role first');
    setLoading(true);
    try {
      if (selectedRole === 'ADMIN') {
        // Try both servers — admin may exist on one or both
        const [sisRes, fimsRes] = await Promise.allSettled([
          authAPI.loginStudent(loginData),
          authAPI.loginFaculty(loginData),
        ]);

        const sisOk  = sisRes.status  === 'fulfilled' && sisRes.value.data.user?.role  === 'ADMIN';
        const fimsOk = fimsRes.status === 'fulfilled' && fimsRes.value.data.user?.role === 'ADMIN';

        // Fail only if NEITHER server accepted the credentials
        if (!sisOk && !fimsOk) {
          // Surface the actual error if one server gave credentials-level rejection
          const sisErr  = sisRes.reason?.response?.data?.error;
          const fimsErr = fimsRes.reason?.response?.data?.error;
        const msg = sisErr || fimsErr || 'Invalid credentials. If first run, execute: npm run db:seed';
          return toast.error(msg);
        }

        // Use whichever server accepted the login as the source of truth
        const primaryUser  = sisOk  ? sisRes.value.data.user  : fimsRes.value.data.user;
        const sisToken     = sisOk  ? sisRes.value.data.token  : null;
        const fimsToken    = fimsOk ? fimsRes.value.data.token : null;

        setAdminAuth(primaryUser, sisToken, fimsToken);
        toast.success(`Welcome, Admin ${primaryUser.email}!`);
        navigate('/admin/dashboard');

      } else if (selectedRole === 'STUDENT') {
        const res = await authAPI.loginStudent(loginData);
        const { token, user } = res.data;
        // Role-lock: make sure server returned the expected role
        if (user.role !== 'STUDENT' && user.role !== 'ADMIN') {
          return toast.error('This account is not registered as a Student. Please select the correct role.');
        }
        setAuth(user, token);
        toast.success(`Welcome back, ${user.student?.firstName || 'Student'}!`);
        navigate('/student/dashboard');

      } else if (selectedRole === 'FACULTY') {
        const res = await authAPI.loginFaculty(loginData);
        const { token, user } = res.data;
        if (user.role !== 'FACULTY' && user.role !== 'ADMIN') {
          return toast.error('This account is not registered as Faculty. Please select the correct role.');
        }
        setAuth(user, token);
        toast.success(`Welcome back, ${user.faculty?.firstName || 'Faculty'}!`);
        navigate('/faculty/dashboard');

      } else if (selectedRole === 'STAFF') {
        const res = await authAPI.loginStaff(loginData);
        const { token, user } = res.data;
        // Accept FIMS STAFF, NFS_STAFF, NFS_ADMIN, and ADMIN
        const validStaffRoles = ['STAFF', 'NFS_STAFF', 'NFS_ADMIN', 'ADMIN'];
        if (!validStaffRoles.includes(user.role)) {
          return toast.error('This account is not registered as Staff. Please select the correct role.');
        }
        setAuth(user, token);
        toast.success(`Welcome back, ${user.staff?.firstName || 'Staff'}!`);
        // NFS users go to /nfs, FIMS staff to /staff
        const dest = (user.role === 'NFS_STAFF' || user.role === 'NFS_ADMIN')
          ? '/nfs/dashboard' : '/staff/dashboard';
        navigate(dest);
      }

    } catch (err) {
      const serverMsg = err.response?.data?.error || '';
      const code      = err.response?.data?.code  || '';

      // Friendly role-lock message
      if (code === 'WRONG_PORTAL') {
        toast.error(serverMsg || 'Wrong portal. Please select the correct role and try again.', { duration: 5000 });
      } else {
        toast.error(serverMsg || err.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSuccess = (user, token) => {
    setAuth(user, token);
    toast.success('Account created! Welcome to UniPortal 🎉');
    if (user.role === 'STUDENT') navigate('/student/dashboard');
    else if (user.role === 'FACULTY') navigate('/faculty/dashboard');
    else if (user.role === 'STAFF')   navigate('/staff/dashboard');
  };

  const variants = {
    enter:  { opacity: 0, y: 16 },
    center: { opacity: 1, y: 0  },
    exit:   { opacity: 0, y: -8 },
  };

  return (
    <div className="min-h-screen bg-surface-soft flex items-center justify-center p-4">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-brand-100/50 blur-3xl translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-indigo-100/40 blur-3xl -translate-x-1/2 translate-y-1/2" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-2">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-display font-bold text-lg shadow-brand">U</div>
            <span className="font-display font-bold text-2xl text-ink">UniPortal</span>
          </div>
          <p className="text-ink-muted text-sm">Integrated Academic Management System</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {/* ── Registration forms ─────────────────────────────────── */}
          {showRegisterForm && selectedRole === 'STUDENT' && (
            <motion.div key="sreg" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
              <StudentRegisterSteps onSuccess={handleRegisterSuccess} onBack={() => setShowRegisterForm(false)} />
            </motion.div>
          )}
          {showRegisterForm && selectedRole === 'FACULTY' && (
            <motion.div key="freg" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
              <FacultyRegisterSteps onSuccess={handleRegisterSuccess} onBack={() => setShowRegisterForm(false)} />
            </motion.div>
          )}
          {showRegisterForm && selectedRole === 'STAFF' && (
            <motion.div key="streg" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
              <StaffRegisterSteps onSuccess={handleRegisterSuccess} onBack={() => setShowRegisterForm(false)} />
            </motion.div>
          )}

          {/* ── Main auth card ─────────────────────────────────────── */}
          {!showRegisterForm && (
            <motion.div key="main" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}
              className="card shadow-elevated p-8">

              {/* Mode toggle */}
              <div className="flex gap-1 p-1 bg-surface-muted rounded-xl mb-6">
                {['login', 'register'].map(m => (
                  <button key={m} onClick={() => setMode(m)}
                    className={`flex-1 py-2 rounded-lg text-sm font-display font-semibold transition-all ${
                      mode === m ? 'bg-white text-ink shadow-card' : 'text-ink-soft hover:text-ink'
                    }`}>
                    {m === 'login' ? 'Sign In' : 'Register'}
                  </button>
                ))}
              </div>

              {/* Role selector */}
              <div className="mb-6">
                <label className="field-label">Your Role</label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map(r => (
                    <button key={r.id} onClick={() => setSelectedRole(r.id)}
                      className={`p-3 rounded-xl border text-left transition-all duration-150 ${
                        selectedRole === r.id
                          ? 'border-brand-500 bg-brand-50 shadow-sm'
                          : 'border-surface-border bg-white hover:border-brand-200 hover:bg-brand-50/30'
                      }`}>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xl">{r.icon}</span>
                        <span className={`text-sm font-display font-semibold ${selectedRole === r.id ? 'text-brand-700' : 'text-ink'}`}>
                          {r.label}
                        </span>
                      </div>
                      <span className="text-xs text-ink-muted leading-snug">{r.desc}</span>
                    </button>
                  ))}
                </div>
                {/* Role-lock notice */}
                {selectedRole && selectedRole !== 'ADMIN' && (
                  <div className="mt-2 p-2.5 bg-brand-50 border border-brand-100 rounded-lg text-xs text-brand-700">
                    🔒 <strong>{selectedRole === 'STUDENT' ? 'Student' : selectedRole === 'FACULTY' ? 'Faculty' : 'Staff'}</strong> accounts are validated against the correct portal.
                    Using the wrong role will be rejected.
                  </div>
                )}
              </div>

              {/* Login form */}
              {mode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="field-label">Email Address</label>
                    <input type="email" required value={loginData.email}
                      onChange={e => setLoginData(p => ({ ...p, email: e.target.value }))}
                      className="field-input" placeholder="your@university.edu" />
                  </div>
                  <div>
                    <label className="field-label">Password</label>
                    <input type="password" required value={loginData.password}
                      onChange={e => setLoginData(p => ({ ...p, password: e.target.value }))}
                      className="field-input" placeholder="••••••••" />
                  </div>
                  <button type="submit" disabled={loading || !selectedRole} className="btn-primary w-full py-3 mt-1">
                    {loading ? <><span className="animate-spin inline-block mr-1">⟳</span>Signing in…</> : 'Sign In →'}
                  </button>
                </form>
              )}

              {/* Register CTA */}
              {mode === 'register' && (
                <div>
                  {selectedRole === 'ADMIN' ? (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
                      <p className="text-amber-700 text-sm font-medium">Admin accounts are created by a SuperAdmin.</p>
                      <p className="text-amber-600 text-xs mt-1">Contact your system administrator to get access.</p>
                    </div>
                  ) : (
                    <button
                      onClick={() => { if (!selectedRole) { toast.error('Select a role first'); return; } setShowRegisterForm(true); }}
                      disabled={!selectedRole} className="btn-primary w-full py-3">
                      Continue Registration →
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-surface-border" />
                <span className="text-ink-faint text-xs">{mode === 'login' ? 'New here?' : 'Have an account?'}</span>
                <div className="flex-1 h-px bg-surface-border" />
              </div>
              <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="btn-ghost w-full justify-center">
                {mode === 'login' ? 'Create a new account' : 'Sign in instead'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
