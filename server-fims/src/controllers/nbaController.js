/**
 * NBA Report Controller — Criterion 4: Faculty Information and Contributions
 * Tables B.4, B.4.1, B.4.1.1, B.4.2, B.4.3, B.4.4, B.4.7
 * from UG-Eng-SAR-Tier-I format.
 */
import { prisma } from '../index.js';

const THIS_YEAR = new Date().getFullYear();
const MONTH     = new Date().getMonth();
const CAY_START = MONTH >= 6 ? THIS_YEAR : THIS_YEAR - 1;
const yrLabel   = (y) => `${y}-${String(y + 1).slice(-2)}`;

// Designation tiers for cadre proportion
const isFacultyF1 = (d) => ['Professor','HOD','Dean','Director'].includes(d);
const isFacultyF2 = (d) => ['Associate Professor'].includes(d);
const isFacultyF3 = (d) => ['Assistant Professor','Lecturer','Visiting Faculty'].includes(d);

export const getNBAFacultyReport = async (req, res) => {
  try {
    const { department } = req.query;
    const baseWhere = department ? { department } : {};

    // ── Table B.4 — Master Faculty List ──────────────────────────────────────
    const allFaculty = await prisma.facultyProfile.findMany({
      where: baseWhere,
      include: {
        qualifications:   true,
        publications:     true,
        thesisSupervisions: true,
        events:           true,
      },
      orderBy: { lastName: 'asc' },
    });

    const tableB4 = allFaculty.map(f => ({
      name:              `${f.firstName} ${f.middleName || ''} ${f.lastName}`.trim(),
      qualification:     f.highestQualification || '—',
      designation:       f.designation,
      department:        f.department,
      specialization:    f.areaOfSpecialization || '—',
      dateJoining:       f.dateOfJoiningCOEP
                           ? new Date(f.dateOfJoiningCOEP).toLocaleDateString('en-IN') : '—',
      dateDesignatedProf: f.professorDesignDate
                           ? new Date(f.professorDesignDate).toLocaleDateString('en-IN') : '—',
      currentlyAssociated: f.currentlyAssociated !== false ? 'Y' : 'N',
      dateLeaving:       f.dateOfLeaving
                           ? new Date(f.dateOfLeaving).toLocaleDateString('en-IN') : '—',
      natureAssociation: f.natureOfAssociation || '—',
      publications:      f.publications.length,
      phdGuided:         f.thesisSupervisions.filter(t => t.program === 'Ph.D' && t.status === 'Completed').length,
      highestDegree:     f.highestQualification || '—',
      highestDegreeYear: f.highestQualYear || '—',
      employeeId:        f.employeeId,
    }));

    // ── Per-year faculty counts (CAY, CAYm1, CAYm2) ───────────────────────────
    const yearKeys = [CAY_START, CAY_START - 1, CAY_START - 2];

    // Faculty active in a given year = joined before year-end, not left before year-start
    const facultyInYear = (year) => allFaculty.filter(f => {
      const joined = f.dateOfJoiningCOEP ? new Date(f.dateOfJoiningCOEP).getFullYear() : 9999;
      const left   = f.dateOfLeaving     ? new Date(f.dateOfLeaving).getFullYear()     : 9999;
      return joined <= year + 1 && left >= year;
    });

    // ── Table B.4.1 — SFR ────────────────────────────────────────────────────
    // Note: student counts would come from SIS. We estimate from FIMS faculty side.
    // Admin should supply student counts. We compute F for each year.
    const sfrData = yearKeys.map(year => {
      const fActive    = facultyInYear(year);
      const F          = fActive.length;
      return { year: yrLabel(year), F, SFR_F: F, note: 'Student count needed from SIS for full SFR' };
    });

    // ── Table B.4.1.1 — Regular vs Contractual ────────────────────────────────
    const tableB411 = yearKeys.map(year => {
      const fActive  = facultyInYear(year);
      const regular  = fActive.filter(f => f.natureOfAssociation === 'REGULAR').length;
      const contract = fActive.filter(f => f.natureOfAssociation !== 'REGULAR').length;
      return { year: yrLabel(year), regular, contract, total: fActive.length };
    });

    // ── Table B.4.2 — Cadre Proportion ───────────────────────────────────────
    // Reference ratio 1(F1):2(F2):6(F3). Required faculty = N/20 where N = students
    // We compute Available F1/F2/F3 from current faculty designations
    const avgF = Math.round(tableB411.reduce((s, r) => s + r.total, 0) / 3);
    // Required based on 20:1 ratio: RF = S/20 (S estimated)
    const buildCadreYear = (year) => {
      const fActive = facultyInYear(year);
      const RF      = Math.ceil(fActive.length * 1.0); // approximate; actual = students/20
      const RF1 = Math.ceil(RF / 9);
      const RF2 = Math.ceil(2 * RF / 9);
      const RF3 = Math.ceil(6 * RF / 9);
      const AF1 = fActive.filter(f => isFacultyF1(f.designation)).length;
      const AF2 = fActive.filter(f => isFacultyF2(f.designation)).length;
      const AF3 = fActive.filter(f => isFacultyF3(f.designation)).length;
      return { year: yrLabel(year), RF1, AF1, RF2, AF2, RF3, AF3 };
    };
    const tableB42 = yearKeys.map(buildCadreYear);
    const avgAF1 = tableB42.reduce((s, r) => s + r.AF1, 0) / 3;
    const avgRF1 = tableB42.reduce((s, r) => s + r.RF1, 0) / 3 || 1;
    const avgAF2 = tableB42.reduce((s, r) => s + r.AF2, 0) / 3;
    const avgRF2 = tableB42.reduce((s, r) => s + r.RF2, 0) / 3 || 1;
    const avgAF3 = tableB42.reduce((s, r) => s + r.AF3, 0) / 3;
    const avgRF3 = tableB42.reduce((s, r) => s + r.RF3, 0) / 3 || 1;
    const cadreScore = Math.min(10,
      +((avgAF1 / avgRF1 + (avgAF2 / avgRF2) * 0.6 + (avgAF3 / avgRF3) * 0.4) * 5).toFixed(2));

    // ── Table B.4.3 — Faculty Qualification (FQ) ─────────────────────────────
    const buildFQYear = (year) => {
      const fActive = facultyInYear(year);
      const F       = fActive.length || 1;
      const X       = fActive.filter(f => f.highestQualification?.includes('Ph.D')).length;
      const Y       = fActive.filter(f => f.highestQualification?.includes('M.')).length;
      const FQ      = +((10 * X + 4 * Y) / F).toFixed(3);
      return { year: yrLabel(year), X, Y, F, FQ };
    };
    const tableB43    = yearKeys.map(buildFQYear);
    const avgFQ       = tableB43.reduce((s, r) => s + r.FQ, 0) / 3;
    const fqMarks     = Math.min(10, +avgFQ.toFixed(2));

    // ── Table B.4.4 — Faculty Retention ──────────────────────────────────────
    const baseYearFaculty = facultyInYear(CAY_START - 2);
    const cayFaculty      = facultyInYear(CAY_START);
    const retainedIDs     = new Set(cayFaculty.map(f => f.id));
    const retained        = baseYearFaculty.filter(f => retainedIDs.has(f.id)).length;
    const retentionPct    = baseYearFaculty.length > 0
      ? +(retained / baseYearFaculty.length * 100).toFixed(1) : 0;
    const retentionMarks  = retentionPct >= 90 ? 5 : retentionPct >= 75 ? 4 :
                            retentionPct >= 60 ? 3 : retentionPct >= 50 ? 2 : 0;

    // ── Table B.4.7 — FDP Participation ──────────────────────────────────────
    // Events with type FDP, Workshop, STTC = faculty development
    const fdpYears = [CAY_START - 1, CAY_START - 2, CAY_START - 3];
    const fdpData  = [];
    for (const f of allFaculty) {
      const row = { name: `${f.firstName} ${f.lastName}` };
      let sum = 0;
      fdpYears.forEach(y => {
        const pts = f.events
          .filter(e => {
            const yr = e.startDate ? new Date(e.startDate).getFullYear() : 0;
            return yr === y && ['FDP','Workshop','Seminar','STTC','Training'].includes(e.type);
          })
          .reduce((s, e) => s + ((e.durationDays || 1) >= 5 ? 5 : 3), 0);
        row[`CAYm${CAY_START - y}`] = Math.min(5, pts);
        sum += Math.min(5, pts);
      });
      row.sum = sum;
      fdpData.push(row);
    }
    const totalFDPSum = fdpData.reduce((s, r) => s + r.sum, 0);
    const RF_approx   = avgF || 1;
    const fdpMarks    = Math.min(10, +(2 * (totalFDPSum / (0.5 * RF_approx))).toFixed(2));

    // ── Summary ───────────────────────────────────────────────────────────────
    res.json({
      generatedAt: new Date().toISOString(),
      department:  department || 'All',
      CAY:         yrLabel(CAY_START),
      tables: {
        B4:    { label: 'Table B.4 – Faculty Master List', data: tableB4 },
        B4_1:  { label: 'Table B.4.1 – Student-Faculty Ratio (F count)', data: sfrData },
        B4_1_1:{ label: 'Table B.4.1.1 – Regular vs Contractual Faculty', data: tableB411 },
        B4_2:  { label: 'Table B.4.2 – Faculty Cadre Proportion',
                 data: tableB42, avgAF1, avgRF1, avgAF2, avgRF2, avgAF3, avgRF3,
                 marks: cadreScore },
        B4_3:  { label: 'Table B.4.3 – Faculty Qualification (FQ)',
                 data: tableB43, averageFQ: +avgFQ.toFixed(3), marks: fqMarks },
        B4_4:  { label: 'Table B.4.4 – Faculty Retention',
                 baseYear: yrLabel(CAY_START - 2),
                 baseCount: baseYearFaculty.length,
                 retained, retentionPct,
                 marks: retentionMarks },
        B4_7:  { label: 'Table B.4.7 – FDP/Training Participation',
                 data: fdpData, totalSum: totalFDPSum, marks: fdpMarks },
      },
    });
  } catch (err) {
    console.error('NBA C4 report error:', err);
    res.status(500).json({ error: 'Failed to generate NBA Criterion 4 report', details: err.message });
  }
};

