-- CreateEnum
CREATE TYPE "Role" AS ENUM ('FACULTY', 'STAFF', 'ADMIN');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED');

-- CreateEnum
CREATE TYPE "NatureOfAssociation" AS ENUM ('REGULAR', 'CONTRACT', 'VISITING', 'ADJUNCT');

-- CreateEnum
CREATE TYPE "FacultyStatus" AS ENUM ('ACTIVE', 'RETIRED', 'RESIGNED', 'ON_LEAVE');

-- CreateEnum
CREATE TYPE "ExperienceType" AS ENUM ('INDUSTRY', 'ACADEMIC', 'RESEARCH');

-- CreateEnum
CREATE TYPE "PublicationType" AS ENUM ('JOURNAL', 'CONFERENCE', 'BOOK_CHAPTER', 'BOOK', 'PATENT');

-- CreateEnum
CREATE TYPE "ProjectRole" AS ENUM ('PI', 'CO_PI', 'INVESTIGATOR');

-- CreateEnum
CREATE TYPE "PatentStatus" AS ENUM ('FILED', 'PUBLISHED', 'GRANTED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "StaffCategory" AS ENUM ('ADMINISTRATIVE', 'TECHNICAL', 'LIBRARY', 'ACCOUNTS', 'SECURITY', 'HOUSEKEEPING', 'OTHER');

-- CreateEnum
CREATE TYPE "StaffStatus" AS ENUM ('ACTIVE', 'RETIRED', 'RESIGNED', 'ON_LEAVE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "systemUID" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "groups" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "spouseName" TEXT,
    "motherName" TEXT,
    "photoUrl" TEXT,
    "gender" "Gender" NOT NULL,
    "caste" TEXT,
    "maritalStatus" "MaritalStatus",
    "bloodGroup" "BloodGroup",
    "dob" TIMESTAMP(3) NOT NULL,
    "phoneNo" TEXT NOT NULL,
    "intercomNo" TEXT,
    "universityEmail" TEXT NOT NULL,
    "gmail" TEXT,
    "generalAddress" TEXT,
    "presentAddress" TEXT,
    "permanentAddress" TEXT,
    "misNo" TEXT,
    "aicteId" TEXT,
    "dteId" TEXT,
    "gpfNpsNo" TEXT,
    "aadharNo" TEXT,
    "aadharUrl" TEXT,
    "panNo" TEXT,
    "panUrl" TEXT,
    "epicNo" TEXT,
    "passportNo" TEXT,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "areaOfSpecialization" TEXT,
    "highestQualification" TEXT,
    "highestQualYear" INTEGER,
    "dateOfJoiningInitial" TIMESTAMP(3),
    "dateOfJoiningCOEP" TIMESTAMP(3),
    "retirementDate" TIMESTAMP(3),
    "promotionDate" TIMESTAMP(3),
    "payScale" TEXT,
    "status" "FacultyStatus" NOT NULL DEFAULT 'ACTIVE',
    "apaarId" TEXT,
    "designationAtJoining" TEXT,
    "professorDesignDate" TIMESTAMP(3),
    "natureOfAssociation" "NatureOfAssociation",
    "contractType" TEXT,
    "currentlyAssociated" BOOLEAN NOT NULL DEFAULT true,
    "dateOfLeaving" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Qualification" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "degree" TEXT NOT NULL,
    "university" TEXT NOT NULL,
    "yearOfPassing" INTEGER NOT NULL,
    "specialization" TEXT,
    "proofUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Qualification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Experience" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "type" "ExperienceType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Experience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Publication" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "facultyNames" TEXT[],
    "title" TEXT NOT NULL,
    "publicationName" TEXT NOT NULL,
    "publicationType" "PublicationType" NOT NULL,
    "indexing" TEXT,
    "quartile" TEXT,
    "impactFactor" DOUBLE PRECISION,
    "hIndex" INTEGER,
    "i10Index" INTEGER,
    "issn" TEXT,
    "volume" TEXT,
    "issue" TEXT,
    "year" INTEGER NOT NULL,
    "pages" TEXT,
    "doi" TEXT,
    "link" TEXT,
    "apaCitation" TEXT,
    "mlaCitation" TEXT,
    "dateOfPublication" TIMESTAMP(3),
    "coAuthors" TEXT[],
    "sponsoredBy" TEXT,
    "proofUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "role" "ProjectRole" NOT NULL,
    "status" TEXT NOT NULL,
    "fundingAgency" TEXT NOT NULL,
    "amount" DOUBLE PRECISION,
    "durationMonths" INTEGER,
    "donorContact" TEXT,
    "letterDetails" TEXT,
    "installments" JSONB,
    "documentUrls" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patent" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "facultyPI" TEXT NOT NULL,
    "agency" TEXT,
    "regType" TEXT,
    "appNo" TEXT,
    "fileDate" TIMESTAMP(3),
    "publishDate" TIMESTAMP(3),
    "grantDate" TIMESTAMP(3),
    "status" "PatentStatus" NOT NULL,
    "refLink" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Patent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyEvent" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "durationDays" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FacultyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThesisSupervision" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ThesisSupervision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "societyName" TEXT NOT NULL,
    "membershipId" TEXT,
    "type" TEXT,
    "grade" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Award" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "agency" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Award_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "photoUrl" TEXT,
    "gender" "Gender" NOT NULL,
    "dob" TIMESTAMP(3) NOT NULL,
    "bloodGroup" "BloodGroup",
    "caste" TEXT,
    "maritalStatus" "MaritalStatus",
    "phoneNo" TEXT NOT NULL,
    "alternatePhoneNo" TEXT,
    "universityEmail" TEXT NOT NULL,
    "personalEmail" TEXT,
    "presentAddress" TEXT,
    "permanentAddress" TEXT,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "category" "StaffCategory" NOT NULL DEFAULT 'ADMINISTRATIVE',
    "dateOfJoining" TIMESTAMP(3),
    "retirementDate" TIMESTAMP(3),
    "payScale" TEXT,
    "status" "StaffStatus" NOT NULL DEFAULT 'ACTIVE',
    "natureOfAppointment" TEXT,
    "highestQualification" TEXT,
    "highestQualYear" INTEGER,
    "aadharNo" TEXT,
    "aadharUrl" TEXT,
    "panNo" TEXT,
    "panUrl" TEXT,
    "epicNo" TEXT,
    "misNo" TEXT,
    "gpfNpsNo" TEXT,
    "pfNo" TEXT,
    "esicNo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_systemUID_key" ON "User"("systemUID");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyProfile_userId_key" ON "FacultyProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyProfile_employeeId_key" ON "FacultyProfile"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffProfile_userId_key" ON "StaffProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffProfile_employeeId_key" ON "StaffProfile"("employeeId");

-- AddForeignKey
ALTER TABLE "FacultyProfile" ADD CONSTRAINT "FacultyProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Qualification" ADD CONSTRAINT "Qualification_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experience" ADD CONSTRAINT "Experience_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Patent" ADD CONSTRAINT "Patent_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyEvent" ADD CONSTRAINT "FacultyEvent_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThesisSupervision" ADD CONSTRAINT "ThesisSupervision_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Award" ADD CONSTRAINT "Award_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffProfile" ADD CONSTRAINT "StaffProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
