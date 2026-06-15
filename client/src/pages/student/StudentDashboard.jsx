import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { studentAPI } from '../../api';
import { StatCard, SectionHeader, Badge, SkeletonCard } from '../../components/common/PageLoader';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

const GRADE_COLOR = (cgpa) => {
  if (!cgpa) return 'blue';
  const n = parseFloat(cgpa);
  if (n >= 8.5) return 'green'; if (n >= 7.0) return 'blue'; if (n >= 6.0) return 'amber'; return 'red';
};

export default function StudentDashboard() {
  const { user } = useAuthStore();
  // Always seed with store data for instant render, then fetch fresh from API
  const [profile, setProfile] = useState(user?.student || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Always fetch fresh — store data may be stale after profile edits
    studentAPI.getProfile()
      .then(r => setProfile(r.data.profile))
      .catch(() => {
        // Fallback to store data if API fails
        if (user?.student) setProfile(user.student);
      })
      .finally(() => setLoading(false));
  }, []);

  const student = profile;
  const semesters = profile?.semesters || [];
  const latestSem = semesters[semesters.length - 1];
  const cgpa = latestSem?.cgpa?.toFixed(2);
  const totalBacklogs = semesters.reduce((acc, s) => acc + (s.backlogs || 0), 0);
  const internCount = profile?.internships?.length || 0;
  const coursesCount = profile?.currentCourses?.length || 0;

  const chartData = semesters.map(s => ({ name: `Sem ${s.semesterNo}`, SGPA: s.sgpa, CGPA: s.cgpa }));

  const quickLinks = [
    { to: '/student/profile',     icon: '👤', label: 'Update Profile',    desc: 'Personal & contact info' },
    { to: '/student/grades',      icon: '📊', label: 'View Grades',       desc: `${semesters.length} semesters recorded` },
    { to: '/student/courses',     icon: '📚', label: 'Current Courses',   desc: `${coursesCount} enrolled` },
    { to: '/student/internships', icon: '💼', label: 'Internships',       desc: `${internCount} added` },
    { to: '/student/resume',      icon: '📄', label: 'Download Resume',   desc: 'PDF resume generator' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="page-title">Welcome back, {student?.firstName || 'Student'} 👋</h1>
        <p className="section-subtitle mt-1">{student?.department} · {student?.program} · {student?.rollNo}</p>
      </motion.div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <motion.div variants={item}><StatCard label="Current CGPA" value={cgpa || '—'} icon="🎓" color={GRADE_COLOR(cgpa)} loading={loading} /></motion.div>
        <motion.div variants={item}><StatCard label="Semesters Done" value={semesters.length} icon="📅" color="purple" loading={loading} /></motion.div>
        <motion.div variants={item}><StatCard label="Active Backlogs" value={totalBacklogs} icon="⚠️" color={totalBacklogs > 0 ? 'red' : 'green'} loading={loading} /></motion.div>
        <motion.div variants={item}><StatCard label="Internships" value={internCount} icon="💼" color="amber" loading={loading} /></motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-5 lg:col-span-2">
          <SectionHeader title="Academic Performance" subtitle="SGPA & CGPA trend across semesters" />
          {loading ? <SkeletonCard /> : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="cgpaG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="sgpaG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0,10]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12, color: '#0f172a' }} />
                <Area type="monotone" dataKey="CGPA" stroke="#4F46E5" fill="url(#cgpaG)" strokeWidth={2.5} dot={{ fill: '#4F46E5', r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="SGPA" stroke="#10b981" fill="url(#sgpaG)" strokeWidth={2} dot={{ fill: '#10b981', r: 3, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-ink-muted text-sm">
              No semester data yet. <Link to="/student/grades" className="text-brand-600 ml-1 hover:underline">Add grades →</Link>
            </div>
          )}
        </motion.div>

        {/* Quick links */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card p-5">
          <SectionHeader title="Quick Access" />
          <div className="space-y-1">
            {quickLinks.map(link => (
              <Link key={link.to} to={link.to}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-muted transition-all duration-150 group">
                <span className="text-xl">{link.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-ink group-hover:text-brand-600 transition-colors">{link.label}</div>
                  <div className="text-xs text-ink-muted truncate">{link.desc}</div>
                </div>
                <span className="text-ink-muted group-hover:text-brand-500 transition-colors text-sm">→</span>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Current courses */}
      {coursesCount > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card p-5 mt-6">
          <SectionHeader title="Current Semester Courses"
            action={<Link to="/student/courses" className="text-brand-600 text-sm hover:underline">View all →</Link>} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {profile.currentCourses.slice(0, 6).map(c => (
              <div key={c.id} className="p-3 bg-surface-muted rounded-xl border border-surface-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs text-ink-muted">{c.subjectCode}</span>
                  <span className={`badge badge-${c.type === 'LAB' ? 'green' : c.type === 'ELECTIVE' ? 'purple' : 'blue'}`}>{c.type}</span>
                </div>
                <div className="text-sm font-semibold text-ink truncate">{c.subjectName}</div>
                <div className="text-xs text-ink-muted mt-0.5">{c.instructor} · {c.credits} cr</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
