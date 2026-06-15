-- CreateEnum
CREATE TYPE "Role" AS ENUM ('NFS_STAFF', 'NFS_ADMIN');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED');

-- CreateEnum
CREATE TYPE "StaffCategory" AS ENUM ('ADMINISTRATIVE', 'TECHNICAL', 'LIBRARY', 'ACCOUNTS', 'SECURITY', 'HOUSEKEEPING', 'TRANSPORT', 'IT_SUPPORT', 'LABORATORY', 'OTHER');

-- CreateEnum
CREATE TYPE "StaffStatus" AS ENUM ('ACTIVE', 'RETIRED', 'RESIGNED', 'ON_LEAVE', 'TERMINATED');

-- CreateEnum
CREATE TYPE "AppointmentNature" AS ENUM ('REGULAR', 'CONTRACT', 'TEMPORARY', 'PART_TIME', 'OUTSOURCED', 'DAILY_WAGE');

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
    "nationality" TEXT DEFAULT 'Indian',
    "phoneNo" TEXT NOT NULL,
    "alternatePhoneNo" TEXT,
    "universityEmail" TEXT NOT NULL,
    "personalEmail" TEXT,
    "presentAddress" TEXT,
    "permanentAddress" TEXT,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "category" "StaffCategory" NOT NULL DEFAULT 'ADMINISTRATIVE',
    "natureOfAppointment" "AppointmentNature" NOT NULL DEFAULT 'REGULAR',
    "dateOfJoining" TIMESTAMP(3),
    "dateOfRetirement" TIMESTAMP(3),
    "dateOfLeaving" TIMESTAMP(3),
    "payScale" TEXT,
    "basicSalary" DOUBLE PRECISION,
    "status" "StaffStatus" NOT NULL DEFAULT 'ACTIVE',
    "reportingTo" TEXT,
    "highestQualification" TEXT,
    "highestQualYear" INTEGER,
    "highestQualInstitute" TEXT,
    "misNo" TEXT,
    "gpfNo" TEXT,
    "npsNo" TEXT,
    "pfNo" TEXT,
    "esicNo" TEXT,
    "aadharNo" TEXT,
    "aadharUrl" TEXT,
    "panNo" TEXT,
    "panUrl" TEXT,
    "epicNo" TEXT,
    "casualLeaveBalance" INTEGER NOT NULL DEFAULT 12,
    "earnedLeaveBalance" INTEGER NOT NULL DEFAULT 30,
    "medicalLeaveBalance" INTEGER NOT NULL DEFAULT 8,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_systemUID_key" ON "User"("systemUID");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "StaffProfile_userId_key" ON "StaffProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffProfile_employeeId_key" ON "StaffProfile"("employeeId");

-- AddForeignKey
ALTER TABLE "StaffProfile" ADD CONSTRAINT "StaffProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
