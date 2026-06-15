import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
const DOMAIN  = 'coeptech.ac.in';
const OLD_DOM = 'university.edu';
const hash    = (pw) => bcrypt.hash(pw, 12);

async function freshUID() {
  let uid;
  do { uid = `UID-${new Date().getFullYear()}-N${Math.floor(1000+Math.random()*9000)}`; }
  while (await prisma.user.findUnique({ where: { systemUID: uid } }));
  return uid;
}

async function migrate() {
  const old = await prisma.user.findMany({
    where: { email: { endsWith: '@'+OLD_DOM } }, include: { staff: true }
  });
  for (const u of old) {
    const n = u.email.replace('@'+OLD_DOM,'@'+DOMAIN);
    const ex = await prisma.user.findUnique({ where: { email: n } });
    if (ex) { await prisma.user.delete({ where: { id: u.id } }); }
    else {
      await prisma.user.update({ where: { id: u.id }, data: { email: n } });
      if (u.staff?.universityEmail?.endsWith('@'+OLD_DOM))
        await prisma.staffProfile.update({ where:{ userId:u.id }, data:{ universityEmail:n } });
    }
  }
  if (old.length) console.log('  Migrated '+old.length+' old accounts');
}

async function upsert(email, pw, role, extra={}) {
  if (await prisma.user.findUnique({ where: { email } })) return console.log('  exists: '+email);
  await prisma.user.create({
    data: { email, password: await hash(pw), role, systemUID: await freshUID(), groups:[], ...extra }
  });
  console.log('  created: '+email+' ['+role+']');
}

