import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const ROLE_CONFIG = {
  STUDENT: { color: '#4F46E5', bg: '#EEF2FF', label: 'Student Portal' },
  FACULTY: { color: '#059669', bg: '#ECFDF5', label: 'Faculty Portal' },
  ADMIN:   { color: '#7C3AED', bg: '#F5F3FF', label: 'Admin Console' },
};

export default function Sidebar({ links, role }) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const config = ROLE_CONFIG[role] || ROLE_CONFIG.STUDENT;
  const profile = user?.student || user?.faculty;
  const displayName = profile ? `${profile.firstName} ${profile.lastName}` : (user?.email?.split('@')[0] || 'User');
  const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleLogout = () => {
    logout();
    toast.success('Signed out');
    navigate('/auth');
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 232 }}
      transition={{ duration: 0.22, ease: 'easeInOut' }}
      className="h-screen sticky top-0 flex flex-col shrink-0 z-20 overflow-hidden"
      style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}>

      {/* Logo + collapse */}
      <div className="flex items-center gap-3 px-4 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm text-white"
          style={{ background: config.color }}>U</div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-hidden">
              <div className="font-semibold text-sm truncate" style={{ color: 'var(--ink)', fontFamily: 'Lexend, sans-serif' }}>UniPortal</div>
              <div className="text-xs truncate" style={{ color: 'var(--ink-faint)' }}>{config.label}</div>
            </motion.div>
          )}
        </AnimatePresence>
        <button onClick={() => setCollapsed(c => !c)}
          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors"
          style={{ color: 'var(--ink-faint)', background: 'transparent' }}
          onMouseOver={e => e.currentTarget.style.background = 'var(--surface-muted)'}
          onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
          {collapsed ? '→' : '←'}
        </button>
      </div>

      {/* User pill */}
      <div className="p-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className={`flex items-center gap-3 p-2.5 rounded-xl ${collapsed ? 'justify-center' : ''}`}
          style={{ background: 'var(--surface-soft)' }}>
          <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-sm font-bold text-white"
            style={{ background: config.color }}>
            {initials}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="overflow-hidden min-w-0">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink)' }}>{displayName}</div>
                <div className="text-xs truncate" style={{ color: 'var(--ink-faint)' }}>{user?.email}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {links.map(({ path, label, icon }) => (
          <NavLink key={path} to={path}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}>
            <span className="text-base shrink-0">{icon}</span>
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="truncate">{label}</motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Sign out */}
      <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
        <button onClick={handleLogout}
          className={`sidebar-link w-full ${collapsed ? 'justify-center px-0' : ''}`}
          style={{ color: '#DC2626' }}
          onMouseOver={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.color = '#991B1B'; }}
          onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#DC2626'; }}>
          <span className="text-base shrink-0">🚪</span>
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Sign Out</motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
