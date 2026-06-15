import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
const DOMAIN  = 'coeptech.ac.in';
const OLD_DOM = 'university.edu';
const hash    = (pw) => bcrypt.hash(pw, 12);

async function freshUID() {
  let uid;
  do { uid = `UID-${new Date().getFullYear()}-S${Math.floor(1000+Math.random()*9000)}`; }
  while (await prisma.user.findUnique({ where: { systemUID: uid } }));
  return uid;
}

async function migrate() {
  const old = await prisma.user.findMany({ where: { email: { endsWith: '@'+OLD_DOM } } });
  for (const u of old) {
    const n = u.email.replace('@'+OLD_DOM,'@'+DOMAIN);
    const ex = await prisma.user.findUnique({ where: { email: n } });
    if (ex) await prisma.user.delete({ where: { id: u.id } });
    else await prisma.user.update({ where: { id: u.id }, data: { email: n } });
  }
  if (old.length) console.log('  Migrated '+old.length+' old accounts');
}

async function admin(email, pw) {
  if (await prisma.user.findUnique({ where: { email } })) return console.log('  exists: '+email);
  await prisma.user.create({ data: { email, password: await hash(pw), role:'ADMIN', systemUID: await freshUID(), groups:[] } });
  console.log('  created: '+email);
}

async function student({ email, pw, rollNo, first, mid, last, gender, dob, blood, caste,
  phone, parentPhone, addr, dept, prog, admYear, gradYear, sems, interns }) {
  if (await prisma.user.findUnique({ where: { email } })) return console.log('  exists: '+email);
  const u = await prisma.user.create({
    data: { email, password: await hash(pw), role:'STUDENT', systemUID: await freshUID(), groups:[],
      student: { create: { rollNo, firstName:first, middleName:mid||null, lastName:last,
        gender, dob:new Date(dob), bloodGroup:blood, caste,
        contactNo:phone, parentContactNo:parentPhone, personalEmail:email,
        address:addr, permanentAddress:addr, department:dept, program:prog,
        admissionYear:admYear, expectedGraduationYear:gradYear } }
    }, include:{ student:true }
  });
  if (sems) {
    for (let i=0;i<sems.length;i++) {
      const s=sems[i];
      await prisma.semester.create({ data: {
        studentId:u.student.id, semesterNo:i+1, academicYear:s.yr,
        sgpa:s.sgpa, cgpa:s.cgpa, totalCredits:s.tc||24, earnedCredits:s.ec||24, backlogs:s.bl||0,
        subjects:{ create: s.subs||[] }
      }});
    }
  }
  if (interns) {
    for (const i of interns)
      await prisma.internship.create({ data:{ studentId:u.student.id, ...i } });
  }
  console.log('  created: '+email+' ['+rollNo+']');
}

