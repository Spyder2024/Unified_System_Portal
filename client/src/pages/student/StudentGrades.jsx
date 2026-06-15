import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { studentAPI } from '../../api';
import { SectionHeader, Modal, Badge, EmptyState } from '../../components/common/PageLoader';

const GRADE_MAP = {
  AA: 10, AB: 9, BB: 8, BC: 7, CC: 6, CD: 5, DD: 4, FF: 0,
};

const GradeColor = ({ grade }) => {
  const colors = {
    AA: 'green', AB: 'green', BB: 'blue', BC: 'blue',
    CC: 'amber', CD: 'amber', DD: 'red', FF: 'red',
  };
  return <Badge variant={colors[grade] || 'blue'}>{grade}</Badge>;
};

const SubjectRow = ({ subject }) => (
  <tr>
    <td><span className="font-mono text-xs text-ink-muted">{subject.subjectCode}</span></td>
    <td className="font-medium text-ink/90">{subject.subjectName}</td>
    <td className="text-center">{subject.credits}</td>
    <td className="text-center"><GradeColor grade={subject.gradeObtained} /></td>
    <td className="text-center font-mono text-brand-600">{subject.gradePoints}</td>
  </tr>
);

export default function StudentGrades() {
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedSem, setExpandedSem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editSem, setEditSem] = useState(null);
  const [form, setForm] = useState({ semesterNo: '', academicYear: '', sgpa: '', cgpa: '', totalCredits: 0, earnedCredits: 0, backlogs: 0, subjects: [] });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    studentAPI.getSemesters()
      .then(res => setSemesters(res.data.semesters))
      .catch(() => toast.error('Failed to load grades'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditSem(null);
    setForm({ semesterNo: semesters.length + 1, academicYear: '', sgpa: '', cgpa: '', totalCredits: 0, earnedCredits: 0, backlogs: 0, subjects: [] });
    setModalOpen(true);
  };

  const openEdit = (sem) => {
    setEditSem(sem);
    setForm({ ...sem, subjects: sem.subjects || [] });
    setModalOpen(true);
  };

  const addSubjectRow = () => {
    setForm(p => ({ ...p, subjects: [...p.subjects, { subjectCode: '', subjectName: '', credits: 3, gradeObtained: 'BB', gradePoints: 8 }] }));
  };

  const updateSubject = (i, key, val) => {
    const subs = [...form.subjects];
    subs[i] = { ...subs[i], [key]: val };
    if (key === 'gradeObtained') subs[i].gradePoints = GRADE_MAP[val] || 0;
    setForm(p => ({ ...p, subjects: subs }));
  };

  const removeSubject = (i) => setForm(p => ({ ...p, subjects: p.subjects.filter((_, idx) => idx !== i) }));

  const save = async () => {
    setSaving(true);
    try {
      if (editSem) {
        await studentAPI.updateSemester(editSem.id, form);
        toast.success('Semester updated');
      } else {
        await studentAPI.addSemester(form);
        toast.success('Semester added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <SectionHeader
        title="Academic Grades"
        subtitle="Semester-wise performance record"
        action={<button onClick={openAdd} className="btn-primary text-sm">+ Add Semester</button>}
      />

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
      ) : semesters.length === 0 ? (
        <EmptyState icon="📊" title="No semesters recorded" subtitle="Add your semester results to track academic progress."
          action={<button onClick={openAdd} className="btn-primary">Add First Semester</button>} />
      ) : (
        <div className="space-y-3">
          {semesters.map((sem, idx) => (
            <motion.div key={sem.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
              className="card overflow-hidden">
              {/* Semester Header */}
              <button onClick={() => setExpandedSem(expandedSem === sem.id ? null : sem.id)}
                className="w-full flex items-center gap-4 p-5 hover:bg-surface-muted/50 transition-all text-left">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center font-display font-bold text-brand-600">
                  {sem.semesterNo}
                </div>
                <div className="flex-1">
                  <div className="font-display font-semibold text-ink">Semester {sem.semesterNo}</div>
                  <div className="text-xs text-ink-muted">{sem.academicYear} · {sem.subjects?.length || 0} subjects</div>
                </div>
                <div className="flex items-center gap-6">
                  {sem.sgpa && <div className="text-center"><div className="text-xs text-ink-muted">SGPA</div><div className="font-mono font-bold text-emerald-600">{sem.sgpa.toFixed(2)}</div></div>}
                  {sem.cgpa && <div className="text-center"><div className="text-xs text-ink-muted">CGPA</div><div className="font-mono font-bold text-brand-600">{sem.cgpa.toFixed(2)}</div></div>}
                  {sem.backlogs > 0 && <Badge variant="red">{sem.backlogs} backlog{sem.backlogs > 1 ? 's' : ''}</Badge>}
                  <div className="flex gap-2">
                    <button onClick={e => { e.stopPropagation(); openEdit(sem); }}
                      className="text-xs text-ink-muted/70 hover:text-brand-600 transition-colors px-2 py-1">Edit</button>
                    <span className="text-ink-muted/50">{expandedSem === sem.id ? '▲' : '▼'}</span>
                  </div>
                </div>
              </button>

              {/* Expanded subjects */}
              {expandedSem === sem.id && sem.subjects?.length > 0 && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} className="border-t border-surface-border overflow-x-auto">
                  <table className="w-full data-table">
                    <thead>
                      <tr>
                        <th>Code</th><th>Subject</th><th className="text-center">Credits</th>
                        <th className="text-center">Grade</th><th className="text-center">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sem.subjects.map(s => <SubjectRow key={s.id} subject={s} />)}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={2} className="px-4 py-3 text-xs text-ink-muted">Total</td>
                        <td className="px-4 py-3 text-center font-mono text-ink-soft">{sem.totalCredits}</td>
                        <td /><td />
                      </tr>
                    </tfoot>
                  </table>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Semester Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editSem ? 'Edit Semester' : 'Add Semester'} size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="field-label">Semester No</label>
              <input type="number" className="field-input" value={form.semesterNo} onChange={e => setForm(p => ({ ...p, semesterNo: parseInt(e.target.value) }))} />
            </div>
            <div>
              <label className="field-label">Academic Year</label>
              <input className="field-input" placeholder="2023-24" value={form.academicYear} onChange={e => setForm(p => ({ ...p, academicYear: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">SGPA</label>
              <input type="number" step="0.01" min="0" max="10" className="field-input" value={form.sgpa} onChange={e => setForm(p => ({ ...p, sgpa: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">CGPA</label>
              <input type="number" step="0.01" min="0" max="10" className="field-input" value={form.cgpa} onChange={e => setForm(p => ({ ...p, cgpa: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Total Credits</label>
              <input type="number" className="field-input" value={form.totalCredits} onChange={e => setForm(p => ({ ...p, totalCredits: parseInt(e.target.value) }))} />
            </div>
            <div>
              <label className="field-label">Earned Credits</label>
              <input type="number" className="field-input" value={form.earnedCredits} onChange={e => setForm(p => ({ ...p, earnedCredits: parseInt(e.target.value) }))} />
            </div>
            <div>
              <label className="field-label">Backlogs</label>
              <input type="number" className="field-input" value={form.backlogs} onChange={e => setForm(p => ({ ...p, backlogs: parseInt(e.target.value) }))} />
            </div>
          </div>

          {/* Subjects */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="field-label mb-0">Subjects</label>
              <button onClick={addSubjectRow} className="text-xs text-brand-600 hover:text-brand-600 transition-colors">+ Add Subject</button>
            </div>
            {form.subjects.length === 0 ? (
              <div className="text-center py-6 text-ink-muted/70 text-sm border border-dashed border-surface-border rounded-xl">
                No subjects. Click "+ Add Subject" to begin.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {form.subjects.map((s, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <input className="field-input col-span-2 text-xs" placeholder="Code" value={s.subjectCode} onChange={e => updateSubject(i, 'subjectCode', e.target.value)} />
                    <input className="field-input col-span-4 text-xs" placeholder="Subject Name" value={s.subjectName} onChange={e => updateSubject(i, 'subjectName', e.target.value)} />
                    <input type="number" className="field-input col-span-1 text-xs" placeholder="Cr" value={s.credits} onChange={e => updateSubject(i, 'credits', e.target.value)} />
                    <select className="field-input col-span-2 text-xs bg-surface-muted" value={s.gradeObtained} onChange={e => updateSubject(i, 'gradeObtained', e.target.value)}>
                      {Object.keys(GRADE_MAP).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <div className="col-span-2 text-center font-mono text-brand-600 text-sm">{s.gradePoints}</div>
                    <button onClick={() => removeSubject(i)} className="col-span-1 text-red-500/50 hover:text-red-500 text-xs transition-colors">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-ghost flex-1">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editSem ? 'Update Semester' : 'Add Semester'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
