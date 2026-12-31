import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  mkdtempSync,
  readdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
  cpSync,
  accessSync,
  constants,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { once } from 'node:events';
import {
  fresh,
  validate,
  apply,
  sync,
} from '../plugins/project-tree/skills/project-tree/scripts/model.mjs';
import {
  messages,
  macMessages,
  translate,
  countText,
  languageOf,
} from '../plugins/project-tree/skills/project-tree/assets/strings.mjs';
import {
  dataDirectory,
  pathStyle,
  rootKey,
  pathName,
  shortcutPath,
} from '../plugins/project-tree/skills/project-tree/scripts/paths.mjs';
import {
  entryLink,
  linkCommand,
  projectURL,
  chooserCommand,
} from '../plugins/project-tree/server/launch.mjs';

const plugin = fileURLToPath(new URL('../plugins/project-tree/', import.meta.url));
const source = (name) => readFileSync(join(plugin, name), 'utf8');
const runPath = join(plugin, 'skills/project-tree/scripts/tree.mjs');
const manifest = JSON.parse(source('plugin.json'));
function sample() {
  return [
    {
      projectId: randomUUID(),
      projectKind: 'local',
      label: 'Atlas',
      path: 'D:\\Examples\\Atlas',
      folder: 'Studio/Product/Icons',
      threadId: randomUUID(),
    },
    {
      projectId: 'g-p-' + randomUUID().replaceAll('-', ''),
      projectKind: 'chatgpt',
      label: 'Atlas',
      folder: 'Studio/Notes',
    },
    { projectId: randomUUID(), projectKind: 'local', label: 'Draft', path: 'D:\\Examples\\Draft' },
  ];
}
function isolated(t) {
  const home = mkdtempSync(join(tmpdir(), 'project-tree-test-'));
  t.after(() => {
    if (
      dirname(resolve(home)) !== resolve(tmpdir()) ||
      !/^project-tree-test-[A-Za-z0-9]{6}$/.test(basename(home))
    )
      throw Error('Unexpected temp location');
    rmSync(home, { recursive: true, force: true });
  });
  const opts = {
    encoding: 'utf8',
    env: { ...process.env, PROJECT_TREE_HOME: home, PROJECT_TREE_LANG: 'en' },
    windowsHide: true,
    timeout: 9000,
    maxBuffer: 4 * 1024 * 1024,
  };
  const run = (...args) => JSON.parse(execFileSync(process.execPath, [runPath, ...args], opts));
  const file = (data) => {
    const json = join(home, 'input.json');
    writeFileSync(json, JSON.stringify(data));
    return json;
  };
  const rawRpc = (...messages) => {
    const input =
      messages
        .map(([method, params = {}], i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, method, params }))
        .join('\n') + '\n';
    const lines = execFileSync(process.execPath, [join(plugin, 'server/main.mjs')], { ...opts, input })
      .trim()
      .split('\n');
    return lines.map((line) => JSON.parse(line));
  };
  const rpc = (...messages) =>
    rawRpc(...messages).map((reply) => {
      assert.equal(reply.error, undefined);
      return reply.result;
    });
  return { run, file, rpc, rawRpc, home, opts };
}
const call = (name, args = {}) => ['tools/call', { name, arguments: args }];

test('the installed plugin carries the same MIT notice as the repository', () => {
  assert.equal(manifest.license, 'MIT');
  assert.equal(source('LICENSE'), source('../../LICENSE'));
  assert.match(source('LICENSE'), /^MIT License\r?\n/);
  assert.match(source('LICENSE'), /Copyright \(c\) 2026 prophet-asd/);
  assert(source('vendor/mcp-app-LICENSE.txt').length > 0);
});

