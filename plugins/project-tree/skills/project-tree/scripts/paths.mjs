import os from 'node:os';
import path from 'node:path';

const drive = /^[A-Za-z]:[\\/]/;

// Backups can travel across platforms. Validate the saved path on its own
// terms, then check the actual host separately before opening a project.
export function pathStyle(value) {
  if (typeof value !== 'string' || value.length > 4096 || /[\x00-\x1f]/.test(value)) return null;
  if (drive.test(value) && !/["<>|*?]/.test(value)) return 'win32';
  if (value.startsWith('/') && !value.startsWith('//')) return 'posix';
  return null;
}

export function rootKey(value) {
  if (drive.test(value))
    return path.win32
      .normalize(value)
      .toLowerCase()
      .replace(/[\\]+$/, '');
  // macOS volumes can be case-sensitive. Preserve case and normalize accents.
  return path.posix.normalize(value).normalize('NFC').replace(/\/+$/, '') || '/';
}

export function pathName(value) {
  return (drive.test(value) ? path.win32 : path.posix).basename(value) || value;
}

export function shortcutPath(value, home = os.homedir()) {
  let text = typeof value === 'string' ? value.trim() : '';
  if (/^(['"]).*\1$/.test(text)) text = text.slice(1, -1);
  if (text === '~' || text.startsWith('~/')) {
    const pathType = drive.test(home) ? path.win32 : path.posix;
    return pathType.join(home, text.slice(2));
  }
  return text;
}

export function dataDirectory(platform, home) {
  if (platform === 'darwin')
    return path.posix.join(home, 'Library', 'Application Support', 'Codex Project Tree');
  const flavor = platform === 'win32' ? path.win32 : path.posix;
  return flavor.join(home, 'Documents', 'Codex', 'ProjectTreeData');
}
