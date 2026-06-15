"""
server-admin — FastAPI Admin Aggregation Service (port 4004)

Connects directly to all three PostgreSQL databases (sis_db, fims_db, nfs_db)
and exposes a single authenticated admin API.

Resolves the Express admin fetch errors by:
  1. Using asyncpg for non-blocking parallel DB queries across all three DBs
  2. Validating JWT (same shared secret) without needing a user DB lookup
  3. Returning properly structured, aggregated responses to the React client
"""

import sys
import io
import os
import asyncio
from contextlib import asynccontextmanager
from typing import Optional

# Handle Windows Unicode encoding (Fix 1.1)
if sys.platform == 'win32':
    try:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    except Exception:
        pass

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from jose import jwt, JWTError
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv

load_dotenv()

# ── Config ────────────────────────────────────────────────────────────────────
JWT_SECRET  = os.getenv("JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGO    = "HS256"
PORT        = int(os.getenv("PORT", 4004))
DEV_ORIGINS = ["http://localhost:5173","http://localhost:3000","http://127.0.0.1:5173","http://127.0.0.1:3000"]

# Fix 2.4 - Validate env vars before .replace() crash
def get_db_url(env_var: str) -> str:
    url = os.getenv(env_var)
    if not url:
        raise ValueError(f"Missing required environment variable: {env_var}")
    return url.replace("postgresql://", "postgresql+asyncpg://")

SIS_URL  = get_db_url("SIS_DATABASE_URL")
FIMS_URL = get_db_url("FIMS_DATABASE_URL")
NFS_URL  = get_db_url("NFS_DATABASE_URL")

# ── Async DB engines — one per database ──────────────────────────────────────
sis_engine  = create_async_engine(SIS_URL,  pool_size=5, echo=False)
fims_engine = create_async_engine(FIMS_URL, pool_size=5, echo=False)
nfs_engine  = create_async_engine(NFS_URL,  pool_size=5, echo=False)

SISSession  = sessionmaker(sis_engine,  class_=AsyncSession, expire_on_commit=False)
FIMSSession = sessionmaker(fims_engine, class_=AsyncSession, expire_on_commit=False)
NFSSession  = sessionmaker(nfs_engine,  class_=AsyncSession, expire_on_commit=False)

# ── Lifespan: verify DB connections on startup ───────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    results = await asyncio.gather(
        _ping(sis_engine,  "SIS"),
        _ping(fims_engine, "FIMS"),
        _ping(nfs_engine,  "NFS"),
        return_exceptions=True,
    )
    for r in results:
        if isinstance(r, Exception):
            try:
                print(f"  [!] DB warning: {r}")
            except UnicodeEncodeError:
                print(f"  [!] DB warning: (unicode error in message)")
    yield
    await asyncio.gather(
        sis_engine.dispose(),
        fims_engine.dispose(),
        nfs_engine.dispose(),
    )

async def _ping(engine, name: str):
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
    print(f"  ✅ {name} DB connected")

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="UniPortal Admin API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=DEV_ORIGINS if os.getenv("NODE_ENV") == "development" else [
        o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── JWT Auth Dependency ───────────────────────────────────────────────────────
bearer = HTTPBearer()