test('macOS recognizes home paths, external volumes, punctuation, spaces and Unicode', () => {
  const home = '/Users/Example Person';
  const root = '/Volumes/Design Work/样本 #2 & ? "版"';
  assert.equal(dataDirectory('darwin', home), home + '/Library/Application Support/Codex Project Tree');
  assert.equal(dataDirectory('win32', 'D:\\Example'), 'D:\\Example\\Documents\\Codex\\ProjectTreeData');
  assert.equal(shortcutPath('"~/Design work"', home), home + '/Design work');
  assert.equal(shortcutPath('~', home), home);
  assert.equal(shortcutPath("'" + root + "'", home), root);
  assert.equal(pathStyle(root), 'posix');
  assert.equal(pathStyle('D:\\Design\\Icons'), 'win32');
  assert.equal(pathName(root), '样本 #2 & ? "版"');
  for (const invalid of [
    '../local',
    'https://example.org',
    '//remote/share',
    '/bad\nname',
    'D:\\invalid?name',
  ])
    assert.equal(pathStyle(invalid), null);
  assert.equal(rootKey('/Volumes/Work/Cafe\u0301/'), rootKey('/Volumes/Work/Café'));
  assert.notEqual(rootKey('/Volumes/Work/Alpha'), rootKey('/Volumes/Work/alpha'));
  assert.equal(rootKey('D:\\Design\\icons\\'), rootKey('d:/design/icons'));
});

test('Mac shortcuts merge into synced projects without losing stars, aliases or placement', () => {
  const s = fresh();
  const { focus } = apply(s, { type: 'create', name: 'Studio/Photos' });
  const root = '/Volumes/Data/Étude & Icons';
  apply(s, { type: 'link', path: root + '/', parent: focus });
  const p = s.projects[0];
  assert.equal(p.name, 'Étude & Icons');
  apply(s, { type: 'alias', id: p.id, name: 'Study' });
  apply(s, { type: 'star', id: p.id });
  const id = randomUUID();
  const info = sync(s, [
    {
      projectId: id,
      projectKind: 'local',
      label: 'New title',
      rootPaths: [root.normalize('NFD'), '/Users/example/Second directory'],
    },
  ]);
  assert.deepEqual(info, { added: 0, changed: 1, skipped: 0, total: 1 });
  assert.equal(p.id, id);
  assert.equal(p.parent, focus);
  assert.equal(p.alias, 'Study');
  assert(p.star);
  assert.throws(() => apply(s, { type: 'link', path: root }), { messageKey: 'alreadyLinked' });
  assert.equal(validate(s).projects.length, 1);
});

test('macOS dispatches one encoded project or chat URL to Launch Services', () => {
  const path = "/Volumes/Art Studio/图标 #1 + 2?x=1&y=2 % 'sample'";
  const p = {
    id: randomUUID(),
    kind: 'local',
    roots: ['/Users/example/One', path],
    thread: randomUUID(),
  };
  const tree = { projects: [p] },
    args = { projectId: p.id, rootIndex: 1, mode: 'new' };
  const url = projectURL(tree, args, 'darwin');
  assert.equal(new URL(url).searchParams.get('path'), path);
  assert.equal(new URL(url).searchParams.size, 1);
  for (const link of [entryLink, url, 'codex://threads/' + p.thread])
    assert.deepEqual(linkCommand(link, 'darwin'), { file: '/usr/bin/open', args: [link] });
  assert.equal(projectURL(tree, { ...args, mode: 'continue' }, 'darwin'), 'codex://threads/' + p.thread);
  assert.throws(() => projectURL(tree, args, 'win32'), { messageKey: 'foreignPath' });
  assert.throws(() => projectURL(tree, { ...args, rootIndex: 4 }, 'darwin'), { messageKey: 'needDir' });
  assert.throws(() => linkCommand('https://example.org', 'darwin'), { messageKey: 'badLink' });
  p.roots[1] = 'D:\\Example Work\\sample';
  assert.throws(() => projectURL(tree, args, 'darwin'), { messageKey: 'foreignPath' });
  const winURL = projectURL(tree, args, 'win32');
  const command = linkCommand(winURL, 'win32');
  assert.equal(command.env.PROJECT_TREE_TARGET, winURL);
  assert(!command.args.join(' ').includes(winURL));
});

