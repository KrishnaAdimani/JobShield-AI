@echo off
setlocal
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:5173/api/health >nul 2>nul && goto ready
where uv >nul || goto fail
where npm.cmd >nul || goto fail
if not exist node_modules\vite call npm.cmd ci
if errorlevel 1 goto fail
call npm.cmd run build
if errorlevel 1 goto fail
uv python install 3.12 || goto fail
for /f "delims=" %%i in ('uv python find --system 3.12') do set "PY=%%i"
set "PYTHONPATH=%CD%\vendor"
if not exist vendor\flask uv pip install --target vendor --python "%PY%" -r requirements.txt
if errorlevel 1 goto fail
"%PY%" -c "import sqlalchemy" || powershell -NoProfile -Command "Get-ChildItem vendor/sqlalchemy -Recurse -Filter *.pyd | Rename-Item -NewName {$_.Name+'.disabled'}"
"%PY%" -m flask --app server db upgrade || goto fail
start "JobShield API" /min "%PY%" server.py
start "JobShield Web" /min node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 5173 --strictPort
for /L %%i in (1,1,45) do (
 curl.exe -fsS http://127.0.0.1:5173/api/health >nul 2>nul && goto ready
 powershell -NoProfile -Command "Start-Sleep -Seconds 1"
)
:fail
echo Check Node.js, uv, dependencies and available ports 5050 and 5173.
pause
exit /b 1
:ready
start "" http://127.0.0.1:5173/
