import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../../components/common/Sidebar';

const STUDENT_LINKS = [
  { path: '/student/dashboard',   label: 'Dashboard',   icon: '🏠' },
  { path: '/student/profile',     label: 'My Profile',  icon: '👤' },
  { path: '/student/grades',      label: 'Grades',      icon: '📊' },
  { path: '/student/courses',     label: 'Courses',     icon: '📚' },
  { path: '/student/internships', label: 'Internships', icon: '💼' },
  { path: '/student/resume',      label: 'Resume PDF',  icon: '📄' },
];

export default function StudentLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={STUDENT_LINKS} role="STUDENT" />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
