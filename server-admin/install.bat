@echo off
REM Run this from the server-admin directory on Windows 11
REM Requires Python 3.11+ from python.org (NOT Microsoft Store version)

echo Upgrading pip and build tools...
python -m pip install --upgrade pip setuptools wheel

echo Installing server-admin dependencies...
pip install -r requirements.txt

echo Done. Start with: uvicorn main:app --reload --port 4004