test('both interface languages use the matching desktop shortcuts and launcher names', () => {
  for (const key of Object.keys(macMessages)) {
    assert(Object.hasOwn(messages, key));
    for (const language of ['en', 'zh']) {
      const label = translate(language, key, {}, 'darwin');
      assert(label.length > 0);
      assert(!/\.cmd\b|Ctrl\+|[D]:\\/.test(label), label);
      if (language === 'en') assert(!/[\u4e00-\u9fff]/u.test(label), key);
    }
  }
  assert.equal(translate('en', 'redoKey', {}, 'darwin'), 'Redo (⇧⌘Z)');
  assert.equal(translate('zh', 'redoKey', {}, 'win32'), '重做 (Ctrl+Y)');
  assert.match(translate('zh', 'pathExample', {}, 'darwin'), /~\/Projects/);
});

test(
  'POSIX launcher, Finder checks and MCP stdio work in a folder containing spaces',
  { skip: process.platform === 'win32' },
  (t) => {
    const { home, opts } = isolated(t);
    const copy = join(home, 'Project Tree – 本机');
    const installed = join(copy, 'plugins/project-tree');
    cpSync(plugin, installed, { recursive: true });
    const env = {
      ...opts.env,
      HOME: home,
      PATH: '/usr/bin:/bin',
      CODEX_MCP_NODE_PATH: process.execPath,
    };
    for (const script of ['Open Project Tree.command', '打开项目树.command']) {
      const file = join(copy, script);
      cpSync(join(plugin, '../..', script), file);
      accessSync(file, constants.X_OK);
      assert.match(execFileSync(file, ['--check'], { ...opts, env }), /Project Tree is ready/);
    }
    const mcp = JSON.parse(source('mcp.json')).mcpServers['project-tree'];
    const executable = resolve(installed, mcp.command);
    accessSync(executable, constants.X_OK);
    const input = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) + '\n';
    const result = JSON.parse(
      execFileSync(executable, mcp.args, { ...opts, env, cwd: installed, input })
    );
    assert(result.result.tools.find((tool) => tool.name === 'open_project_tree'));
    const link = join(home, 'alias.mjs');
    symlinkSync(join(installed, 'skills/project-tree/scripts/tree.mjs'), link);
    const list = JSON.parse(execFileSync(process.execPath, [link, 'list'], { ...opts, env }));
    assert.equal(list.projects.length, 0);
  }
);

test('English and Chinese have matching parameters in every message', () => {
  const params = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const [k, [en, zh]] of Object.entries(messages)) {
    assert(en.trim() && zh.trim(), k);
    assert.deepEqual(params(en), params(zh), k);
    assert(!/[\u4e00-\u9fff]/u.test(en), k);
  }
  for (const f of [
    'scripts/model.mjs',
    'scripts/tree.mjs',
    'assets/app.js',
    '../../server/bridge.js',
    '../../server/main.mjs',
    '../../server/launch.mjs',
  ]) {
    const text = source('skills/project-tree/' + f);
    for (const m of text.matchAll(/\b(?:problem|t)\('([a-zA-Z]+)'/g))
      assert(Object.hasOwn(messages, m[1]), f + ' ' + m[1]);
  }
  assert.equal(languageOf('zh-Hans'), 'zh');
  assert.equal(languageOf('de-DE'), 'en');
  assert.equal(countText('en', 'child', 1), '1 subfolder');
  assert.equal(countText('en', 'directory', 3), '3 directories');
  assert.equal(countText('zh', 'project', 3), '3 个项目');
  assert.equal(translate('en', 'selectProject', { name: '中文 {name}' }), 'Select 中文 {name}');
});