export const getNBAFacultyReportCSV = async (req, res) => {
  const reportRes = { json: null };
  await new Promise((resolve) => {
    getNBAFacultyReport(req, { json: (d) => { reportRes.json = d; resolve(); } });
  });
  if (!reportRes.json) return res.status(500).json({ error: 'Report generation failed' });

  const d   = reportRes.json;
  const rows = [];

  rows.push(['NBA SAR – Criterion 4: Faculty Information and Contributions']);
  rows.push([`Department: ${d.department}`, `CAY: ${d.CAY}`, `Generated: ${new Date(d.generatedAt).toLocaleDateString('en-IN')}`]);
  rows.push([]);

  // B.4 master list
  rows.push(['Table B.4 – Faculty Master List']);
  rows.push(['Name','Qualification','Designation','Department','Specialization',
             'Date of Joining','Date as Prof','Currently Assoc.','Date Leaving',
             'Nature of Assoc.','Publications','PhD Guided','Highest Degree','Degree Year']);
  d.tables.B4.data.forEach(f => rows.push([
    f.name, f.qualification, f.designation, f.department, f.specialization,
    f.dateJoining, f.dateDesignatedProf, f.currentlyAssociated, f.dateLeaving,
    f.natureAssociation, f.publications, f.phdGuided, f.highestDegree, f.highestDegreeYear,
  ]));
  rows.push([]);

  rows.push(['Table B.4.1.1 – Regular vs Contractual Faculty']);
  rows.push(['Year','Regular','Contractual','Total']);
  d.tables.B4_1_1.data.forEach(r => rows.push([r.year, r.regular, r.contract, r.total]));
  rows.push([]);

  rows.push(['Table B.4.2 – Faculty Cadre Proportion']);
  rows.push(['Year','RF1 (Req. Prof)','AF1 (Avail.)','RF2 (Req. Assoc)','AF2','RF3 (Req. Asst)','AF3']);
  d.tables.B4_2.data.forEach(r => rows.push([r.year, r.RF1, r.AF1, r.RF2, r.AF2, r.RF3, r.AF3]));
  rows.push(['Average','RF1='+d.tables.B4_2.avgRF1.toFixed(1),'AF1='+d.tables.B4_2.avgAF1.toFixed(1),
             'RF2='+d.tables.B4_2.avgRF2.toFixed(1),'AF2='+d.tables.B4_2.avgAF2.toFixed(1),
             'RF3='+d.tables.B4_2.avgRF3.toFixed(1),'AF3='+d.tables.B4_2.avgAF3.toFixed(1)]);
  rows.push(['Cadre Proportion Marks', d.tables.B4_2.marks, 'out of 10']);
  rows.push([]);

  rows.push(['Table B.4.3 – Faculty Qualification (FQ = (10X+4Y)/F)']);
  rows.push(['Year','Ph.D (X)','M.Tech/ME (Y)','Total Faculty (F)','FQ']);
  d.tables.B4_3.data.forEach(r => rows.push([r.year, r.X, r.Y, r.F, r.FQ]));
  rows.push(['Average FQ', d.tables.B4_3.averageFQ, 'Marks (limited to 10)', d.tables.B4_3.marks]);
  rows.push([]);

  rows.push(['Table B.4.4 – Faculty Retention']);
  rows.push(['Base Year (CAYm2)', 'Base Count', 'Retained in CAY', 'Retention %', 'Marks']);
  rows.push([d.tables.B4_4.baseYear, d.tables.B4_4.baseCount,
             d.tables.B4_4.retained, d.tables.B4_4.retentionPct+'%', d.tables.B4_4.marks]);
  rows.push([]);

  rows.push(['Table B.4.7 – FDP/Training Participation']);
  rows.push(['Faculty Name','CAYm1','CAYm2','CAYm3','Sum (max 5/yr)']);
  d.tables.B4_7.data.forEach(r => rows.push([r.name, r.CAYm1||0, r.CAYm2||0, r.CAYm3||0, r.sum]));
  rows.push(['Total Sum', d.tables.B4_7.totalSum, 'FDP Marks', d.tables.B4_7.marks]);

  const csv = rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="NBA_Criterion4_${d.department}_${Date.now()}.csv"`);
  res.send(csv);
};
