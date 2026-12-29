@echo off
setlocal
cd /d "%~dp0"
title Xingjian - Local Web
python -c "import sys;sys.exit(0 if sys.version_info >= (3,9) else 1)" >nul 2>&1
if not errorlevel 1 (
  python -B launcher.py
  goto :finished
)
py -3 -c "import sys;sys.exit(0 if sys.version_info >= (3,9) else 1)" >nul 2>&1
if not errorlevel 1 (
  py -3 -B launcher.py
  goto :finished
)
echo Python 3.9 or newer is required. You can use the private website or the offline HTML instead.
pause
exit /b 1
:finished
if errorlevel 1 pause
endlocal