test('refresh keeps separate project IDs, aliases, stars and folder membership', () => {
  const tree = fresh(),
    batch = sample();
  assert.equal(sync(tree, batch).added, 3);
  const [first, second] = tree.projects,
    original = first.parent;
  assert.notEqual(first.id, second.id);
  apply(tree, { type: 'alias', id: first.id, name: 'My work' });
  apply(tree, { type: 'star', id: first.id });
  const previous = first.thread;
  const updated = { ...batch[0], label: 'New name', folder: 'Ignored', threadId: undefined };
  const remote = { ...batch[2], projectId: randomUUID(), hostId: 'remote' };
  assert.deepEqual(sync(tree, [updated, null, remote]), { added: 0, changed: 1, skipped: 2, total: 3 });
  assert.equal(first.parent, original);
  assert.equal(first.thread, previous);
  assert.equal(first.name, 'New name');
  assert.equal(first.alias, 'My work');
  assert(first.star);
});

test('move an entire branch, prevent cycles, detect duplicates and lift children', () => {
  const tree = fresh();
  sync(tree, sample());
  const studio = tree.folders[0],
    icons = tree.folders.find((f) => f.name === 'Icons');
  const { focus } = apply(tree, { type: 'create', name: 'Drafts/Today' });
  assert.throws(
    () => apply(structuredClone(tree), { type: 'move', ids: [studio.id], parent: icons.id }),
    { messageKey: 'cycle' }
  );
  assert.throws(() => apply(tree, { type: 'create', name: 'studio' }), { messageKey: 'duplicate' });
  apply(tree, { type: 'move', ids: [studio.id], parent: focus });
  assert.equal(tree.projects[0].parent, icons.id);
  apply(tree, { type: 'dissolve', id: studio.id });
  assert.equal(tree.folders.find((f) => f.name === 'Product').parent, focus);
  assert.equal(validate(tree), tree);
});

test('restore keeps projects added after the backup, without replacing known local paths', () => {
  const tree = fresh();
  sync(tree, sample());
  const backup = structuredClone(tree);
  backup.projects[0].roots = ['D:\\Examples\\Other'];
  apply(tree, { type: 'link', name: 'Later', path: 'D:\\Examples\\Later', parent: tree.folders[0].id });
  apply(tree, { type: 'restore', data: backup });
  assert.equal(tree.projects.at(-1).parent, '');
  assert.equal(tree.projects[0].roots[0], 'D:\\Examples\\Atlas');
  assert.throws(() => apply(tree, { type: 'link', path: 'javascript:invalid' }), {
    messageKey: 'badPath',
  });
  assert.throws(() => apply(tree, { type: 'unlink', id: tree.projects[0].id }), {
    messageKey: 'onlyShortcut',
  });
});

test('create a nested folder and move several projects as one undoable edit', (t) => {
  const { run, rpc, file } = isolated(t);
  const seed = sample();
  run('sync', file(seed));
  const before = run('list');
  const parent = before.folders[0].id;
  const ids = seed.slice(0, 2).map((p) => p.projectId);
  const edit = (rev, action) => call('edit_tree', { rev, action });
  const action = { type: 'create', name: 'Work/Icons', parent, ids };
  const [bad, empty, valid, undo, redo] = rpc(
    edit(1, { ...action, ids: [ids[0], 'missing'] }),
    edit(1, { ...action, ids: [] }),
    edit(1, action),
    edit(2, { type: 'undo' }),
    edit(3, { type: 'redo' })
  ).map((r) => r._meta.projectTree);
  assert.equal(bad.messageKey, 'missingItem');
  assert.equal(empty.messageKey, 'needSelection');
  assert.equal(valid.rev, 2);
  assert.equal(valid.tree.folders.length, before.folders.length + 2);
  assert.equal(valid.tree.folders.at(-2).parent, parent);
  assert.equal(valid.tree.folders.at(-1).id, valid.focus);
  assert(valid.tree.projects.slice(0, 2).every((p) => p.parent === valid.focus));
  assert.equal(valid.tree.projects[2].parent, '');
  assert.deepEqual(undo.tree.folders, before.folders);
  assert.deepEqual(
    undo.tree.projects.map((p) => p.parent),
    before.projects.map((p) => p.parent)
  );
  assert.deepEqual(redo.tree, valid.tree);
});

