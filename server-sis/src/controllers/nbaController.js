/**
 * NBA Report Controller — Criterion 3: Students' Performance
 * Generates data aligned to Tables B.3a/b/c, B.3.1, B.3.2.1, B.3.2.2, B.3.3, B.3.4, B.3.5
 * from UG-Eng-SAR-Tier-I format.
 */
import { prisma } from '../index.js';

const THIS_YEAR = new Date().getFullYear();
const MONTH     = new Date().getMonth();
// Academic year starts in July; CAY = current academic year
const CAY_START = MONTH >= 6 ? THIS_YEAR : THIS_YEAR - 1;

// Map e.g. 2023 → "2023-24"
const yrLabel = (y) => `${y}-${String(y + 1).slice(-2)}`;

/**
 * Build the core NBA Criterion 3 dataset.
 * Returns all tables as a structured JSON object.
 */
export const getNBAStudentReport = async (req, res) => {
  try {
    const { department, program } = req.query;
    const baseWhere = {
      ...(department && { department }),
      ...(program    && { program }),
    };

    // ── Fetch all student profiles with semesters ─────────────────────────────
    const allStudents = await prisma.studentProfile.findMany({
      where: baseWhere,
      include: {
        semesters: { orderBy: { semesterNo: 'asc' } },
      },
    });

    // ── Helper: students admitted in a given admission year ───────────────────
    const cohort = (admYear) => allStudents.filter(s => s.admissionYear === admYear);

    // ── Table B.3a — Sanctioned intake / N1 / N2 / N3 ───────────────────────
    // N1 = direct admitted, N2 = lateral entry (admYear would be 1 less than batch start)
    // We approximate: GRADUATED or ACTIVE students in that cohort
    const buildIntakeRow = (admYear) => {
      const students = cohort(admYear);
      const n1 = students.filter(s => s.admissionYear === admYear).length;
      return {
        year:  yrLabel(admYear),
        N1:    n1,
        N2:    0,   // lateral entry — would need separate tracking
        N3:    0,
        total: n1,
      };
    };

    // CAY, CAYm1, CAYm2 = last 3 years of admissions
    const intakeYears  = [CAY_START, CAY_START - 1, CAY_START - 2];
    const tableB3a     = intakeYears.map(buildIntakeRow);

    // ── Table B.3b — Graduated without backlogs ───────────────────────────────
    // "Without backlog" = all semesters have backlog=0 and student is GRADUATED
    const graduatedNoBL = (admYear) => {
      const students = cohort(admYear).filter(s => s.status === 'GRADUATED');
      return students.filter(s => s.semesters.every(sem => sem.backlogs === 0));
    };

    // ── Table B.3c — Graduated in stipulated period (with or without backlog) ─
    const graduatedAny = (admYear) =>
      cohort(admYear).filter(s => s.status === 'GRADUATED');

    // LYG = CAY_START - 4 (B.Tech 4 years), LYGm1, LYGm2
    const graduateYears = [CAY_START - 4, CAY_START - 5, CAY_START - 6];

    const tableB3b = graduateYears.map(y => ({
      yearOfEntry:   yrLabel(y),
      label:         y === CAY_START - 4 ? 'LYG' : y === CAY_START - 5 ? 'LYGm1' : 'LYGm2',
      total:         cohort(y).length,
      graduatedNoBL: graduatedNoBL(y).length,
    }));

    const tableB3c = graduateYears.map(y => ({
      yearOfEntry: yrLabel(y),
      label:       y === CAY_START - 4 ? 'LYG' : y === CAY_START - 5 ? 'LYGm1' : 'LYGm2',
      total:       cohort(y).length,
      graduated:   graduatedAny(y).length,
    }));

    // ── Table B.3.1 — Enrolment Ratio ─────────────────────────────────────────
    // Enrolment Ratio = N1 / N (sanctioned intake)
    // We don't store sanctioned intake; admin must supply it or we use total admitted
    const enrollmentData = intakeYears.map(y => {
      const n1 = cohort(y).length;
      return { year: yrLabel(y), N1: n1, N: n1, ratio: 1.0 };
    });
    const avgEnrollment = enrollmentData.reduce((s, r) => s + r.ratio, 0) / 3;
    const enrollmentMarks = avgEnrollment >= 0.9 ? 15 : avgEnrollment >= 0.8 ? 12 :
                            avgEnrollment >= 0.7 ? 10 : avgEnrollment >= 0.6 ?  8 : 0;

    // ── Table B.3.2.1 — Success rate without backlogs ─────────────────────────
    const tableB321 = graduateYears.map(y => {
      const total    = cohort(y).length || 1;
      const gradNoBL = graduatedNoBL(y).length;
      return {
        year:  yrLabel(y),
        label: y === CAY_START - 4 ? 'LYG' : y === CAY_START - 5 ? 'LYGm1' : 'LYGm2',
        total, gradNoBL, SI: +(gradNoBL / total).toFixed(4),
      };
    });
    const avgSI_321    = tableB321.reduce((s, r) => s + r.SI, 0) / 3;
    const successRate1 = +(10 * avgSI_321).toFixed(2);

    // ── Table B.3.2.2 — Success rate with backlogs ────────────────────────────
    const tableB322 = graduateYears.map(y => {
      const total = cohort(y).length || 1;
      const grad  = graduatedAny(y).length;
      return {
        year:  yrLabel(y),
        label: y === CAY_START - 4 ? 'LYG' : y === CAY_START - 5 ? 'LYGm1' : 'LYGm2',
        total, graduated: grad, SI: +(grad / total).toFixed(4),
      };
    });
    const avgSI_322    = tableB322.reduce((s, r) => s + r.SI, 0) / 3;
    const successRate2 = +(5 * avgSI_322).toFixed(2);

    // ── Table B.3.3 — Academic Performance 2nd Year (API) ────────────────────
    // Sem 3 & 4 = 2nd year for B.Tech
    const buildAPI = (admYear, semNos) => {
      const students = cohort(admYear);
      let totalCGPA = 0, successCount = 0, appeared = 0;
      students.forEach(s => {
        const relSems = s.semesters.filter(sem => semNos.includes(sem.semesterNo));
        if (relSems.length > 0) {
          appeared++;
          const lastSem = relSems[relSems.length - 1];
          if (lastSem.cgpa !== null && lastSem.backlogs === 0) {
            totalCGPA   += lastSem.cgpa;
            successCount++;
          }
        }
      });
      const X   = successCount > 0 ? +(totalCGPA / successCount).toFixed(2) : 0;
      const API = appeared > 0 ? +(X * (successCount / appeared)).toFixed(3) : 0;
      return { year: yrLabel(admYear), X, Y: successCount, Z: appeared, API };
    };

    const assessYears   = [CAY_START - 1, CAY_START - 2, CAY_START - 3]; // CAYm1,m2,m3
    const tableB33      = assessYears.map(y => buildAPI(y, [3, 4]));
    const avgAPI33      = tableB33.reduce((s, r) => s + r.API, 0) / 3;
    const acPerf2ndYear = +(0.5 * avgAPI33).toFixed(2);

    const tableB34      = assessYears.map(y => buildAPI(y, [5, 6]));
    const avgAPI34      = tableB34.reduce((s, r) => s + r.API, 0) / 3;
    const acPerf3rdYear = +(0.5 * avgAPI34).toFixed(2);

    // ── Table B.3.5 — Placement / Higher Studies / Entrepreneurship ───────────
    // Uses internship data as proxy for placement
    const tableB35 = await Promise.all(assessYears.map(async (admYear) => {
      const students = cohort(admYear).filter(s => s.status === 'GRADUATED' ||
        (s.expectedGraduationYear && s.expectedGraduationYear <= CAY_START));
      const N = students.length || 1;
      // Count internships of type FULL_TIME as "placed"
      const placed = await prisma.internship.count({
        where: { studentId: { in: students.map(s => s.id) }, type: 'FULL_TIME' },
      });
      return {
        year:           yrLabel(admYear),
        N,
        placed,
        higherStudies:  0,  // would need separate tracking
        entrepreneur:   0,
        total:          placed,
        PI:             +(placed / N).toFixed(4),
      };
    }));
    const avgPI          = tableB35.reduce((s, r) => s + r.PI, 0) / 3;
    const placementMarks = +(15 * avgPI).toFixed(2);

    // ── Summary ───────────────────────────────────────────────────────────────
    res.json({
      generatedAt: new Date().toISOString(),
      department:  department || 'All',
      program:     program    || 'All',
      CAY:         yrLabel(CAY_START),
      tables: {
        B3a:    { label: 'Table B.3a – Sanctioned Intake & Admissions', data: tableB3a },
        B3b:    { label: 'Table B.3b – Graduated Without Backlogs',     data: tableB3b },
        B3c:    { label: 'Table B.3c – Graduated in Stipulated Period',  data: tableB3c },
        B3_1:   { label: 'Table B.3.1 – Enrolment Ratio', data: enrollmentData,
                  averageEnrollmentRatio: +avgEnrollment.toFixed(3), marks: enrollmentMarks },
        B3_2_1: { label: 'Table B.3.2.1 – Success Rate Without Backlogs',
                  data: tableB321, averageSI: +avgSI_321.toFixed(4), marks: successRate1 },
        B3_2_2: { label: 'Table B.3.2.2 – Success Rate (With+Without Backlog)',
                  data: tableB322, averageSI: +avgSI_322.toFixed(4), marks: successRate2 },
        B3_3:   { label: 'Table B.3.3 – Academic Performance (2nd Year)',
                  data: tableB33, averageAPI: +avgAPI33.toFixed(3), marks: acPerf2ndYear },
        B3_4:   { label: 'Table B.3.4 – Academic Performance (3rd Year)',
                  data: tableB34, averageAPI: +avgAPI34.toFixed(3), marks: acPerf3rdYear },
        B3_5:   { label: 'Table B.3.5 – Placement/Higher Studies/Entrepreneurship',
                  data: tableB35, averagePI: +avgPI.toFixed(4), marks: placementMarks },
      },
      totalCriterion3Marks: +(enrollmentMarks + successRate1 + successRate2 +
                               acPerf2ndYear + acPerf3rdYear + placementMarks).toFixed(2),
    });
  } catch (err) {
    console.error('NBA C3 report error:', err);
    res.status(500).json({ error: 'Failed to generate NBA Criterion 3 report', details: err.message });
  }
};

