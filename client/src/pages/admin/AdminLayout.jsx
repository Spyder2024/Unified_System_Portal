import React, { useEffect, useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Sidebar from '../../components/common/Sidebar';
import { adminSisAPI, adminFimsAPI, nfsAdminAPI } from '../../api';
import { StatCard, SectionHeader, Badge } from '../../components/common/PageLoader';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';

const ADMIN_LINKS = [
  { path: '/admin/dashboard', label: 'Dashboard',  icon: '🏠' },
  { path: '/admin/students',  label: 'Students',   icon: '🎓' },
  { path: '/admin/faculty',   label: 'Faculty',    icon: '🏛️' },
  { path: '/admin/reports',   label: 'Reports',    icon: '📊' },
];

const COLORS = ['#3361ff', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

// ─── Layout ───────────────────────────────────────────────────────────────────
export function AdminLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={ADMIN_LINKS} role="ADMIN" />
      <main className="flex-1 overflow-auto"><Outlet /></main>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export function AdminDashboard() {
  const [sisStats, setSisStats]   = useState(null);
  const [fimsStats, setFimsStats] = useState(null);
  const [nfsStats, setNfsStats]   = useState(null);
  const [loading, setLoading]     = useState(true);
  const [statsError, setStatsError] = useState(null);

  const loadStats = () => {
    setLoading(true);
    setStatsError(null);
    // Single call to FastAPI which aggregates all three DBs in parallel
    adminSisAPI.getStats()
      .then(res => {
        const { sis, fims, nfs } = res.data;
        if (sis  && !sis.error)  setSisStats(sis);
        if (fims && !fims.error) setFimsStats(fims);
        if (nfs  && !nfs.error)  setNfsStats(nfs);
        const errors = [
          sis?.error  && 'SIS unavailable',
          fims?.error && 'FIMS unavailable',
          nfs?.error  && 'NFS unavailable',
        ].filter(Boolean);
        if (errors.length) setStatsError(errors.join(' | '));
      })
      .catch(err => {
        console.error('[Admin] Stats error:', err.response?.data?.detail || err.message);
        setStatsError('Could not load stats — check server-admin (FastAPI) is running on port 4004');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadStats(); }, []);

  const programData = sisStats
    ? Object.entries(sisStats.byProgram || {}).map(([name, value]) => ({ name, value }))
    : [];
  const deptData = fimsStats
    ? Object.entries(fimsStats.byDepartment || {}).map(([name, value]) => ({ name: name.substring(0, 14), value }))
    : [];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display font-bold text-3xl text-ink">Admin Dashboard ⚙️</h1>
        <p className="text-ink-muted mt-1">Unified overview of SIS & FIMS</p>
      </motion.div>

      {/* Partial error banner — non-blocking */}
      {statsError && (
        <div className="alert-warning mb-6 flex items-center justify-between gap-3">
          <span>⚠️ {statsError} — stats shown may be incomplete.</span>
          <button onClick={loadStats} className="text-xs font-semibold underline hover:no-underline shrink-0">
            Retry
          </button>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Students"   value={sisStats?.totalStudents}       icon="🎓" color="blue"   loading={loading} />
        <StatCard label="Total Faculty"    value={fimsStats?.totalFaculty}       icon="🏛️" color="green"  loading={loading} />
        <StatCard label="NFS Staff"        value={nfsStats?.totalStaff}          icon="🏢" color="purple" loading={loading} />
        <StatCard label="Publications"     value={fimsStats?.publications}       icon="📖" color="amber"  loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Program Breakdown */}
        <div className="card p-5">
          <SectionHeader title="Students by Program" />
          {programData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={programData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {programData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="h-[200px] skeleton rounded-xl" />}
          <div className="flex flex-wrap gap-2 mt-3">
            {programData.map((p, i) => (
              <div key={p.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="text-ink-soft">{p.name} ({p.value})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dept Breakdown */}
        <div className="card p-5 lg:col-span-2">
          <SectionHeader title="Faculty by Department" />
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={deptData} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                <XAxis dataKey="name" stroke="#E2E8F0" tick={{ fill: '#94A3B8', fontSize: 10 }} angle={-30} textAnchor="end" />
                <YAxis stroke="#E2E8F0" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" fill="#3361ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[200px] skeleton rounded-xl" />}
        </div>

        {/* Recent Students */}
        <div className="card p-5">
          <SectionHeader title="Recent Students" action={<Link to="/admin/students" className="text-brand-600 text-sm hover:underline">View all →</Link>} />
          <div className="space-y-2">
            {(sisStats?.recentJoins || []).map(u => (
              <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-muted transition-all">
                <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-sm">
                  {u.student?.firstName?.[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink truncate">{u.student?.firstName} {u.student?.lastName}</div>
                  <div className="text-xs text-ink-muted/70 truncate">{u.student?.department} · {u.student?.rollNo}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Faculty */}
        <div className="card p-5 lg:col-span-2">
          <SectionHeader title="Recent Faculty" action={<Link to="/admin/faculty" className="text-brand-600 text-sm hover:underline">View all →</Link>} />
          <div className="grid grid-cols-2 gap-2">
            {(fimsStats?.recentJoins || []).map(u => (
              <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-muted transition-all">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold text-sm">
                  {u.faculty?.firstName?.[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink truncate">{u.faculty?.firstName} {u.faculty?.lastName}</div>
                  <div className="text-xs text-ink-muted/70 truncate">{u.faculty?.designation}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Admin: Students ──────────────────────────────────────────────────────────
export function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ search: '', department: '', program: '', status: '' });
  const [debounce, setDebounce] = useState(null);

  const load = async (p = 1, f = filters) => {
    setLoading(true);
    try {
      const res = await adminSisAPI.listStudents({ page: p, limit: 15, ...f });
      setStudents(res.data.students);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to fetch students'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleFilter = (k, v) => {
    const f = { ...filters, [k]: v };
    setFilters(f);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => load(1, f), 400));
  };

  const updateStatus = async (id, status) => {
    try {
      await adminSisAPI.updateStatus(id, status);
      toast.success('Status updated');
      load(page);
    } catch { toast.error('Failed'); }
  };

  const STATUS_COLORS = { ACTIVE: 'green', GRADUATED: 'blue', DROPPED: 'red', SUSPENDED: 'red' };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <SectionHeader title="Student Management" subtitle={`${pagination.total || 0} total students`} />

      {/* Filters */}
      <div className="card p-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <input className="field-input text-sm" placeholder="Search name, roll, email..." value={filters.search} onChange={e => handleFilter('search', e.target.value)} />
        <select className="field-input text-sm bg-surface-muted" value={filters.department} onChange={e => handleFilter('department', e.target.value)}>
          <option value="">All Departments</option>
          {['Computer Engineering','Information Technology','Electronics & TC','Mechanical Engineering','Civil Engineering'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="field-input text-sm bg-surface-muted" value={filters.program} onChange={e => handleFilter('program', e.target.value)}>
          <option value="">All Programs</option>
          {['BTECH','MTECH','PHD'].map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="field-input text-sm bg-surface-muted" value={filters.status} onChange={e => handleFilter('status', e.target.value)}>
          <option value="">All Status</option>
          {['ACTIVE','GRADUATED','DROPPED','SUSPENDED'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead><tr>
              <th>Student</th><th>Roll No</th><th>Department</th>
              <th>Program</th><th>CGPA</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {loading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i}>{Array(7).fill(0).map((_, j) => <td key={j}><div className="skeleton h-4 rounded" /></td>)}</tr>
                ))
              ) : students.map(u => {
                const s = u.student;
                const latestSem = s?.semesters?.[0];
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 text-xs font-bold">
                          {s?.firstName?.[0] || '?'}
                        </div>
                        <div>
                          <div className="font-medium text-ink text-sm">{s?.firstName} {s?.lastName}</div>
                          <div className="text-ink-muted/70 text-xs">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="font-mono text-xs">{s?.rollNo}</span></td>
                    <td><span className="text-xs">{s?.department}</span></td>
                    <td><Badge variant="blue">{s?.program}</Badge></td>
                    <td><span className="font-mono text-brand-600">{latestSem?.cgpa?.toFixed(2) || '—'}</span></td>
                    <td><Badge variant={STATUS_COLORS[s?.status] || 'blue'}>{s?.status}</Badge></td>
                    <td>
                      <select className="text-xs bg-surface-muted border border-surface-border text-ink-soft rounded-lg px-2 py-1"
                        value={s?.status} onChange={e => updateStatus(u.id, e.target.value)}>
                        {['ACTIVE','GRADUATED','DROPPED','SUSPENDED'].map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-surface-border">
            <span className="text-xs text-ink-muted">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button disabled={pagination.page <= 1} onClick={() => { const p = page - 1; setPage(p); load(p); }}
                className="btn-ghost text-sm py-1.5 disabled:opacity-30">← Prev</button>
              <button disabled={pagination.page >= pagination.totalPages} onClick={() => { const p = page + 1; setPage(p); load(p); }}
                className="btn-ghost text-sm py-1.5 disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Admin: Faculty ───────────────────────────────────────────────────────────
export function AdminFaculty() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', department: '', status: '' });
  const [debounce, setDebounce] = useState(null);

  const load = async (p = 1, f = filters) => {
    setLoading(true);
    try {
      const res = await adminFimsAPI.listFaculty({ page: p, limit: 15, ...f });
      setFaculty(res.data.faculty);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleFilter = (k, v) => {
    const f = { ...filters, [k]: v };
    setFilters(f);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => load(1, f), 400));
  };

  const STATUS_COLORS = { ACTIVE: 'green', RETIRED: 'blue', RESIGNED: 'red', ON_LEAVE: 'amber' };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <SectionHeader title="Faculty Management" subtitle={`${pagination.total || 0} total faculty`} />
      <div className="card p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input className="field-input text-sm" placeholder="Search name, employee ID..." value={filters.search} onChange={e => handleFilter('search', e.target.value)} />
        <select className="field-input text-sm bg-surface-muted" value={filters.department} onChange={e => handleFilter('department', e.target.value)}>
          <option value="">All Departments</option>
          {['Computer Engineering','Information Technology','Electronics & TC','Mechanical Engineering','Mathematics'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="field-input text-sm bg-surface-muted" value={filters.status} onChange={e => handleFilter('status', e.target.value)}>
          <option value="">All Status</option>
          {['ACTIVE','RETIRED','RESIGNED','ON_LEAVE'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead><tr>
              <th>Faculty</th><th>Emp. ID</th><th>Department</th>
              <th>Designation</th><th>Publications</th><th>Status</th>
            </tr></thead>
            <tbody>
              {loading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i}>{Array(6).fill(0).map((_, j) => <td key={j}><div className="skeleton h-4 rounded" /></td>)}</tr>
                ))
              ) : faculty.map(u => {
                const f = u.faculty;
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 text-xs font-bold">
                          {f?.firstName?.[0] || '?'}
                        </div>
                        <div>
                          <div className="font-medium text-ink text-sm">{f?.firstName} {f?.lastName}</div>
                          <div className="text-ink-muted/70 text-xs">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="font-mono text-xs">{f?.employeeId}</span></td>
                    <td><span className="text-xs">{f?.department}</span></td>
                    <td><span className="text-xs text-ink-soft">{f?.designation}</span></td>
                    <td><span className="font-mono text-brand-600">{f?.publications?.length || 0}</span></td>
                    <td><Badge variant={STATUS_COLORS[f?.status] || 'blue'}>{f?.status}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-surface-border">
            <span className="text-xs text-ink-muted">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button disabled={pagination.page <= 1} onClick={() => { const p = page - 1; setPage(p); load(p); }} className="btn-ghost text-sm py-1.5 disabled:opacity-30">← Prev</button>
              <button disabled={pagination.page >= pagination.totalPages} onClick={() => { const p = page + 1; setPage(p); load(p); }} className="btn-ghost text-sm py-1.5 disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Admin: Reports ───────────────────────────────────────────────────────────
// ─── Admin: Reports ───────────────────────────────────────────────────────────
export function AdminReports() {
  const [reportTab, setReportTab]   = useState('nba3');   // nba3 | nba4 | general
  const [department, setDepartment] = useState('');
  const [program, setProgram]       = useState('');
  const [nba3Data, setNba3Data]     = useState(null);
  const [nba4Data, setNba4Data]     = useState(null);
  const [loading, setLoading]       = useState(false);

  // General report state
  const [studentFilters, setStudentFilters] = useState({ type:'active', department:'', program:'', admissionYear:'' });
  const [facultyFilters, setFacultyFilters] = useState({ type:'active', department:'', designation:'' });
  const [studentData, setStudentData]       = useState([]);
  const [facultyData, setFacultyData]       = useState([]);

  const DEPTS = ['Computer Engineering','Information Technology','Electronics & TC',
                 'Mechanical Engineering','Civil Engineering','Electrical Engineering'];
  const CY = new Date().getFullYear();
  const YEARS = Array.from({ length: 10 }, (_, i) => CY - i);

  // ── NBA Criterion 3 ─────────────────────────────────────────────────────────
  const fetchNBA3 = async () => {
    setLoading(true);
    try {
      const res = await adminSisAPI.getNBAStudentReport({ department, program });
      setNba3Data(res.data);
      toast.success('NBA Criterion 3 report generated');
    } catch { toast.error('Failed to generate report — check SIS server'); }
    finally { setLoading(false); }
  };

  const downloadNBA3CSV = () => {
    const url = adminSisAPI.getNBAStudentCSVUrl({ department, program });
    window.open(url, '_blank');
  };

  // ── NBA Criterion 4 ─────────────────────────────────────────────────────────
  const fetchNBA4 = async () => {
    setLoading(true);
    try {
      const res = await adminFimsAPI.getNBAFacultyReport({ department });
      setNba4Data(res.data);
      toast.success('NBA Criterion 4 report generated');
    } catch { toast.error('Failed to generate report — check FIMS server'); }
    finally { setLoading(false); }
  };

  const downloadNBA4CSV = () => {
    const url = adminFimsAPI.getNBAFacultyCSVUrl({ department });
    window.open(url, '_blank');
  };

  // ── General student/faculty reports ─────────────────────────────────────────
  const fetchStudentReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 500 });
      if (studentFilters.department)   params.set('department', studentFilters.department);
      if (studentFilters.program)      params.set('program', studentFilters.program);
      if (studentFilters.admissionYear) params.set('admissionYear', studentFilters.admissionYear);
      if (studentFilters.type === 'active') params.set('status', 'ACTIVE');
      if (studentFilters.type === 'alumni') params.set('status', 'GRADUATED');
      const res = await adminSisAPI.listStudents(Object.fromEntries(params));
      setStudentData(res.data.students || []);
      toast.success(`Loaded ${res.data.students?.length || 0} students`);
    } catch { toast.error('Failed to fetch students'); }
    finally { setLoading(false); }
  };

  const fetchFacultyReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 500 });
      if (facultyFilters.department)  params.set('department', facultyFilters.department);
      if (facultyFilters.designation) params.set('designation', facultyFilters.designation);
      if (facultyFilters.type === 'active') params.set('status', 'ACTIVE');
      if (facultyFilters.type === 'past')   params.set('status', 'RESIGNED');
      const res = await adminFimsAPI.listFaculty(Object.fromEntries(params));
      setFacultyData(res.data.faculty || []);
      toast.success(`Loaded ${res.data.faculty?.length || 0} faculty`);
    } catch { toast.error('Failed to fetch faculty'); }
    finally { setLoading(false); }
  };

  // ── CSV download helper ──────────────────────────────────────────────────────
  const downloadCSV = (rows, filename) => {
    if (!rows.length) return toast.error('No data to export');
    const csv = rows.map(r => r.map(v => {
      const s = String(v ?? '');
      return /[,"\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s;
    }).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = filename; a.click();
  };

  // ── Table renderer helper ────────────────────────────────────────────────────
  const NBATable = ({ label, headers, rows, marks }) => (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-display font-semibold text-sm text-ink">{label}</h4>
        {marks !== undefined && (
          <span className="badge badge-blue">Marks: {marks}</span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full data-table text-xs">
          <thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>{row.map((cell, j) => <td key={j}>{cell ?? '—'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="section-title">Reports & Exports</h2>
        <p className="section-subtitle">Generate NBA-format and general reports with CSV/PDF download</p>
      </div>

      {/* Report type tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={() => setReportTab('nba3')}
          className={`tab-btn ${reportTab === 'nba3' ? 'active' : ''}`}>🎓 NBA Criterion 3 (Students)</button>
        <button onClick={() => setReportTab('nba4')}
          className={`tab-btn ${reportTab === 'nba4' ? 'active' : ''}`}>🏛️ NBA Criterion 4 (Faculty)</button>
        <button onClick={() => setReportTab('general')}
          className={`tab-btn ${reportTab === 'general' ? 'active' : ''}`}>📊 General Reports</button>
      </div>

      {/* ── NBA Criterion 3 ─────────────────────────────────────────────────── */}
      {reportTab === 'nba3' && (
        <div className="space-y-5">
          <div className="card p-5">
            <h3 className="font-display font-semibold text-ink mb-1">NBA Criterion 3 — Students' Performance</h3>
            <p className="text-xs text-ink-muted mb-4">Tables B.3a/b/c, B.3.1, B.3.2.1, B.3.2.2, B.3.3, B.3.4, B.3.5 per SAR Tier-I format</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="field-label">Department</label>
                <select className="field-input" value={department} onChange={e => setDepartment(e.target.value)}>
                  <option value="">All Departments</option>
                  {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Program</label>
                <select className="field-input" value={program} onChange={e => setProgram(e.target.value)}>
                  <option value="">All Programs</option>
                  {['BTECH','MTECH','PHD','DIPLOMA','MBA'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={fetchNBA3} disabled={loading} className="btn-primary">
                {loading ? <><span className="animate-spin mr-1">⟳</span>Generating…</> : '📊 Generate Report'}
              </button>
              {nba3Data && (
                <button onClick={downloadNBA3CSV} className="btn-ghost">⬇ Download CSV</button>
              )}
              {nba3Data && (
                <button onClick={() => window.print()} className="btn-ghost">🖨️ Print / Save PDF</button>
              )}
            </div>
          </div>

          {nba3Data && (() => {
            const { tables: t, CAY, totalCriterion3Marks } = nba3Data;
            return (
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                className="card p-6 space-y-1 print:shadow-none" id="nba3-print">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-display font-bold text-lg">NBA SAR — Criterion 3: Students' Performance</h3>
                  <span className="badge badge-green text-base px-3 py-1">Total Marks: {totalCriterion3Marks} / 75</span>
                </div>
                <p className="text-xs text-ink-muted mb-4">CAY: {CAY} · Dept: {nba3Data.department} · Program: {nba3Data.program}</p>

                <NBATable label={t.B3a.label}
                  headers={['Year','N1 (Direct)','N2 (Lateral)','N3 (Sep. Div)','Total']}
                  rows={t.B3a.data.map(r => [r.year, r.N1, r.N2, r.N3, r.total])} />

                <NBATable label={t.B3b.label}
                  headers={['Year of Entry','Batch','Total Admitted','Graduated (No Backlog)']}
                  rows={t.B3b.data.map(r => [r.yearOfEntry, r.label, r.total, r.graduatedNoBL])} />

                <NBATable label={t.B3c.label}
                  headers={['Year of Entry','Batch','Total Admitted','Graduated in Stipulated Period']}
                  rows={t.B3c.data.map(r => [r.yearOfEntry, r.label, r.total, r.graduated])} />

                <NBATable label={`${t.B3_1.label} — Avg: ${t.B3_1.averageEnrollmentRatio}`}
                  headers={['Year','N1','N (Sanctioned)','Enrolment Ratio']}
                  rows={t.B3_1.data.map(r => [r.year, r.N1, r.N, r.ratio])}
                  marks={t.B3_1.marks} />

                <NBATable label={t.B3_2_1.label}
                  headers={['Year','Batch','Admitted (N)','No-Backlog Grad','SI']}
                  rows={t.B3_2_1.data.map(r => [r.year, r.label, r.total, r.gradNoBL, r.SI])}
                  marks={t.B3_2_1.marks} />

                <NBATable label={t.B3_2_2.label}
                  headers={['Year','Batch','Admitted (N)','Graduated','SI']}
                  rows={t.B3_2_2.data.map(r => [r.year, r.label, r.total, r.graduated, r.SI])}
                  marks={t.B3_2_2.marks} />

                <NBATable label={`${t.B3_3.label} — Avg API: ${t.B3_3.averageAPI}`}
                  headers={['Year','Mean CGPA (X)','Successful (Y)','Appeared (Z)','API']}
                  rows={t.B3_3.data.map(r => [r.year, r.X, r.Y, r.Z, r.API])}
                  marks={t.B3_3.marks} />

                <NBATable label={`${t.B3_4.label} — Avg API: ${t.B3_4.averageAPI}`}
                  headers={['Year','Mean CGPA (X)','Successful (Y)','Appeared (Z)','API']}
                  rows={t.B3_4.data.map(r => [r.year, r.X, r.Y, r.Z, r.API])}
                  marks={t.B3_4.marks} />

                <NBATable label={`${t.B3_5.label} — Avg PI: ${t.B3_5.averagePI}`}
                  headers={['Year','Final Year (N)','Placed (X)','Higher Studies (Y)','Entrepreneur (Z)','Total','PI']}
                  rows={t.B3_5.data.map(r => [r.year, r.N, r.placed, r.higherStudies, r.entrepreneur, r.total, r.PI])}
                  marks={t.B3_5.marks} />
              </motion.div>
            );
          })()}
        </div>
      )}

      {/* ── NBA Criterion 4 ─────────────────────────────────────────────────── */}
      {reportTab === 'nba4' && (
        <div className="space-y-5">
          <div className="card p-5">
            <h3 className="font-display font-semibold text-ink mb-1">NBA Criterion 4 — Faculty Information & Contributions</h3>
            <p className="text-xs text-ink-muted mb-4">Tables B.4, B.4.1.1, B.4.2, B.4.3, B.4.4, B.4.7 per SAR Tier-I format</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="field-label">Department</label>
                <select className="field-input" value={department} onChange={e => setDepartment(e.target.value)}>
                  <option value="">All Departments</option>
                  {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={fetchNBA4} disabled={loading} className="btn-primary">
                {loading ? <><span className="animate-spin mr-1">⟳</span>Generating…</> : '📊 Generate Report'}
              </button>
              {nba4Data && <button onClick={downloadNBA4CSV} className="btn-ghost">⬇ Download CSV</button>}
              {nba4Data && <button onClick={() => window.print()} className="btn-ghost">🖨️ Print / Save PDF</button>}
            </div>
          </div>

          {nba4Data && (() => {
            const { tables: t } = nba4Data;
            return (
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                className="card p-6 space-y-1 print:shadow-none">
                <h3 className="font-display font-bold text-lg mb-2">NBA SAR — Criterion 4: Faculty Information</h3>
                <p className="text-xs text-ink-muted mb-4">CAY: {nba4Data.CAY} · Dept: {nba4Data.department}</p>

                <div className="mb-6">
                  <h4 className="font-display font-semibold text-sm text-ink mb-2">{t.B4.label}</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full data-table text-xs">
                      <thead><tr>
                        {['Name','Qualification','Designation','Dept','Specialization',
                          'Date Joining','Currently Assoc.','Nature','Publications','PhD Guided'].map(h =>
                          <th key={h}>{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {t.B4.data.map((f, i) => (
                          <tr key={i}>
                            <td className="font-medium">{f.name}</td>
                            <td>{f.qualification}</td>
                            <td>{f.designation}</td>
                            <td>{f.department}</td>
                            <td>{f.specialization}</td>
                            <td>{f.dateJoining}</td>
                            <td><span className={`badge ${f.currentlyAssociated === 'Y' ? 'badge-green' : 'badge-red'}`}>{f.currentlyAssociated}</span></td>
                            <td>{f.natureAssociation}</td>
                            <td className="font-mono">{f.publications}</td>
                            <td className="font-mono">{f.phdGuided}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <NBATable label={t.B4_1_1.label}
                  headers={['Year','Regular Faculty','Contractual Faculty','Total']}
                  rows={t.B4_1_1.data.map(r => [r.year, r.regular, r.contract, r.total])} />

                <NBATable label={`${t.B4_2.label}`}
                  headers={['Year','RF1 (Req. Prof)','AF1 (Avail.)','RF2 (Req. Assoc)','AF2','RF3 (Req. Asst)','AF3']}
                  rows={[...t.B4_2.data.map(r => [r.year, r.RF1, r.AF1, r.RF2, r.AF2, r.RF3, r.AF3]),
                         ['Average', t.B4_2.avgRF1.toFixed(1), t.B4_2.avgAF1.toFixed(1),
                          t.B4_2.avgRF2.toFixed(1), t.B4_2.avgAF2.toFixed(1),
                          t.B4_2.avgRF3.toFixed(1), t.B4_2.avgAF3.toFixed(1)]]}
                  marks={t.B4_2.marks} />

                <NBATable label={`${t.B4_3.label} — Avg FQ: ${t.B4_3.averageFQ}`}
                  headers={['Year','Ph.D (X)','M.Tech/ME (Y)','Total Faculty (F)','FQ = (10X+4Y)/F']}
                  rows={t.B4_3.data.map(r => [r.year, r.X, r.Y, r.F, r.FQ])}
                  marks={t.B4_3.marks} />

                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-display font-semibold text-sm text-ink">{t.B4_4.label}</h4>
                    <span className="badge badge-blue">Marks: {t.B4_4.marks}</span>
                  </div>
                  <div className="p-4 bg-surface-muted rounded-xl text-sm grid grid-cols-3 gap-4">
                    <div><span className="text-ink-muted">Base Year (CAYm2):</span><div className="font-semibold">{t.B4_4.baseYear}</div></div>
                    <div><span className="text-ink-muted">Base Count:</span><div className="font-semibold">{t.B4_4.baseCount}</div></div>
                    <div><span className="text-ink-muted">Retained in CAY:</span><div className="font-semibold">{t.B4_4.retained} ({t.B4_4.retentionPct}%)</div></div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-display font-semibold text-sm text-ink">{t.B4_7.label}</h4>
                    <span className="badge badge-blue">Marks: {t.B4_7.marks}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full data-table text-xs">
                      <thead><tr><th>Faculty Name</th><th>CAYm1</th><th>CAYm2</th><th>CAYm3</th><th>Sum</th></tr></thead>
                      <tbody>
                        {t.B4_7.data.map((f, i) => (
                          <tr key={i}><td>{f.name}</td><td>{f.CAYm1||0}</td><td>{f.CAYm2||0}</td><td>{f.CAYm3||0}</td><td className="font-semibold">{f.sum}</td></tr>
                        ))}
                        <tr className="font-bold bg-brand-50"><td>Total</td><td colSpan={3}/><td>{t.B4_7.totalSum}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </div>
      )}

      {/* ── General Reports ──────────────────────────────────────────────────── */}
      {reportTab === 'general' && (
        <div className="space-y-5">
          {/* Student report */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-ink mb-4">Student Reports</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div><label className="field-label">Report Type</label>
                <select className="field-input" value={studentFilters.type} onChange={e => setStudentFilters(p => ({...p, type:e.target.value}))}>
                  <option value="all">All Students</option>
                  <option value="active">Currently Studying</option>
                  <option value="alumni">Passed-Out (Alumni)</option>
                </select>
              </div>
              <div><label className="field-label">Department</label>
                <select className="field-input" value={studentFilters.department} onChange={e => setStudentFilters(p => ({...p, department:e.target.value}))}>
                  <option value="">All</option>{DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div><label className="field-label">Program</label>
                <select className="field-input" value={studentFilters.program} onChange={e => setStudentFilters(p => ({...p, program:e.target.value}))}>
                  <option value="">All</option>{['BTECH','MTECH','PHD'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div><label className="field-label">Admission Year</label>
                <select className="field-input" value={studentFilters.admissionYear} onChange={e => setStudentFilters(p => ({...p, admissionYear:e.target.value}))}>
                  <option value="">All Years</option>{YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={fetchStudentReport} disabled={loading} className="btn-primary">
                {loading ? '⟳ Loading…' : '🔍 Generate'}
              </button>
              {studentData.length > 0 && (
                <button className="btn-ghost" onClick={() => downloadCSV(
                  [['Roll No','First Name','Last Name','Dept','Program','Admission Yr','Grad Yr','Status','Contact'],
                   ...studentData.map(u => [u.student?.rollNo, u.student?.firstName, u.student?.lastName,
                     u.student?.department, u.student?.program, u.student?.admissionYear,
                     u.student?.expectedGraduationYear, u.student?.status, u.student?.contactNo])],
                  `students_${studentFilters.type}_${Date.now()}.csv`
                )}>⬇ CSV ({studentData.length})</button>
              )}
            </div>
          </div>

          {studentData.length > 0 && (
            <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-surface-border bg-surface-muted">
                <span className="text-sm font-semibold">{studentData.length} students found</span>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table w-full">
                  <thead><tr><th>Roll No</th><th>Name</th><th>Dept</th><th>Program</th><th>Year</th><th>Status</th></tr></thead>
                  <tbody>
                    {studentData.slice(0,50).map(u => (
                      <tr key={u.id}><td className="font-mono text-xs">{u.student?.rollNo}</td>
                        <td>{u.student?.firstName} {u.student?.lastName}</td>
                        <td className="text-xs">{u.student?.department}</td>
                        <td><span className="badge badge-blue">{u.student?.program}</span></td>
                        <td>{u.student?.admissionYear}</td>
                        <td><span className={`badge ${u.student?.status==='ACTIVE'?'badge-green':u.student?.status==='GRADUATED'?'badge-blue':'badge-red'}`}>{u.student?.status}</span></td>
                      </tr>
                    ))}
                    {studentData.length>50 && <tr><td colSpan={6} className="text-center text-xs text-ink-muted py-2">…and {studentData.length-50} more. Download CSV for full list.</td></tr>}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* Faculty report */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-ink mb-4">Faculty Reports</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div><label className="field-label">Report Type</label>
                <select className="field-input" value={facultyFilters.type} onChange={e => setFacultyFilters(p=>({...p,type:e.target.value}))}>
                  <option value="all">All Faculty</option>
                  <option value="active">Currently Active</option>
                  <option value="past">Past / Resigned</option>
                </select>
              </div>
              <div><label className="field-label">Department</label>
                <select className="field-input" value={facultyFilters.department} onChange={e => setFacultyFilters(p=>({...p,department:e.target.value}))}>
                  <option value="">All</option>{DEPTS.map(d=><option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div><label className="field-label">Designation</label>
                <select className="field-input" value={facultyFilters.designation} onChange={e => setFacultyFilters(p=>({...p,designation:e.target.value}))}>
                  <option value="">All</option>
                  {['Assistant Professor','Associate Professor','Professor','HOD'].map(d=><option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={fetchFacultyReport} disabled={loading} className="btn-primary">
                {loading ? '⟳ Loading…' : '🔍 Generate'}
              </button>
              {facultyData.length > 0 && (
                <button className="btn-ghost" onClick={() => downloadCSV(
                  [['Emp ID','Name','Dept','Designation','Joining Date','Status','Email'],
                   ...facultyData.map(u => [u.faculty?.employeeId,
                     `${u.faculty?.firstName} ${u.faculty?.lastName}`,
                     u.faculty?.department, u.faculty?.designation,
                     u.faculty?.dateOfJoiningCOEP ? new Date(u.faculty.dateOfJoiningCOEP).toLocaleDateString('en-IN') : '',
                     u.faculty?.status, u.email])],
                  `faculty_${facultyFilters.type}_${Date.now()}.csv`
                )}>⬇ CSV ({facultyData.length})</button>
              )}
            </div>
          </div>

          {facultyData.length > 0 && (
            <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-surface-border bg-surface-muted">
                <span className="text-sm font-semibold">{facultyData.length} faculty found</span>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table w-full">
                  <thead><tr><th>Emp ID</th><th>Name</th><th>Dept</th><th>Designation</th><th>Status</th></tr></thead>
                  <tbody>
                    {facultyData.slice(0,50).map(u => (
                      <tr key={u.id}>
                        <td className="font-mono text-xs">{u.faculty?.employeeId}</td>
                        <td>{u.faculty?.firstName} {u.faculty?.lastName}</td>
                        <td className="text-xs">{u.faculty?.department}</td>
                        <td className="text-xs">{u.faculty?.designation}</td>
                        <td><span className={`badge ${u.faculty?.status==='ACTIVE'?'badge-green':'badge-red'}`}>{u.faculty?.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

export { AdminLayout as default };