test('local creation requires a fresh revision, a single leaf name and an unused directory', (t) => {
  const { home, rpc } = isolated(t);
  const project = (name, opts = {}) =>
    call('create_local_project', { rev: 0, parent: '', base: home, name, ...opts });
  const names = [
    '',
    '.',
    '..',
    'A/B',
    'A\\B',
    'a:b',
    'NUL.txt',
    'COM1',
    'aux',
    'test.',
    'a'.repeat(101),
  ];
  const replies = rpc(
    ...names.map((name) => project(name)),
    project('invalid', { parent: 'gone' }),
    project('invalid', { base: 'relative' }),
    project('invalid', { rev: 8 }),
    project('invalid', { base: join(home, 'absent') }),
    call('edit_tree', { rev: 0, action: { type: 'project', name: 'invalid', base: home } })
  ).map((r) => r._meta.projectTree);
  assert(replies.slice(0, names.length).every((r) => r.messageKey === 'badProjectName'));
  assert.deepEqual(
    replies.slice(names.length).map((r) => r.messageKey),
    ['badProject', 'badPath', 'stale', 'missingDir', 'unsupported']
  );
  assert.deepEqual(readdirSync(home), []);
  const name = 'Draft & 文件 #1';
  const target = join(home, name);
  const [created] = rpc(project(name));
  assert(!created.isError);
  const { tree, linkedId } = created._meta.projectTree;
  assert.equal(tree.projects[0].id, linkedId);
  assert.deepEqual(tree.projects[0].roots, [target]);
  assert.deepEqual(readdirSync(target), []);
  assert(!JSON.stringify(created.content).includes(target));
  writeFileSync(join(target, 'example.txt'), 'keep me');
  const [undo, existing, conflict, redo] = rpc(
    call('edit_tree', { rev: 1, action: { type: 'undo' } }),
    project(name, { rev: 2 }),
    project('stale', { rev: 1 }),
    call('edit_tree', { rev: 2, action: { type: 'redo' } })
  ).map((r) => r._meta.projectTree);
  assert.equal(undo.tree.projects.length, 0);
  assert.equal(existing.messageKey, 'folderExists');
  assert.equal(conflict.code, 409);
  assert(!existsSync(join(home, 'stale')));
  assert.deepEqual(redo.tree, tree);
  assert.equal(readFileSync(join(target, 'example.txt'), 'utf8'), 'keep me');
});

test('native directory dialogs use fixed OS commands and handle cancellation', () => {
  const mac = chooserCommand('darwin'),
    win = chooserCommand('win32');
  assert.equal(mac.file, '/usr/bin/osascript');
  assert.match(mac.args[1], /choose folder/);
  assert.match(mac.args[1], /on error number -128/);
  assert.match(win.file, /powershell\.exe$/i);
  assert(win.args.includes('-NoProfile') && win.args.includes('-STA'));
  assert.match(win.args.at(-1), /FolderBrowserDialog/);
  assert.throws(() => chooserCommand('other'), { messageKey: 'chooseFailed' });
});

test('sidebar planning groups deep descendants, leaves unfiled items and omits shortcuts', (t) => {
  const { run, file } = isolated(t);
  assert.equal(run('list').projects.length, 0);
  const batch = sample();
  run('sync', file(batch));
  run('apply', file({ type: 'link', path: 'D:\\Examples\\Local', rev: 1 }));
  const plan = run('sidebar');
  assert.deepEqual(
    plan.groups.map((g) => g.name),
    ['Studio']
  );
  assert.equal(plan.groups[0].projects.length, 2);
  assert.equal(plan.unfiled.length, 1);
  run('move', 'New/Group', batch[0].projectId, batch[1].projectId);
  assert.equal(run('sidebar').groups[1].projects.length, 2);
  run('undo');
  assert.equal(run('sidebar').groups.length, 1);
  run('redo');
  assert.equal(run('sidebar').groups.length, 2);
});

