import { problem } from '../assets/strings.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { fresh, sync, validate, apply } from './model.mjs';
import { dataDirectory, pathStyle, rootKey, shortcutPath } from './paths.mjs';
import { chooseDirectory } from '../../../server/launch.mjs';

const self = fileURLToPath(import.meta.url);
export const version = JSON.parse(
  fs.readFileSync(new URL('../../../plugin.json', import.meta.url), 'utf8')
).version;
const root = process.env.PROJECT_TREE_HOME || dataDirectory(process.platform, os.homedir());
const db = path.join(root, 'tree.json'),
  run = path.join(root, 'session.json');
const preferences = path.join(root, 'view.json');
const projectHome =
  process.platform === 'win32'
    ? path.join(os.homedir(), 'Documents', 'Codex', 'Projects')
    : path.join(os.homedir(), 'Projects');
const assets = path.resolve(path.dirname(self), '../assets');
fs.mkdirSync(root, { recursive: true, mode: 0o700 });
function read(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
function save(file, data) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flag: 'wx', flush: true });
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
function load() {
  if (!fs.existsSync(db)) return { rev: 0, tree: fresh(), undo: [], redo: [] };
  const data = read(db);
  validate(data.tree);
  return data;
}
function summary(d) {
  let view = {};
  try {
    view = read(preferences);
  } catch {}
  return {
    rev: d.rev,
    tree: d.tree,
    canUndo: d.undo.length > 0,
    canRedo: d.redo.length > 0,
    view,
    platform: process.platform,
    appVersion: version,
    projectHome,
  };
}
function rememberView({ sort, collapsed, language, showProjects, railWidth }) {
  let previous = {};
  try {
    previous = read(preferences);
  } catch {}
  if (language === undefined)
    language = ['auto', 'en', 'zh'].includes(previous.language) ? previous.language : 'auto';
  if (showProjects === undefined) showProjects = previous.showProjects !== false;
  if (railWidth === undefined) railWidth = Number.isInteger(previous.railWidth) ? previous.railWidth : 0;
  if (
    typeof showProjects !== 'boolean' ||
    !Number.isInteger(railWidth) ||
    (railWidth !== 0 && (railWidth < 216 || railWidth > 520))
  )
    throw problem('invalidView');
  if (!['auto', 'en', 'zh'].includes(language)) throw problem('invalidView');
  if (
    !['original', 'folder', 'alpha'].includes(sort) ||
    !Array.isArray(collapsed) ||
    collapsed.length > 12000 ||
    !collapsed.every((id) => typeof id === 'string' && /^f-[0-9a-f-]{36}$/.test(id))
  )
    throw problem('invalidView');
  save(preferences, { sort, collapsed, language, showProjects, railWidth });
  return { ok: true };
}
// Compute a plan only. Native section edits go through the desktop tools.
function sidebarPlan(mode = '--top', snapshot) {
  if (!['--top', '--paths', '--branches'].includes(mode)) throw problem('badArgs');
  const { tree, rev } = load();
  const branch = mode === '--branches';
  let visible;
  if (snapshot !== undefined) {
    if (
      !Array.isArray(snapshot?.sections) ||
      !snapshot.sections.every((s) => s && typeof s.sectionId === 'string' && Array.isArray(s.itemKeys))
    )
      throw problem('badArgs');
    visible = new Set(
      snapshot.sections.filter((s) => s.sectionId !== 'pinned').flatMap((s) => s.itemKeys)
    );
  }
  const byId = new Map(tree.folders.map((f) => [f.id, f]));
  const active = new Set(),
    direct = new Map(),
    children = new Map();
  const groups = [],
    unfiled = [];
  for (const p of tree.projects) {
    if (p.kind === 'link') continue;
    const key = (p.kind === 'chatgpt' ? 'chatgpt:' : 'codex:') + 'project:' + p.id;
    if (visible && !visible.has(key)) continue;
    const item = { projectId: p.id, label: p.name, kind: p.kind };
    let folder = byId.get(p.parent);
    if (!folder) {
      unfiled.push(item);
      continue;
    }
    const leaf = folder;
    while (folder.parent) {
      active.add(folder.id);
      folder = byId.get(folder.parent);
    }
    active.add(folder.id);
    const id = mode === '--top' ? folder.id : leaf.id;
    if (!direct.has(id)) direct.set(id, []);
    direct.get(id).push(item);
  }
  for (const f of tree.folders) {
    if (mode === '--top' && f.parent) continue;
    if ((mode !== '--top' || visible) && !active.has(f.id)) continue;
    if (!children.has(f.parent)) children.set(f.parent, []);
    children.get(f.parent).push(f);
  }
  const pending = [];
  function append(parent, path, indent) {
    const kids = children.get(parent) || [];
    for (let i = kids.length - 1; i >= 0; i--)
      pending.push({ f: kids[i], path, indent, last: i === kids.length - 1 });
  }
  append('', '', '');
  while (pending.length) {
    const { f, path, indent, last } = pending.pop();
    const full = path ? path + ' / ' + f.name : f.name;
    const name = branch && path ? indent + (last ? '└─ ' : '├─ ') + f.name : full;
    const projects = direct.get(f.id) || [];
    if (mode !== '--paths' || projects.length)
      groups.push({ id: f.id, name, projects, ...(branch ? { path: full, parent: f.parent } : {}) });
    append(f.id, full, path ? indent + (last ? '　' : '│ ') : '');
  }
  return { rev, groups, unfiled };
}
export { load, commit, summary, rememberView, sidebarPlan, root };
// A dedicated app action creates one new, empty directory. Generic edits,
// restore, undo and redo only affect the project index.
export function createLocalProject({ name, base, parent }, rev) {
  if (!Number.isSafeInteger(rev)) throw problem('noVersion');
  const leaf = typeof name === 'string' ? name.trim() : '';
  if (
    !leaf ||
    leaf.length > 100 ||
    /[\x00-\x1f\\/:*?"<>|]|\.$/.test(leaf) ||
    /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\..*)?$/i.test(leaf)
  )
    throw problem('badProjectName');
  const directory = shortcutPath(base);
  if (
    pathStyle(directory) !== (process.platform === 'win32' ? 'win32' : 'posix') ||
    (process.platform === 'win32' && directory.slice(2).includes(':'))
  )
    throw problem('badPath');
  const location = path.resolve(directory);
  const target = path.join(location, leaf);
  if (path.dirname(target) !== location || target.length > 4096) throw problem('badProjectName');
  return commit({ type: 'link', name: leaf, path: target, parent }, rev, false, () => {
    try {
      if (rootKey(location) === rootKey(projectHome))
        fs.mkdirSync(projectHome, { recursive: true, mode: 0o700 });
      if (!fs.statSync(location, { throwIfNoEntry: false })?.isDirectory()) throw problem('missingDir');
      // Exclusive creation. An existing directory, file or symlink is never reused.
      fs.mkdirSync(target, { mode: 0o700 });
    } catch (e) {
      if (e.messageKey) throw e;
      if (e.code === 'EEXIST') throw problem('folderExists');
      throw problem('createFailed');
    }
  });
}
function commit(a, rev, allowSync = false, beforeSave) {
  const file = path.join(root, 'write.lock');
  if (fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs > 120000) fs.unlinkSync(file);
  const lock = fs.openSync(file, 'wx', 0o600);
  try {
    const d = load();
    if (rev !== undefined && rev !== d.rev) throw Object.assign(problem('stale'), { status: 409 });
    const prev = d.tree;
    let meta = {};
    if (a.type === 'undo' || a.type === 'redo') {
      const back = a.type === 'undo' ? d.undo : d.redo,
        next = a.type === 'undo' ? d.redo : d.undo;
      if (!back.length) throw problem('noHistory');
      d.tree = validate(back.pop());
      next.push(prev);
    } else {
      const modified = structuredClone(prev);
      meta = a.type === 'sync' && allowSync ? sync(modified, a.projects) : apply(modified, a);
      if (JSON.stringify(prev) === JSON.stringify(modified)) return { ...summary(d), ...meta };
      if (d.rev || a.type !== 'sync') d.undo.push(prev);
      if (d.undo.length > 40) d.undo.shift();
      d.redo = [];
      d.tree = modified;
    }
    d.rev++;
    beforeSave?.();
    try {
      save(db, d);
    } catch (e) {
      if (beforeSave) throw problem('indexFailed');
      throw e;
    }
    return { ...summary(d), ...meta };
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(file);
  }
}
function start() {
  const token = randomBytes(24).toString('hex');
  const files = new Map([
    ['/', ['index.html', 'text/html']],
    ['/app.js', ['app.js', 'text/javascript']],
    ['/strings.mjs', ['strings.mjs', 'text/javascript']],
    ['/style.css', ['style.css', 'text/css']],
  ]);
  const content = new Map(
    [...files].map(([url, [name, type]]) => [
      url,
      { body: fs.readFileSync(path.join(assets, name)), type },
    ])
  );
  let touched = Date.now();
  const server = http.createServer(async (req, res) => {
    const headers = {
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    };
    function reply(status, val, type = 'application/json') {
      res.writeHead(status, { ...headers, 'Content-Type': type + '; charset=utf-8' });
      res.end(type === 'application/json' ? JSON.stringify(val) : val);
    }
    const fail = (status, key) => reply(status, { error: problem(key).message, messageKey: key });
    const host = '127.0.0.1:' + server.address().port;
    const origin = 'http://' + host;
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== origin))
      return fail(403, 'localhost');
    if (req.method === 'GET' && content.has(req.url)) {
      const { body, type } = content.get(req.url);
      return reply(200, body, type);
    }
    if (req.headers['x-project-tree'] !== token) return fail(403, 'reopen');
    try {
      touched = Date.now();
      if (req.method === 'GET' && req.url === '/state') return reply(200, summary(load()));
      if (req.method === 'GET' && req.url === '/ping')
        return reply(200, { ok: true, rev: load().rev, version });
      if (
        req.method === 'POST' &&
        ['/change', '/view', '/project', '/choose'].includes(req.url) &&
        req.headers.origin === origin &&
        req.headers['content-type'] === 'application/json'
      ) {
        let bytes = 0,
          chunks = [];
        for await (const b of req) {
          bytes += b.length;
          if (bytes > 4 * 1024 * 1024) return fail(413, 'large');
          chunks.push(b);
        }
        const { action, rev } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!Number.isSafeInteger(rev)) throw problem('noVersion');
        if (req.url === '/view') return reply(200, rememberView(action));
        if (req.url === '/project') return reply(200, createLocalProject(action, rev));
        if (req.url === '/choose') return reply(200, await chooseDirectory());
        return reply(200, commit(action, rev));
      }
      fail(404, 'badRequest');
    } catch (e) {
      fail(e.status || 400, e.messageKey || (e.code ? 'storage' : 'badRequest'));
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port;
    save(run, { port, token, pid: process.pid });
    const timer = setInterval(() => {
      if (Date.now() - touched > 30 * 60 * 1000) {
        clearInterval(timer);
        try {
          if (read(run).token === token) fs.unlinkSync(run);
        } catch {}
        server.close();
        server.closeIdleConnections();
      }
    }, 60000);
  });
}
async function active() {
  try {
    const { port, token } = read(run);
    if (!Number.isInteger(port) || port < 1024 || port > 65535 || !/^[a-f0-9]{48}$/.test(token)) return;
    const url = 'http://127.0.0.1:' + port + '/';
    const test = await fetch(url + 'ping', {
      headers: { 'X-Project-Tree': token },
      redirect: 'error',
      signal: AbortSignal.timeout(1100),
    });
    if (test.ok && (await test.json()).version === version) return url + '#' + token;
  } catch {}
}
async function panel() {
  let url = await active();
  if (url) return url;
  const child = spawn(process.execPath, [self, 'serve'], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    cwd: assets,
  });
  child.unref();
  for (let i = 0; i < 55; i++) {
    await wait(100);
    url = await active();
    if (url) return url;
  }
  throw problem('startFailed');
}
const [cmd, arg, ...rest] = process.argv.slice(2);
function out(data) {
  console.log(JSON.stringify(data));
}
// Finder and /var on macOS can reach the same entry point through symlinks.
if (
  process.argv[1] &&
  fs.existsSync(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(self)
)
  try {
    if (cmd === 'serve') start();
    else if (cmd === 'sidebar') out(sidebarPlan(arg, rest[0] ? read(rest[0]) : undefined));
    else if (cmd === 'native') {
      const { openTree } = await import('../../../server/launch.mjs');
      await openTree();
      out({ requested: true });
    } else if (cmd === 'panel' || cmd === 'open') {
      const url = await panel();
      if (cmd === 'open') {
        const bin =
          process.platform === 'win32'
            ? 'explorer.exe'
            : process.platform === 'darwin'
              ? '/usr/bin/open'
              : 'xdg-open';
        await new Promise((resolve, reject) => {
          const child = spawn(bin, [url], { stdio: 'ignore', windowsHide: true, shell: false });
          child.once('error', () => reject(problem('startFailed')));
          if (process.platform === 'darwin') {
            child.once('exit', (code) => (code === 0 ? resolve() : reject(problem('startFailed'))));
          } else
            child.once('spawn', () => {
              child.unref();
              resolve();
            });
        });
      } else console.log(url);
    } else if (cmd === 'list') {
      const { rev, tree } = load();
      out({
        rev,
        folders: tree.folders,
        projects: tree.projects.map(({ id, name, kind, star, alias, parent }) => ({
          id,
          name,
          kind,
          star,
          alias,
          parent,
        })),
      });
    } else if (cmd === 'sync') {
      const batch = read(arg);
      const { added, changed, skipped, total } = commit(
        { type: 'sync', projects: batch.projects || batch },
        undefined,
        true
      );
      out({ added, changed, skipped, total });
    } else if (
      cmd === 'mkdir' ||
      cmd === 'move' ||
      cmd === 'apply' ||
      cmd === 'undo' ||
      cmd === 'redo'
    ) {
      const action =
        cmd === 'mkdir'
          ? { type: 'create', name: arg }
          : cmd === 'move'
            ? { type: 'move', to: arg, ids: rest }
            : cmd === 'apply'
              ? read(arg)
              : { type: cmd };
      const { rev, focus } = commit(action, action.rev);
      out({ rev, focus });
    } else
      throw new Error(
        'Usage: tree.mjs native | panel | open | list | sidebar [--top|--paths|--branches] [SNAPSHOT] | sync FILE | mkdir PATH | move PATH ID... | apply FILE | undo | redo'
      );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
