@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "TREE_NODE="
for %%F in (node.exe) do set "TREE_NODE=%%~$PATH:F"
if defined TREE_NODE goto run
for /f "delims=" %%F in ('%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$r=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*'; $v=$null; foreach($p in $r){$f=Join-Path $p.InstallLocation 'dependencies\node\bin\node.exe'; if(($p.Version -gt $v) -and (Test-Path -LiteralPath $f)){$v=$p.Version; $n=$f}}; if($n){Write-Output $n}"') do set "TREE_NODE=%%F"
if defined TREE_NODE goto run
echo Project Tree requires the Codex runtime or Node.js 22+. 1>&2
exit /b 1
:run
"%TREE_NODE%" "%~dp0main.mjs"
exit /b %errorlevel%