test('child sections follow their parent and the plan skips invisible and pinned projects', (t) => {
  const { file, run } = isolated(t);
  const seed = sample();
  const [icons, notes, loose] = seed;
  const hidden = { ...icons, projectId: randomUUID(), folder: 'Hidden/Child' };
  const pinned = {
    ...notes,
    projectId: 'g-p-' + randomUUID().replaceAll('-', ''),
    folder: 'Pinned folder',
  };
  run('sync', file([...seed, hidden, pinned]));
  const snapshot = file({
    sections: [
      { sectionId: 'pinned', itemKeys: ['chatgpt:project:' + pinned.projectId] },
      {
        sectionId: 'work',
        itemKeys: ['codex:project:' + icons.projectId, 'chatgpt:project:' + notes.projectId],
      },
      { sectionId: 'threads', itemKeys: ['codex:project:' + loose.projectId] },
    ],
  });
  const before = run('list');
  const grouped = run('sidebar', '--branches', snapshot);
  assert.deepEqual(
    grouped.groups.map((g) => g.name),
    ['Studio', '├─ Product', '│ └─ Icons', '└─ Notes']
  );
  assert.deepEqual(
    grouped.groups.map((g) => g.projects.length),
    [0, 0, 1, 1]
  );
  assert.equal(grouped.groups[2].parent, grouped.groups[1].id);
  assert.equal(grouped.groups[3].parent, grouped.groups[0].id);
  assert.equal(grouped.groups[2].path, 'Studio / Product / Icons');
  assert.equal(grouped.groups[2].projects[0].projectId, icons.projectId);
  assert.equal(grouped.groups[3].projects[0].projectId, notes.projectId);
  assert.deepEqual(
    grouped.unfiled.map((p) => p.projectId),
    [loose.projectId]
  );
  assert.deepEqual(
    run('sidebar', '--paths', snapshot).groups.map((g) => g.name),
    ['Studio / Product / Icons', 'Studio / Notes']
  );
  assert.equal(
    run('sidebar', '--top', snapshot).groups.find((g) => g.name === 'Studio').projects.length,
    2
  );
  assert.deepEqual(run('list'), before);
});

test('sidebar width and project visibility survive old view clients and reject bad settings', (t) => {
  const { rpc } = isolated(t);
  const view = { sort: 'alpha', collapsed: [] };
  const [first, legacy, tooWide, invalid, reopened] = rpc(
    call('set_tree_view', { ...view, showProjects: false, railWidth: 333 }),
    call('set_tree_view', { ...view, language: 'zh' }),
    call('set_tree_view', { ...view, railWidth: 900 }),
    call('set_tree_view', { ...view, showProjects: 'no' }),
    call('open_project_tree')
  );
  assert(!first.isError && !legacy.isError);
  assert(tooWide.isError && invalid.isError);
  assert.deepEqual(reopened._meta.projectTree.view, {
    ...view,
    showProjects: false,
    railWidth: 333,
    language: 'zh',
  });
});

test('sidebar updates keep one stable resource and serve cached addresses from earlier releases', (t) => {
  const { rpc, rawRpc } = isolated(t);
  const [discovery, list, advertised] = rpc(['server/discover'], ['tools/list'], ['resources/list']);
  const server = discovery.serverInfo.name;
  assert.equal(server, 'project-tree');
  assert.deepEqual(Object.keys(JSON.parse(source('mcp.json')).mcpServers), [server]);
  const tool = list.tools.find((e) => e.name === 'open_project_tree');
  const current = 'ui://project-tree/home.html';
  assert.equal(tool._meta.ui.resourceUri, current);
  assert.deepEqual(
    advertised.resources.map((r) => r.uri),
    [current]
  );
  const read = (uri) => ['resources/read', { uri }];
  const [page] = rpc(read(current));
  for (const version of ['1-1-1', '1-2-0', '1-3-0', '1-4-0', '1-5-0']) {
    const cached = 'ui://project-tree/home-v' + version + '.html';
    const [legacy] = rpc(read(cached));
    assert.deepEqual(legacy.contents[0], { ...page.contents[0], uri: cached });
  }
  const invalid = [
    null,
    [current],
    'file:///home.html',
    'ui://elsewhere/home.html',
    'ui://project-tree/../home.html',
    current + '?version=1',
    current + '#x',
    'ui://project-tree/home-v1-5-0.html/other',
  ];
  const responses = rawRpc(...invalid.map(read), ['ping']);
  assert.deepEqual(responses.pop().result, {});
  for (const response of responses) assert.equal(response.error?.code, -32002);
});

