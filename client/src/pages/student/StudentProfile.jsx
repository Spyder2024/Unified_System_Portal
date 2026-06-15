import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { studentAPI } from '../../api';
import { SectionHeader, Badge } from '../../components/common/PageLoader';
import FileUploadField from '../../components/common/FileUploadField';

// ─── Tiny shared field components ──────────────────────────────────────────────
const F = ({ label, children, note }) => (
  <div>
    <label className="field-label">{label}</label>
    {children}
    {note && <p className="text-xs text-ink-faint mt-1">{note}</p>}
  </div>
);

// Default export for lazy() import in App.jsx
export { StudentProfile as default };

// ─── STUDENT PROFILE ──────────────────────────────────────────────────────────
export function StudentProfile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [saving, setSaving]   = useState(false);
  const [tab, setTab]         = useState('identity');

  const loadProfile = () => {
    setLoading(true); setError(null);
    studentAPI.getProfile()
      .then(r => { setForm(r.data.profile); setLoading(false); })
      .catch(err => {
        const msg = err.response?.data?.error || 'Failed to load profile';
        setError(msg); setLoading(false);
        if (user?.student) setForm(user.student);
      });
  };

  useEffect(() => {
    if (user?.student) setForm(user.student);
    loadProfile();
  }, []);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await studentAPI.updateProfile(form);
      setForm(res.data.profile);
      // ✅ Update Zustand store so Dashboard reads fresh data immediately
      updateUser({ student: res.data.profile });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  // ── Reusable input helpers ─────────────────────────────────────────────────
  const Inp = ({ k, ...rest }) => (
    <input className="field-input" value={form[k] ?? ''} onChange={e => set(k, e.target.value)} {...rest} />
  );
  const Sel = ({ k, opts = [], placeholder = 'Select…' }) => (
    <select className="field-input" value={form[k] ?? ''} onChange={e => set(k, e.target.value)}>
      <option value="">{placeholder}</option>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const ReadOnly = ({ k, label }) => (
    <F label={label} note="Managed by administrator">
      <input className="field-input opacity-60 cursor-not-allowed" value={form[k] ?? ''} disabled />
    </F>
  );
  const Divider = ({ title }) => (
    <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider pt-2 pb-2 border-b border-surface-border">{title}</h4>
  );

  // ── Loading / Error states ─────────────────────────────────────────────────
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

  const TABS = [
    { id: 'identity',   label: '👤 Identity' },
    { id: 'contact',    label: '📞 Contact' },
    { id: 'academic',   label: '🎓 Academic' },
    { id: 'documents',  label: '🪪 Documents' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="section-title">My Profile</h2>
          <p className="section-subtitle">{form.program} · {form.department} · Roll: {form.rollNo}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`badge ${form.status === 'ACTIVE' ? 'badge-green' : form.status === 'GRADUATED' ? 'badge-blue' : 'badge-red'}`}>
            {form.status}
          </span>
          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? <><span className="animate-spin inline-block mr-1">⟳</span>Saving…</> : '💾 Save Changes'}
          </button>
        </div>
      </div>

      {/* ── Tab navigation ────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap mb-5">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`tab-btn ${tab === t.id ? 'active' : ''}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="card p-6 space-y-6">

        {/* ════════════════════════════════════════════════════════════════
            A. IDENTITY INFORMATION
        ════════════════════════════════════════════════════════════════ */}
        {tab === 'identity' && (
          <>
            <Divider title="A. Identity Information" />

            {/* Name */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F label="First Name *"><Inp k="firstName" placeholder="First name" /></F>
              <F label="Middle Name"><Inp k="middleName" placeholder="Middle name" /></F>
              <F label="Last Name *"><Inp k="lastName" placeholder="Last name" /></F>
            </div>

            {/* Roll No (read-only) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <ReadOnly k="rollNo" label="Roll Number" />
              <F label="Gender *">
                <Sel k="gender" opts={[['MALE','Male'],['FEMALE','Female'],['OTHER','Other']]} />
              </F>
              <F label="Date of Birth">
                <input className="field-input" type="date"
                  value={form.dob ? form.dob.split('T')[0] : ''}
                  onChange={e => set('dob', e.target.value)} />
              </F>
              <F label="Blood Group">
                <Sel k="bloodGroup" opts={[
                  ['A_POS','A+'],['A_NEG','A-'],['B_POS','B+'],['B_NEG','B-'],
                  ['AB_POS','AB+'],['AB_NEG','AB-'],['O_POS','O+'],['O_NEG','O-'],
                ]} />
              </F>
            </div>

            {/* Caste + Photo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Caste Category">
                <Sel k="caste" opts={[
                  ['GENERAL','General'],['OBC','OBC'],['SC','SC'],['ST','ST'],['NT','NT'],['EWS','EWS'],
                ]} />
              </F>
              <div className="col-span-1 sm:col-span-2">
                <FileUploadField
                  label="Profile Photo"
                  type="image"
                  server="sis"
                  value={form.photoUrl || ''}
                  onChange={url => set('photoUrl', url)}
                  note="JPG, PNG, WEBP — max 5 MB"
                />
              </div>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            B. CONTACT & ADDRESS
        ════════════════════════════════════════════════════════════════ */}
        {tab === 'contact' && (
          <>
            <Divider title="B. Contact & Address" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F label="Contact Number *">
                <Inp k="contactNo" type="tel" placeholder="+91 98765 43210" />
              </F>
              <F label="Parent's Contact Number *">
                <Inp k="parentContactNo" type="tel" placeholder="+91 98765 43211" />
              </F>
              <F label="Email Address">
                <Inp k="personalEmail" type="email" placeholder="personal@gmail.com" />
              </F>
            </div>
            <F label="Current / Local Address">
              <textarea className="field-input resize-none" rows={3}
                value={form.address || ''} onChange={e => set('address', e.target.value)}
                placeholder="Current residential address…" />
            </F>
            <F label="Permanent Address">
              <textarea className="field-input resize-none" rows={2}
                value={form.permanentAddress || ''} onChange={e => set('permanentAddress', e.target.value)}
                placeholder="Permanent address (if different from current)…" />
            </F>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            C. ACADEMIC IDENTITY (read-only except Status)
        ════════════════════════════════════════════════════════════════ */}
        {tab === 'academic' && (
          <>
            <Divider title="C. Academic Identity" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <ReadOnly k="department" label="Department" />
              <ReadOnly k="program" label="Program (B.Tech / M.Tech / PhD)" />
              <ReadOnly k="admissionYear" label="Admission Year" />
              <ReadOnly k="expectedGraduationYear" label="Expected Graduation Year" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <F label="Status" note="Contact admin to change status">
                <input className="field-input opacity-60 cursor-not-allowed" value={form.status || ''} disabled />
              </F>
            </div>
            <div className="p-4 bg-brand-50 rounded-xl border border-brand-100 text-sm text-brand-700">
              ℹ️ Academic details (department, program, admission year, expected graduation, status) are managed by your administrator.
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            D. OFFICIAL DOCUMENTS
        ════════════════════════════════════════════════════════════════ */}
        {tab === 'documents' && (
          <>
            <Divider title="D. Official Documents" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <F label="Aadhaar Card Number" note="12-digit Aadhaar number">
                <Inp k="aadharNo" maxLength={12} placeholder="XXXX XXXX XXXX" />
              </F>
              <FileUploadField
                label="Aadhaar Card Upload"
                type="document"
                server="sis"
                value={form.aadharUrl || ''}
                onChange={url => set('aadharUrl', url)}
                note="PDF or image — max 5 MB"
              />
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-sm text-amber-700">
              🔒 Document numbers are stored securely and are never shared publicly.
            </div>
          </>
        )}

        {/* ── Save footer ───────────────────────────────────────────── */}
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

// ─── STUDENT COURSES ──────────────────────────────────────────────────────────
export function StudentCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState([]);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    studentAPI.getCourses()
      .then(r => { setCourses(r.data.courses); setDraft(r.data.courses); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const TYPE_COLORS = { THEORY: 'blue', LAB: 'green', ELECTIVE: 'purple', PROJECT: 'amber' };
  const addRow    = () => setDraft(p => [...p, { subjectCode:'', subjectName:'', credits:3, instructor:'', type:'THEORY' }]);
  const updateRow = (i, k, v) => { const d = [...draft]; d[i] = { ...d[i], [k]: v }; setDraft(d); };
  const removeRow = (i) => setDraft(p => p.filter((_, idx) => idx !== i));

  const save = async () => {
    setSaving(true);
    try {
      await studentAPI.setCourses({ courses: draft });
      setCourses(draft); setEditing(false);
      toast.success('Courses updated');
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <SectionHeader
        title="Current Courses"
        subtitle={`${courses.length} enrolled subjects (Theory / Lab / Elective)`}
        action={editing
          ? <div className="flex gap-2">
              <button onClick={() => { setEditing(false); setDraft(courses); }} className="btn-ghost text-sm">Cancel</button>
              <button onClick={save} disabled={saving} className="btn-primary text-sm">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          : <button onClick={() => setEditing(true)} className="btn-primary text-sm">✏️ Edit Courses</button>}
      />

      {!editing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(c => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card-hover p-4">
              <div className="flex items-start justify-between mb-2">
                <span className="font-mono text-xs text-ink-muted">{c.subjectCode}</span>
                <span className={`badge badge-${TYPE_COLORS[c.type] || 'blue'}`}>{c.type}</span>
              </div>
              <div className="font-display font-semibold text-ink text-sm mb-1">{c.subjectName}</div>
              <div className="text-xs text-ink-muted">{c.instructor} · {c.credits} credits</div>
            </motion.div>
          ))}
          {!loading && courses.length === 0 && (
            <div className="col-span-3 text-center py-16 text-ink-muted">
              <div className="text-3xl mb-2">📚</div>
              <div className="font-medium text-ink">No courses added yet</div>
              <div className="text-sm mt-1">Click "Edit Courses" to add your current semester subjects</div>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-5 space-y-3">
          {/* Header row */}
          <div className="grid grid-cols-12 gap-2 text-xs font-bold text-ink-muted uppercase tracking-wider border-b border-surface-border pb-2">
            <div className="col-span-2">Code</div>
            <div className="col-span-3">Subject Name</div>
            <div className="col-span-2">Instructor</div>
            <div className="col-span-1">Cr.</div>
            <div className="col-span-3">Type</div>
            <div className="col-span-1" />
          </div>
          {draft.map((c, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <input className="field-input col-span-2 text-xs" placeholder="CS501" value={c.subjectCode}
                onChange={e => updateRow(i, 'subjectCode', e.target.value)} />
              <input className="field-input col-span-3 text-xs" placeholder="Subject name" value={c.subjectName}
                onChange={e => updateRow(i, 'subjectName', e.target.value)} />
              <input className="field-input col-span-2 text-xs" placeholder="Instructor" value={c.instructor}
                onChange={e => updateRow(i, 'instructor', e.target.value)} />
              <input type="number" className="field-input col-span-1 text-xs" placeholder="3" value={c.credits}
                onChange={e => updateRow(i, 'credits', e.target.value)} />
              <select className="field-input col-span-3 text-xs bg-white" value={c.type}
                onChange={e => updateRow(i, 'type', e.target.value)}>
                <option value="THEORY">Theory</option>
                <option value="LAB">Lab</option>
                <option value="ELECTIVE">Elective</option>
                <option value="PROJECT">Project</option>
              </select>
              <button onClick={() => removeRow(i)} className="col-span-1 text-red-400 hover:text-red-600 text-sm transition-colors text-center">✕</button>
            </div>
          ))}
          <button onClick={addRow} className="text-brand-600 text-sm hover:text-brand-700 transition-colors font-medium">
            + Add Course
          </button>
        </div>
      )}
    </div>
  );
}

// ─── STUDENT INTERNSHIPS ──────────────────────────────────────────────────────
export function StudentInternships() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [modal, setModal]             = useState(false);
  const [editItem, setEditItem]       = useState(null);
  const [form, setForm]               = useState({});
  const [saving, setSaving]           = useState(false);

  // F. Internship type options per spec:
  // Company Name, Role, Type (Summer/Winter/Semester/Full-time), Location,
  // Start Date, End Date, Stipend, Description, Offer Letter URL, Certificate URL
  const TYPES = [
    ['INTERNSHIP', 'Internship (General)'],
    ['PART_TIME',  'Part-Time'],
    ['FULL_TIME',  'Full-Time'],
    ['RESEARCH',   'Research'],
  ];

  const TYPE_COLORS = { INTERNSHIP: 'blue', PART_TIME: 'amber', FULL_TIME: 'green', RESEARCH: 'purple' };

  const load = () => {
    studentAPI.getInternships()
      .then(r => setInternships(r.data.internships))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openAdd  = () => { setEditItem(null); setForm({ type: 'INTERNSHIP' }); setModal(true); };
  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      ...item,
      startDate: item.startDate?.split('T')[0] || '',
      endDate:   item.endDate?.split('T')[0]   || '',
    });
    setModal(true);
  };
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.companyName || !form.role || !form.location || !form.startDate || !form.type) {
      return toast.error('Company name, role, location, start date and type are required');
    }
    setSaving(true);
    try {
      if (editItem) {
        await studentAPI.updateInternship(editItem.id, form);
        toast.success('Internship updated');
      } else {
        await studentAPI.addInternship(form);
        toast.success('Internship added');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally { setSaving(false); }
  };

  const deleteItem = async (id) => {
    if (!confirm('Delete this internship record?')) return;
    try { await studentAPI.deleteInternship(id); toast.success('Deleted'); load(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <SectionHeader
        title="Internships"
        subtitle={`${internships.length} recorded`}
        action={<button onClick={openAdd} className="btn-primary text-sm">+ Add Internship</button>}
      />

      <div className="space-y-4">
        {internships.map((intern, idx) => (
          <motion.div key={intern.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }} className="card-hover p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h3 className="font-display font-semibold text-ink">{intern.role}</h3>
                  <span className={`badge badge-${TYPE_COLORS[intern.type] || 'blue'}`}>{intern.type}</span>
                </div>
                <div className="text-brand-600 text-sm font-medium">{intern.companyName}</div>
                <div className="text-ink-muted text-xs mt-1">
                  {intern.location} · {new Date(intern.startDate).toLocaleDateString('en-IN', { month:'short', year:'numeric' })}
                  {' — '}{intern.endDate ? new Date(intern.endDate).toLocaleDateString('en-IN', { month:'short', year:'numeric' }) : 'Present'}
                </div>
                {intern.stipend && <div className="text-emerald-600 text-xs font-medium mt-1">₹{intern.stipend.toLocaleString()}/month</div>}
                {intern.description && <p className="text-ink-soft text-xs mt-2 line-clamp-2">{intern.description}</p>}
                <div className="flex gap-3 mt-2">
                  {intern.offerLetterUrl && <a href={intern.offerLetterUrl} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline">📄 Offer Letter</a>}
                  {intern.certificateUrl && <a href={intern.certificateUrl} target="_blank" rel="noreferrer" className="text-xs text-emerald-600 hover:underline">🏅 Certificate</a>}
                </div>
              </div>
              <div className="flex gap-1 ml-4 shrink-0">
                <button onClick={() => openEdit(intern)} className="text-xs text-ink-muted hover:text-brand-600 transition-colors px-2 py-1">Edit</button>
                <button onClick={() => deleteItem(intern.id)} className="text-xs text-ink-muted hover:text-red-500 transition-colors px-2 py-1">Delete</button>
              </div>
            </div>
          </motion.div>
        ))}
        {!loading && internships.length === 0 && (
          <div className="text-center py-16 text-ink-muted">
            <div className="text-4xl mb-3">💼</div>
            <div className="font-medium text-ink">No internships added yet</div>
            <div className="text-sm mt-1">Track your industry and research experience here</div>
          </div>
        )}
      </div>

      {/* ── Add / Edit Modal ──────────────────────────────────────────── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
          onClick={() => setModal(false)}>
          <div className="card w-full max-w-xl p-6 shadow-elevated max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg text-ink mb-4">
              {editItem ? 'Edit Internship' : 'Add Internship'}
            </h3>

            <div className="space-y-4">
              {/* F. Internship fields — all per spec */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="field-label">Company Name *</label>
                  <input className="field-input" value={form.companyName || ''} onChange={e => set('companyName', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Role / Position *</label>
                  <input className="field-input" value={form.role || ''} onChange={e => set('role', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Type *</label>
                  <select className="field-input bg-white" value={form.type || 'INTERNSHIP'} onChange={e => set('type', e.target.value)}>
                    {TYPES.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">Location *</label>
                  <input className="field-input" value={form.location || ''} onChange={e => set('location', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Stipend (₹/month)</label>
                  <input type="number" min="0" className="field-input" value={form.stipend || ''} onChange={e => set('stipend', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Start Date *</label>
                  <input type="date" className="field-input" value={form.startDate || ''} onChange={e => set('startDate', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">End Date</label>
                  <input type="date" className="field-input" value={form.endDate || ''} onChange={e => set('endDate', e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="field-label">Description</label>
                  <textarea className="field-input resize-none" rows={3} value={form.description || ''}
                    onChange={e => set('description', e.target.value)}
                    placeholder="Brief description of your role and responsibilities…" />
                </div>
                <div>
                  <FileUploadField
                    label="Offer Letter Upload"
                    type="document"
                    server="sis"
                    value={form.offerLetterUrl || ''}
                    onChange={url => set('offerLetterUrl', url)}
                    note="PDF or image — max 5 MB"
                  />
                </div>
                <div>
                  <FileUploadField
                    label="Certificate Upload"
                    type="document"
                    server="sis"
                    value={form.certificateUrl || ''}
                    onChange={url => set('certificateUrl', url)}
                    note="PDF or image — max 5 MB"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={save} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving...' : editItem ? '💾 Update' : '+ Add Internship'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
