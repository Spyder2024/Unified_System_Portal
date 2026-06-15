import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';

const STEPS = ['Account', 'Identity', 'Contact', 'Academic'];
const DEPARTMENTS = ['Computer Engineering','Information Technology','Electronics & TC','Mechanical Engineering','Civil Engineering','Electrical Engineering','Instrumentation Engineering'];
const BLOOD_GROUPS = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
const PROGRAMS = ['BTECH','MTECH','PHD','DIPLOMA','MBA'];
const CASTES = ['GENERAL','OBC','SC','ST','NT','EWS'];

const Field = ({ label, error, required, children }) => (
  <div>
    <label className="field-label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1 flex items-center gap-1">⚠ {error}</p>}
  </div>
);
const Input = (props) => <input className="field-input" {...props} />;
const Select = ({ options, placeholder = 'Select...', ...props }) => (
  <select className="field-input bg-white" {...props}>
    <option value="">{placeholder}</option>
    {options.map(o => typeof o === 'string'
      ? <option key={o} value={o}>{o.replace('_POS','+').replace('_NEG','-')}</option>
      : <option key={o.value} value={o.value}>{o.label}</option>
    )}
  </select>
);

export default function StudentRegisterSteps({ onSuccess, onBack }) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    email: '', password: '', confirmPassword: '',
    rollNo: '', firstName: '', middleName: '', lastName: '',
    gender: '', dob: '', bloodGroup: '', caste: '',
    contactNo: '', parentContactNo: '', personalEmail: '',
    address: '', permanentAddress: '',
    department: '', program: '',
    admissionYear: String(new Date().getFullYear()),
    expectedGraduationYear: String(new Date().getFullYear() + 4),
    aadharNo: '',
  });

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.email.includes('@')) e.email = 'Enter a valid email';
      if (form.password.length < 8) e.password = 'Minimum 8 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    if (step === 1) {
      if (!form.rollNo.trim()) e.rollNo = 'Required';
      if (!form.firstName.trim()) e.firstName = 'Required';
      if (!form.lastName.trim()) e.lastName = 'Required';
      if (!form.gender) e.gender = 'Select gender';
      if (!form.dob) e.dob = 'Select date of birth';
    }
    if (step === 2) {
      if (!form.contactNo.trim()) e.contactNo = 'Required';
      if (!form.parentContactNo.trim()) e.parentContactNo = 'Required';
      if (!form.address.trim()) e.address = 'Required';
    }
    if (step === 3) {
      if (!form.department) e.department = 'Select department';
      if (!form.program) e.program = 'Select program';
      if (!form.admissionYear) e.admissionYear = 'Required';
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
      const res = await authAPI.registerStudent({
        email: form.email.trim(),
        password: form.password,
        role: 'STUDENT',
        profile: {
          rollNo: form.rollNo.trim(),
          firstName: form.firstName.trim(),
          middleName: form.middleName.trim() || undefined,
          lastName: form.lastName.trim(),
          gender: form.gender,
          dob: form.dob,
          bloodGroup: form.bloodGroup || undefined,
          caste: form.caste || undefined,
          contactNo: form.contactNo.trim(),
          parentContactNo: form.parentContactNo.trim(),
          personalEmail: form.personalEmail.trim() || form.email.trim(),
          address: form.address.trim(),
          permanentAddress: form.permanentAddress.trim() || undefined,
          department: form.department,
          program: form.program,
          admissionYear: form.admissionYear,
          expectedGraduationYear: form.expectedGraduationYear,
          aadharNo: form.aadharNo.trim() || undefined,
        },
      });
      onSuccess(res.data.user, res.data.token);
    } catch (err) {
      const serverError = err.response?.data?.error || err.response?.data?.details || err.message || 'Registration failed';
      toast.error(serverError);
      console.error('Registration error:', err.response?.data || err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card shadow-elevated p-8 max-h-[90vh] overflow-y-auto">
      <button onClick={onBack} className="text-ink-muted hover:text-ink text-sm mb-5 flex items-center gap-1 transition-colors">
        ← Back to login
      </button>

      {/* Stepper */}
      <div className="flex items-center gap-1.5 mb-8 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-1.5 shrink-0 transition-opacity ${i <= step ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold font-mono transition-all duration-200 ${
                i < step ? 'step-complete' : i === step ? 'step-active' : 'step-pending'
              }`}>{i < step ? '✓' : i + 1}</div>
              <span className={`text-xs font-display font-semibold hidden sm:block ${i === step ? 'text-ink' : 'text-ink-muted'}`}>{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`flex-1 h-px min-w-[12px] transition-all ${i < step ? 'bg-brand-400' : 'bg-surface-border'}`} />}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}
          transition={{ duration: 0.2 }} className="space-y-4">

          {step === 0 && <>
            <h2 className="section-title mb-1">Create Account</h2>
            <p className="section-subtitle mb-4">Your login credentials for the Student Portal</p>
            <Field label="University Email" error={errors.email} required><Input type="email" placeholder="rollno@university.edu" value={form.email} onChange={e => set('email', e.target.value)} /></Field>
            <Field label="Password" error={errors.password} required><Input type="password" placeholder="Minimum 8 characters" value={form.password} onChange={e => set('password', e.target.value)} /></Field>
            <Field label="Confirm Password" error={errors.confirmPassword} required><Input type="password" placeholder="Repeat password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} /></Field>
          </>}

          {step === 1 && <>
            <h2 className="section-title mb-1">Personal Identity</h2>
            <p className="section-subtitle mb-4">Official details as per university records</p>
            <Field label="Roll Number" error={errors.rollNo} required><Input placeholder="e.g. 21CS001" value={form.rollNo} onChange={e => set('rollNo', e.target.value)} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="First Name" error={errors.firstName} required><Input placeholder="First" value={form.firstName} onChange={e => set('firstName', e.target.value)} /></Field>
              <Field label="Middle Name"><Input placeholder="Middle" value={form.middleName} onChange={e => set('middleName', e.target.value)} /></Field>
              <Field label="Last Name" error={errors.lastName} required><Input placeholder="Last" value={form.lastName} onChange={e => set('lastName', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Gender" error={errors.gender} required>
                <Select options={['MALE','FEMALE','OTHER']} value={form.gender} onChange={e => set('gender', e.target.value)} />
              </Field>
              <Field label="Date of Birth" error={errors.dob} required><Input type="date" value={form.dob} onChange={e => set('dob', e.target.value)} /></Field>
              <Field label="Blood Group">
                <Select options={BLOOD_GROUPS} value={form.bloodGroup} onChange={e => set('bloodGroup', e.target.value)} />
              </Field>
              <Field label="Caste Category">
                <Select options={CASTES} value={form.caste} onChange={e => set('caste', e.target.value)} />
              </Field>
            </div>
          </>}

          {step === 2 && <>
            <h2 className="section-title mb-1">Contact Details</h2>
            <p className="section-subtitle mb-4">How we reach you and your family</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mobile Number" error={errors.contactNo} required><Input type="tel" placeholder="+91 9999999999" value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></Field>
              <Field label="Parent's Mobile" error={errors.parentContactNo} required><Input type="tel" placeholder="+91 9999999999" value={form.parentContactNo} onChange={e => set('parentContactNo', e.target.value)} /></Field>
            </div>
            <Field label="Personal Email"><Input type="email" placeholder="personal@gmail.com" value={form.personalEmail} onChange={e => set('personalEmail', e.target.value)} /></Field>
            <Field label="Current Address" error={errors.address} required>
              <textarea className="field-input resize-none" rows={3} placeholder="Current residential address" value={form.address} onChange={e => set('address', e.target.value)} />
            </Field>
            <Field label="Permanent Address">
              <textarea className="field-input resize-none" rows={2} placeholder="Permanent address (if different)" value={form.permanentAddress} onChange={e => set('permanentAddress', e.target.value)} />
            </Field>
          </>}

          {step === 3 && <>
            <h2 className="section-title mb-1">Academic Details</h2>
            <p className="section-subtitle mb-4">Programme and enrollment information</p>
            <Field label="Department" error={errors.department} required>
              <Select options={DEPARTMENTS} value={form.department} onChange={e => set('department', e.target.value)} />
            </Field>
            <Field label="Program" error={errors.program} required>
              <Select options={PROGRAMS} value={form.program} onChange={e => set('program', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Admission Year" error={errors.admissionYear} required><Input type="number" min="2000" max="2030" value={form.admissionYear} onChange={e => set('admissionYear', e.target.value)} /></Field>
              <Field label="Expected Graduation"><Input type="number" min="2000" max="2035" value={form.expectedGraduationYear} onChange={e => set('expectedGraduationYear', e.target.value)} /></Field>
            </div>
            <Field label="Aadhaar Number"><Input placeholder="12-digit Aadhaar" maxLength={12} value={form.aadharNo} onChange={e => set('aadharNo', e.target.value)} /></Field>
          </>}
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-3 mt-8">
        {step > 0 && <button onClick={prev} className="btn-ghost flex-1">← Back</button>}
        {step < STEPS.length - 1
          ? <button onClick={next} className="btn-primary flex-1">Continue →</button>
          : <button onClick={submit} disabled={loading} className="btn-primary flex-1">
              {loading ? <><span className="animate-spin">⟳</span> Creating...</> : '🎓 Complete Registration'}
            </button>
        }
      </div>
    </div>
  );
}