test(
  'a running sidebar survives cache replacement and still reads fresh data',
  { timeout: 12000 },
  async (t) => {
    const { home, opts, run, file } = isolated(t);
    const installed = join(home, 'installed');
    cpSync(plugin, installed, { recursive: true });
    const child = spawn(process.execPath, [join(installed, 'server/main.mjs')], {
      env: opts.env,
      windowsHide: true,
      timeout: 9000,
    });
    const closed = once(child, 'close');
    const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
    let id = 0;
    async function request(method, params = {}) {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n');
      const response = JSON.parse((await lines.next()).value);
      assert.equal(response.error, undefined);
      return response.result;
    }
    try {
      const list = await request('tools/list');
      const uri = list.tools.find((e) => e.name === 'open_project_tree')._meta.ui.resourceUri;
      renameSync(installed, join(home, 'retired'));
      const seed = sample();
      run('sync', file(seed));
      const page = await request('resources/read', { uri });
      assert(page.contents[0].text.includes('installTreeBridge'));
      assert(!page.contents[0].text.includes(seed[0].projectId));
      const state = await request('tools/call', { name: 'open_project_tree', arguments: {} });
      assert.equal(state._meta.projectTree.tree.projects.length, seed.length);
    } finally {
      child.stdin.end();
      await closed;
    }
  }
);

test('the sidebar app embeds all scripts offline and returns project data only to the app', (t) => {
  const { rpc, run, file } = isolated(t);
  const seed = sample();
  run('sync', file(seed));
  const [server, list, open] = rpc(['server/discover'], ['tools/list'], call('open_project_tree'));
  assert.equal(server.serverInfo.version, manifest.version);
  const tool = list.tools.find((e) => e.name === 'open_project_tree');
  assert.equal(tool._meta['openai/ui'].entrypoints[0].type, 'global');
  for (const entry of list.tools) assert.deepEqual(entry._meta.ui.visibility, ['app']);
  assert.equal(open._meta.projectTree.tree.projects.length, 3);
  assert(!JSON.stringify(open.content).includes(seed[0].projectId));
  const [result] = rpc(['resources/read', { uri: tool._meta.ui.resourceUri }]);
  const [{ text, mimeType }] = result.contents;
  assert.equal(mimeType, 'text/html;profile=mcp-app');
  assert(!text.includes(seed[0].projectId));
  assert(
    !text.includes('<script src=') &&
      !text.includes('src="/app.js"') &&
      !text.includes('href="/style.css"')
  );
  assert(text.includes('installTreeBridge') && text.includes('Project Tree') && text.includes('项目树'));
  assert(!text.match(/^import .*strings\.mjs/m));
});

test('language persists across server restarts, including older clients, with edit conflicts detected', (t) => {
  const { rpc } = isolated(t);
  const view = { sort: 'alpha', collapsed: [] };
  const [saved, invalid, create, stale, duplicate] = rpc(
    call('set_tree_view', { ...view, language: 'zh' }),
    call('set_tree_view', { ...view, language: 'xx' }),
    call('edit_tree', { rev: 0, action: { type: 'create', name: 'Design' } }),
    call('edit_tree', { rev: 0, action: { type: 'undo' } }),
    call('edit_tree', { rev: 1, action: { type: 'create', name: 'design' } })
  );
  assert(!saved.isError);
  assert(invalid.isError);
  assert.equal(create._meta.projectTree.rev, 1);
  assert.equal(stale._meta.projectTree.code, 409);
  assert.equal(duplicate._meta.projectTree.messageKey, 'duplicate');
  const [, reopened] = rpc(call('set_tree_view', view), call('open_project_tree'));
  assert.equal(reopened._meta.projectTree.view.language, 'zh');
  assert.equal(reopened._meta.projectTree.tree.folders[0].name, 'Design');
});
