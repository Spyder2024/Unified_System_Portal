import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';

const STEPS = ['Account', 'Identity', 'Contact', 'Professional', 'Documents'];
const DEPARTMENTS = ['Computer Engineering','Information Technology','Electronics & TC','Mechanical Engineering','Civil Engineering','Electrical Engineering','Mathematics','Physics','Chemistry','Humanities'];
const DESIGNATIONS = ['Assistant Professor','Associate Professor','Professor','HOD','Dean','Director','Lecturer','Visiting Faculty'];
const QUALIFICATIONS = ['B.E./B.Tech','M.E./M.Tech','MBA','MCA','Ph.D','Post-Doctoral'];

const Field = ({ label, error, required, children }) => (
  <div>
    <label className="field-label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1">⚠ {error}</p>}
  </div>
);
const Input = (props) => <input className="field-input" {...props} />;
const Sel = ({ options, ...props }) => (
  <select className="field-input bg-white" {...props}>
    <option value="">Select...</option>
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);

export default function FacultyRegisterSteps({ onSuccess, onBack }) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    email: '', password: '', confirmPassword: '',
    employeeId: '', firstName: '', middleName: '', lastName: '',
    spouseName: '', motherName: '', gender: '', dob: '',
    bloodGroup: '', caste: '', maritalStatus: '',
    phoneNo: '', intercomNo: '', universityEmail: '', gmail: '',
    generalAddress: '', presentAddress: '', permanentAddress: '',
    department: '', designation: '', areaOfSpecialization: '',
    highestQualification: '', highestQualYear: '',
    dateOfJoiningInitial: '', dateOfJoiningCOEP: '',
    payScale: '', natureOfAssociation: '', contractType: '',
    designationAtJoining: '',
    misNo: '', aicteId: '', dteId: '', gpfNpsNo: '',
    aadharNo: '', panNo: '', epicNo: '', passportNo: '', apaarId: '',
  });

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.email.includes('@')) e.email = 'Valid email required';
      if (form.password.length < 8) e.password = 'Min 8 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    if (step === 1) {
      if (!form.employeeId.trim()) e.employeeId = 'Required';
      if (!form.firstName.trim()) e.firstName = 'Required';
      if (!form.lastName.trim()) e.lastName = 'Required';
      if (!form.gender) e.gender = 'Required';
      if (!form.dob) e.dob = 'Required';
    }
    if (step === 2) { if (!form.phoneNo.trim()) e.phoneNo = 'Required'; }
    if (step === 3) {
      if (!form.department) e.department = 'Required';
      if (!form.designation) e.designation = 'Required';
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
      const profile = {
        employeeId: form.employeeId.trim(),
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim() || undefined,
        lastName: form.lastName.trim(),
        spouseName: form.spouseName.trim() || undefined,
        motherName: form.motherName.trim() || undefined,
        gender: form.gender,
        dob: form.dob,
        bloodGroup: form.bloodGroup || undefined,
        caste: form.caste || undefined,
        maritalStatus: form.maritalStatus || undefined,
        phoneNo: form.phoneNo.trim(),
        intercomNo: form.intercomNo.trim() || undefined,
        universityEmail: form.universityEmail.trim() || form.email.trim(),
        gmail: form.gmail.trim() || undefined,
        generalAddress: form.generalAddress.trim() || undefined,
        presentAddress: form.presentAddress.trim() || undefined,
        permanentAddress: form.permanentAddress.trim() || undefined,
        department: form.department,
        designation: form.designation,
        areaOfSpecialization: form.areaOfSpecialization.trim() || undefined,
        highestQualification: form.highestQualification || undefined,
        highestQualYear: form.highestQualYear ? parseInt(form.highestQualYear) : undefined,
        dateOfJoiningInitial: form.dateOfJoiningInitial || undefined,
        dateOfJoiningCOEP: form.dateOfJoiningCOEP || undefined,
        payScale: form.payScale.trim() || undefined,
        natureOfAssociation: form.natureOfAssociation || undefined,
        contractType: form.contractType.trim() || undefined,
        designationAtJoining: form.designationAtJoining.trim() || undefined,
        misNo: form.misNo.trim() || undefined,
        aicteId: form.aicteId.trim() || undefined,
        dteId: form.dteId.trim() || undefined,
        gpfNpsNo: form.gpfNpsNo.trim() || undefined,
        aadharNo: form.aadharNo.trim() || undefined,
        panNo: form.panNo.trim() || undefined,
        epicNo: form.epicNo.trim() || undefined,
        passportNo: form.passportNo.trim() || undefined,
        apaarId: form.apaarId.trim() || undefined,
      };
      const res = await authAPI.registerFaculty({ email: form.email.trim(), password: form.password, role: 'FACULTY', profile });
      onSuccess(res.data.user, res.data.token);
    } catch (err) {
      const serverError = err.response?.data?.error || err.response?.data?.details || err.message || 'Registration failed';
      toast.error(serverError);
      console.error('FIMS Registration error:', err.response?.data || err);
    } finally { setLoading(false); }
  };

  return (
    <div className="card shadow-elevated p-8 max-h-[90vh] overflow-y-auto">
      <button onClick={onBack} className="text-ink-muted hover:text-ink text-sm mb-5 flex items-center gap-1 transition-colors">← Back to login</button>

      {/* Stepper */}
      <div className="flex items-center gap-1 mb-8 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-1.5 shrink-0 ${i <= step ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${i < step ? 'step-complete' : i === step ? 'step-active' : 'step-pending'}`}>{i < step ? '✓' : i+1}</div>
              <span className={`text-xs font-display font-semibold hidden sm:block ${i === step ? 'text-ink' : 'text-ink-muted'}`}>{s}</span>
            </div>
            {i < STEPS.length-1 && <div className={`flex-1 h-px min-w-[10px] ${i < step ? 'bg-brand-400' : 'bg-surface-border'}`} />}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-4">

          {step === 0 && <>
            <h2 className="section-title mb-1">Create Faculty Account</h2>
            <p className="section-subtitle mb-4">Login credentials for the Faculty Portal</p>
            <Field label="Email" error={errors.email} required><Input type="email" placeholder="faculty@university.edu" value={form.email} onChange={e => set('email', e.target.value)} /></Field>
            <Field label="Password" error={errors.password} required><Input type="password" placeholder="Min. 8 characters" value={form.password} onChange={e => set('password', e.target.value)} /></Field>
            <Field label="Confirm Password" error={errors.confirmPassword} required><Input type="password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} /></Field>
          </>}

          {step === 1 && <>
            <h2 className="section-title mb-1">Personal Identity</h2>
            <p className="section-subtitle mb-4">Official identity as per service records</p>
            <Field label="Employee ID" error={errors.employeeId} required><Input placeholder="EMP-2024-001" value={form.employeeId} onChange={e => set('employeeId', e.target.value)} /></Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="First Name" error={errors.firstName} required><Input placeholder="First" value={form.firstName} onChange={e => set('firstName', e.target.value)} /></Field>
              <Field label="Middle Name"><Input placeholder="Middle" value={form.middleName} onChange={e => set('middleName', e.target.value)} /></Field>
              <Field label="Last Name" error={errors.lastName} required><Input placeholder="Last" value={form.lastName} onChange={e => set('lastName', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Spouse Name"><Input value={form.spouseName} onChange={e => set('spouseName', e.target.value)} /></Field>
              <Field label="Mother's Name"><Input value={form.motherName} onChange={e => set('motherName', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Gender" error={errors.gender} required><Sel options={['MALE','FEMALE','OTHER']} value={form.gender} onChange={e => set('gender', e.target.value)} /></Field>
              <Field label="Date of Birth" error={errors.dob} required><Input type="date" value={form.dob} onChange={e => set('dob', e.target.value)} /></Field>
              <Field label="Marital Status"><Sel options={['SINGLE','MARRIED','DIVORCED','WIDOWED']} value={form.maritalStatus} onChange={e => set('maritalStatus', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Blood Group"><Sel options={['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG']} value={form.bloodGroup} onChange={e => set('bloodGroup', e.target.value)} /></Field>
              <Field label="Caste"><Sel options={['GENERAL','OBC','SC','ST','NT','EWS']} value={form.caste} onChange={e => set('caste', e.target.value)} /></Field>
            </div>
          </>}

          {step === 2 && <>
            <h2 className="section-title mb-1">Contact Details</h2>
            <p className="section-subtitle mb-4">Phone numbers, email and address</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone Number" error={errors.phoneNo} required><Input type="tel" placeholder="+91 9999999999" value={form.phoneNo} onChange={e => set('phoneNo', e.target.value)} /></Field>
              <Field label="Intercom No."><Input placeholder="e.g. 2042" value={form.intercomNo} onChange={e => set('intercomNo', e.target.value)} /></Field>
              <Field label="University Email"><Input type="email" value={form.universityEmail} onChange={e => set('universityEmail', e.target.value)} /></Field>
              <Field label="Personal Gmail"><Input type="email" value={form.gmail} onChange={e => set('gmail', e.target.value)} /></Field>
            </div>
            <Field label="Present Address"><textarea className="field-input resize-none" rows={2} value={form.presentAddress} onChange={e => set('presentAddress', e.target.value)} /></Field>
            <Field label="Permanent Address"><textarea className="field-input resize-none" rows={2} value={form.permanentAddress} onChange={e => set('permanentAddress', e.target.value)} /></Field>
          </>}

          {step === 3 && <>
            <h2 className="section-title mb-1">Professional Details</h2>
            <p className="section-subtitle mb-4">Department, designation and employment</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Department" error={errors.department} required><Sel options={DEPARTMENTS} value={form.department} onChange={e => set('department', e.target.value)} /></Field>
              <Field label="Designation" error={errors.designation} required><Sel options={DESIGNATIONS} value={form.designation} onChange={e => set('designation', e.target.value)} /></Field>
            </div>
            <Field label="Area of Specialization"><Input placeholder="e.g. Machine Learning, VLSI Design" value={form.areaOfSpecialization} onChange={e => set('areaOfSpecialization', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Highest Qualification"><Sel options={QUALIFICATIONS} value={form.highestQualification} onChange={e => set('highestQualification', e.target.value)} /></Field>
              <Field label="Year"><Input type="number" min="1970" max="2030" value={form.highestQualYear} onChange={e => set('highestQualYear', e.target.value)} /></Field>
              <Field label="Date of Initial Joining"><Input type="date" value={form.dateOfJoiningInitial} onChange={e => set('dateOfJoiningInitial', e.target.value)} /></Field>
              <Field label="Date of Joining (COEP)"><Input type="date" value={form.dateOfJoiningCOEP} onChange={e => set('dateOfJoiningCOEP', e.target.value)} /></Field>
              <Field label="Nature of Association">
                <select className="field-input bg-white" value={form.natureOfAssociation} onChange={e => set('natureOfAssociation', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="REGULAR">Regular</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="VISITING">Visiting</option>
                  <option value="ADJUNCT">Adjunct</option>
                </select>
              </Field>
              <Field label="Pay Scale"><Input placeholder="7th CPC Level 10" value={form.payScale} onChange={e => set('payScale', e.target.value)} /></Field>
            </div>
          </>}

          {step === 4 && <>
            <h2 className="section-title mb-1">Official IDs & Documents</h2>
            <p className="section-subtitle mb-4">Government and professional identification numbers</p>
            <div className="grid grid-cols-2 gap-3">
              {[['MIS Number','misNo'],['AICTE Faculty ID','aicteId'],['DTE ID','dteId'],['GPF / NPS No.','gpfNpsNo'],['Aadhaar No.','aadharNo'],['PAN No.','panNo'],['EPIC (Voter ID)','epicNo'],['Passport No.','passportNo']].map(([label, key]) => (
                <Field key={key} label={label}><Input value={form[key]} onChange={e => set(key, e.target.value)} /></Field>
              ))}
            </div>
            <Field label="APAAR ID"><Input placeholder="Academic Bank of Credits ID" value={form.apaarId} onChange={e => set('apaarId', e.target.value)} /></Field>
          </>}
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-3 mt-8">
        {step > 0 && <button onClick={prev} className="btn-ghost flex-1">← Back</button>}
        {step < STEPS.length - 1
          ? <button onClick={next} className="btn-primary flex-1">Continue →</button>
          : <button onClick={submit} disabled={loading} className="btn-primary flex-1">
              {loading ? <><span className="animate-spin">⟳</span> Creating...</> : '🏛️ Complete Registration'}
            </button>
        }
      </div>
    </div>
  );
}
