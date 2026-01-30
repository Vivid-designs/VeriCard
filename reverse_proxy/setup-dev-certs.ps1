#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Sets up development certificates for the Vericard reverse proxy.

.DESCRIPTION
    This script generates, trusts, and configures development certificates for HTTPS.
    It uses dotnet dev-certs to create certificates and imports them into the Windows
    Certificate Store (CurrentUser\My) for use with Kestrel.

.PARAMETER CertFolder
    The folder where exported certificates will be stored. Default: ./certs

.PARAMETER CertPassword
    Password for the exported PFX file. Default: auto-generated or "DevCertPassword123!"

.PARAMETER Force
    Force regeneration of certificates even if they already exist.

.EXAMPLE
    .\setup-dev-certs.ps1
    
.EXAMPLE
    .\setup-dev-certs.ps1 -CertFolder "C:\certs" -Force

.NOTES
    Run this script as Administrator for certificate trust operations.
#>

param(
    [string]$CertFolder = "./certs",
    [string]$CertPassword = "DevCertPassword123!",
    [switch]$Force
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-Step { param($Message) Write-Host "`n[$([char]0x2713)] $Message" -ForegroundColor Green }
function Write-Info { param($Message) Write-Host "    $Message" -ForegroundColor Cyan }
function Write-Warn { param($Message) Write-Host "    [!] $Message" -ForegroundColor Yellow }
function Write-Err { param($Message) Write-Host "    [X] $Message" -ForegroundColor Red }

Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "  Vericard Dev Certificate Setup" -ForegroundColor Magenta
Write-Host "========================================`n" -ForegroundColor Magenta

# Resolve cert folder to absolute path
$CertFolder = [System.IO.Path]::GetFullPath($CertFolder)
$PfxPath = Join-Path $CertFolder "dev-cert.pfx"

# Step 1: Create certs folder if it doesn't exist
Write-Step "Checking certificate folder..."
if (-not (Test-Path $CertFolder)) {
    New-Item -ItemType Directory -Path $CertFolder -Force | Out-Null
    Write-Info "Created folder: $CertFolder"
} else {
    Write-Info "Folder exists: $CertFolder"
}

# Step 2: Clean existing dev certificates if Force is specified
if ($Force) {
    Write-Step "Cleaning existing development certificates..."
    dotnet dev-certs https --clean 2>$null
    Write-Info "Cleaned existing certificates"
    
    if (Test-Path $PfxPath) {
        Remove-Item $PfxPath -Force
        Write-Info "Removed existing PFX file"
    }
}

# Step 3: Generate and trust the development certificate
Write-Step "Generating development certificate..."
$trustResult = dotnet dev-certs https --trust 2>&1
if ($LASTEXITCODE -ne 0) {
    # Certificate might already exist and be trusted
    if ($trustResult -match "already exists") {
        Write-Info "Development certificate already exists and is trusted"
    } else {
        Write-Warn "Certificate trust output: $trustResult"
    }
} else {
    Write-Info "Development certificate created and trusted"
}

# Step 4: Export the certificate to PFX
Write-Step "Exporting certificate to PFX..."
$exportResult = dotnet dev-certs https --export-path $PfxPath --password $CertPassword 2>&1
if ($LASTEXITCODE -ne 0) {
    if ($exportResult -match "already exists") {
        Write-Info "PFX file already exists at: $PfxPath"
    } else {
        Write-Err "Failed to export certificate: $exportResult"
        exit 1
    }
} else {
    Write-Info "Exported to: $PfxPath"
}

# Step 5: Get the certificate thumbprint from the store
Write-Step "Retrieving certificate thumbprint..."
$cert = Get-ChildItem -Path Cert:\CurrentUser\My | 
    Where-Object { $_.Subject -match "localhost" -and $_.FriendlyName -match "ASP.NET" } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

if ($null -eq $cert) {
    # Try to find any localhost certificate
    $cert = Get-ChildItem -Path Cert:\CurrentUser\My | 
        Where-Object { $_.Subject -match "localhost" } |
        Sort-Object NotAfter -Descending |
        Select-Object -First 1
}

if ($null -eq $cert) {
    Write-Err "Could not find development certificate in Windows Certificate Store"
    Write-Warn "You may need to run 'dotnet dev-certs https --trust' manually"
    exit 1
}

$thumbprint = $cert.Thumbprint
Write-Info "Certificate Thumbprint: $thumbprint"
Write-Info "Certificate Subject: $($cert.Subject)"
Write-Info "Certificate Expiry: $($cert.NotAfter)"

# Step 6: Update .env file with certificate configuration
Write-Step "Updating .env file..."
$envPath = Join-Path $PSScriptRoot ".env"
$envContent = @"
# Server Configuration
PORT=443
FRONTEND_URL=http://localhost:3000

# Certificate Configuration (Windows Certificate Store - preferred for development)
CERT_THUMBPRINT=$thumbprint

# Certificate Configuration (File-based - for production or alternative setup)
# Uncomment and set these if not using Windows Certificate Store
# CERT_PATH=$PfxPath
# CERT_PASSWORD=$CertPassword
"@

Set-Content -Path $envPath -Value $envContent -Encoding UTF8
Write-Info "Updated .env with certificate thumbprint"

# Step 7: Display summary
Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "  Setup Complete!" -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta

Write-Host "`nConfiguration:" -ForegroundColor White
Write-Host "  Certificate Store: CurrentUser\My" -ForegroundColor Gray
Write-Host "  Thumbprint:        $thumbprint" -ForegroundColor Gray
Write-Host "  PFX Backup:        $PfxPath" -ForegroundColor Gray
Write-Host "  .env Updated:      Yes" -ForegroundColor Gray

Write-Host "`nNext Steps:" -ForegroundColor White
Write-Host "  1. Review the .env file configuration" -ForegroundColor Gray
Write-Host "  2. Run 'dotnet run' to start the reverse proxy" -ForegroundColor Gray
Write-Host "  3. Access https://localhost:443 in your browser" -ForegroundColor Gray

Write-Host "`nFor production:" -ForegroundColor Yellow
Write-Host "  - Use a proper SSL certificate from a CA" -ForegroundColor Gray
Write-Host "  - Set CERT_PATH and CERT_PASSWORD in .env" -ForegroundColor Gray
Write-Host "  - Remove or comment out CERT_THUMBPRINT" -ForegroundColor Gray

Write-Host ""
