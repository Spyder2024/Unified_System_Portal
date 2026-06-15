import { prisma } from '../index.js';

const fmt = (date) => date ? new Date(date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—';

/**
 * GET /api/profile/report/pdf
 * Returns a simple HTML page that browsers can Print-to-PDF.
 * jsPDF handles client-side; this endpoint is the server-side fallback.
 */
export const generateProfilePDF = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        faculty: {
          include: {
            qualifications: true,
            experiences:    { orderBy: { startDate: 'desc' } },
            publications:   { orderBy: { year: 'desc' } },
            projects:       true,
            patents:        true,
            events:         { orderBy: { startDate: 'desc' } },
            thesisSupervisions: true,
            memberships:    true,
            awards:         { orderBy: { year: 'desc' } },
          },
        },
      },
    });

    if (!user?.faculty) {
      return res.status(404).json({ error: 'Faculty profile not found' });
    }

    const f = user.faculty;
    const name = [f.firstName, f.middleName, f.lastName].filter(Boolean).join(' ');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Faculty CV — ${name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #1e293b; padding: 32px; max-width: 900px; margin: auto; }
    h1 { font-size: 22pt; color: #4f46e5; margin-bottom: 4px; }
    .subtitle { font-size: 11pt; color: #64748b; margin-bottom: 20px; }
    .section { margin-top: 20px; }
    .section-title { font-size: 10pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4f46e5; border-bottom: 1.5px solid #e0e7ff; padding-bottom: 4px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 10pt; }
    th { background: #f1f5f9; text-align: left; padding: 6px 8px; font-weight: 600; font-size: 9pt; color: #475569; }
    td { padding: 5px 8px; border-bottom: 1px solid #f1f5f9; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; font-size: 10pt; }
    .label { color: #64748b; }
    .pub-item { margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #f1f5f9; }
    .pub-title { font-weight: 600; }
    .pub-meta { color: #64748b; font-size: 9pt; margin-top: 2px; }
    @media print { body { padding: 0; } button { display: none; } }
  </style>
</head>
<body>
  <div style="background:#4f46e5;color:#fff;padding:24px 32px;margin:-32px -32px 24px;border-radius:0 0 8px 8px">
    <h1 style="color:#fff">${name}</h1>
    <div class="subtitle" style="color:#c7d2fe">${f.designation || ''} · ${f.department || ''}</div>
    <div style="font-size:10pt;color:#e0e7ff;margin-top:4px">
      Emp ID: ${f.employeeId || '—'} &nbsp;|&nbsp; ${user.email}
    </div>
  </div>

  <div class="section">
    <div class="section-title">Personal Information</div>
    <div class="grid2">
      <div><span class="label">Date of Birth:</span> ${f.dob ? new Date(f.dob).toLocaleDateString('en-IN') : '—'}</div>
      <div><span class="label">Gender:</span> ${f.gender || '—'}</div>
      <div><span class="label">Phone:</span> ${f.phoneNo || '—'}</div>
      <div><span class="label">Specialization:</span> ${f.areaOfSpecialization || '—'}</div>
      <div><span class="label">Highest Qualification:</span> ${f.highestQualification || '—'} (${f.highestQualYear || '—'})</div>
      <div><span class="label">Pay Scale:</span> ${f.payScale || '—'}</div>
      <div><span class="label">Joining Date:</span> ${fmt(f.dateOfJoiningCOEP)}</div>
      <div><span class="label">Nature of Assoc.:</span> ${f.natureOfAssociation || '—'}</div>
    </div>
  </div>

  ${f.qualifications?.length ? `
  <div class="section">
    <div class="section-title">Qualifications</div>
    <table>
      <tr><th>Degree</th><th>University</th><th>Year</th><th>Specialization</th></tr>
      ${f.qualifications.map(q => `<tr><td>${q.degree}</td><td>${q.university}</td><td>${q.yearOfPassing}</td><td>${q.specialization || '—'}</td></tr>`).join('')}
    </table>
  </div>` : ''}

  ${f.experiences?.length ? `
  <div class="section">
    <div class="section-title">Experience</div>
    <table>
      <tr><th>Organization</th><th>Designation</th><th>From</th><th>To</th><th>Type</th></tr>
      ${f.experiences.map(e => `<tr><td>${e.organization}</td><td>${e.designation}</td><td>${fmt(e.startDate)}</td><td>${e.endDate ? fmt(e.endDate) : 'Present'}</td><td>${e.type}</td></tr>`).join('')}
    </table>
  </div>` : ''}

  ${f.publications?.length ? `
  <div class="section">
    <div class="section-title">Publications (${f.publications.length})</div>
    ${f.publications.map((p, i) => `
    <div class="pub-item">
      <div class="pub-title">${i+1}. ${p.title}</div>
      <div class="pub-meta">${p.publicationName} | ${p.year} | ${p.indexing || 'Non-Indexed'}${p.impactFactor ? ` | IF: ${p.impactFactor}` : ''}${p.quartile ? ` | ${p.quartile}` : ''}</div>
    </div>`).join('')}
  </div>` : ''}

  ${f.projects?.length ? `
  <div class="section">
    <div class="section-title">Projects & Grants</div>
    <table>
      <tr><th>Title</th><th>Role</th><th>Agency</th><th>Amount</th><th>Status</th></tr>
      ${f.projects.map(p => `<tr><td>${p.title}</td><td>${p.role}</td><td>${p.fundingAgency || '—'}</td><td>${p.amount ? '₹' + p.amount.toLocaleString() : '—'}</td><td>${p.status}</td></tr>`).join('')}
    </table>
  </div>` : ''}

  ${f.awards?.length ? `
  <div class="section">
    <div class="section-title">Awards & Recognition</div>
    ${f.awards.map(a => `<div style="margin-bottom:6px"><strong>${a.title}</strong> (${a.year}) — ${a.agency}</div>`).join('')}
  </div>` : ''}

  <div style="margin-top:32px;font-size:9pt;color:#94a3b8;text-align:center;border-top:1px solid #e2e8f0;padding-top:12px">
    Generated by UniPortal FIMS · ${new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}
  </div>

  <script>
    // Auto-trigger print dialog for PDF save
    window.onload = () => {
      document.title = 'CV_${name.replace(/\s+/g,'_')}';
      setTimeout(() => window.print(), 600);
    };
  </script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="CV_${name.replace(/\s+/g,'_')}.html"`);
    res.send(html);
  } catch (err) {
    console.error('PDF report error:', err);
    res.status(500).json({ error: 'Failed to generate report' });
  }
};
