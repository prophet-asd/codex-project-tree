import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  fresh,
  validate,
  apply,
  sync,
} from '../plugins/project-tree/skills/project-tree/scripts/model.mjs';
import {
  messages,
  translate,
  countText,
  languageOf,
} from '../plugins/project-tree/skills/project-tree/assets/strings.mjs';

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
  const rpc = (...messages) => {
    const input =
      messages
        .map(([method, params = {}], i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, method, params }))
        .join('\n') + '\n';
    const lines = execFileSync(process.execPath, [join(plugin, 'server/main.mjs')], { ...opts, input })
      .trim()
      .split('\n');
    return lines.map((line) => {
      const reply = JSON.parse(line);
      assert.equal(reply.error, undefined);
      return reply.result;
    });
  };
  return { run, file, rpc };
}
const call = (name, args = {}) => ['tools/call', { name, arguments: args }];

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
