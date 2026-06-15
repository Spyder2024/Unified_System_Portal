import React, { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Sidebar from '../../components/common/Sidebar';
import { staffAPI } from '../../api';
import { SectionHeader, StatCard } from '../../components/common/PageLoader';
import FileUploadField from '../../components/common/FileUploadField';
import { useAuthStore } from '../../store/authStore';

// Resolve the base path from role so NFS_STAFF -> /nfs, STAFF -> /staff
const useStaffBasePath = () => {
  const { user } = useAuthStore();
  return (user?.role === 'NFS_STAFF' || user?.role === 'NFS_ADMIN') ? '/nfs' : '/staff';
};

// ─── Layout ────────────────────────────────────────────────────────────────────
export function StaffLayout() {
  const base = useStaffBasePath();
  const STAFF_LINKS = [
    { path: `${base}/dashboard`, label: 'Dashboard',  icon: '🏠' },
    { path: `${base}/profile`,   label: 'My Profile', icon: '👤' },
  ];
  return (
    <div className="flex min-h-screen">
      <Sidebar links={STAFF_LINKS} role="STAFF" />
      <main className="flex-1 overflow-auto"><Outlet /></main>
    </div>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────
export function StaffDashboard() {
  const { user } = useAuthStore();
  const base = useStaffBasePath();
  const NAV_LINKS = [
    { path: `${base}/profile`, label: 'My Profile', icon: '👤' },
  ];
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    staffAPI.getProfile()
      .then(r => setProfile(r.data.profile))
      .catch(() => { if (user?.staff) setProfile(user.staff); })
      .finally(() => setLoading(false));
  }, []);

  const staff = user?.staff || profile;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display font-bold text-3xl text-ink">
          Welcome, {staff ? `${staff.firstName} ${staff.lastName}` : 'Staff Member'} 🏢
        </h1>
        <p className="text-ink-muted mt-1">{staff?.designation} · {staff?.department}</p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <StatCard label="Department"    value={staff?.department || '—'}   icon="🏫" color="blue"   loading={loading} />
        <StatCard label="Designation"   value={staff?.designation || '—'}  icon="👔" color="green"  loading={loading} />
        <StatCard label="Category"      value={staff?.category || '—'}     icon="🏷️" color="purple" loading={loading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-5">
          <SectionHeader title="Quick Access" />
          <div className="space-y-2">
            {NAV_LINKS.map(l => (
              <Link key={l.path} to={l.path}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-muted transition-all group">
                <span className="text-xl">{l.icon}</span>
                <span className="text-sm font-medium text-ink-muted group-hover:text-ink transition-colors">{l.label}</span>
                <span className="ml-auto text-ink-faint group-hover:text-brand-500">→</span>
              </Link>
            ))}
          </div>
        </div>

        {profile && (
          <div className="card p-5">
            <SectionHeader title="Service Details" />
            <div className="space-y-3">
              {[
                ['Employee ID',    staff?.employeeId],
                ['Date of Joining', staff?.dateOfJoining ? new Date(staff.dateOfJoining).toLocaleDateString('en-IN') : '—'],
                ['Pay Scale',      staff?.payScale],
                ['Appointment',    staff?.natureOfAppointment],
                ['Status',         staff?.status],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-ink-muted">{label}</span>
                  <span className="text-ink font-medium">{value || '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Profile ───────────────────────────────────────────────────────────────────
export function StaffProfile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [saving, setSaving]   = useState(false);
  const [tab, setTab]         = useState('identity');

  const loadProfile = () => {
    setLoading(true); setError(null);
    staffAPI.getProfile()
      .then(r => { setForm(r.data.profile); setLoading(false); })
      .catch(err => {
        const msg = err.response?.data?.error || 'Failed to load profile';
        setError(msg); setLoading(false);
        if (user?.staff) setForm(user.staff);
      });
  };

  useEffect(() => {
    if (user?.staff) setForm(user.staff);
    loadProfile();
  }, []);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await staffAPI.updateProfile(form);
      setForm(res.data.profile);
      updateUser({ staff: res.data.profile });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update');
    } finally { setSaving(false); }
  };

  if (loading && !form) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <div className="mb-6"><div className="skeleton h-8 w-48 rounded-xl mb-2" /><div className="skeleton h-4 w-72 rounded-lg" /></div>
        <div className="card p-6 space-y-4">{Array(6).fill(0).map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
      </div>
    );
  }
  if (error && !form) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <div className="card p-8 text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-ink-muted text-sm mb-4">{error}</p>
          <button onClick={loadProfile} className="btn-primary mx-auto">Try Again</button>
        </div>
      </div>
    );
  }
  if (!form) return null;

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
  const Sel = ({ k, opts }) => (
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
  const Div = ({ title }) => (
    <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider pt-1 pb-2 border-b border-surface-border">{title}</h4>
  );

  const TABS = [
    { id: 'identity',     label: '👤 Identity' },
    { id: 'contact',      label: '📞 Contact' },
    { id: 'professional', label: '🏢 Professional' },
    { id: 'documents',    label: '🪪 Documents' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="section-title">Staff Profile</h2>
          <p className="section-subtitle">{form.designation} · {form.department}</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? <><span className="animate-spin inline-block mr-1">⟳</span>Saving…</> : '💾 Save Changes'}
        </button>
      </div>

      <div className="flex gap-2 flex-wrap mb-5">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`tab-btn ${tab === t.id ? 'active' : ''}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="card p-6 space-y-5">

        {/* ── Identity ──────────────────────────────────────────────── */}
        {tab === 'identity' && (
          <>
            <Div title="Personal Identity" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F label="First Name *"><Inp k="firstName" placeholder="First name" /></F>
              <F label="Middle Name"><Inp k="middleName" placeholder="Middle name" /></F>
              <F label="Last Name *"><Inp k="lastName" placeholder="Last name" /></F>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <F label="Gender *">
                <Sel k="gender" opts={[['MALE','Male'],['FEMALE','Female'],['OTHER','Other']]} />
              </F>
              <F label="Date of Birth"><Date_ k="dob" /></F>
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
            <div className="grid grid-cols-2 gap-4">
              <F label="Caste Category">
                <Sel k="caste" opts={[['GENERAL','General'],['OBC','OBC'],['SC','SC'],['ST','ST'],['NT','NT'],['EWS','EWS']]} />
              </F>
              <F label="Employee ID" note="Read-only · contact admin">
                <input className="field-input opacity-60 cursor-not-allowed" value={form.employeeId || ''} disabled />
              </F>
            </div>
            <FileUploadField
              label="Profile Photo"
              type="image"
              server="nfs"
              value={form.photoUrl || ''}
              onChange={url => set('photoUrl', url)}
              note="JPG, PNG, WEBP — max 5 MB"
            />
          </>
        )}

        {/* ── Contact ───────────────────────────────────────────────── */}
        {tab === 'contact' && (
          <>
            <Div title="Contact Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Mobile Number *"><Inp k="phoneNo" type="tel" placeholder="+91 98765 43210" /></F>
              <F label="Alternate Phone"><Inp k="alternatePhoneNo" type="tel" placeholder="+91 98765 43211" /></F>
              <F label="University Email"><Inp k="universityEmail" type="email" placeholder="staff@university.edu" /></F>
              <F label="Personal Email"><Inp k="personalEmail" type="email" placeholder="personal@gmail.com" /></F>
            </div>
            <F label="Present Address">
              <textarea className="field-input resize-none" rows={2} value={form.presentAddress || ''}
                onChange={e => set('presentAddress', e.target.value)} />
            </F>
            <F label="Permanent Address">
              <textarea className="field-input resize-none" rows={2} value={form.permanentAddress || ''}
                onChange={e => set('permanentAddress', e.target.value)} />
            </F>
          </>
        )}

        {/* ── Professional ──────────────────────────────────────────── */}
        {tab === 'professional' && (
          <>
            <Div title="Service & Employment Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Department *"><Inp k="department" placeholder="e.g., Administration" /></F>
              <F label="Designation *"><Inp k="designation" placeholder="e.g., Senior Clerk" /></F>
              <F label="Staff Category *">
                <Sel k="category" opts={[
                  ['ADMINISTRATIVE','Administrative'],['TECHNICAL','Technical'],
                  ['LIBRARY','Library'],['ACCOUNTS','Accounts / Finance'],
                  ['SECURITY','Security'],['HOUSEKEEPING','Housekeeping'],['OTHER','Other'],
                ]} />
              </F>
              <F label="Nature of Appointment">
                <Sel k="natureOfAppointment" opts={[
                  ['Regular','Regular'],['Contract','Contract'],
                  ['Temporary','Temporary'],['Part-time','Part-time'],['Outsourced','Outsourced'],
                ]} />
              </F>
              <F label="Date of Joining"><Date_ k="dateOfJoining" /></F>
              <F label="Date of Retirement"><Date_ k="retirementDate" /></F>
              <F label="Pay Scale"><Inp k="payScale" placeholder="e.g., 7th CPC Level 5" /></F>
              <F label="Current Status">
                <Sel k="status" opts={[['ACTIVE','Active'],['RETIRED','Retired'],['RESIGNED','Resigned'],['ON_LEAVE','On Leave']]} />
              </F>
            </div>
            <Div title="Qualification" />
            <div className="grid grid-cols-2 gap-4">
              <F label="Highest Qualification">
                <Sel k="highestQualification" opts={[
                  ['10th','10th'],['12th','12th'],['ITI','ITI'],['Diploma','Diploma'],
                  ['B.A.','B.A.'],['B.Com.','B.Com.'],['B.Sc.','B.Sc.'],['B.E./B.Tech','B.E./B.Tech'],
                  ['M.A.','M.A.'],['M.Com.','M.Com.'],['M.Sc.','M.Sc.'],['MBA','MBA'],['Ph.D','Ph.D'],
                ]} />
              </F>
              <F label="Year of Qualification">
                <Inp k="highestQualYear" type="number" min="1970" max="2030" placeholder="e.g., 2010" />
              </F>
            </div>
            <Div title="Professional IDs" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <F label="MIS Number"><Inp k="misNo" placeholder="MIS No." /></F>
              <F label="GPF / NPS Number"><Inp k="gpfNpsNo" placeholder="GPF/NPS No." /></F>
              <F label="PF Number"><Inp k="pfNo" placeholder="Provident Fund No." /></F>
              <F label="ESIC Number"><Inp k="esicNo" placeholder="ESIC No." /></F>
            </div>
          </>
        )}

        {/* ── Documents ─────────────────────────────────────────────── */}
        {tab === 'documents' && (
          <>
            <Div title="Official Documents" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Aadhaar Number" note="12-digit">
                <Inp k="aadharNo" maxLength={12} placeholder="XXXX XXXX XXXX" />
              </F>
              <FileUploadField
                label="Aadhaar Card Upload"
                type="document"
                server="nfs"
                value={form.aadharUrl || ''}
                onChange={url => set('aadharUrl', url)}
                note="PDF or image — max 5 MB"
              />
              <F label="PAN Number">
                <Inp k="panNo" placeholder="ABCDE1234F" />
              </F>
              <FileUploadField
                label="PAN Card Upload"
                type="document"
                server="nfs"
                value={form.panUrl || ''}
                onChange={url => set('panUrl', url)}
                note="PDF or image — max 5 MB"
              />
              <F label="EPIC (Voter ID) Number">
                <Inp k="epicNo" placeholder="Voter ID number" />
              </F>
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-sm text-amber-700">
              🔒 Document numbers are stored securely and are never shared publicly.
            </div>
          </>
        )}

        {/* Save footer */}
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

// Default exports for lazy() imports
export { StaffLayout as default };