async function main() {
  console.log('Seeding NFS...');
  await migrate();

  await upsert('nfs.admin@'+DOMAIN,'NFSAdmin@123','NFS_ADMIN');

  await upsert('sunil.jadhav@'+DOMAIN,'NFSStaff@123','NFS_STAFF',{
    staff:{ create:{
      employeeId:'NFS-2019-001',
      firstName:'Sunil', middleName:'Bapu', lastName:'Jadhav',
      gender:'MALE', dob:new Date('1988-03-22'), bloodGroup:'A_POS',
      caste:'OBC', maritalStatus:'MARRIED', nationality:'Indian',
      phoneNo:'+91 9765432100', alternatePhoneNo:'+91 9765432101',
      universityEmail:'sunil.jadhav@'+DOMAIN,
      personalEmail:'sunil.jadhav@gmail.com',
      presentAddress:'34, Vishrantwadi, Pune 411015',
      permanentAddress:'Village Pargaon, Tal. Shirur, Dist. Pune 412211',
      department:'Administration', designation:'Senior Administrative Clerk',
      category:'ADMINISTRATIVE', natureOfAppointment:'REGULAR',
      dateOfJoining:new Date('2019-08-01'),
      dateOfRetirement:new Date('2048-03-31'),
      payScale:'7th CPC Level 4 - Rs.25500-81100',
      basicSalary:28500, status:'ACTIVE',
      reportingTo:'Deputy Registrar',
      highestQualification:'B.Com.', highestQualYear:2010,
      highestQualInstitute:'Pune University',
      misNo:'MIS-NFS-001', gpfNo:'GPF-PNE-4521',
      pfNo:'MH/PNE/12345/001', esicNo:'ESIC-NFS-001',
      aadharNo:'987654321012', panNo:'ABCPJ1234D',
      casualLeaveBalance:12, earnedLeaveBalance:30, medicalLeaveBalance:8,
    }}
  });

  await upsert('meena.shinde@'+DOMAIN,'LabTech@123','NFS_STAFF',{
    staff:{ create:{
      employeeId:'NFS-2020-002',
      firstName:'Meena', lastName:'Shinde',
      gender:'FEMALE', dob:new Date('1992-07-14'), bloodGroup:'B_POS',
      caste:'SC', maritalStatus:'SINGLE', nationality:'Indian',
      phoneNo:'+91 9712345678',
      universityEmail:'meena.shinde@'+DOMAIN,
      personalEmail:'meena.shinde@gmail.com',
      presentAddress:'12, Kondhwa, Pune 411048',
      permanentAddress:'12, Kondhwa, Pune 411048',
      department:'Computer Engineering', designation:'Laboratory Assistant',
      category:'TECHNICAL', natureOfAppointment:'REGULAR',
      dateOfJoining:new Date('2020-06-15'),
      dateOfRetirement:new Date('2052-07-31'),
      payScale:'7th CPC Level 3 - Rs.21700-69100',
      basicSalary:23500, status:'ACTIVE',
      reportingTo:'Head of Department - Computer Engineering',
      highestQualification:'Diploma', highestQualYear:2012,
      highestQualInstitute:'Government Polytechnic Pune',
      misNo:'MIS-NFS-002', pfNo:'MH/PNE/12345/002',
      aadharNo:'876543210987', panNo:'BCQMS4567E',
      casualLeaveBalance:10, earnedLeaveBalance:28, medicalLeaveBalance:8,
    }}
  });

  await upsert('vijay.bhosale@'+DOMAIN,'Accounts@123','NFS_STAFF',{
    staff:{ create:{
      employeeId:'NFS-2021-003',
      firstName:'Vijay', middleName:'Ganesh', lastName:'Bhosale',
      gender:'MALE', dob:new Date('1986-11-05'), bloodGroup:'O_NEG',
      caste:'GENERAL', maritalStatus:'MARRIED', nationality:'Indian',
      phoneNo:'+91 9898989898', alternatePhoneNo:'+91 9898989899',
      universityEmail:'vijay.bhosale@'+DOMAIN,
      personalEmail:'vijay.bhosale@gmail.com',
      presentAddress:'89, Karve Nagar, Pune 411052',
      permanentAddress:'89, Karve Nagar, Pune 411052',
      department:'Accounts', designation:'Accounts Assistant',
      category:'ACCOUNTS', natureOfAppointment:'REGULAR',
      dateOfJoining:new Date('2021-03-01'),
      dateOfRetirement:new Date('2046-11-30'),
      payScale:'7th CPC Level 5 - Rs.29200-92300',
      basicSalary:31000, status:'ACTIVE',
      reportingTo:'Finance Officer',
      highestQualification:'B.Com.', highestQualYear:2008,
      highestQualInstitute:'Symbiosis College of Arts & Commerce, Pune',
      misNo:'MIS-NFS-003', gpfNo:'GPF-PNE-5889',
      pfNo:'MH/PNE/12345/003', esicNo:'ESIC-NFS-003',
      aadharNo:'765432109876', panNo:'CDRPB5678F',
      casualLeaveBalance:12, earnedLeaveBalance:30, medicalLeaveBalance:8,
    }}
  });

  await upsert('priti.more@'+DOMAIN,'LibStaff@123','NFS_STAFF',{
    staff:{ create:{
      employeeId:'NFS-2017-004',
      firstName:'Priti', middleName:'Ramchandra', lastName:'More',
      gender:'FEMALE', dob:new Date('1983-05-28'), bloodGroup:'AB_POS',
      caste:'NT', maritalStatus:'MARRIED', nationality:'Indian',
      phoneNo:'+91 9611234567',
      universityEmail:'priti.more@'+DOMAIN,
      personalEmail:'priti.more@gmail.com',
      presentAddress:'67, Bibwewadi, Pune 411037',
      permanentAddress:'Dist. Satara, Maharashtra 415002',
      department:'Library', designation:'Library Assistant',
      category:'LIBRARY', natureOfAppointment:'REGULAR',
      dateOfJoining:new Date('2017-09-01'),
      dateOfRetirement:new Date('2043-05-31'),
      payScale:'7th CPC Level 4 - Rs.25500-81100',
      basicSalary:27000, status:'ACTIVE',
      reportingTo:'Chief Librarian',
      highestQualification:'M.Lib.Sc.', highestQualYear:2006,
      highestQualInstitute:'University of Pune',
      misNo:'MIS-NFS-004', gpfNo:'GPF-PNE-3201',
      pfNo:'MH/PNE/12345/004',
      aadharNo:'654321098765', panNo:'DERPM6789G',
      casualLeaveBalance:11, earnedLeaveBalance:30, medicalLeaveBalance:6,
    }}
  });

  console.log('\n✅ NFS seed done');
  console.log('   nfs.admin@coeptech.ac.in   / NFSAdmin@123');
  console.log('   sunil.jadhav@coeptech.ac.in / NFSStaff@123  [Administration]');
  console.log('   meena.shinde@coeptech.ac.in / LabTech@123   [Technical]');
  console.log('   vijay.bhosale@coeptech.ac.in / Accounts@123 [Accounts]');
  console.log('   priti.more@coeptech.ac.in   / LibStaff@123  [Library]');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
