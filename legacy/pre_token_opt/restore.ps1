<#
.SYNOPSIS
  Restores Mini Studio files backed up before the 2026-12-17 token-optimization pass.
.PARAMETER RemoveNew
  Also delete the new helper files added during the token-optimization pass.
#>
param(
  [switch]$RemoveNew
)

$ErrorActionPreference = "Stop"
$bakRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$studioRoot = Split-Path -Parent (Split-Path -Parent $bakRoot)

$backedUp = @(
  "AGENTS.md",
  ".agents\skills\mini-studio\SKILL.md",
  "Tools\pipeline\qc\qc_render.py",
  "Tools\pipeline\qc\director_gate.py",
  "Tools\runners\studio_doctor.py"
)

foreach ($rel in $backedUp) {
  $src = Join-Path $bakRoot $rel
  $dst = Join-Path $studioRoot $rel
  if (-not (Test-Path -LiteralPath $src)) {
    Write-Error "Backup file missing: $src"
    exit 1
  }
  Copy-Item -LiteralPath $src -Destination $dst -Force
  Write-Host "Restored: $rel"
}

if ($RemoveNew) {
  $added = @(
    "Tools\REGISTRY.md",
    "Tools\director\DIRECTOR_CHEATSHEET.md",
    "Tools\runners\style_brief.py",
    "Tools\runners\scaffold_project.py",
    "Tools\pipeline\qc\make_look_proof_sheet.py"
  )
  foreach ($rel in $added) {
    $target = Join-Path $studioRoot $rel
    if (Test-Path -LiteralPath $target) {
      Remove-Item -LiteralPath $target -Force
      Write-Host "Removed added file: $rel"
    }
  }
}

Write-Host "Restore complete. Verify with: python -B `"Tools/runners/studio_doctor.py`""
