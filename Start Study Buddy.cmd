@echo off
cd /d "%~dp0"
python setup_local.py
if errorlevel 1 (
    pause
    exit /b 1
)
python server.py --open
if errorlevel 1 pause
