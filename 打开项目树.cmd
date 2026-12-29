@echo off
setlocal
set "PROJECT_TREE_SCRIPT=%~dp0plugins\project-tree\skills\project-tree\scripts\tree.mjs"
if not exist "%PROJECT_TREE_SCRIPT%" set "PROJECT_TREE_SCRIPT=%USERPROFILE%\Documents\Codex\ProjectTree\plugins\project-tree\skills\project-tree\scripts\tree.mjs"
set "PROJECT_TREE_CHECK=0"
if /i "%~1"=="--check" set "PROJECT_TREE_CHECK=1"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $runner=$env:PROJECT_TREE_SCRIPT; if(-not (Test-Path -LiteralPath $runner)){throw 'Project Tree is missing. Please restore the plugin package.'}; $nodeExe=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object -Property Version -Descending | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'} | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1; if(-not $nodeExe){$nodeExe=(Get-Command node.exe -CommandType Application -ErrorAction Stop).Source}; $url=(& $nodeExe $runner panel); if($LASTEXITCODE -ne 0 -or $url -notmatch '^http://127\.0\.0\.1:[0-9]{4,5}/#[a-f0-9]{48}$'){throw 'Could not open the local project panel.'}; if($env:PROJECT_TREE_CHECK -eq '1'){Write-Output 'Project Tree is ready.'}else{Start-Process -FilePath $url}"
if errorlevel 1 (
  if "%PROJECT_TREE_CHECK%"=="0" pause
  exit /b 1
)
endlocal