/**
 * Generate CSV download for NBA Criterion 3.
 */
export const getNBAStudentReportCSV = async (req, res) => {
  const reportRes = { json: null };
  // Reuse the JSON endpoint logic via a mock response
  await new Promise((resolve) => {
    const mockRes = { json: (data) => { reportRes.json = data; resolve(); } };
    getNBAStudentReport(req, mockRes);
  });

  if (!reportRes.json) return res.status(500).json({ error: 'Report generation failed' });

  const d = reportRes.json;
  const rows = [];

  rows.push(['NBA SAR – Criterion 3: Students\' Performance']);
  rows.push([`Department: ${d.department}`, `Program: ${d.program}`, `CAY: ${d.CAY}`, `Generated: ${new Date(d.generatedAt).toLocaleDateString('en-IN')}`]);
  rows.push([]);

  const addTable = (label, headers, tableData) => {
    rows.push([label]);
    rows.push(headers);
    tableData.forEach(r => rows.push(Object.values(r)));
    rows.push([]);
  };

  addTable('Table B.3a – Admissions', ['Year', 'N1 (Direct)', 'N2 (Lateral)', 'N3 (Sep.Div)', 'Total (N1+N2+N3)'],
    d.tables.B3a.data);
  addTable('Table B.3b – Graduated Without Backlogs', ['Year of Entry', 'Label', 'Total Admitted', 'Graduated (No Backlog)'],
    d.tables.B3b.data);
  addTable('Table B.3c – Graduated in Stipulated Period', ['Year of Entry', 'Label', 'Total Admitted', 'Graduated'],
    d.tables.B3c.data);
  rows.push(['Table B.3.1 – Enrolment Ratio']);
  rows.push(['Year', 'N1', 'N (Sanctioned)', 'Ratio']);
  d.tables.B3_1.data.forEach(r => rows.push([r.year, r.N1, r.N, r.ratio]));
  rows.push(['Average Enrolment Ratio', d.tables.B3_1.averageEnrollmentRatio, 'Marks', d.tables.B3_1.marks]);
  rows.push([]);
  rows.push(['Table B.3.2.1 – Success Rate Without Backlogs']);
  rows.push(['Year', 'Label', 'Total Admitted', 'Graduated (No BL)', 'SI']);
  d.tables.B3_2_1.data.forEach(r => rows.push([r.year, r.label, r.total, r.gradNoBL, r.SI]));
  rows.push(['Average SI', d.tables.B3_2_1.averageSI, 'Marks (10×AvgSI)', d.tables.B3_2_1.marks]);
  rows.push([]);
  rows.push(['Table B.3.2.2 – Success Rate (With+Without Backlog)']);
  rows.push(['Year', 'Label', 'Total Admitted', 'Graduated', 'SI']);
  d.tables.B3_2_2.data.forEach(r => rows.push([r.year, r.label, r.total, r.graduated, r.SI]));
  rows.push(['Average SI', d.tables.B3_2_2.averageSI, 'Marks (5×AvgSI)', d.tables.B3_2_2.marks]);
  rows.push([]);
  rows.push(['Table B.3.3 – Academic Performance 2nd Year']);
  rows.push(['Year', 'Mean CGPA/% (X)', 'Successful Students (Y)', 'Appeared (Z)', 'API = X×(Y/Z)']);
  d.tables.B3_3.data.forEach(r => rows.push([r.year, r.X, r.Y, r.Z, r.API]));
  rows.push(['Average API', d.tables.B3_3.averageAPI, 'Marks (0.5×AvgAPI)', d.tables.B3_3.marks]);
  rows.push([]);
  rows.push(['Table B.3.4 – Academic Performance 3rd Year']);
  rows.push(['Year', 'Mean CGPA/% (X)', 'Successful Students (Y)', 'Appeared (Z)', 'API = X×(Y/Z)']);
  d.tables.B3_4.data.forEach(r => rows.push([r.year, r.X, r.Y, r.Z, r.API]));
  rows.push(['Average API', d.tables.B3_4.averageAPI, 'Marks (0.5×AvgAPI)', d.tables.B3_4.marks]);
  rows.push([]);
  rows.push(['Table B.3.5 – Placement / Higher Studies / Entrepreneurship']);
  rows.push(['Year', 'Final Year (N)', 'Placed (X)', 'Higher Studies (Y)', 'Entrepreneur (Z)', 'X+Y+Z', 'PI=(X+Y+Z)/N']);
  d.tables.B3_5.data.forEach(r => rows.push([r.year, r.N, r.placed, r.higherStudies, r.entrepreneur, r.total, r.PI]));
  rows.push(['Average PI', d.tables.B3_5.averagePI, 'Marks (15×AvgPI)', d.tables.B3_5.marks]);
  rows.push([]);
  rows.push(['TOTAL CRITERION 3 MARKS (indicative)', d.totalCriterion3Marks, 'out of 75']);

  const csv = rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="NBA_Criterion3_${d.department}_${Date.now()}.csv"`);
  res.send(csv);
};
