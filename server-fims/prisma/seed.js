import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
const DOMAIN  = 'coeptech.ac.in';
const OLD_DOM = 'university.edu';
const hash    = (pw) => bcrypt.hash(pw, 12);

async function freshUID() {
  let uid;
  do { uid = `UID-${new Date().getFullYear()}-F${Math.floor(1000+Math.random()*9000)}`; }
  while (await prisma.user.findUnique({ where: { systemUID: uid } }));
  return uid;
}

async function migrate() {
  const old = await prisma.user.findMany({
    where: { email: { endsWith: '@'+OLD_DOM } },
    include: { faculty:true }
  });
  for (const u of old) {
    const n = u.email.replace('@'+OLD_DOM,'@'+DOMAIN);
    const ex = await prisma.user.findUnique({ where: { email: n } });
    if (ex) { await prisma.user.delete({ where: { id: u.id } }); }
    else {
      await prisma.user.update({ where: { id: u.id }, data: { email: n } });
      if (u.faculty?.universityEmail?.endsWith('@'+OLD_DOM))
        await prisma.facultyProfile.update({ where:{ userId:u.id }, data:{ universityEmail:n } });
    }
  }
  if (old.length) console.log('  Migrated '+old.length+' old accounts');
}

async function upsert(email, pw, role, extra={}) {
  const existing = await prisma.user.findUnique({ where: { email }, include: { faculty:true } });
  if (existing) return console.log('  exists: '+email), existing;
  const u = await prisma.user.create({
    data: { email, password: await hash(pw), role, systemUID: await freshUID(), groups:[], ...extra },
    include: { faculty:true }
  });
  console.log('  created: '+email+' ['+role+']');
  return u;
}

async function addFacultyDetails(userId, { qualifications, experiences, publications, events }) {
  const fp = await prisma.facultyProfile.findUnique({ where: { userId } });
  if (!fp) return;

  if (qualifications)
    for (const q of qualifications)
      await prisma.qualification.create({ data: { facultyId: fp.id, ...q } });

  if (experiences)
    for (const e of experiences)
      await prisma.experience.create({ data: { facultyId: fp.id, ...e } });

  if (publications)
    for (const p of publications)
      await prisma.publication.create({ data: { facultyId: fp.id, ...p } });

  if (events)
    for (const ev of events)
      await prisma.facultyEvent.create({ data: { facultyId: fp.id, ...ev } });
}