def require_admin(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        if payload.get("role") != "ADMIN":
            raise HTTPException(status_code=403, detail="Admin role required")
        return payload
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")

# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"status": "ok", "service": "UniPortal Admin API", "docs": "/docs", "health": "/health"}

@app.get("/health")
async def health():
    statuses = {}
    for name, engine in [("sis", sis_engine), ("fims", fims_engine), ("nfs", nfs_engine)]:
        try:
            async with engine.connect() as c:
                await c.execute(text("SELECT 1"))
            statuses[name] = "connected"
        except Exception as e:
            statuses[name] = f"error: {e}"
    return {"status": "ok", "server": "ADMIN-FastAPI", "databases": statuses}

# ── Stats ─────────────────────────────────────────────────────────────────────
@app.get("/api/admin/stats")
async def get_stats(_: dict = Depends(require_admin)):
    """
    Aggregates stats from all three DBs in parallel using asyncio.gather.
    This is the core fix — parallel async queries replace the sequential
    Express calls that caused race conditions and 500s.
    """
    sis_task  = _sis_stats()
    fims_task = _fims_stats()
    nfs_task  = _nfs_stats()

    sis_data, fims_data, nfs_data = await asyncio.gather(
        sis_task, fims_task, nfs_task, return_exceptions=True
    )

    return {
        "sis":  sis_data  if not isinstance(sis_data,  Exception) else {"error": str(sis_data)},
        "fims": fims_data if not isinstance(fims_data, Exception) else {"error": str(fims_data)},
        "nfs":  nfs_data  if not isinstance(nfs_data,  Exception) else {"error": str(nfs_data)},
    }

async def _sis_stats() -> dict:
    async with SISSession() as s:
        total_students = (await s.execute(
            text('SELECT COUNT(*) FROM "StudentProfile"')
        )).scalar()

        by_program = (await s.execute(
            text('SELECT program, COUNT(*) as count FROM "StudentProfile" GROUP BY program')
        )).fetchall()

        by_dept = (await s.execute(
            text('SELECT department, COUNT(*) as count FROM "StudentProfile" GROUP BY department')
        )).fetchall()

        by_status = (await s.execute(
            text('SELECT status, COUNT(*) as count FROM "StudentProfile" GROUP BY status')
        )).fetchall()

        recent = (await s.execute(text("""
            SELECT u.email, u."createdAt",
                   sp."firstName", sp."lastName", sp.department, sp."rollNo"
            FROM "User" u
            JOIN "StudentProfile" sp ON sp."userId" = u.id
            ORDER BY u."createdAt" DESC LIMIT 5
        """))).mappings().fetchall()

        return {
            "totalStudents": total_students,
            "byProgram":     {r.program:    r.count for r in by_program},
            "byDepartment":  {r.department: r.count for r in by_dept},
            "byStatus":      {r.status:     r.count for r in by_status},
            "recentJoins":   [dict(r) for r in recent],
        }

async def _fims_stats() -> dict:
    async with FIMSSession() as s:
        total_faculty = (await s.execute(
            text('SELECT COUNT(*) FROM "FacultyProfile"')
        )).scalar()

        publications = (await s.execute(
            text('SELECT COUNT(*) FROM "Publication"')
        )).scalar()

        patents = (await s.execute(
            text('SELECT COUNT(*) FROM "Patent"')
        )).scalar()

        by_dept = (await s.execute(
            text('SELECT department, COUNT(*) as count FROM "FacultyProfile" GROUP BY department')
        )).fetchall()

        by_designation = (await s.execute(
            text('SELECT designation, COUNT(*) as count FROM "FacultyProfile" GROUP BY designation')
        )).fetchall()

        recent = (await s.execute(text("""
            SELECT u.email, u."createdAt",
                   fp."firstName", fp."lastName", fp.department, fp.designation
            FROM "User" u
            JOIN "FacultyProfile" fp ON fp."userId" = u.id
            ORDER BY u."createdAt" DESC LIMIT 5
        """))).mappings().fetchall()

        return {
            "totalFaculty":   total_faculty,
            "publications":   publications,
            "patents":        patents,
            "byDepartment":   {r.department:  r.count for r in by_dept},
            "byDesignation":  {r.designation: r.count for r in by_designation},
            "recentJoins":    [dict(r) for r in recent],
        }

async def _nfs_stats() -> dict:
    async with NFSSession() as s:
        total_staff = (await s.execute(
            text('SELECT COUNT(*) FROM "StaffProfile"')
        )).scalar()

        by_category = (await s.execute(
            text('SELECT category, COUNT(*) as count FROM "StaffProfile" GROUP BY category')
        )).fetchall()

        by_status = (await s.execute(
            text('SELECT status, COUNT(*) as count FROM "StaffProfile" GROUP BY status')
        )).fetchall()

        recent = (await s.execute(text("""
            SELECT u.email, u."createdAt",
                   sp."firstName", sp."lastName", sp.department, sp.designation
            FROM "User" u
            JOIN "StaffProfile" sp ON sp."userId" = u.id
            ORDER BY u."createdAt" DESC LIMIT 5
        """))).mappings().fetchall()

        return {
            "totalStaff":  total_staff,
            "byCategory":  {r.category: r.count for r in by_category},
            "byStatus":    {r.status:   r.count for r in by_status},
            "recentJoins": [dict(r) for r in recent],
        }

# ── Students List ─────────────────────────────────────────────────────────────
@app.get("/api/admin/students")
async def list_students(
    page:           int           = Query(1, ge=1),
    limit:          int           = Query(20, ge=1, le=200),
    search:         Optional[str] = Query(None),
    department:     Optional[str] = Query(None),
    program:        Optional[str] = Query(None),
    status:         Optional[str] = Query(None),
    admissionYear:  Optional[int] = Query(None),
    _: dict = Depends(require_admin),
):
    filters, params = [], {"offset": (page - 1) * limit, "limit": limit}

    if search:
        filters.append("""(
            sp."firstName" ILIKE :search OR sp."lastName" ILIKE :search
            OR sp."rollNo" ILIKE :search OR u.email ILIKE :search
        )""")
        params["search"] = f"%{search}%"
    if department:
        filters.append('sp.department = :department')
        params["department"] = department
    if program:
        filters.append('sp.program = :program')
        params["program"] = program
    if status:
        filters.append('sp.status = :status')
        params["status"] = status
    if admissionYear:
        filters.append('sp."admissionYear" = :admissionYear')
        params["admissionYear"] = admissionYear

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    async with SISSession() as s:
        rows = (await s.execute(text(f"""
            SELECT u.id, u.email, u."createdAt",
                   sp."rollNo", sp."firstName", sp."middleName", sp."lastName",
                   sp.department, sp.program, sp."admissionYear",
                   sp."expectedGraduationYear", sp.status, sp."contactNo"
            FROM "User" u
            JOIN "StudentProfile" sp ON sp."userId" = u.id
            {where}
            ORDER BY u."createdAt" DESC
            LIMIT :limit OFFSET :offset
        """), params)).mappings().fetchall()

        total = (await s.execute(text(f"""
            SELECT COUNT(*) FROM "User" u
            JOIN "StudentProfile" sp ON sp."userId" = u.id {where}
        """), {k: v for k, v in params.items() if k not in ("limit", "offset")}
        )).scalar()

    return {
        "students":   [dict(r) for r in rows],
        "pagination": {
            "total":      total,
            "page":       page,
            "limit":      limit,
            "totalPages": -(-total // limit),  # ceiling division
        },
    }

# ── Faculty List ──────────────────────────────────────────────────────────────
@app.get("/api/admin/faculty")
async def list_faculty(
    page:        int           = Query(1, ge=1),
    limit:       int           = Query(20, ge=1, le=200),
    search:      Optional[str] = Query(None),
    department:  Optional[str] = Query(None),
    designation: Optional[str] = Query(None),
    status:      Optional[str] = Query(None),
    _: dict = Depends(require_admin),
):
    filters, params = [], {"offset": (page - 1) * limit, "limit": limit}

    if search:
        filters.append("""(
            fp."firstName" ILIKE :search OR fp."lastName" ILIKE :search
            OR fp."employeeId" ILIKE :search OR u.email ILIKE :search
        )""")
        params["search"] = f"%{search}%"
    if department:
        filters.append("fp.department = :department"); params["department"] = department
    if designation:
        filters.append("fp.designation = :designation"); params["designation"] = designation
    if status:
        filters.append("fp.status = :status"); params["status"] = status

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    async with FIMSSession() as s:
        rows = (await s.execute(text(f"""
            SELECT u.id, u.email, u."createdAt",
                   fp."employeeId", fp."firstName", fp."lastName",
                   fp.department, fp.designation, fp.status,
                   fp."highestQualification", fp."dateOfJoiningCOEP",
                   fp."natureOfAssociation"
            FROM "User" u
            JOIN "FacultyProfile" fp ON fp."userId" = u.id
            {where}
            ORDER BY u."createdAt" DESC
            LIMIT :limit OFFSET :offset
        """), params)).mappings().fetchall()

        total = (await s.execute(text(f"""
            SELECT COUNT(*) FROM "User" u
            JOIN "FacultyProfile" fp ON fp."userId" = u.id {where}
        """), {k: v for k, v in params.items() if k not in ("limit", "offset")}
        )).scalar()

    return {
        "faculty":    [dict(r) for r in rows],
        "pagination": {"total": total, "page": page, "limit": limit, "totalPages": -(-total // limit)},
    }

# ── NFS Staff List ────────────────────────────────────────────────────────────
@app.get("/api/admin/nfs-staff")
async def list_nfs_staff(
    page:       int           = Query(1, ge=1),
    limit:      int           = Query(20, ge=1, le=200),
    search:     Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    category:   Optional[str] = Query(None),
    status:     Optional[str] = Query(None),
    _: dict = Depends(require_admin),
):
    filters, params = [], {"offset": (page - 1) * limit, "limit": limit}

    if search:
        filters.append("""(
            sp."firstName" ILIKE :search OR sp."lastName" ILIKE :search
            OR sp."employeeId" ILIKE :search OR u.email ILIKE :search
        )""")
        params["search"] = f"%{search}%"
    if department:
        filters.append("sp.department = :department"); params["department"] = department
    if category:
        filters.append("sp.category = :category"); params["category"] = category
    if status:
        filters.append("sp.status = :status"); params["status"] = status

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    async with NFSSession() as s:
        rows = (await s.execute(text(f"""
            SELECT u.id, u.email, u."createdAt",
                   sp."employeeId", sp."firstName", sp."lastName",
                   sp.department, sp.designation, sp.category,
                   sp.status, sp."dateOfJoining", sp."natureOfAppointment"
            FROM "User" u
            JOIN "StaffProfile" sp ON sp."userId" = u.id
            {where}
            ORDER BY u."createdAt" DESC
            LIMIT :limit OFFSET :offset
        """), params)).mappings().fetchall()

        total = (await s.execute(text(f"""
            SELECT COUNT(*) FROM "User" u
            JOIN "StaffProfile" sp ON sp."userId" = u.id {where}
        """), {k: v for k, v in params.items() if k not in ("limit", "offset")}
        )).scalar()

    return {
        "staff":      [dict(r) for r in rows],
        "pagination": {"total": total, "page": page, "limit": limit, "totalPages": -(-total // limit)},
    }

# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
