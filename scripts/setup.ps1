# Setup and Launcher Script for Smart Traffic Management & Accident Prevention System
# This script installs Node.js/npm and pnpm (if not already installed), installs dependencies,
# downloads .env files from Google Drive, and launches the application in separate terminals.

# Run this command before running this script
# Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy Bypass -Force

# Install these software if you haven't already:
# 1. Node.js (https://nodejs.org/dist/v22.22.3/node-v22.22.3-x64.msi)
# 2. Python pip (https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe)
# 3. uv (pip install uv)
# 4. pnpm (npm i -g pnpm)
# 5. MongoDB Community Edition (https://www.mongodb.com/try/download/community)
# 6. Teseract OCR (https://github.com/tesseract-ocr/tesseract/releases/download/5.5.0/tesseract-ocr-w64-setup-5.5.0.20241111.exe)

# Links to software installation: https://1024terabox.com/s/1OZTqlQPuGcQtB-CrZM87Hg

# Add Teseract OCR to your system PATH after installation (https://docs.coro.net/featured/agent/install-tesseract-windows#adding-the-tesseract-ocr-installation-directory-to-the-path-environment-variable)

# ==================== CONFIGURATION ====================
# Replace the values below with your actual Google Drive file IDs for each environment file:
$driveFileIds = @{
    "admin"      = "1w1z6rReN6vuisJLgWg9rEByXY59zve8l"
    "server"     = "1WDFTKOIavuKs5BWY1AW8ONiecFoy6ToB"
    "client"     = "1_hXmpA4Q3rW1BOl-eTplBhLXRkF1CsAy"
    "ai-engine"  = "1CX6USuLu05voXBox_Baz2lHbBbdT331Q"
}
# =======================================================

$projectRoot = Split-Path -Path $PSScriptRoot -Parent

# 1. Check and Install Node.js (which includes npm)
Write-Host "=== Step 1: Checking for Node.js ===" -ForegroundColor Cyan
$nodeInstalled = $null
try {
    $nodeVersion = node --version 2>&1
    if ($nodeVersion -match "^v\d+") {
        Write-Host "Node.js is already installed: $nodeVersion" -ForegroundColor Green
        $nodeInstalled = $true
    }
} catch {
    $nodeInstalled = $false
}

if (-not $nodeInstalled) {
    Write-Host "Node.js is not found. Attempting to install Node.js via winget..." -ForegroundColor Yellow
    try {
        winget install --id OpenJS.NodeJS --silent --accept-source-agreements --accept-package-agreements
        Write-Host "Node.js installation completed! Please restart your terminal if needed." -ForegroundColor Green
    } catch {
        Write-Error "Failed to install Node.js via winget. Please download it manually from https://nodejs.org/"
        exit 1
    }
}

# 2. Check and Install pnpm
Write-Host "`n=== Step 2: Checking for pnpm ===" -ForegroundColor Cyan
$pnpmInstalled = $null
try {
    $pnpmVersion = pnpm --version 2>&1
    if ($pnpmVersion -match "^\d+") {
        Write-Host "pnpm is already installed: v$pnpmVersion" -ForegroundColor Green
        $pnpmInstalled = $true
    }
} catch {
    $pnpmInstalled = $false
}

