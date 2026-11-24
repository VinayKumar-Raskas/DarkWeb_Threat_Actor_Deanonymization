@echo off
REM Dark Web Threat Actor Deanonymization - Startup Script
REM This script starts ML Service, Backend, and Frontend

echo ========================================
echo Dark Web Deanonymizer - Starting Up
echo ========================================
echo.

REM Set up Java and Maven paths
set JAVA_HOME=C:\Program Files\ojdkbuild\java-17-openjdk-17.0.3.0.6-1
set MAVEN_HOME=C:\Users\LENOVO\OneDrive\Desktop\sem 5\Dark web\DarkWeb_Threat_Actor_Deanonymization-master\tools\apache-maven-3.9.6
set PATH=%PATH%;%JAVA_HOME%\bin;%MAVEN_HOME%\bin

cd /d "C:\Users\LENOVO\OneDrive\Desktop\sem 5\Dark web\DarkWeb_Threat_Actor_Deanonymization-master"

echo [1/3] Starting Python ML Microservice (FastAPI + Scikit-Learn)...
start "DarkWeb ML Service" cmd /k "cd ml-service && python run.py"
timeout /t 5 /nobreak

echo [2/3] Starting Spring Boot Backend (Java 17 + H2 Database)...
start "DarkWeb Backend" cmd /k "cd backend && mvn spring-boot:run"
timeout /t 12 /nobreak

echo [3/3] Starting Next.js Frontend (React 18 + Tailwind)...
start "DarkWeb Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 8 /nobreak

echo.
echo ========================================
echo Application Services Initialized!
echo ========================================
echo.
echo Frontend URL:    http://localhost:3000
echo Backend API URL: http://localhost:8080
echo Python ML URL:   http://localhost:8000 (Docs: /docs)
echo.
echo Login Credentials:
echo   Username: admin
echo   Password: admin
echo.
echo Three terminal windows have opened for ML Service, Backend, and Frontend.
echo Close those windows to terminate the services.
echo.
pause
