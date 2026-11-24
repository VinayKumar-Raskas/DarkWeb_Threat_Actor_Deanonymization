# Dark Web Threat Actor Deanonymization - Startup Script
# Starts ML Service, Backend, and Frontend

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Dark Web Deanonymizer - Starting Up" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$projectRoot = $PSScriptRoot
$javaHome = "C:\Program Files\ojdkbuild\java-17-openjdk-17.0.3.0.6-1"
$env:JAVA_HOME = $javaHome
$mavenBin = Join-Path $projectRoot "tools\apache-maven-3.9.6\bin"
$env:Path = "$javaHome\bin;$mavenBin;$env:Path"

$mlDir = Join-Path $projectRoot "ml-service"
$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"

Write-Host "[1/3] Starting Python ML Microservice (FastAPI + Scikit-Learn)..." -ForegroundColor Yellow
$mlJob = Start-Job -ScriptBlock {
    param($dir)
    cd $dir
    python run.py
} -ArgumentList $mlDir

Write-Host "Waiting for ML service to initialize..." -ForegroundColor Green
Start-Sleep -Seconds 4

Write-Host "[2/3] Starting Spring Boot Backend (Java 17 + H2)..." -ForegroundColor Yellow
$backendJob = Start-Job -ScriptBlock {
    param($dir, $path)
    $env:Path = $path
    cd $dir
    mvn spring-boot:run
} -ArgumentList $backendDir, $env:Path

Write-Host "Waiting for backend to initialize..." -ForegroundColor Green
Start-Sleep -Seconds 12

Write-Host "[3/3] Starting Next.js Frontend..." -ForegroundColor Yellow
$frontendJob = Start-Job -ScriptBlock {
    param($dir)
    cd $dir
    cmd.exe /c "npm run dev"
} -ArgumentList $frontendDir

Write-Host "Waiting for frontend to initialize..." -ForegroundColor Green
Start-Sleep -Seconds 6

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Application Started Successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Frontend URL:    http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend API URL: http://localhost:8080" -ForegroundColor Cyan
Write-Host "Python ML URL:   http://localhost:8000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Login Credentials:" -ForegroundColor Yellow
Write-Host "  Username: admin" -ForegroundColor White
Write-Host "  Password: admin" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop all services" -ForegroundColor Red
Write-Host ""

try {
    while ($true) {
        if ($backendJob.State -eq "Failed" -or $frontendJob.State -eq "Failed" -or $mlJob.State -eq "Failed") {
            Write-Host "One of the services reported a fault. Review logs." -ForegroundColor Red
            break
        }
        Start-Sleep -Seconds 5
    }
} finally {
    Write-Host "Stopping all services..." -ForegroundColor Yellow
    $backendJob | Stop-Job -ErrorAction SilentlyContinue
    $frontendJob | Stop-Job -ErrorAction SilentlyContinue
    $mlJob | Stop-Job -ErrorAction SilentlyContinue
    Write-Host "Services stopped." -ForegroundColor Green
}
