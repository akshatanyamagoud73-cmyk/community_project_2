@echo off
setlocal
set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

where node.exe >nul 2>&1
if errorlevel 1 (
  echo CleanTrack needs Node.js. Install Node.js, then run this file again.
  pause
  exit /b 1
)
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm included, then try again.
  pause
  exit /b 1
)
if not exist "backend\node_modules" (
  echo Installing backend packages...
  pushd "backend"
  call npm.cmd install
  if errorlevel 1 goto :failed
  popd
)
if not exist "frontend\node_modules" (
  echo Installing frontend packages...
  pushd "frontend"
  call npm.cmd install
  if errorlevel 1 goto :failed
  popd
)

if not exist "backend\.env" (
  echo Creating local backend settings...
  node.exe -e "require('fs').writeFileSync('backend/.env', 'PORT=5000\nJWT_SECRET='+require('crypto').randomBytes(32).toString('hex')+'\nJWT_EXPIRES_IN=7d\nFRONTEND_ORIGIN=http://localhost:5173\nDATABASE_FILE=./database/waste-monitor.db\nUPLOAD_DIR=./uploads\n', 'utf8')"
  if errorlevel 1 goto :failed
)

powershell.exe -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:5000/api/health'; if ($r.StatusCode -eq 200 -and $r.Content -match 'status') { exit 0 } } catch {}; exit 1" >nul 2>&1
if errorlevel 1 start "CleanTrack API" /D "%PROJECT_DIR%backend" cmd.exe /k "npm.cmd run dev"
powershell.exe -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:5173/'; if ($r.StatusCode -eq 200 -and $r.Content -match 'CleanTrack') { exit 0 } } catch {}; exit 1" >nul 2>&1
if errorlevel 1 start "CleanTrack Website" /D "%PROJECT_DIR%frontend" cmd.exe /k "npm.cmd run dev"

echo Waiting for CleanTrack to start...
powershell.exe -NoProfile -Command "Start-Sleep -Seconds 3"
powershell.exe -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:5173/'; if ($r.StatusCode -eq 200 -and $r.Content -match 'CleanTrack') { exit 0 } } catch {}; exit 1" >nul 2>&1
if errorlevel 1 goto :startup_failed

:open_site
powershell.exe -NoProfile -Command "Start-Process 'http://localhost:5173'"
echo CleanTrack is opening. Leave the CleanTrack API and Website windows running.
echo Close those windows when you want to stop the local app.
exit /b 0

:startup_failed
echo CleanTrack did not become ready. Check the CleanTrack Website and API windows for an error.
pause
exit /b 1

:failed
echo CleanTrack could not finish starting. Check the messages above and try again.
pause
exit /b 1
