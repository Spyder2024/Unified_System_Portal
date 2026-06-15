import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';

const STEPS = ['Account', 'Identity', 'Contact', 'Professional'];

const DEPARTMENTS = [
  'Administration', 'Accounts', 'Library', 'Computer Center',
  'Examination Cell', 'Sports', 'Maintenance', 'Security',
  'Hostel', 'Canteen', 'Transport', 'Central Facility',
];

const CATEGORIES = [
  ['ADMINISTRATIVE', 'Administrative Staff'],
  ['TECHNICAL',      'Technical Staff'],
  ['LIBRARY',        'Library Staff'],
  ['ACCOUNTS',       'Accounts / Finance'],
  ['SECURITY',       'Security'],
  ['HOUSEKEEPING',   'Housekeeping / Sanitation'],
  ['OTHER',          'Other'],
];

const Field = ({ label, error, children }) => (
  <div>
    <label className="field-label">{label}</label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);
const Input  = (props) => <input  className="field-input" {...props} />;
const Select = ({ children, ...props }) => (
  <select className="field-input bg-white" {...props}>
    <option value="">Select…</option>
    {children}
  </select>
);

export default function StaffRegisterSteps({ onSuccess, onBack }) {
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]   = useState({});

  const [form, setForm] = useState({
    // Account
    email: '', password: '', confirmPassword: '',
    // Identity
    employeeId: '', firstName: '', middleName: '', lastName: '',
    gender: '', dob: '', bloodGroup: '', caste: '', maritalStatus: '',
    // Contact
    phoneNo: '', alternatePhoneNo: '', universityEmail: '', personalEmail: '',
    presentAddress: '', permanentAddress: '',
    // Professional
    department: '', designation: '', category: 'ADMINISTRATIVE',
    dateOfJoining: '', payScale: '', natureOfAppointment: '',
    highestQualification: '', highestQualYear: '',
    misNo: '', gpfNpsNo: '', pfNo: '',
    aadharNo: '', panNo: '',
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.email) e.email = 'Required';
      if (form.password.length < 8) e.password = 'Min 8 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    if (step === 1) {
      if (!form.employeeId) e.employeeId = 'Required';
      if (!form.firstName)  e.firstName  = 'Required';
      if (!form.lastName)   e.lastName   = 'Required';
      if (!form.gender)     e.gender     = 'Required';
      if (!form.dob)        e.dob        = 'Required';
    }
    if (step === 2) {
      if (!form.phoneNo) e.phoneNo = 'Required';
    }
    if (step === 3) {
      if (!form.department)   e.department   = 'Required';
      if (!form.designation)  e.designation  = 'Required';
      if (!form.category)     e.category     = 'Required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const prev = () => setStep(s => s - 1);

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { confirmPassword, ...profileData } = form;
      const res = await authAPI.registerStaff({
        email:    form.email,
        password: form.password,
        role:     'STAFF',
        profile:  profileData,
      });
      onSuccess(res.data.user, res.data.token);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card shadow-elevated p-8 max-h-[90vh] overflow-y-auto">
      <button onClick={onBack} className="text-ink-muted hover:text-ink text-sm mb-6 flex items-center gap-1 transition-colors">
        ← Back to Login
      </button>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-2 ${i <= step ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                i < step ? 'step-complete' : i === step ? 'step-active' : 'step-pending'
              }`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === step ? 'text-ink' : 'text-ink-faint'}`}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px transition-all ${i < step ? 'bg-brand-400' : 'bg-surface-border'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step}
          initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }}
          transition={{ duration: 0.22 }} className="space-y-4">

          {/* ── Step 0: Account ──────────────────────────────────────── */}
          {step === 0 && (
            <>
              <h2 className="font-display font-bold text-xl text-ink">Create Staff Account</h2>
              <p className="text-ink-muted text-sm mb-2">Login credentials for the Staff portal</p>
              <Field label="Email Address *" error={errors.email}>
                <Input type="email" placeholder="staff@university.edu" value={form.email} onChange={e => set('email', e.target.value)} />
              </Field>
              <Field label="Password *" error={errors.password}>
                <Input type="password" placeholder="Minimum 8 characters" value={form.password} onChange={e => set('password', e.target.value)} />
              </Field>
              <Field label="Confirm Password *" error={errors.confirmPassword}>
                <Input type="password" placeholder="Repeat password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
              </Field>
            </>
          )}

          {/* ── Step 1: Identity ─────────────────────────────────────── */}
          {step === 1 && (
            <>
              <h2 className="font-display font-bold text-xl text-ink">Personal Identity</h2>
              <p className="text-ink-muted text-sm mb-2">Official details as per service records</p>
              <Field label="Employee ID *" error={errors.employeeId}>
                <Input placeholder="e.g., EMP-2024-101" value={form.employeeId} onChange={e => set('employeeId', e.target.value)} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="First Name *" error={errors.firstName}>
                  <Input placeholder="First" value={form.firstName} onChange={e => set('firstName', e.target.value)} />
                </Field>
                <Field label="Middle Name">
                  <Input placeholder="Middle" value={form.middleName} onChange={e => set('middleName', e.target.value)} />
                </Field>
                <Field label="Last Name *" error={errors.lastName}>
                  <Input placeholder="Last" value={form.lastName} onChange={e => set('lastName', e.target.value)} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Gender *" error={errors.gender}>
                  <Select value={form.gender} onChange={e => set('gender', e.target.value)}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </Field>
                <Field label="Date of Birth *" error={errors.dob}>
                  <Input type="date" value={form.dob} onChange={e => set('dob', e.target.value)} />
                </Field>
                <Field label="Marital Status">
                  <Select value={form.maritalStatus} onChange={e => set('maritalStatus', e.target.value)}>
                    <option value="SINGLE">Single</option>
                    <option value="MARRIED">Married</option>
                    <option value="DIVORCED">Divorced</option>
                    <option value="WIDOWED">Widowed</option>
                  </Select>
                </Field>
                <Field label="Blood Group">
                  <Select value={form.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}>
                    {['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'].map(b => (
                      <option key={b} value={b}>{b.replace('_POS','+').replace('_NEG','-')}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Caste Category">
                <Select value={form.caste} onChange={e => set('caste', e.target.value)}>
                  {['GENERAL','OBC','SC','ST','NT','EWS'].map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Field>
            </>
          )}

          {/* ── Step 2: Contact ──────────────────────────────────────── */}
          {step === 2 && (
            <>
              <h2 className="font-display font-bold text-xl text-ink">Contact Details</h2>
              <p className="text-ink-muted text-sm mb-2">Phone numbers and addresses</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Mobile Number *" error={errors.phoneNo}>
                  <Input type="tel" placeholder="+91 98765 43210" value={form.phoneNo} onChange={e => set('phoneNo', e.target.value)} />
                </Field>
                <Field label="Alternate Phone">
                  <Input type="tel" placeholder="+91 98765 43211" value={form.alternatePhoneNo} onChange={e => set('alternatePhoneNo', e.target.value)} />
                </Field>
                <Field label="University Email">
                  <Input type="email" placeholder="staff@university.edu" value={form.universityEmail} onChange={e => set('universityEmail', e.target.value)} />
                </Field>
                <Field label="Personal Email">
                  <Input type="email" placeholder="personal@gmail.com" value={form.personalEmail} onChange={e => set('personalEmail', e.target.value)} />
                </Field>
              </div>
              <Field label="Present Address">
                <textarea className="field-input resize-none" rows={2} value={form.presentAddress} onChange={e => set('presentAddress', e.target.value)} />
              </Field>
              <Field label="Permanent Address">
                <textarea className="field-input resize-none" rows={2} value={form.permanentAddress} onChange={e => set('permanentAddress', e.target.value)} />
              </Field>
            </>
          )}

          {/* ── Step 3: Professional ─────────────────────────────────── */}
          {step === 3 && (
            <>
              <h2 className="font-display font-bold text-xl text-ink">Professional Details</h2>
              <p className="text-ink-muted text-sm mb-2">Department, designation and employment info</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Department *" error={errors.department}>
                  <Select value={form.department} onChange={e => set('department', e.target.value)}>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </Select>
                </Field>
                <Field label="Designation *" error={errors.designation}>
                  <Input placeholder="e.g., Senior Clerk, Lab Assistant" value={form.designation} onChange={e => set('designation', e.target.value)} />
                </Field>
                <Field label="Staff Category *" error={errors.category}>
                  <Select value={form.category} onChange={e => set('category', e.target.value)}>
                    {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </Select>
                </Field>
                <Field label="Date of Joining">
                  <Input type="date" value={form.dateOfJoining} onChange={e => set('dateOfJoining', e.target.value)} />
                </Field>
                <Field label="Pay Scale">
                  <Input placeholder="e.g., 7th CPC Level 5" value={form.payScale} onChange={e => set('payScale', e.target.value)} />
                </Field>
                <Field label="Nature of Appointment">
                  <Select value={form.natureOfAppointment} onChange={e => set('natureOfAppointment', e.target.value)}>
                    <option value="Regular">Regular</option>
                    <option value="Contract">Contract</option>
                    <option value="Temporary">Temporary</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Outsourced">Outsourced</option>
                  </Select>
                </Field>
                <Field label="Highest Qualification">
                  <Select value={form.highestQualification} onChange={e => set('highestQualification', e.target.value)}>
                    {['10th','12th','ITI','Diploma','B.A.','B.Com.','B.Sc.','B.E./B.Tech','M.A.','M.Com.','M.Sc.','M.E./M.Tech','MBA','Ph.D'].map(q => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Year of Qualification">
                  <Input type="number" min="1970" max="2030" placeholder="e.g., 2010" value={form.highestQualYear} onChange={e => set('highestQualYear', e.target.value)} />
                </Field>
                <Field label="MIS Number">
                  <Input placeholder="MIS No." value={form.misNo} onChange={e => set('misNo', e.target.value)} />
                </Field>
                <Field label="GPF / NPS Number">
                  <Input placeholder="GPF / NPS No." value={form.gpfNpsNo} onChange={e => set('gpfNpsNo', e.target.value)} />
                </Field>
                <Field label="Aadhaar Number">
                  <Input maxLength={12} placeholder="12-digit Aadhaar" value={form.aadharNo} onChange={e => set('aadharNo', e.target.value)} />
                </Field>
                <Field label="PAN Number">
                  <Input placeholder="ABCDE1234F" value={form.panNo} onChange={e => set('panNo', e.target.value)} />
                </Field>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex gap-3 mt-8">
        {step > 0 && <button onClick={prev} className="btn-ghost flex-1">← Back</button>}
        {step < STEPS.length - 1
          ? <button onClick={next} className="btn-primary flex-1">Continue →</button>
          : <button onClick={submit} disabled={loading} className="btn-primary flex-1">
              {loading ? 'Creating Account...' : '🏢 Complete Registration'}
            </button>
        }
      </div>
    </div>
  );
}
