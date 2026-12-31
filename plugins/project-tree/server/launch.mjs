import { problem } from '../skills/project-tree/assets/strings.mjs';
import { pathStyle } from '../skills/project-tree/scripts/paths.mjs';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import fs from 'node:fs';
export const entryLink = 'codex://plugins/project-tree@project-tree-local/app/open_project_tree';

const powershell = path.win32.join(
  process.env.SystemRoot || 'C:\\Windows',
  'System32',
  'WindowsPowerShell',
  'v1.0',
  'powershell.exe'
);
// Both native prompts use fixed scripts without any user input or shell expansion.
export function chooserCommand(platform = process.platform) {
  if (platform === 'darwin')
    return {
      file: '/usr/bin/osascript',
      args: [
        '-e',
        'try\nreturn POSIX path of (choose folder)\non error number -128\nreturn ""\nend try',
      ],
    };
  if (platform !== 'win32') throw problem('chooseFailed');
  const script = [
    "$ErrorActionPreference = 'Stop'",
    'Add-Type -AssemblyName System.Windows.Forms',
    '[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)',
    '$picker = [Windows.Forms.FolderBrowserDialog]::new()',
    '$picker.ShowNewFolderButton = $false',
    '$owner = [Windows.Forms.Form]::new()',
    '$owner.TopMost = $true',
    'try { if ($picker.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) { [Console]::Write($picker.SelectedPath) } } finally { $picker.Dispose(); $owner.Dispose() }',
  ].join('\n');
  return {
    file: powershell,
    args: ['-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-Command', script],
  };
}
let picking = false;
export async function chooseDirectory() {
  if (picking) throw problem('choosing');
  picking = true;
  try {
    const { file, args } = chooserCommand();
    const { stdout } = await promisify(execFile)(file, args, {
      encoding: 'utf8',
      windowsHide: true,
      shell: false,
      timeout: 120000,
      maxBuffer: 65536,
    });
    const choice = stdout.replace(/\r?\n$/, '');
    if (!choice) return { path: '' };
    if (!pathStyle(choice)) throw problem('chooseFailed');
    return { path: path.normalize(choice) };
  } catch {
    throw problem('chooseFailed');
  } finally {
    picking = false;
  }
}

// Pass a single encoded URL to the OS. No project name or path is shell code.
export function linkCommand(url, platform = process.platform) {
  if (url !== entryLink && !/^codex:\/\/(?:threads\/[\da-f-]{36}|new\?path=[^&\s#]+)$/i.test(url))
    throw problem('badLink');
  if (platform === 'darwin') return { file: '/usr/bin/open', args: [url] };
  if (platform !== 'win32') throw problem('desktopOnly');
  return {
    file: powershell,
    args: [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      "$ErrorActionPreference='Stop'; Start-Process -FilePath $env:PROJECT_TREE_TARGET",
    ],
    env: { PROJECT_TREE_TARGET: url },
  };
}
function localLink(url) {
  const { file, args, env } = linkCommand(url);
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      env: env ? { ...process.env, ...env } : process.env,
      stdio: 'ignore',
      windowsHide: true,
      shell: false,
      timeout: 12000,
    });
    child.on('error', () => reject(problem('codexMissing')));
    child.on('exit', (code) =>
      code === 0 ? resolve({ opened: true }) : reject(problem('codexMissing'))
    );
  });
}
export function openTree() {
  return localLink(entryLink);
}
export function projectURL(tree, args, platform = process.platform) {
  const p = tree.projects.find((x) => x.id === args.projectId);
  if (!p || p.kind === 'chatgpt') throw problem('needLocal');
  if (args.mode === 'continue') {
    if (!/^[\da-f-]{36}$/i.test(p.thread)) throw problem('noChat');
    return 'codex://threads/' + p.thread;
  }
  if (args.mode !== 'new' || !Number.isSafeInteger(args.rootIndex) || args.rootIndex < 0)
    throw problem('needDir');
  const root = p.roots[args.rootIndex];
  if (!root) throw problem('needDir');
  if (pathStyle(root) !== (platform === 'win32' ? 'win32' : 'posix')) throw problem('foreignPath');
  return 'codex://new?path=' + encodeURIComponent(root);
}
export function openProject(tree, args) {
  const url = projectURL(tree, args);
  if (args.mode === 'new') {
    const root = tree.projects.find((x) => x.id === args.projectId).roots[args.rootIndex];
    if (!fs.statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw problem('missingDir');
  }
  return localLink(url);
}