async function main() {
  console.log('Seeding SIS...');
  await migrate();
  await admin('superadmin@'+DOMAIN,'SuperAdmin@123');
  await admin('admin@'+DOMAIN,'Admin@123');

  await student({ email:'arjun.patil@'+DOMAIN, pw:'Student@123',
    rollNo:'CE2021001', first:'Arjun', mid:'Ramesh', last:'Patil',
    gender:'MALE', dob:'2003-06-15', blood:'O_POS', caste:'GENERAL',
    phone:'+91 9876543210', parentPhone:'+91 9876543211',
    addr:'12, Shivaji Nagar, Pune 411005',
    dept:'Computer Engineering', prog:'BTECH', admYear:2021, gradYear:2025,
    sems:[
      { yr:'2021-22', sgpa:8.4, cgpa:8.4, subs:[
        { subjectCode:'MA101', subjectName:'Engineering Mathematics I', credits:4, gradeObtained:'AB', gradePoints:9 },
        { subjectCode:'CS101', subjectName:'Programming Fundamentals', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'PH101', subjectName:'Engineering Physics', credits:4, gradeObtained:'BB', gradePoints:8 },
        { subjectCode:'ME101', subjectName:'Engineering Mechanics', credits:4, gradeObtained:'BC', gradePoints:7 },
      ]},
      { yr:'2021-22', sgpa:8.7, cgpa:8.55, subs:[
        { subjectCode:'MA201', subjectName:'Engineering Mathematics II', credits:4, gradeObtained:'AB', gradePoints:9 },
        { subjectCode:'CS201', subjectName:'Data Structures', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'CS202', subjectName:'Digital Logic Design', credits:4, gradeObtained:'AB', gradePoints:9 },
        { subjectCode:'CS203', subjectName:'Object Oriented Programming', credits:4, gradeObtained:'AA', gradePoints:10 },
      ]},
      { yr:'2022-23', sgpa:9.1, cgpa:8.73, subs:[
        { subjectCode:'CS301', subjectName:'Design & Analysis of Algorithms', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'CS302', subjectName:'Database Management Systems', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'CS303', subjectName:'Operating Systems', credits:4, gradeObtained:'AB', gradePoints:9 },
      ]},
      { yr:'2022-23', sgpa:8.9, cgpa:8.78, subs:[
        { subjectCode:'CS401', subjectName:'Computer Networks', credits:4, gradeObtained:'AB', gradePoints:9 },
        { subjectCode:'CS402', subjectName:'Software Engineering', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'CS403', subjectName:'Machine Learning', credits:4, gradeObtained:'AA', gradePoints:10 },
      ]},
    ],
    interns:[{
      companyName:'Persistent Systems Ltd.', role:'Software Development Intern',
      type:'INTERNSHIP', location:'Pune', stipend:15000,
      startDate:new Date('2023-05-15'), endDate:new Date('2023-07-15'),
      description:'Built REST APIs using Node.js. Worked on microservices for a healthcare client. Reduced API latency by 30%.',
    }]
  });

  await student({ email:'sneha.kulkarni@'+DOMAIN, pw:'Student@123',
    rollNo:'IT2022001', first:'Sneha', last:'Kulkarni',
    gender:'FEMALE', dob:'2004-02-20', blood:'B_POS', caste:'OBC',
    phone:'+91 9765432100', parentPhone:'+91 9765432101',
    addr:'45, Kothrud, Pune 411038',
    dept:'Information Technology', prog:'BTECH', admYear:2022, gradYear:2026,
    sems:[
      { yr:'2022-23', sgpa:9.2, cgpa:9.2, subs:[
        { subjectCode:'MA101', subjectName:'Engineering Mathematics I', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'IT101', subjectName:'Introduction to Programming', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'PH101', subjectName:'Applied Physics', credits:4, gradeObtained:'AB', gradePoints:9 },
      ]},
      { yr:'2022-23', sgpa:9.0, cgpa:9.1, subs:[
        { subjectCode:'IT201', subjectName:'Data Structures & Algorithms', credits:4, gradeObtained:'AA', gradePoints:10 },
        { subjectCode:'IT202', subjectName:'Web Technologies', credits:4, gradeObtained:'AB', gradePoints:9 },
        { subjectCode:'IT203', subjectName:'Computer Organization', credits:4, gradeObtained:'AA', gradePoints:10 },
      ]},
    ], interns:[]
  });

  await student({ email:'rahul.desai@'+DOMAIN, pw:'Student@123',
    rollNo:'ME2020001', first:'Rahul', mid:'Suresh', last:'Desai',
    gender:'MALE', dob:'2002-09-10', blood:'A_POS', caste:'SC',
    phone:'+91 9823456789', parentPhone:'+91 9823456790',
    addr:'78, Hadapsar, Pune 411028',
    dept:'Mechanical Engineering', prog:'BTECH', admYear:2020, gradYear:2024,
    sems:[
      { yr:'2020-21', sgpa:7.8, cgpa:7.8 },
      { yr:'2020-21', sgpa:7.5, cgpa:7.65, bl:1 },
      { yr:'2021-22', sgpa:8.0, cgpa:7.77 },
      { yr:'2021-22', sgpa:8.2, cgpa:7.88 },
      { yr:'2022-23', sgpa:8.5, cgpa:8.0 },
      { yr:'2022-23', sgpa:8.3, cgpa:8.05 },
      { yr:'2023-24', sgpa:8.7, cgpa:8.14 },
    ],
    interns:[{
      companyName:'Tata Motors', role:'Design Engineering Intern',
      type:'INTERNSHIP', location:'Pune', stipend:12000,
      startDate:new Date('2022-05-01'), endDate:new Date('2022-07-31'),
      description:'CAD modelling and FEA for suspension components using ANSYS.',
    },{
      companyName:'Cummins India Ltd.', role:'Graduate Engineer Trainee',
      type:'FULL_TIME', location:'Pune', stipend:35000,
      startDate:new Date('2024-07-01'), endDate:null,
      description:'Post-internship placement. Engine testing and validation division.',
    }]
  });

  console.log('\n✅ SIS seed done');
  console.log('   superadmin@coeptech.ac.in / SuperAdmin@123');
  console.log('   admin@coeptech.ac.in       / Admin@123');
  console.log('   arjun.patil@coeptech.ac.in / Student@123 [CE2021001]');
  console.log('   sneha.kulkarni@coeptech.ac.in / Student@123 [IT2022001]');
  console.log('   rahul.desai@coeptech.ac.in / Student@123 [ME2020001]');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