async function main() {
  console.log('Seeding FIMS...');
  await migrate();

  await upsert('admin@'+DOMAIN,'Admin@123','ADMIN');

  const priya = await upsert('priya.deshmukh@'+DOMAIN,'Faculty@123','FACULTY',{
    faculty:{ create:{
      employeeId:'FAC-2018-001',
      firstName:'Priya', middleName:'Suresh', lastName:'Deshmukh',
      gender:'FEMALE', dob:new Date('1985-04-20'), bloodGroup:'B_POS', caste:'GENERAL',
      maritalStatus:'MARRIED', spouseName:'Suresh Deshmukh', motherName:'Lata Patil',
      phoneNo:'+91 9812345678', intercomNo:'2041',
      universityEmail:'priya.deshmukh@'+DOMAIN,
      gmail:'priya.deshmukh@gmail.com',
      presentAddress:'Plot 12, Baner Road, Pune 411045',
      permanentAddress:'23, Sadashiv Peth, Pune 411030',
      department:'Computer Engineering', designation:'Associate Professor',
      areaOfSpecialization:'Machine Learning, Deep Learning',
      highestQualification:'Ph.D', highestQualYear:2015,
      dateOfJoiningCOEP:new Date('2018-07-01'),
      dateOfJoiningInitial:new Date('2012-08-01'),
      retirementDate:new Date('2045-04-30'),
      payScale:'7th CPC - Academic Pay Level 12',
      status:'ACTIVE', natureOfAssociation:'REGULAR',
      contractType:null, currentlyAssociated:true,
      misNo:'MIS2018001', aicteId:'AICTE-PD-001',
      apaarId:'APAAR2018001', designationAtJoining:'Assistant Professor',
      employeeId:'FAC-2018-001',
    }}
  });

  if (priya?.faculty) {
    await addFacultyDetails(priya.faculty.userId || priya.id, {
      qualifications:[
        { degree:'Ph.D', university:'IIT Bombay', yearOfPassing:2015, specialization:'Machine Learning' },
        { degree:'M.Tech', university:'Pune University', yearOfPassing:2010, specialization:'Computer Science' },
        { degree:'B.E.', university:'Pune University', yearOfPassing:2007, specialization:'Computer Engineering' },
      ],
      experiences:[
        { organization:'Infosys Ltd.', designation:'Software Engineer', type:'INDUSTRY',
          startDate:new Date('2007-07-01'), endDate:new Date('2010-07-31') },
        { organization:'COEP Technological University', designation:'Assistant Professor', type:'ACADEMIC',
          startDate:new Date('2018-07-01'), endDate:null },
      ],
      publications:[
        { title:'Deep Learning Approaches for Medical Image Segmentation',
          publicationName:'IEEE Transactions on Medical Imaging', publicationType:'JOURNAL',
          year:2022, academicYear:'2022-23', indexing:'SCI', quartile:'Q1',
          impactFactor:8.9, hIndex:12, i10Index:18,
          issn:'0278-0062', doi:'10.1109/TMI.2022.3012345',
          facultyNames:['Priya S. Deshmukh'], coAuthors:['R. Kumar', 'A. Sharma'],
          dateOfPublication:new Date('2022-03-15'),
        },
        { title:'Transfer Learning in NLP: A Comprehensive Survey',
          publicationName:'ACM Computing Surveys', publicationType:'JOURNAL',
          year:2021, academicYear:'2021-22', indexing:'SCOPUS', quartile:'Q1',
          impactFactor:14.3, hIndex:12, i10Index:18,
          issn:'0360-0300', doi:'10.1145/3442381',
          facultyNames:['Priya S. Deshmukh'], coAuthors:['S. Mehta'],
        },
        { title:'Real-Time Pothole Detection using YOLO Architecture',
          publicationName:'International Conference on Computer Vision (ICCV)', publicationType:'CONFERENCE',
          year:2023, academicYear:'2023-24', indexing:'SCOPUS',
          facultyNames:['Priya S. Deshmukh'], coAuthors:['Arjun Patil', 'N. Shah'],
        },
      ],
      events:[
        { name:'Deep Learning Summer School', type:'FDP', organizer:'IIT Bombay',
          startDate:new Date('2022-05-16'), endDate:new Date('2022-05-21'), durationDays:5 },
        { name:'AICTE Faculty Development Programme on AI', type:'FDP', organizer:'AICTE',
          startDate:new Date('2023-01-09'), endDate:new Date('2023-01-20'), durationDays:12 },
      ],
    });
  }

  const rajesh = await upsert('rajesh.kulkarni@'+DOMAIN,'HOD@123','FACULTY',{
    faculty:{ create:{
      employeeId:'FAC-2010-002',
      firstName:'Rajesh', middleName:'Dattatray', lastName:'Kulkarni',
      gender:'MALE', dob:new Date('1975-11-10'), bloodGroup:'A_POS', caste:'GENERAL',
      maritalStatus:'MARRIED', motherName:'Sunanda Kulkarni',
      phoneNo:'+91 9823456789', intercomNo:'2001',
      universityEmail:'rajesh.kulkarni@'+DOMAIN,
      gmail:'rkulkarni@gmail.com',
      presentAddress:'5, Erandwane, Pune 411004',
      department:'Computer Engineering', designation:'HOD',
      areaOfSpecialization:'Distributed Systems, Cloud Computing',
      highestQualification:'Ph.D', highestQualYear:2008,
      dateOfJoiningCOEP:new Date('2010-01-15'),
      dateOfJoiningInitial:new Date('2001-06-01'),
      payScale:'7th CPC - Academic Pay Level 14A',
      status:'ACTIVE', natureOfAssociation:'REGULAR',
      currentlyAssociated:true,
      misNo:'MIS2010002', apaarId:'APAAR2010002',
      designationAtJoining:'Lecturer',
      professorDesignDate:new Date('2019-08-01'),
    }}
  });

  if (rajesh?.faculty) {
    await addFacultyDetails(rajesh.faculty.userId || rajesh.id, {
      qualifications:[
        { degree:'Ph.D', university:'IIT Pune', yearOfPassing:2008, specialization:'Distributed Systems' },
        { degree:'M.E.', university:'Pune University', yearOfPassing:2001, specialization:'Computer Engineering' },
        { degree:'B.E.', university:'Pune University', yearOfPassing:1998, specialization:'Computer Engineering' },
      ],
      experiences:[
        { organization:'COEP Technological University', designation:'Lecturer', type:'ACADEMIC',
          startDate:new Date('2001-06-01'), endDate:null },
      ],
      publications:[
        { title:'Fault Tolerance in Distributed Cloud Architectures',
          publicationName:'Journal of Cloud Computing', publicationType:'JOURNAL',
          year:2020, academicYear:'2020-21', indexing:'SCOPUS', quartile:'Q2',
          impactFactor:3.4, facultyNames:['Rajesh D. Kulkarni'], coAuthors:[],
        },
      ],
      events:[
        { name:'Cloud Computing Workshop', type:'Workshop', organizer:'AWS',
          startDate:new Date('2021-09-20'), endDate:new Date('2021-09-22'), durationDays:3 },
      ],
    });
  }

  await upsert('suhas.mehta@'+DOMAIN,'Prof@123','FACULTY',{
    faculty:{ create:{
      employeeId:'FAC-2005-003',
      firstName:'Suhas', lastName:'Mehta',
      gender:'MALE', dob:new Date('1970-08-03'), bloodGroup:'O_POS', caste:'GENERAL',
      maritalStatus:'MARRIED', motherName:'Rekha Mehta',
      phoneNo:'+91 9834567890', intercomNo:'2021',
      universityEmail:'suhas.mehta@'+DOMAIN,
      department:'Information Technology', designation:'Professor',
      areaOfSpecialization:'Network Security, Cryptography',
      highestQualification:'Ph.D', highestQualYear:2003,
      dateOfJoiningCOEP:new Date('2005-08-01'),
      dateOfJoiningInitial:new Date('1998-07-01'),
      payScale:'7th CPC - Academic Pay Level 14B',
      status:'ACTIVE', natureOfAssociation:'REGULAR',
      currentlyAssociated:true, misNo:'MIS2005003',
      designationAtJoining:'Lecturer',
      professorDesignDate:new Date('2015-01-01'),
    }}
  });

  console.log('\n✅ FIMS seed done');
  console.log('   admin@coeptech.ac.in           / Admin@123');
  console.log('   priya.deshmukh@coeptech.ac.in  / Faculty@123');
  console.log('   rajesh.kulkarni@coeptech.ac.in / HOD@123');
  console.log('   suhas.mehta@coeptech.ac.in     / Prof@123');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