if (-not $pnpmInstalled) {
    Write-Host "pnpm is not found. Installing pnpm globally via npm..." -ForegroundColor Yellow
    try {
        npm install -g pnpm
        Write-Host "pnpm installed successfully!" -ForegroundColor Green
    } catch {
        Write-Host "npm install failed. Attempting standalone pnpm installation..." -ForegroundColor Yellow
        try {
            Invoke-Expression (Invoke-WebRequest -Uri https://get.pnpm.io/install.ps1 -UseBasicParsing).Content
            Write-Host "pnpm installed successfully!" -ForegroundColor Green
        } catch {
            Write-Error "Failed to install pnpm. Please install it manually from https://pnpm.io/installation"
            exit 1
        }
    }
}

# 3. Check and Install MongoDB Community Edition
Write-Host "`n=== Step 3: Checking for MongoDB Community Edition ===" -ForegroundColor Cyan
$mongoService = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue

if ($mongoService -ne $null) {
    Write-Host "MongoDB is already installed." -ForegroundColor Green
    if ($mongoService.Status -ne "Running") {
        Write-Host "Starting MongoDB Service..." -ForegroundColor Yellow
        try {
            Start-Service -Name "MongoDB" -ErrorAction Stop
            Write-Host "MongoDB Service is now running!" -ForegroundColor Green
        } catch {
            Write-Warning "Could not start MongoDB service automatically. You may need to run this script as Administrator."
        }
    } else {
        Write-Host "MongoDB Service is already running!" -ForegroundColor Green
    }
} else {
    Write-Host "MongoDB is not installed. Attempting to install MongoDB Community Edition via winget..." -ForegroundColor Yellow
    try {
        winget install --id MongoDB.Server --silent --accept-source-agreements --accept-package-agreements
        Write-Host "MongoDB Server installation completed!" -ForegroundColor Green
        
        # Give Windows a moment to register the service
        Start-Sleep -Seconds 5
        
        # Attempt to start the service
        $mongoService = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
        if ($mongoService -ne $null -and $mongoService.Status -ne "Running") {
            Write-Host "Starting newly installed MongoDB service..." -ForegroundColor Yellow
            Start-Service -Name "MongoDB" -ErrorAction SilentlyContinue
        }
    } catch {
        Write-Error "Failed to install MongoDB Server via winget. Please download it manually from https://www.mongodb.com/try/download/community"
    }
}

# 4. Install packages via pnpm i
Write-Host "`n=== Step 4: Installing Dependencies ===" -ForegroundColor Cyan
Write-Host "Running pnpm install in project root: $projectRoot" -ForegroundColor Yellow
Set-Location -Path $projectRoot
pnpm install

# 5. Download .env files from Google Drive
Write-Host "`n=== Step 5: Downloading .env Files from Google Drive ===" -ForegroundColor Cyan
Write-Host "If you have not set up your Google Drive file IDs yet, edit the top of scripts\setup.ps1" -ForegroundColor Yellow

function Download-EnvFile ($folderName, $fileId) {
    if ($fileId -eq "YOUR_ADMIN_ENV_DRIVE_FILE_ID" -or `
        $fileId -eq "YOUR_SERVER_ENV_DRIVE_FILE_ID" -or `
        $fileId -eq "YOUR_CLIENT_ENV_DRIVE_FILE_ID" -or `
        $fileId -eq "YOUR_AI_SERVICE_ENV_DRIVE_FILE_ID" -or `
        [string]::IsNullOrEmpty($fileId)) {
        Write-Host "Skipping ${folderName}: Please replace placeholder with your actual Google Drive File ID." -ForegroundColor Yellow
        return
    }
    
    $targetPath = Join-Path -Path $projectRoot -ChildPath "$folderName/.env"
    Write-Host "Downloading .env for $folderName to $targetPath..." -ForegroundColor Yellow
    
    $url = "https://docs.google.com/uc?export=download&id=$fileId"
    
    try {
        # Check if parent folder exists
        $parentFolder = Split-Path -Path $targetPath
        if (-not (Test-Path -Path $parentFolder)) {
            New-Item -ItemType Directory -Force -Path $parentFolder | Out-Null
        }
        
        # Invoke web request with custom User-Agent to prevent bot blockages
        $webClient = New-Object System.Net.WebClient
        $webClient.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36")
        $webClient.DownloadFile($url, $targetPath)
        
        Write-Host "Successfully downloaded .env for $folderName!" -ForegroundColor Green
    } catch {
        Write-Warning "Failed to download .env for ${folderName}: $_"
    }
}

foreach ($key in $driveFileIds.Keys) {
    Download-EnvFile -folderName $key -fileId $driveFileIds[$key]
}

# 6. Ensure uv is available and sync the AI engine from uv.lock
Write-Host "`n=== Step 6: Preparing AI Engine Python Environment ===" -ForegroundColor Cyan

function Ensure-Uv {
    try {
        $uvVersion = uv --version 2>&1
        if ($uvVersion -match "^uv ") {
            Write-Host "uv is already installed: $uvVersion" -ForegroundColor Green
            return
        }
    } catch {
    }

    Write-Host "uv is not found. Attempting to install uv via pip..." -ForegroundColor Yellow

    $pythonCommand = $null
    if (Get-Command py -ErrorAction SilentlyContinue) {
        $pythonCommand = "py"
    } elseif (Get-Command python -ErrorAction SilentlyContinue) {
        $pythonCommand = "python"
    }

    if ($null -eq $pythonCommand) {
        Write-Error "Python was not found, so uv cannot be installed via pip. Install Python first or install uv manually from https://docs.astral.sh/uv/getting-started/installation/"
        exit 1
    }

    try {
        & $pythonCommand -m pip install --user --upgrade uv

        $userBase = (& $pythonCommand -m site --user-base).Trim()
        $userScripts = Join-Path -Path $userBase -ChildPath "Scripts"
        if ((Test-Path -Path $userScripts) -and ($env:Path -notlike "*$userScripts*")) {
            $env:Path = "$userScripts;$env:Path"
        }

        $uvVersion = uv --version 2>&1
        if ($uvVersion -match "^uv ") {
            Write-Host "uv installed successfully: $uvVersion" -ForegroundColor Green
            return
        }

        throw "uv is still unavailable after installation."
    } catch {
        Write-Error "Failed to install uv via pip. Please install it manually from https://docs.astral.sh/uv/getting-started/installation/"
        exit 1
    }
}

function Sync-AiEngineDependencies {
    $aiEnginePath = Join-Path -Path $projectRoot -ChildPath "ai-engine"
    $uvLockPath = Join-Path -Path $aiEnginePath -ChildPath "uv.lock"

    if (-not (Test-Path -Path $uvLockPath)) {
        Write-Error "Could not find ai-engine\\uv.lock at $uvLockPath. Run this script from the repository root."
        exit 1
    }

    Write-Host "Syncing AI engine dependencies from uv.lock..." -ForegroundColor Yellow
    Set-Location -Path $aiEnginePath
    uv sync --frozen
    Set-Location -Path $projectRoot
    Write-Host "AI engine dependencies are ready." -ForegroundColor Green
}

Ensure-Uv
Sync-AiEngineDependencies

# 7. Run pnpm dev:ai in the first terminal and pnpm dev in the second terminal
Write-Host "`n=== Step 7: Launching Application Terminals ===" -ForegroundColor Cyan

# Set location back to project root inside the commands to ensure correct pathing
Write-Host "Launching Terminal 1: pnpm dev:ai (AI Engine)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location -Path '$projectRoot'; pnpm dev:ai"

Write-Host "Launching Terminal 2: pnpm dev (Admin, Server, Client)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location -Path '$projectRoot'; pnpm dev"

Write-Host "`nSetup execution finished! Terminals spawned successfully." -ForegroundColor Green

