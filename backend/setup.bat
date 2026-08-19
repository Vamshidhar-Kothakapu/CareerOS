@echo off
REM One-command setup for the Wayfare backend (Windows).
REM
REM A committed venv folder isn't portable (it bakes in absolute paths and
REM platform-specific binaries), so instead this script builds one for you,
REM fresh, in a few seconds. Run it once, then use venv\Scripts\activate
REM for every future session.

cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo Error: python was not found on PATH. Install Python 3.10+ and try again.
  exit /b 1
)

if not exist venv (
  echo Creating virtual environment in .\venv ...
  python -m venv venv
) else (
  echo .\venv already exists, reusing it.
)

echo Installing dependencies...
call venv\Scripts\pip install --upgrade pip >nul
call venv\Scripts\pip install -r requirements.txt
call venv\Scripts\pip install -r requirements-dev.txt

echo.
echo Setup complete. Next steps:
echo   venv\Scripts\activate
echo   uvicorn main:app --reload --port 8000
echo.
echo Then open http://127.0.0.1:8000/docs to explore the API, or run
echo the frontend (cd ..\frontend ^&^& npm install ^&^& npm run dev) to use the app.
