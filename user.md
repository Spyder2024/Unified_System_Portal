# UniPortal — University Management System

A unified platform for Students (SIS), Faculty (FIMS), and Non-Teaching Staff (NFS) with a shared Admin console.

---

## Architecture

| Service | Port | Stack | Purpose |
|---------|------|-------|---------|
| `client` | 5173 | React/Vite | SPA |
| `server-sis` | 4001 | Express/Prisma | Students portal |
| `server-fims` | 4002 | Express/Prisma | Faculty portal |
| `server-nfs` | 4003 | Express/Prisma | Non-Teaching Staff portal |
| `server-admin` | 4004 | **FastAPI/SQLAlchemy** | Admin aggregation service |

The FastAPI admin service connects directly to all three PostgreSQL databases using **async SQLAlchemy + asyncpg**, running parallel queries via `asyncio.gather` — resolving the 500 errors caused by Express/Prisma's `include+select` conflict and eliminating cross-server JWT issues.

---

## Quick Setup

### 1. Create Three Databases

```sql
psql -U postgres
CREATE DATABASE sis_db;
CREATE DATABASE fims_db;
CREATE DATABASE nfs_db;
\q
```

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Configure Environment

Copy `.env.example` → `.env` in **each server folder**:

```env
# server-sis/.env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/sis_db"
JWT_SECRET="same-secret-across-all-servers"
JWT_EXPIRES_IN="7d"
PORT=4001
ALLOWED_EMAIL_DOMAIN="coeptech.ac.in"
NODE_ENV="development"

# server-fims/.env  → same but DATABASE_URL=fims_db, PORT=4002
# server-nfs/.env   → same but DATABASE_URL=nfs_db,  PORT=4003

# server-admin/.env  ← FastAPI service, needs all three DB URLs
SIS_DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/sis_db"
FIMS_DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/fims_db"
NFS_DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/nfs_db"
JWT_SECRET="same-secret-across-all-servers"
PORT=4004
```

> ⚠️ All four servers must share the **same `JWT_SECRET`**.

### 4. Migrate & Seed All Databases

```bash
npm run db:setup   # runs Prisma migrate on all 3 DBs
npm run db:seed    # seeds demo accounts on all 3 DBs
```

### 5. Start Everything

```bash
npm run dev
```

Then open **http://localhost:5173**

---

## Demo Accounts

All accounts use `@coeptech.ac.in` emails (domain restriction enforced).

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `superadmin@coeptech.ac.in` | `SuperAdmin@123` |
| Admin | `admin@coeptech.ac.in` | `Admin@123` |
| Student | `student@coeptech.ac.in` | `Student@123` |
| Student 2 | `student2@coeptech.ac.in` | `Student@123` |
| Faculty | `faculty@coeptech.ac.in` | `Faculty@123` |
| HOD | `hod.comp@coeptech.ac.in` | `HOD@123` |
| Professor | `prof.mehta@coeptech.ac.in` | `Prof@123` |
| NFS Admin | `nfs.admin@coeptech.ac.in` | `NFSAdmin@123` |
| NFS Staff | `nfs.staff@coeptech.ac.in` | `NFSStaff@123` |
| Lab Tech | `lab.tech@coeptech.ac.in` | `LabTech@123` |
| Accounts | `accounts@coeptech.ac.in` | `Accounts@123` |

---

## Portal Access by Role

| Role | Portal URL | Server |
|------|-----------|--------|
| STUDENT | `/student/dashboard` | SIS (4001) |
| FACULTY | `/faculty/dashboard` | FIMS (4002) |
| STAFF (NFS) | `/nfs/dashboard` | NFS (4003) |
| ADMIN | `/admin/dashboard` | SIS + FIMS + NFS |

---

## Features

### Student Portal
- Profile (identity, contact, academic, documents)
- Grades — semester-wise SGPA/CGPA tracking with charts
- Courses — current semester subjects
- Internships — full CRUD with offer letter & certificate links
- PDF Resume generator

### Faculty Portal
- Profile — 5 tabs: Identity, Contact, Professional, Documents, Association
- Publications — full IEEE/APA/MLA fields, indexing, h-index, citations
- Research — 8 modules: Qualifications, Experience, Projects, Patents, Events/FDP, Awards, Memberships, Theses
- Server-side printable CV (`/api/fims/profile/report/pdf`)

### Non-Teaching Staff Portal
- Profile — 4 tabs: Identity, Contact, Professional, Documents
- Categories: Administrative, Technical, Library, Accounts, Security, Housekeeping, Transport, IT Support, Lab

### Admin Console
- Dashboard with live stats (Students, Faculty, NFS Staff, Publications)
- Student & Faculty data tables with search/filter
- **NBA Reports** — Criterion 3 (Students) & Criterion 4 (Faculty) per SAR Tier-I format
- Report export as CSV or printable PDF

---

## Useful Commands

```bash
# Development
npm run dev               # Start all 5 processes (client + 3 Express + FastAPI admin)
npm run dev:client        # Client only
npm run dev:sis           # SIS server only
npm run dev:fims          # FIMS server only
npm run dev:nfs           # NFS server only
npm run dev:admin         # FastAPI admin only (uvicorn --reload)

# Database
npm run db:setup          # Migrate all 3 databases
npm run db:seed           # Seed demo accounts on all 3
npm run db:push:sis       # Push schema without migration (SIS)
npm run db:push:fims      # Push schema without migration (FIMS)
npm run db:push:nfs       # Push schema without migration (NFS)
npm run db:studio:sis     # Open Prisma Studio for SIS DB
npm run db:studio:fims    # Open Prisma Studio for FIMS DB
npm run db:studio:nfs     # Open Prisma Studio for NFS DB
```

---

## Troubleshooting

**Servers not starting?**
Check that PostgreSQL is running and all three `.env` files exist with correct `DATABASE_URL`.

**Admin login fails?**
- Admin must exist in at least one DB (SIS or FIMS).
- All three servers must share the **same `JWT_SECRET`**.
- Run `npm run db:seed` to create the demo admin account.

**Stats show blank / errors?**
- Verify all three servers are running (`npm run dev`).
- Check `http://localhost:4001/health`, `http://localhost:4002/health`, `http://localhost:4003/health`.

**"Domain not allowed" on registration?**
Only `@coeptech.ac.in` emails are accepted. Set `ALLOWED_EMAIL_DOMAIN` in `.env` to change this.

**Old `@university.edu` accounts in DB?**
Run `npm run db:seed` — the seed script automatically migrates old emails to `@coeptech.ac.in`.

---

## API Health Checks

```
http://localhost:4001/health   → SIS (Express)
http://localhost:4002/health   → FIMS (Express)
http://localhost:4003/health   → NFS (Express)
http://localhost:4004/health   → Admin (FastAPI) — shows status of all 3 DBs
http://localhost:4004/docs     → FastAPI auto-generated Swagger UI
```
