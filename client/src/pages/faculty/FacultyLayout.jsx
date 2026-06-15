import React, { useEffect, useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Sidebar from '../../components/common/Sidebar';
import { facultyAPI } from '../../api';
import { SectionHeader, Badge, StatCard, Modal, EmptyState } from '../../components/common/PageLoader';
import FileUploadField from '../../components/common/FileUploadField';
import { useAuthStore } from '../../store/authStore';

const FACULTY_LINKS = [
  { path: '/faculty/dashboard',    label: 'Dashboard',     icon: '🏠' },
  { path: '/faculty/profile',      label: 'My Profile',    icon: '👤' },
  { path: '/faculty/publications', label: 'Publications',  icon: '📖' },
  { path: '/faculty/research',     label: 'Research',      icon: '🔬' },
  { path: '/faculty/cv',           label: 'CV Builder',    icon: '📋' },
  { path: '/faculty/resume',       label: 'Download PDF',  icon: '📄' },
];

// ─── Layout ───────────────────────────────────────────────────────────────────
export function FacultyLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={FACULTY_LINKS} role="FACULTY" />
      <main className="flex-1 overflow-auto"><Outlet /></main>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export function FacultyDashboard() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    facultyAPI.getProfile()
      .then(r => setProfile(r.data.profile))
      .catch(err => {
        const msg = err.response?.data?.error || 'Could not load dashboard data.';
        setError(msg);
        // Use auth store data as fallback so at least the name/dept shows
      })
      .finally(() => setLoading(false));
  }, []);

  const faculty = user?.faculty || profile;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {error && (
        <div className="alert-warning mb-6 flex items-center gap-2 text-sm">
          ⚠️ {error}
          <button onClick={() => window.location.reload()} className="ml-auto underline text-xs font-medium">Reload</button>
        </div>
      )}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display font-bold text-3xl text-ink">
          Welcome, {faculty ? `${faculty.firstName} ${faculty.lastName}` : 'Faculty'} 🏛️
        </h1>
        <p className="text-ink-muted mt-1">{faculty?.designation} · {faculty?.department}</p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Publications" value={profile?.publications?.length ?? '—'} icon="📖" color="blue" loading={loading} />
        <StatCard label="Projects" value={profile?.projects?.length ?? '—'} icon="🔬" color="green" loading={loading} />
        <StatCard label="Patents" value={profile?.patents?.length ?? '—'} icon="🏆" color="amber" loading={loading} />
        <StatCard label="Awards" value={profile?.awards?.length ?? '—'} icon="🎖️" color="purple" loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <SectionHeader title="Quick Access" />
          <div className="space-y-2">
            {FACULTY_LINKS.slice(1).map(l => (
              <Link key={l.path} to={l.path} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-muted transition-all group">
                <span className="text-xl">{l.icon}</span>
                <span className="text-sm font-medium text-ink-soft group-hover:text-ink transition-colors">{l.label}</span>
                <span className="ml-auto text-ink-muted/50 group-hover:text-brand-600">→</span>
              </Link>
            ))}
          </div>
        </div>

        {profile?.publications?.length > 0 && (
          <div className="card p-5">
            <SectionHeader title="Recent Publications" action={<Link to="/faculty/publications" className="text-brand-600 text-sm hover:underline">View all →</Link>} />
            <div className="space-y-3">
              {profile.publications.slice(0, 3).map(p => (
                <div key={p.id} className="p-3 bg-surface-muted rounded-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-ink/90 line-clamp-2">{p.title}</div>
                    {p.indexing && <Badge variant="blue">{p.indexing}</Badge>}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">{p.publicationName} · {p.year}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Profile ──────────────────────────────────────────────────────────────────
// ─── Profile ──────────────────────────────────────────────────────────────────
export function FacultyProfile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [saving, setSaving]     = useState(false);
  const [tab, setTab]           = useState('identity');

  const loadProfile = () => {
    setLoading(true); setError(null);
    facultyAPI.getProfile()
      .then(r => { setForm(r.data.profile); setLoading(false); })
      .catch(err => {
        const msg = err.response?.data?.error || 'Failed to load profile';
        setError(msg); setLoading(false);
        if (user?.faculty) setForm(user.faculty);
        else toast.error(msg);
      });
  };

  useEffect(() => {
    if (user?.faculty) setForm(user.faculty);
    loadProfile();
  }, []);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await facultyAPI.updateProfile(form);
      setForm(res.data.profile);
      // ✅ Update Zustand store so Dashboard reads fresh data immediately
      updateUser({ faculty: res.data.profile });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  // ── Loading / Error ──────────────────────────────────────────────────────
  if (loading && !form) {
    return (
      <div className="p-6 md:p-8 max-w-5xl mx-auto">
        <div className="mb-6"><div className="skeleton h-8 w-48 rounded-xl mb-2" /><div className="skeleton h-4 w-72 rounded-lg" /></div>
        <div className="card p-6 space-y-4">{Array(8).fill(0).map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
      </div>
    );
  }
  if (error && !form) {
    return (
      <div className="p-6 md:p-8 max-w-5xl mx-auto">
        <div className="card p-8 text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <h3 className="font-display font-semibold text-ink text-lg mb-2">Could not load profile</h3>
          <p className="text-ink-muted text-sm mb-4">{error}</p>
          <button onClick={loadProfile} className="btn-primary mx-auto">Try Again</button>
        </div>
      </div>
    );
  }
  if (!form) return null;

  // ── Reusable helpers ────────────────────────────────────────────────────────
  const F   = ({ label, children, note }) => (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {note && <p className="text-xs text-ink-faint mt-1">{note}</p>}
    </div>
  );
  const Inp = ({ k, ...rest }) => (
    <input className="field-input" value={form[k] ?? ''} onChange={e => set(k, e.target.value)} {...rest} />
  );
  const Sel = ({ k, opts = [] }) => (
    <select className="field-input" value={form[k] ?? ''} onChange={e => set(k, e.target.value)}>
      <option value="">Select…</option>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const Date_ = ({ k }) => (
    <input className="field-input" type="date"
      value={form[k] ? form[k].split('T')[0] : ''}
      onChange={e => set(k, e.target.value)} />
  );
  const Divider = ({ title }) => (
    <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider pt-1 pb-2 border-b border-surface-border">
      {title}
    </h4>
  );

  const TABS = [
    { id: 'identity',    label: '👤 Identity' },
    { id: 'contact',     label: '📞 Contact' },
    { id: 'professional',label: '🏫 Professional' },
    { id: 'documents',   label: '🪪 Documents' },
    { id: 'association', label: '📋 Association' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="section-title">My Profile</h2>
          <p className="section-subtitle">{form.designation} · {form.department}</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? <><span className="animate-spin inline-block mr-1">⟳</span>Saving…</> : '💾 Save Changes'}
        </button>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap mb-5">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`tab-btn ${tab === t.id ? 'active' : ''}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="card p-6 space-y-6">

        {/* ════════════════════════════════════════════════════════════
            A. CORE IDENTITY
        ════════════════════════════════════════════════════════════ */}
        {tab === 'identity' && (
          <>
            <Divider title="A. Core Identity" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F label="First Name *"><Inp k="firstName" placeholder="First name" /></F>
              <F label="Middle Name"><Inp k="middleName" placeholder="Middle name" /></F>
              <F label="Last Name *"><Inp k="lastName" placeholder="Last name" /></F>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Spouse's / Partner's Name"><Inp k="spouseName" placeholder="Spouse name" /></F>
              <F label="Mother's Name"><Inp k="motherName" placeholder="Mother's name" /></F>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <F label="Gender *">
                <Sel k="gender" opts={[['MALE','Male'],['FEMALE','Female'],['OTHER','Other']]} />
              </F>
              <F label="Date of Birth (DOB)"><Date_ k="dob" /></F>
              <F label="Age (auto-calculated)" note="Read-only">
                <input className="field-input opacity-60 cursor-not-allowed" disabled
                  value={form.dob ? `${Math.floor((Date.now() - new Date(form.dob)) / 3.15576e10)} years` : '—'} />
              </F>
              <F label="Marital Status">
                <Sel k="maritalStatus" opts={[['SINGLE','Single'],['MARRIED','Married'],['DIVORCED','Divorced'],['WIDOWED','Widowed']]} />
              </F>
              <F label="Blood Group">
                <Sel k="bloodGroup" opts={[
                  ['A_POS','A+'],['A_NEG','A-'],['B_POS','B+'],['B_NEG','B-'],
                  ['AB_POS','AB+'],['AB_NEG','AB-'],['O_POS','O+'],['O_NEG','O-'],
                ]} />
              </F>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F label="Caste Category">
                <Sel k="caste" opts={[['GENERAL','General'],['OBC','OBC'],['SC','SC'],['ST','ST'],['NT','NT'],['EWS','EWS']]} />
              </F>
              <F label="Employee ID" note="Read-only · contact admin">
                <input className="field-input opacity-60 cursor-not-allowed" value={form.employeeId || ''} disabled />
              </F>
              <div className="col-span-1 sm:col-span-3">
                <FileUploadField
                  label="Profile Photo"
                  type="image"
                  server="fims"
                  value={form.photoUrl || ''}
                  onChange={url => set('photoUrl', url)}
                  note="JPG, PNG, WEBP — max 5 MB"
                />
              </div>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════
            B. CONTACT INFORMATION
        ════════════════════════════════════════════════════════════ */}
        {tab === 'contact' && (
          <>
            <Divider title="B. Contact Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Mobile Phone Number *"><Inp k="phoneNo" type="tel" placeholder="+91 98765 43210" /></F>
              <F label="Intercom Number"><Inp k="intercomNo" placeholder="e.g., 2042" /></F>
              <F label="University Email *"><Inp k="universityEmail" type="email" placeholder="name@university.edu" /></F>
              <F label="Personal Gmail / Email"><Inp k="gmail" type="email" placeholder="name@gmail.com" /></F>
            </div>
            <F label="General / Office Address">
              <textarea className="field-input resize-none" rows={2}
                value={form.generalAddress || ''} onChange={e => set('generalAddress', e.target.value)}
                placeholder="Department office / general address" />
            </F>
            <F label="Present Address">
              <textarea className="field-input resize-none" rows={2}
                value={form.presentAddress || ''} onChange={e => set('presentAddress', e.target.value)}
                placeholder="Current residential address" />
            </F>
            <F label="Permanent Address">
              <textarea className="field-input resize-none" rows={2}
                value={form.permanentAddress || ''} onChange={e => set('permanentAddress', e.target.value)}
                placeholder="Permanent home address" />
            </F>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════
            C + E. PROFESSIONAL / ACADEMIC & EMPLOYMENT DETAILS
        ════════════════════════════════════════════════════════════ */}
        {tab === 'professional' && (
          <>
            <Divider title="C. Professional Identifiers" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="MIS Number"><Inp k="misNo" placeholder="MIS No." /></F>
              <F label="AICTE Employee ID"><Inp k="aicteId" placeholder="AICTE ID" /></F>
              <F label="DTE Employee ID"><Inp k="dteId" placeholder="DTE ID" /></F>
              <F label="GPF / NPS Number"><Inp k="gpfNpsNo" placeholder="GPF/NPS No." /></F>
            </div>

            <Divider title="E. Academic & Employment Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Department *">
                <Sel k="department" opts={[
                  ['Computer Engineering','Computer Engineering'],
                  ['Information Technology','Information Technology'],
                  ['Electronics & TC','Electronics & TC'],
                  ['Mechanical Engineering','Mechanical Engineering'],
                  ['Civil Engineering','Civil Engineering'],
                  ['Electrical Engineering','Electrical Engineering'],
                  ['Mathematics','Mathematics'],
                  ['Physics','Physics'],
                  ['Chemistry','Chemistry'],
                  ['Humanities','Humanities'],
                ]} />
              </F>
              <F label="Designation *">
                <Sel k="designation" opts={[
                  ['Assistant Professor','Assistant Professor'],
                  ['Associate Professor','Associate Professor'],
                  ['Professor','Professor'],
                  ['HOD','Head of Department (HOD)'],
                  ['Dean','Dean'],
                  ['Director','Director'],
                  ['Lecturer','Lecturer'],
                  ['Visiting Faculty','Visiting Faculty'],
                ]} />
              </F>
              <F label="Area of Specialization"><Inp k="areaOfSpecialization" placeholder="e.g., Machine Learning, VLSI Design" /></F>
              <F label="Highest Qualification">
                <Sel k="highestQualification" opts={[
                  ['B.E./B.Tech','B.E. / B.Tech'],
                  ['M.E./M.Tech','M.E. / M.Tech'],
                  ['MBA','MBA'],['MCA','MCA'],['Ph.D','Ph.D'],['Post-Doctoral','Post-Doctoral'],
                ]} />
              </F>
              <F label="Year of Highest Qualification">
                <Inp k="highestQualYear" type="number" min="1970" max="2030" placeholder="e.g., 2015" />
              </F>
              <F label="Pay Scale"><Inp k="payScale" placeholder="e.g., 7th CPC Level 12" /></F>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Initial Date of Joining (Anywhere)"><Date_ k="dateOfJoiningInitial" /></F>
              <F label="Date of Joining (Current Institute)"><Date_ k="dateOfJoiningCOEP" /></F>
              <F label="Date of Retirement"><Date_ k="retirementDate" /></F>
              <F label="Date of Promotion"><Date_ k="promotionDate" /></F>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <F label="Current Status (Active / Resigned)">
                <Sel k="status" opts={[['ACTIVE','Active'],['RETIRED','Retired'],['RESIGNED','Resigned'],['ON_LEAVE','On Leave']]} />
              </F>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════
            D. OFFICIAL DOCUMENTS
        ════════════════════════════════════════════════════════════ */}
        {tab === 'documents' && (
          <>
            <Divider title="D. Official Documents" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <FileUploadField
                label="Aadhaar Card Number"
                type="document"
                server="fims"
                value={form.aadharUrl || ''}
                onChange={url => set('aadharUrl', url)}
                note="Upload scanned Aadhaar (PDF or image)"
              />
              <F label="Aadhaar Number" note="12-digit number">
                <Inp k="aadharNo" maxLength={12} placeholder="XXXX XXXX XXXX" />
              </F>
              <FileUploadField
                label="PAN Card Upload"
                type="document"
                server="fims"
                value={form.panUrl || ''}
                onChange={url => set('panUrl', url)}
                note="Upload scanned PAN card (PDF or image)"
              />
              <F label="PAN Number">
                <Inp k="panNo" placeholder="ABCDE1234F" />
              </F>
              <F label="EPIC (Voter ID) Number">
                <Inp k="epicNo" placeholder="Voter ID number" />
              </F>
              <F label="Passport Number">
                <Inp k="passportNo" placeholder="Passport number" />
              </F>
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-sm text-amber-700">
              🔒 Document numbers are stored securely and are never shared publicly.
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════
            F. ASSOCIATION & CERTIFICATIONS (NBA 6.1.1)
        ════════════════════════════════════════════════════════════ */}
        {tab === 'association' && (
          <>
            <Divider title="F. Association & Certifications (NBA 6.1.1)" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="APAAR ID (Academic Bank of Credits)">
                <Inp k="apaarId" placeholder="APAAR ID" />
              </F>
              <F label="Designation at Joining">
                <Inp k="designationAtJoining" placeholder="e.g., Assistant Professor" />
              </F>
              <F label="Date Designated as Professor"><Date_ k="professorDesignDate" /></F>
              <F label="Nature of Association (Regular / Contract / Ad-hoc)">
                <Sel k="natureOfAssociation" opts={[
                  ['REGULAR','Regular'],['CONTRACT','Contract'],['VISITING','Visiting / Ad-hoc'],['ADJUNCT','Adjunct'],
                ]} />
              </F>
              {/* Contract Type — conditionally shown when Association = Contract */}
              {form.natureOfAssociation === 'CONTRACT' && (
                <F label="Contract Type *" note="Required when Nature of Association is Contract">
                  <Sel k="contractType" opts={[
                    ['Full-time','Full-Time'],['Part-time','Part-Time'],['Temporary','Temporary'],['Permanent','Permanent'],
                  ]} />
                </F>
              )}
              <F label="Currently Associated">
                <select className="field-input"
                  value={form.currentlyAssociated === true ? 'true' : form.currentlyAssociated === false ? 'false' : ''}
                  onChange={e => set('currentlyAssociated', e.target.value === 'true')}>
                  <option value="">Select…</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </F>
              {/* Date of Leaving — conditionally required when Currently Associated = No */}
              {form.currentlyAssociated === false && (
                <F label="Date of Leaving *" note="Required when no longer associated">
                  <Date_ k="dateOfLeaving" />
                </F>
              )}
            </div>
          </>
        )}

        {/* ── Save footer ──────────────────────────────────────────── */}
        <div className="pt-4 border-t border-surface-border flex items-center justify-between">
          {error && <p className="text-sm text-red-600">⚠️ {error}</p>}
          <button onClick={save} disabled={saving} className="btn-primary ml-auto">
            {saving ? <><span className="animate-spin inline-block mr-1">⟳</span>Saving…</> : '💾 Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Publications ─────────────────────────────────────────────────────────────
export function FacultyPublications() {
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const THIS_YEAR = new Date().getFullYear();
  const ACA_YEARS = Array.from({ length: 10 }, (_, i) => {
    const y = THIS_YEAR - i; return `${y}-${String(y+1).slice(-2)}`;
  });

  const load = () => {
    facultyAPI.getPublications().then(r => setPublications(r.data.items)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditItem(null);
    setErrors({});
    setForm({
      academicYear: ACA_YEARS[0],
      year: THIS_YEAR,
      publicationType: 'JOURNAL',
      coAuthors: '',
      facultyNames: '',
    });
    setModal(true);
  };
  const openEdit = (item) => {
    setEditItem(item);
    setErrors({});
    setForm({
      ...item,
      coAuthors: Array.isArray(item.coAuthors) ? item.coAuthors.join(', ') : (item.coAuthors || ''),
      facultyNames: Array.isArray(item.facultyNames) ? item.facultyNames.join(', ') : (item.facultyNames || ''),
    });
    setModal(true);
  };
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.title?.trim())           e.title           = 'Title is required';
    if (!form.publicationName?.trim()) e.publicationName = 'Publication name is required';
    if (!form.year)                    e.year            = 'Year is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        coAuthors:   typeof form.coAuthors   === 'string' ? form.coAuthors.split(',').map(s => s.trim()).filter(Boolean)   : form.coAuthors,
        facultyNames: typeof form.facultyNames === 'string' ? form.facultyNames.split(',').map(s => s.trim()).filter(Boolean) : form.facultyNames,
      };
      if (editItem) { await facultyAPI.updatePublication(editItem.id, payload); toast.success('Updated'); }
      else { await facultyAPI.addPublication(payload); toast.success('Publication added'); }
      setModal(false); load();
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete this publication?')) return;
    await facultyAPI.deletePublication(id).then(() => { toast.success('Deleted'); load(); }).catch(() => toast.error('Failed'));
  };

  const INDEXING_COLORS = { SCI: 'green', SCOPUS: 'blue', WOS: 'purple', UGC: 'amber', ESCI: 'sky' };
  const FL = ({ label, children, err }) => (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {err && <p className="text-red-500 text-xs mt-0.5">{err}</p>}
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <SectionHeader title="Publications" subtitle={`${publications.length} total`}
        action={<button onClick={openAdd} className="btn-primary text-sm">+ Add Publication</button>} />
      <div className="space-y-3">
        {publications.map((p, idx) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
            className="card-hover p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex flex-wrap gap-2 mb-2">
                  {p.indexing && <Badge variant={INDEXING_COLORS[p.indexing] || 'blue'}>{p.indexing}</Badge>}
                  <Badge variant="blue">{p.publicationType}</Badge>
                  {p.quartile && <Badge variant="purple">{p.quartile}</Badge>}
                </div>
                <h3 className="font-display font-semibold text-ink text-sm mb-1">{p.title}</h3>
                <div className="text-ink-muted text-xs">{p.publicationName} · {p.year}{p.volume ? ` · Vol.${p.volume}` : ''}</div>
                <div className="flex flex-wrap gap-3 mt-1">
                  {p.impactFactor && <span className="text-emerald-600 text-xs">IF: {p.impactFactor}</span>}
                  {p.hIndex      && <span className="text-ink-muted text-xs">h-index: {p.hIndex}</span>}
                  {p.i10Index    && <span className="text-ink-muted text-xs">i10: {p.i10Index}</span>}
                  {p.doi         && <span className="text-brand-600 text-xs font-mono">DOI: {p.doi}</span>}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => openEdit(p)} className="text-ink-muted/70 hover:text-brand-600 text-xs px-2 py-1 transition-colors">Edit</button>
                <button onClick={() => del(p.id)} className="text-ink-muted/70 hover:text-red-500 text-xs px-2 py-1 transition-colors">Delete</button>
              </div>
            </div>
          </motion.div>
        ))}
        {!loading && publications.length === 0 && (
          <EmptyState icon="📖" title="No publications yet" action={<button onClick={openAdd} className="btn-primary">Add First Publication</button>} />
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="card w-full max-w-3xl p-6 max-h-[92vh] overflow-y-auto shadow-elevated" onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-ink mb-4">{editItem ? 'Edit' : 'Add'} Publication</h3>
            <div className="grid grid-cols-2 gap-3">
              {/* Row 1 */}
              <FL label="Academic Year" err={errors.academicYear}>
                <select className="field-input" value={form.academicYear || ''} onChange={e => set('academicYear', e.target.value)}>
                  {ACA_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </FL>
              <FL label="Year of Publication *" err={errors.year}>
                <input type="number" className="field-input" value={form.year || ''} onChange={e => set('year', e.target.value)} />
              </FL>
              {/* Title */}
              <div className="col-span-2">
                <FL label="Title *" err={errors.title}>
                  <input className="field-input" value={form.title || ''} onChange={e => set('title', e.target.value)} />
                </FL>
              </div>
              {/* Publication details */}
              <div className="col-span-2">
                <FL label="Publication Name / Journal / Conference *" err={errors.publicationName}>
                  <input className="field-input" value={form.publicationName || ''} onChange={e => set('publicationName', e.target.value)} />
                </FL>
              </div>
              <FL label="Publication Type">
                <select className="field-input" value={form.publicationType || 'JOURNAL'} onChange={e => set('publicationType', e.target.value)}>
                  {['JOURNAL','CONFERENCE','BOOK_CHAPTER','BOOK','PATENT'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </FL>
              <FL label="Indexing">
                <select className="field-input" value={form.indexing || ''} onChange={e => set('indexing', e.target.value)}>
                  <option value="">None</option>
                  {['SCI','SCOPUS','WOS','UGC','ESCI','DBLP'].map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </FL>
              <FL label="Quartile">
                <select className="field-input" value={form.quartile || ''} onChange={e => set('quartile', e.target.value)}>
                  <option value="">—</option>{['Q1','Q2','Q3','Q4'].map(q => <option key={q} value={q}>{q}</option>)}
                </select>
              </FL>
              <FL label="Impact Factor">
                <input type="number" step="0.001" className="field-input" value={form.impactFactor || ''} onChange={e => set('impactFactor', e.target.value)} />
              </FL>
              <FL label="h-Index">
                <input type="number" min="0" className="field-input" value={form.hIndex || ''} onChange={e => set('hIndex', e.target.value)} />
              </FL>
              <FL label="i10-Index">
                <input type="number" min="0" className="field-input" value={form.i10Index || ''} onChange={e => set('i10Index', e.target.value)} />
              </FL>
              <FL label="ISSN">
                <input className="field-input" placeholder="e.g., 1234-5678" value={form.issn || ''} onChange={e => set('issn', e.target.value)} />
              </FL>
              <FL label="ISBN (if book/chapter)">
                <input className="field-input" placeholder="e.g., 978-..." value={form.isbn || ''} onChange={e => set('isbn', e.target.value)} />
              </FL>
              <FL label="Volume"><input className="field-input" value={form.volume || ''} onChange={e => set('volume', e.target.value)} /></FL>
              <FL label="Issue"><input className="field-input" value={form.issue || ''} onChange={e => set('issue', e.target.value)} /></FL>
              <FL label="Pages"><input className="field-input" placeholder="e.g., 120-135" value={form.pages || ''} onChange={e => set('pages', e.target.value)} /></FL>
              <FL label="DOI"><input className="field-input" placeholder="10.xxxx/..." value={form.doi || ''} onChange={e => set('doi', e.target.value)} /></FL>
              <FL label="Date of Publication">
                <input type="date" className="field-input" value={form.dateOfPublication ? form.dateOfPublication.split('T')[0] : ''} onChange={e => set('dateOfPublication', e.target.value)} />
              </FL>
              <FL label="Paper Hyperlink">
                <input className="field-input" placeholder="https://..." value={form.link || ''} onChange={e => set('link', e.target.value)} />
              </FL>
              {/* People */}
              <div className="col-span-2">
                <FL label="Faculty Name (as appeared in paper)">
                  <input className="field-input" placeholder="Comma-separated if multiple authors" value={form.facultyNames || ''} onChange={e => set('facultyNames', e.target.value)} />
                </FL>
              </div>
              <div className="col-span-2">
                <FL label="Co-Authors">
                  <input className="field-input" placeholder="Comma-separated co-author names" value={form.coAuthors || ''} onChange={e => set('coAuthors', e.target.value)} />
                </FL>
              </div>
              <FL label="Sponsored By (if any)">
                <input className="field-input" placeholder="e.g., DST, AICTE" value={form.sponsoredBy || ''} onChange={e => set('sponsoredBy', e.target.value)} />
              </FL>
              <div className="col-span-2">
                <FileUploadField
                  label="Proof / Document Upload"
                  type="document"
                  server="fims"
                  value={form.proofUrl || ''}
                  onChange={url => setForm(p => ({ ...p, proofUrl: url }))}
                  note="PDF or image — max 5 MB"
                />
              </div>
              {/* Citations */}
              <div className="col-span-2">
                <FL label="APA Citation">
                  <textarea className="field-input resize-none" rows={2} placeholder="APA format citation..." value={form.apaCitation || ''} onChange={e => set('apaCitation', e.target.value)} />
                </FL>
              </div>
              <div className="col-span-2">
                <FL label="MLA Citation">
                  <textarea className="field-input resize-none" rows={2} placeholder="MLA format citation..." value={form.mlaCitation || ''} onChange={e => set('mlaCitation', e.target.value)} />
                </FL>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={save} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving…' : editItem ? '💾 Update' : '+ Add Publication'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Research (Projects, Patents, Events, Awards, Memberships, Theses, Qualifications, Experience) ──
export function FacultyResearch() {
  const [tab, setTab] = useState('qualifications');
  const [data, setData] = useState({
    qualifications: [], experiences: [], projects: [], patents: [],
    events: [], awards: [], memberships: [], theses: [],
  });
  const [loading, setLoading]   = useState(false);
  const [modal, setModal]       = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm]         = useState({});
  const [saving, setSaving]     = useState(false);
  const [errors, setErrors]     = useState({});

  const THIS_YEAR = new Date().getFullYear();
  const ACA_YEARS = Array.from({ length: 10 }, (_, i) => {
    const y = THIS_YEAR - i; return `${y}-${String(y+1).slice(-2)}`;
  });

  const APIs = {
    qualifications: { get: facultyAPI.getQualifications, add: facultyAPI.addQualification, update: facultyAPI.updateQualification, del: facultyAPI.deleteQualification },
    experiences:    { get: facultyAPI.getExperiences,    add: facultyAPI.addExperience,    update: facultyAPI.updateExperience,    del: facultyAPI.deleteExperience    },
    projects:       { get: facultyAPI.getProjects,       add: facultyAPI.addProject,       update: facultyAPI.updateProject,       del: facultyAPI.deleteProject       },
    patents:        { get: facultyAPI.getPatents,        add: facultyAPI.addPatent,        update: facultyAPI.updatePatent,        del: facultyAPI.deletePatent        },
    events:         { get: facultyAPI.getEvents,         add: facultyAPI.addEvent,         update: facultyAPI.updateEvent,         del: facultyAPI.deleteEvent         },
    awards:         { get: facultyAPI.getAwards,         add: facultyAPI.addAward,         update: facultyAPI.updateAward,         del: facultyAPI.deleteAward         },
    memberships:    { get: facultyAPI.getMemberships,    add: facultyAPI.addMembership,    update: facultyAPI.updateMembership,    del: facultyAPI.deleteMembership    },
    theses:         { get: facultyAPI.getTheses,         add: facultyAPI.addThesis,        update: facultyAPI.updateThesis,        del: facultyAPI.deleteThesis        },
  };

  const load = async (t) => {
    setLoading(true);
    try { const res = await APIs[t].get(); setData(d => ({ ...d, [t]: res.data.items })); }
    catch {} finally { setLoading(false); }
  };
  useEffect(() => { load(tab); }, [tab]);

  const getDefaultForm = () => ({
    qualifications: {},
    experiences:    { type: 'ACADEMIC', currentlyWorking: false },
    projects:       { role: 'PI', status: 'Ongoing', academicYear: ACA_YEARS[0] },
    patents:        { status: 'FILED', country: 'India' },
    events:         { type: 'FDP' },
    awards:         { year: THIS_YEAR },
    memberships:    {},
    theses:         { status: 'Ongoing', year: THIS_YEAR, program: 'Ph.D' },
  }[tab] || {});

  const openAdd = () => { setEditItem(null); setErrors({}); setForm(getDefaultForm()); setModal(true); };
  const openEdit = (item) => { setEditItem(item); setErrors({}); setForm({ ...item }); setModal(true); };
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    const api = APIs[tab];
    try {
      if (editItem) { await api.update(editItem.id, form); toast.success('Updated'); }
      else { await api.add(form); toast.success('Added'); }
      setModal(false); load(tab);
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete?')) return;
    await APIs[tab].del(id).then(() => { toast.success('Deleted'); load(tab); });
  };

  const TABS = [
    { id: 'qualifications', label: '🎓 Qualifications' },
    { id: 'experiences',    label: '🏢 Experience' },
    { id: 'projects',       label: '🔬 Projects' },
    { id: 'patents',        label: '📜 Patents' },
    { id: 'events',         label: '📅 Events/FDP' },
    { id: 'awards',         label: '🏆 Awards' },
    { id: 'memberships',    label: '👥 Memberships' },
    { id: 'theses',         label: '📝 Theses' },
  ];

  const FL = ({ label, children, err, span2 }) => (
    <div className={span2 ? 'col-span-2' : ''}>
      <label className="field-label">{label}</label>
      {children}
      {err && <p className="text-red-500 text-xs mt-0.5">{err}</p>}
    </div>
  );

  // ── Render list item ─────────────────────────────────────────────────────────
  const renderItem = (item) => {
    const ActBtns = () => (
      <div className="flex gap-2 shrink-0">
        <button onClick={() => openEdit(item)} className="text-ink-muted/70 hover:text-brand-600 text-xs px-2 py-1 transition-colors">Edit</button>
        <button onClick={() => del(item.id)} className="text-ink-muted/70 hover:text-red-500 text-xs px-2 py-1 transition-colors">Delete</button>
      </div>
    );
    switch (tab) {
      case 'qualifications': return (
        <div key={item.id} className="card-hover p-4 flex justify-between gap-4">
          <div>
            <div className="font-semibold text-ink text-sm">{item.degree}</div>
            <div className="text-ink-muted text-xs mt-0.5">{item.university} · {item.yearOfPassing}</div>
            {item.specialization && <div className="text-ink-faint text-xs">{item.specialization}</div>}
          </div>
          <ActBtns />
        </div>
      );
      case 'experiences': return (
        <div key={item.id} className="card-hover p-4 flex justify-between gap-4">
          <div>
            <div className="flex gap-2 mb-1">
              <Badge variant={item.type === 'INDUSTRY' ? 'amber' : 'blue'}>{item.type}</Badge>
            </div>
            <div className="font-semibold text-ink text-sm">{item.designation} — {item.organization}</div>
            <div className="text-ink-muted text-xs mt-0.5">
              {item.startDate ? new Date(item.startDate).toLocaleDateString('en-IN', { month:'short', year:'numeric' }) : '—'}
              {' → '}
              {item.currentlyWorking ? <span className="text-emerald-600 font-medium">Present</span> : (item.endDate ? new Date(item.endDate).toLocaleDateString('en-IN', { month:'short', year:'numeric' }) : '—')}
            </div>
          </div>
          <ActBtns />
        </div>
      );
      case 'projects': return (
        <div key={item.id} className="card-hover p-4 flex justify-between gap-4">
          <div>
            <div className="flex gap-2 mb-1">
              <Badge variant="blue">{item.role}</Badge>
              <Badge variant={item.status === 'Completed' ? 'green' : 'amber'}>{item.status}</Badge>
            </div>
            <div className="font-semibold text-ink text-sm">{item.title}</div>
            <div className="text-ink-muted text-xs mt-0.5">
              {item.fundingAgency}{item.amount ? ` · ₹${Number(item.amount).toLocaleString()}` : ''}
            </div>
          </div>
          <ActBtns />
        </div>
      );
      case 'patents': return (
        <div key={item.id} className="card-hover p-4 flex justify-between gap-4">
          <div>
            <div className="flex gap-2 mb-1">
              <Badge variant={item.status === 'GRANTED' ? 'green' : 'amber'}>{item.status}</Badge>
              {item.country && <Badge variant="sky">{item.country}</Badge>}
            </div>
            <div className="font-semibold text-ink text-sm">{item.title}</div>
            <div className="text-ink-muted text-xs mt-0.5">{item.appNo ? `App: ${item.appNo}` : ''} {item.agency ? `· ${item.agency}` : ''}</div>
            {item.inventors && <div className="text-ink-faint text-xs">Inventors: {item.inventors}</div>}
          </div>
          <ActBtns />
        </div>
      );
      default: return (
        <div key={item.id} className="card-hover p-4 flex justify-between gap-4">
          <div className="font-semibold text-ink text-sm">
            {item.title || item.name || item.societyName || item.studentName || '—'}
          </div>
          <ActBtns />
        </div>
      );
    }
  };

  // ── Render form ──────────────────────────────────────────────────────────────
  const renderForm = () => {
    if (tab === 'qualifications') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Degree *" err={errors.degree} span2>
          <input className="field-input" placeholder="e.g., Ph.D, M.Tech, B.E." value={form.degree || ''} onChange={e => set('degree', e.target.value)} />
        </FL>
        <FL label="University / Institute *">
          <input className="field-input" value={form.university || ''} onChange={e => set('university', e.target.value)} />
        </FL>
        <FL label="Year of Passing *">
          <input type="number" min="1970" max="2030" className="field-input" value={form.yearOfPassing || ''} onChange={e => set('yearOfPassing', e.target.value)} />
        </FL>
        <FL label="Specialization" span2>
          <input className="field-input" placeholder="e.g., Machine Learning, Structural Engineering" value={form.specialization || ''} onChange={e => set('specialization', e.target.value)} />
        </FL>
        <div className="col-span-2">
          <FileUploadField
            label="Degree Certificate Upload"
            type="document"
            server="fims"
            value={form.proofUrl || ''}
            onChange={url => setForm(p => ({ ...p, proofUrl: url }))}
            note="PDF or image — max 5 MB"
          />
        </div>
      </div>
    );

    if (tab === 'experiences') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Organization *" span2>
          <input className="field-input" value={form.organization || ''} onChange={e => set('organization', e.target.value)} />
        </FL>
        <FL label="Designation *">
          <input className="field-input" value={form.designation || ''} onChange={e => set('designation', e.target.value)} />
        </FL>
        <FL label="Experience Type">
          <select className="field-input" value={form.type || 'ACADEMIC'} onChange={e => set('type', e.target.value)}>
            <option value="INDUSTRY">Industry</option>
            <option value="ACADEMIC">Academic</option>
            <option value="RESEARCH">Research</option>
          </select>
        </FL>
        <FL label="Start Date *">
          <input type="date" className="field-input" value={form.startDate ? form.startDate.split('T')[0] : ''} onChange={e => set('startDate', e.target.value)} />
        </FL>
        <FL label="End Date">
          <input type="date" className="field-input" disabled={!!form.currentlyWorking}
            value={form.currentlyWorking ? '' : (form.endDate ? form.endDate.split('T')[0] : '')}
            onChange={e => set('endDate', e.target.value)} />
        </FL>
        <div className="col-span-2 flex items-center gap-2">
          <input type="checkbox" id="cwHere" checked={!!form.currentlyWorking}
            onChange={e => { set('currentlyWorking', e.target.checked); if (e.target.checked) set('endDate', null); }} />
          <label htmlFor="cwHere" className="text-sm text-ink cursor-pointer select-none">
            Currently working here
          </label>
        </div>
      </div>
    );

    if (tab === 'projects') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Academic Year">
          <select className="field-input" value={form.academicYear || ACA_YEARS[0]} onChange={e => set('academicYear', e.target.value)}>
            {ACA_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </FL>
        <FL label="Project Type">
          <select className="field-input" value={form.projectType || ''} onChange={e => set('projectType', e.target.value)}>
            <option value="">Select…</option>
            {['Research','Consultancy','Product Development','Infrastructure','Social Impact','Other'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </FL>
        <FL label="Project Title *" span2>
          <input className="field-input" value={form.title || ''} onChange={e => set('title', e.target.value)} />
        </FL>
        <FL label="Role (PI / Co-PI)">
          <select className="field-input" value={form.role || 'PI'} onChange={e => set('role', e.target.value)}>
            <option value="PI">Principal Investigator (PI)</option>
            <option value="CO_PI">Co-PI</option>
            <option value="INVESTIGATOR">Investigator</option>
          </select>
        </FL>
        <FL label="Status">
          <select className="field-input" value={form.status || 'Ongoing'} onChange={e => set('status', e.target.value)}>
            {['Ongoing','Completed','Cancelled','Submitted'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </FL>
        <FL label="Principal Investigator Name">
          <input className="field-input" placeholder="Lead PI name" value={form.piName || ''} onChange={e => set('piName', e.target.value)} />
        </FL>
        <FL label="Co-PI Name">
          <input className="field-input" value={form.coPiName || ''} onChange={e => set('coPiName', e.target.value)} />
        </FL>
        <FL label="Funding Agency">
          <input className="field-input" placeholder="e.g., DST, AICTE, SERB" value={form.fundingAgency || ''} onChange={e => set('fundingAgency', e.target.value)} />
        </FL>
        <FL label="Amount (₹ Lakhs)">
          <input type="number" step="0.01" className="field-input" value={form.amount || ''} onChange={e => set('amount', e.target.value)} />
        </FL>
        <FL label="Start Date">
          <input type="date" className="field-input" value={form.startDate ? form.startDate.split('T')[0] : ''} onChange={e => set('startDate', e.target.value)} />
        </FL>
        <FL label="End Date">
          <input type="date" className="field-input" value={form.endDate ? form.endDate.split('T')[0] : ''} onChange={e => set('endDate', e.target.value)} />
        </FL>
        <FL label="Duration (months)">
          <input type="number" className="field-input" value={form.durationMonths || ''} onChange={e => set('durationMonths', e.target.value)} />
        </FL>
        <FL label="Project Link / URL">
          <input className="field-input" placeholder="https://..." value={form.projectUrl || ''} onChange={e => set('projectUrl', e.target.value)} />
        </FL>
        <FL label="Sanction/Document URL" span2>
          <input className="field-input" placeholder="https://drive.google.com/..." value={form.documentUrls?.[0] || ''} onChange={e => set('documentUrls', [e.target.value])} />
        </FL>
      </div>
    );

    if (tab === 'patents') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Patent Title *" span2>
          <input className="field-input" value={form.title || ''} onChange={e => set('title', e.target.value)} />
        </FL>
        <FL label="Status">
          <select className="field-input" value={form.status || 'FILED'} onChange={e => set('status', e.target.value)}>
            {['FILED','PUBLISHED','GRANTED','ABANDONED'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </FL>
        <FL label="Country">
          <input className="field-input" value={form.country || 'India'} onChange={e => set('country', e.target.value)} />
        </FL>
        <FL label="Application Number">
          <input className="field-input" value={form.appNo || ''} onChange={e => set('appNo', e.target.value)} />
        </FL>
        <FL label="Agency / Patent Office">
          <input className="field-input" placeholder="e.g., Indian Patent Office" value={form.agency || ''} onChange={e => set('agency', e.target.value)} />
        </FL>
        <FL label="Inventors (comma-separated)" span2>
          <input className="field-input" placeholder="Name1, Name2, Name3" value={form.inventors || ''} onChange={e => set('inventors', e.target.value)} />
        </FL>
        <FL label="Assignee / Owner">
          <input className="field-input" placeholder="e.g., University name" value={form.assignee || ''} onChange={e => set('assignee', e.target.value)} />
        </FL>
        <FL label="Faculty PI">
          <input className="field-input" value={form.facultyPI || ''} onChange={e => set('facultyPI', e.target.value)} />
        </FL>
        <FL label="File Date">
          <input type="date" className="field-input" value={form.fileDate ? form.fileDate.split('T')[0] : ''} onChange={e => set('fileDate', e.target.value)} />
        </FL>
        <FL label="Publication / Publish Date">
          <input type="date" className="field-input" value={form.publishDate ? form.publishDate.split('T')[0] : ''} onChange={e => set('publishDate', e.target.value)} />
        </FL>
        <FL label="Grant Date">
          <input type="date" className="field-input" value={form.grantDate ? form.grantDate.split('T')[0] : ''} onChange={e => set('grantDate', e.target.value)} />
        </FL>
        <FL label="Reference Link">
          <input className="field-input" placeholder="https://..." value={form.refLink || ''} onChange={e => set('refLink', e.target.value)} />
        </FL>
      </div>
    );

    if (tab === 'events') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Event Name *" span2>
          <input className="field-input" value={form.name || ''} onChange={e => set('name', e.target.value)} />
        </FL>
        <FL label="Event Type">
          <select className="field-input" value={form.type || 'FDP'} onChange={e => set('type', e.target.value)}>
            {['FDP','Workshop','Seminar','Conference','STTC','Webinar','Short Course','Training'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </FL>
        <FL label="Organizer">
          <input className="field-input" value={form.organizer || ''} onChange={e => set('organizer', e.target.value)} />
        </FL>
        <FL label="Start Date">
          <input type="date" className="field-input" value={form.startDate ? form.startDate.split('T')[0] : ''} onChange={e => set('startDate', e.target.value)} />
        </FL>
        <FL label="End Date">
          <input type="date" className="field-input" value={form.endDate ? form.endDate.split('T')[0] : ''} onChange={e => set('endDate', e.target.value)} />
        </FL>
        <FL label="Duration (days)">
          <input type="number" min="1" className="field-input" value={form.durationDays || ''} onChange={e => set('durationDays', e.target.value)} />
        </FL>
      </div>
    );

    if (tab === 'awards') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Award Title *" span2>
          <input className="field-input" value={form.title || ''} onChange={e => set('title', e.target.value)} />
        </FL>
        <FL label="Awarding Agency">
          <input className="field-input" value={form.agency || ''} onChange={e => set('agency', e.target.value)} />
        </FL>
        <FL label="Year">
          <input type="number" className="field-input" value={form.year || ''} onChange={e => set('year', e.target.value)} />
        </FL>
        <FL label="Description" span2>
          <textarea className="field-input resize-none" rows={2} value={form.description || ''} onChange={e => set('description', e.target.value)} />
        </FL>
      </div>
    );

    if (tab === 'memberships') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Society Name *" span2>
          <input className="field-input" placeholder="e.g., IEEE, ACM, ISTE" value={form.societyName || ''} onChange={e => set('societyName', e.target.value)} />
        </FL>
        <FL label="Membership Type">
          <select className="field-input" value={form.membershipType || ''} onChange={e => set('membershipType', e.target.value)}>
            <option value="">Select…</option>
            {['Professional Society','Academic Body','Editorial Board','Standards Body','Other'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </FL>
        <FL label="Membership ID">
          <input className="field-input" value={form.membershipId || ''} onChange={e => set('membershipId', e.target.value)} />
        </FL>
        <FL label="Grade / Level">
          <input className="field-input" placeholder="e.g., Senior Member, Life Member" value={form.grade || ''} onChange={e => set('grade', e.target.value)} />
        </FL>
        <FL label="Type (National / International)">
          <select className="field-input" value={form.type || ''} onChange={e => set('type', e.target.value)}>
            <option value="">Select…</option>
            <option value="National">National</option>
            <option value="International">International</option>
          </select>
        </FL>
      </div>
    );

    if (tab === 'theses') return (
      <div className="grid grid-cols-2 gap-3">
        <FL label="Student Name *" span2>
          <input className="field-input" value={form.studentName || ''} onChange={e => set('studentName', e.target.value)} />
        </FL>
        <FL label="Program">
          <select className="field-input" value={form.program || 'Ph.D'} onChange={e => set('program', e.target.value)}>
            {['B.Tech','M.Tech','Ph.D','Other'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </FL>
        <FL label="Status">
          <select className="field-input" value={form.status || 'Ongoing'} onChange={e => set('status', e.target.value)}>
            {['Ongoing','Submitted','Completed'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </FL>
        <FL label="Year">
          <input type="number" min="2000" max="2035" className="field-input" value={form.year || ''} onChange={e => set('year', e.target.value)} />
        </FL>
      </div>
    );

    return null;
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <SectionHeader title="Research & Activities"
        action={<button onClick={openAdd} className="btn-primary text-sm">+ Add Entry</button>} />
      <div className="flex gap-2 flex-wrap mb-6">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`tab-btn ${tab === t.id ? 'active' : ''}`}>{t.label}</button>
        ))}
      </div>
      <div className="space-y-3">
        {data[tab].map(item => renderItem(item))}
        {!loading && data[tab].length === 0 && (
          <EmptyState icon="🔬" title={`No ${tab} recorded`} action={<button onClick={openAdd} className="btn-primary">Add Entry</button>} />
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-elevated" onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-ink mb-4">
              {editItem ? 'Edit' : 'Add'} {TABS.find(t => t.id === tab)?.label.split(' ').slice(1).join(' ')}
            </h3>
            {renderForm()}
            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={save} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving…' : editItem ? '💾 Update' : '+ Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CV Builder ───────────────────────────────────────────────────────────────
export function FacultyCV() {
  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <SectionHeader title="Curriculum Vitae" subtitle="Structured view of your academic profile" />
      <div className="card p-6 text-center py-16">
        <div className="text-4xl mb-3">📋</div>
        <div className="text-ink font-display font-semibold text-lg mb-2">CV Builder</div>
        <p className="text-ink-muted text-sm mb-6">Generate a structured CV from your FIMS profile data</p>
        <Link to="/faculty/resume" className="btn-primary inline-flex">Generate PDF Resume →</Link>
      </div>
    </div>
  );
}

// Default export required by App.jsx lazy() import
export { FacultyLayout as default };
