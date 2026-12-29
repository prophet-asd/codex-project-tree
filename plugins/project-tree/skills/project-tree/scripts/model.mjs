import { problem } from '../assets/strings.mjs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export const fresh = () => ({ version: 1, folders: [], projects: [] });
const localId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const cloudId = /^g-p-[a-f0-9]{32}$/i;
const plain = (s, max = 512) =>
  typeof s === 'string' && s.trim() && s.length <= max && !/[\x00-\x1f]/.test(s);
const check = (ok, msg = 'invalidData') => {
  if (!ok) throw problem(msg);
};
const key = (s) => s.trim().normalize('NFKC').toLowerCase();
const label = (s) => {
  check(plain(s, 100) && !/[\\\/]/.test(s), 'invalidName');
  return s.trim();
};
const isPath = (p) =>
  plain(p, 4096) && (/^[a-zA-Z]:[\\/]/.test(p) || /^\/[^/]/.test(p)) && !/["<>|*?]/.test(p);
const rootKey = (p) =>
  /^[A-Za-z]:/.test(p)
    ? path.win32
        .normalize(p)
        .toLowerCase()
        .replace(/[\\]+$/, '')
    : path.posix.normalize(p);
const byId = (arr, id) => {
  const o = arr.find((x) => x.id === id);
  check(o, 'missingItem');
  return o;
};
const ensureParent = (s, id) => {
  if (id !== '') byId(s.folders, id);
};
const palette = ['jade', 'blue', 'gold', 'plum', 'rose', 'slate'];
export function validate(s) {
  check(s?.version === 1 && Array.isArray(s.folders) && Array.isArray(s.projects), 'backupOnly');
  check(s.folders.length + s.projects.length < 12000, 'tooMany');
  const ids = new Set(['']),
    names = new Set(),
    folders = new Map(),
    complete = new Set(['']);
  for (const f of s.folders) {
    check(
      f &&
        /^f-[a-f0-9-]{36}$/.test(f.id) &&
        !ids.has(f.id) &&
        palette.includes(f.color) &&
        typeof f.parent === 'string',
      'badFolder'
    );
    const k = f.parent + '/' + key(label(f.name));
    check(!names.has(k), 'nameTaken');
    names.add(k);
    ids.add(f.id);
    folders.set(f.id, f);
  }
  for (const f of s.folders) {
    let id = f.id;
    const seen = new Set();
    while (!complete.has(id)) {
      check(!seen.has(id), 'cycle');
      check(folders.has(id), 'noParent');
      seen.add(id);
      id = folders.get(id).parent;
    }
    seen.forEach((v) => complete.add(v));
  }
  for (const p of s.projects) {
    check(
      p &&
        plain(p.name) &&
        typeof p.id === 'string' &&
        !ids.has(p.id) &&
        complete.has(p.parent) &&
        typeof p.star === 'boolean' &&
        (p.alias === '' || plain(p.alias, 100)) &&
        Array.isArray(p.roots) &&
        p.roots.every(isPath),
      'badProject'
    );
    if (p.kind === 'chatgpt') check(cloudId.test(p.id) && p.roots.length === 0 && !p.thread, 'badCloud');
    else
      check(
        ['local', 'link'].includes(p.kind) &&
          localId.test(p.id) &&
          p.roots.length > 0 &&
          (p.thread === '' || localId.test(p.thread)),
        'badLocal'
      );
    ids.add(p.id);
  }
  return s;
}
function create(s, parent, name, color) {
  ensureParent(s, parent);
  const siblings = s.folders.filter((f) => f.parent === parent);
  const f = {
    id: 'f-' + randomUUID(),
    parent,
    name: label(name),
    color: color || (parent ? byId(s.folders, parent).color : palette[siblings.length % palette.length]),
  };
  check(!siblings.some((x) => key(x.name) === key(f.name)), 'duplicate');
  s.folders.push(f);
  return f.id;
}
function makePath(s, start, text, requireNew = false) {
  check(typeof text === 'string' && text.length < 4096, 'enterPath');
  const parts = text.split('/').filter((n) => n.trim());
  if (requireNew) check(parts.length, 'enterName');
  let id = start;
  parts.forEach((part, i) => {
    const match = s.folders.find((x) => x.parent === id && key(x.name) === key(part));
    if (match && requireNew && i === parts.length - 1) throw problem('duplicate');
    id = match ? match.id : create(s, id, part);
  });
  return id;
}
export function sync(s, entries) {
  check(Array.isArray(entries), 'needArray');
  let added = 0,
    changed = 0,
    skipped = 0;
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      skipped++;
      continue;
    }
    const { projectId: id, projectKind: kind, label: name, threadId } = entry;
    const roots = kind === 'chatgpt' ? [] : entry.rootPaths?.length ? entry.rootPaths : [entry.path];
    if (
      !plain(name) ||
      !['local', 'chatgpt'].includes(kind) ||
      (kind === 'local' &&
        ((entry.hostId && entry.hostId !== 'local') ||
          !localId.test(id) ||
          (threadId && !localId.test(threadId)))) ||
      (kind === 'chatgpt' && (!cloudId.test(id) || threadId)) ||
      !Array.isArray(roots) ||
      !roots.every(isPath)
    ) {
      skipped++;
      continue;
    }
    let p = s.projects.find((p) => p.id === id);
    if (!p && roots.length)
      p = s.projects.find((p) => p.kind === 'link' && rootKey(p.roots[0]) === rootKey(roots[0]));
    if (!p) {
      p = {
        id,
        kind,
        name,
        roots,
        thread: threadId || '',
        parent: makePath(s, '', entry.folder || ''),
        alias: '',
        star: false,
      };
      s.projects.push(p);
      added++;
    } else {
      const prev = JSON.stringify(p);
      Object.assign(p, { id, kind, name, roots, thread: threadId ?? p.thread });
      if (JSON.stringify(p) !== prev) changed++;
    }
  }
  validate(s);
  return { added, changed, skipped, total: s.projects.length };
}
export function apply(s, a) {
  check(a && typeof a.type === 'string');
  let focus = '';
  const all = [...s.folders, ...s.projects];
  const project = (id) => byId(s.projects, id);
  const folder = (id) => byId(s.folders, id);
  const parent = a.parent ?? '';
  switch (a.type) {
    case 'create':
      ensureParent(s, parent);
      focus = makePath(s, parent, a.name, true);
      break;
    case 'rename': {
      const f = folder(a.id);
      f.name = label(a.name);
      if (a.color) f.color = a.color;
      break;
    }
    case 'move': {
      const target = a.to === undefined ? parent : makePath(s, '', a.to);
      ensureParent(s, target);
      check(Array.isArray(a.ids) && a.ids.length, 'needSelection');
      for (const id of a.ids) byId(all, id).parent = target;
      focus = target;
      break;
    }
    case 'dissolve': {
      const f = folder(a.id);
      focus = f.parent;
      for (const o of all) if (o.parent === f.id) o.parent = f.parent;
      s.folders = s.folders.filter((o) => o !== f);
      break;
    }
    case 'star': {
      const p = project(a.id);
      p.star = !p.star;
      break;
    }
    case 'alias': {
      const p = project(a.id);
      check(typeof a.name === 'string' && (a.name.trim() === '' || plain(a.name, 100)), 'aliasLong');
      p.alias = a.name.trim();
      break;
    }
    case 'link': {
      const root = String(a.path || '')
        .trim()
        .replace(/^"(.*)"$/, '$1');
      check(isPath(root), 'badPath');
      check(
        !s.projects.some((p) => p.roots.length && rootKey(p.roots[0]) === rootKey(root)),
        'alreadyLinked'
      );
      const name = a.name?.trim() || path.win32.basename(root) || root;
      s.projects.push({
        id: randomUUID(),
        kind: 'link',
        name,
        roots: [root],
        alias: '',
        star: false,
        parent,
        thread: '',
      });
      break;
    }
    case 'unlink': {
      const p = project(a.id);
      check(p.kind === 'link', 'onlyShortcut');
      s.projects = s.projects.filter((o) => o !== p);
      break;
    }
    case 'restore': {
      const backup = validate(a.data);
      const ids = new Set(backup.projects.map((p) => p.id));
      const keep = s.projects.filter((p) => !ids.has(p.id)).map((p) => ({ ...p, parent: '' }));
      const known = new Map(s.projects.map((p) => [p.id, p]));
      s.folders = backup.folders;
      s.projects = backup.projects
        .map((p) =>
          known.has(p.id) ? { ...known.get(p.id), parent: p.parent, star: p.star, alias: p.alias } : p
        )
        .concat(keep);
      break;
    }
    default:
      throw problem('unsupported');
  }
  validate(s);
  return { focus };
}
