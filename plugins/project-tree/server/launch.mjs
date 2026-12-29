import { problem } from '../skills/project-tree/assets/strings.mjs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
export const entryLink = 'codex://plugins/project-tree@project-tree-local/app/open_project_tree';

function localLink(url) {
  if (process.platform !== 'win32') throw problem('windowsOnly');
  if (url !== entryLink && !/^codex:\/\/(?:threads\/[\da-f-]{36}|new\?path=[^&\s#]+)$/i.test(url))
    throw problem('badLink');
  const powershell = path.join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe'
  );
  return new Promise((resolve, reject) => {
    const child = spawn(
      powershell,
      [
        '-NoLogo',
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "$ErrorActionPreference='Stop'; Start-Process -FilePath $env:PROJECT_TREE_TARGET",
      ],
      {
        env: { ...process.env, PROJECT_TREE_TARGET: url },
        stdio: 'ignore',
        windowsHide: true,
        shell: false,
        timeout: 12000,
      }
    );
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve({ opened: true }) : reject(problem('codexMissing'))
    );
  });
}
export function openTree() {
  return localLink(entryLink);
}
export function openProject(tree, args) {
  const p = tree.projects.find((x) => x.id === args.projectId);
  if (!p || p.kind === 'chatgpt') throw problem('needLocal');
  if (args.mode === 'continue') {
    if (!/^[\da-f-]{36}$/i.test(p.thread)) throw problem('noChat');
    return localLink('codex://threads/' + p.thread);
  }
  if (args.mode !== 'new' || !Number.isSafeInteger(args.rootIndex) || args.rootIndex < 0)
    throw problem('needDir');
  const root = p.roots[args.rootIndex];
  if (
    !root ||
    !/^[a-zA-Z]:[\\/]/.test(root) ||
    !fs.statSync(root, { throwIfNoEntry: false })?.isDirectory()
  )
    throw problem('missingDir');
  return localLink('codex://new?path=' + encodeURIComponent(root));
}
