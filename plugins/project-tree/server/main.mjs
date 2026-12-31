import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { problem, languageOf, translate } from '../skills/project-tree/assets/strings.mjs';
import {
  load,
  summary,
  commit,
  createLocalProject,
  rememberView,
  version,
} from '../skills/project-tree/scripts/tree.mjs';
import { openProject, chooseDirectory } from './launch.mjs';

const base = fileURLToPath(new URL('../', import.meta.url));
const read = (name) => fs.readFileSync(path.join(base, name), 'utf8');
const asset = (name) => read('skills/project-tree/assets/' + name);
const icons = [
  {
    src:
      'data:image/png;base64,' +
      fs.readFileSync(path.join(base, 'assets/folder.png')).toString('base64'),
    mimeType: 'image/png',
    sizes: ['144x144'],
  },
];
const locale = languageOf(
  process.env.PROJECT_TREE_LANG || Intl.DateTimeFormat().resolvedOptions().locale
);
const label = (en, zh) => (locale === 'zh' ? zh : en);
const serverInfo = {
  name: 'project-tree',
  version,
  title: label('Project Tree', '项目树'),
  icons,
};
const capabilities = { resources: {}, tools: {} };
// Discovery and resource reads can use different server lifetimes during updates.
// Keep both this URI and the MCP server key stable across future releases.
const uri = 'ui://project-tree/home.html';
const homeResources = new Set([
  uri,
  'ui://project-tree/home-v1-1-1.html',
  'ui://project-tree/home-v1-2-0.html',
  'ui://project-tree/home-v1-3-0.html',
  'ui://project-tree/home-v1-4-0.html',
  'ui://project-tree/home-v1-5-0.html',
]);
const mimeType = 'text/html;profile=mcp-app';
const ui = { visibility: ['app'] };
const resource = {
  uri,
  name: 'project-tree',
  title: label('Project Tree', '项目树'),
  description: label('Group projects in nested folders on this device.', '用多级文件夹组织本机项目。'),
  mimeType,
};
const metadata = { ui: { csp: { connectDomains: [], resourceDomains: [] }, prefersBorder: false } };
const object = (properties = {}, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const integer = { type: 'integer', minimum: 0 };
const string = { type: 'string' };
const helper = (name, title, desc, inputSchema, readOnlyHint = true) => ({
  name,
  title,
  description: desc,
  inputSchema,
  annotations: {
    title,
    readOnlyHint,
    destructiveHint: false,
    openWorldHint: false,
    idempotentHint: readOnlyHint,
  },
  _meta: { ui },
});
const tools = [
  {
    ...helper(
      'open_project_tree',
      label('Project Tree', '项目树'),
      label(
        'Open the project tree with collapsible folders and drag and drop.',
        '打开可拖动和折叠的多级项目树。'
      ),
      object()
    ),
    icons,
    _meta: {
      ui: { resourceUri: uri, visibility: ['app'] },
      'openai/ui': { entrypoints: [{ type: 'global' }] },
    },
  },
  helper(
    'get_tree',
    label('Read Project Tree', '读取项目树'),
    label('Get local groups and project links.', '获取本机分类及项目入口。'),
    object({ since: integer })
  ),
  helper(
    'edit_tree',
    label('Edit Project Tree', '编辑项目树'),
    label(
      'Save local folders, aliases and stars. Only Project Tree data changes.',
      '保存本地分类、别名和星标。只修改项目树数据。'
    ),
    object(
      {
        rev: integer,
        action: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: [
                'create',
                'rename',
                'move',
                'dissolve',
                'star',
                'alias',
                'link',
                'unlink',
                'undo',
                'redo',
                'restore',
              ],
            },
          },
          required: ['type'],
          additionalProperties: true,
        },
      },
      ['action', 'rev']
    ),
    false
  ),
  helper(
    'set_tree_view',
    label('Save view', '保存视图'),
    label(
      'Save the language, order and folder panel settings.',
      '记住语言、排序和左侧项目树的显示设置。'
    ),
    object(
      {
        language: { enum: ['auto', 'en', 'zh'], type: 'string' },
        sort: { enum: ['original', 'folder', 'alpha'], type: 'string' },
        collapsed: { type: 'array', items: string },
        showProjects: { type: 'boolean' },
        railWidth: { type: 'integer', minimum: 0, maximum: 520 },
      },
      ['sort', 'collapsed']
    ),
    false
  ),
  helper(
    'choose_project_folder',
    label('Choose a folder', '选择目录'),
    label('Show the system folder picker on this computer.', '打开此电脑的系统目录选择窗口。'),
    object(),
    false
  ),
  helper(
    'create_local_project',
    label('Create a local project', '新建本地项目'),
    label(
      'Create an empty directory and add it to the selected group.',
      '创建一个空目录，作为项目加入所选分组。'
    ),
    object({ name: string, base: string, parent: string, rev: integer }, [
      'name',
      'base',
      'parent',
      'rev',
    ]),
    false
  ),
  helper(
    'open_local_project',
    label('Open a local project', '打开本地项目'),
    label(
      'Resume the selected project’s chat or start a new chat in its existing directory.',
      '在 Codex 继续所选项目的对话，或在已有项目目录启动新对话。'
    ),
    object(
      {
        projectId: string,
        mode: { type: 'string', enum: ['new', 'continue'] },
        rootIndex: integer,
      },
      ['projectId', 'mode', 'rootIndex']
    ),
    false
  ),
];
function html() {
  const sdk = read('vendor/mcp-app-v2.2.0.js');
  const exportName = sdk.match(/([$\w]+)\s+as\s+App\s*[,}]/)?.[1];
  if (!exportName) throw new Error('MCP App SDK unavailable');
  const bridge = read('server/bridge.js');
  // Embed the same local modules as the browser version in one offline frame.
  const strings = asset('strings.mjs').replace(/^export /gm, '');
  const client = asset('app.js').replace(/^import [^;]+ from ['"]\.\/strings\.mjs['"];\r?\n/, '');
  if (client.match(/^import /m) || !client.includes('function localize('))
    throw new Error('Unable to embed the local language module');
  const script =
    sdk +
    '\n;(()=>{\n' +
    strings +
    '\n;(' +
    bridge.trim() +
    ')(' +
    exportName +
    ',' +
    JSON.stringify(version) +
    ');\n' +
    client +
    '\n})();\n';
  const safeScript = script.replace(/<\/script/gi, '<\\/script');
  return asset('index.html')
    .replace(
      '<link rel="stylesheet" href="/style.css">',
      () => '<style>' + asset('style.css') + '</style>'
    )
    .replace(
      '<script type="module" src="/app.js"></script>',
      () => '<script type="module">' + safeScript + '</script>'
    );
}
// Codex can retire the versioned plugin directory while a sidebar still uses
// its stdio process. Only cache the static page. Each tool reads live data.
const homePage = html();
function toolResult(value, isError = false) {
  const text = isError ? value.error : translate(locale, 'ready');
  return { content: [{ type: 'text', text }], _meta: { projectTree: value }, isError };
}
function validInput(check) {
  if (!check) throw problem('badArgs');
}
async function call(name, args) {
  try {
    validInput(args && typeof args === 'object' && !Array.isArray(args));
    switch (name) {
      case 'open_project_tree':
        return toolResult(summary(load()));
      case 'get_tree': {
        const d = load();
        return toolResult(args.since === d.rev ? { rev: d.rev } : summary(d));
      }
      case 'set_tree_view':
        return toolResult(rememberView(args));
      case 'edit_tree':
        validInput(
          Number.isSafeInteger(args.rev) && args.rev >= 0 && typeof args.action?.type === 'string'
        );
        validInput(Buffer.byteLength(JSON.stringify(args.action)) < 4 * 1024 * 1024);
        return toolResult(commit(args.action, args.rev));
      case 'choose_project_folder':
        return toolResult(await chooseDirectory());
      case 'create_local_project':
        validInput(typeof args.parent === 'string');
        return toolResult(createLocalProject(args, args.rev));
      case 'open_local_project':
        return toolResult(await openProject(load().tree, args));
      default:
        throw problem('noTool');
    }
  } catch (e) {
    const messageKey = e.messageKey || (e.code ? 'localError' : 'badArgs');
    return toolResult({ error: translate(locale, messageKey), messageKey, code: e.status || 400 }, true);
  }
}
const supportedVersions = ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
async function handle(method, params) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: supportedVersions.slice(1).includes(params.protocolVersion)
          ? params.protocolVersion
          : '2025-11-25',
        serverInfo,
        capabilities,
      };
    case 'server/discover':
      return {
        resultType: 'complete',
        supportedVersions: ['2026-07-28'],
        capabilities,
        serverInfo,
        ttlMs: 60000,
        cacheScope: 'private',
        _meta: { 'io.modelcontextprotocol/serverInfo': serverInfo },
      };
    case 'ping':
      return {};
    case 'tools/list':
      return { tools };
    case 'resources/list':
      return { resources: [resource] };
    case 'resources/templates/list':
      return { resourceTemplates: [] };
    case 'resources/read':
      if (!homeResources.has(params?.uri))
        throw Object.assign(new Error('Unknown resource'), { rpc: -32002 });
      return { contents: [{ uri: params.uri, mimeType, text: homePage, _meta: metadata }] };
    case 'tools/call': {
      if (!tools.some((t) => t.name === params.name))
        throw Object.assign(new Error('Unknown tool'), { rpc: -32602 });
      return call(params.name, params.arguments ?? {});
    }
    default:
      throw Object.assign(new Error('Method not found'), { rpc: -32601 });
  }
}
const reply = (data) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...data }) + '\n');
const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
for await (const line of input) {
  if (!line.trim()) continue;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    reply({ id: null, error: { code: -32700, message: 'Parse error' } });
    continue;
  }
  if (!msg || msg.jsonrpc !== '2.0' || !msg.method) {
    reply({ id: null, error: { code: -32600, message: 'Invalid request' } });
    continue;
  }
  if (msg.id === undefined) continue;
  const { id, method, params = {} } = msg;
  try {
    const result = await handle(method, params);
    if (
      method !== 'initialize' &&
      params?._meta?.['io.modelcontextprotocol/protocolVersion'] === '2026-07-28'
    ) {
      result.resultType = 'complete';
      result._meta = { ...result._meta, 'io.modelcontextprotocol/serverInfo': serverInfo };
      if (
        ['resources/list', 'tools/list', 'resources/templates/list', 'resources/read'].includes(method)
      ) {
        result.ttlMs = 60000;
        result.cacheScope = 'private';
      }
    }
    reply({ id, result });
  } catch (e) {
    reply({
      id,
      error: {
        code: e.rpc || -32603,
        message: e.rpc ? e.message : 'Project Tree could not process this request',
      },
    });
  }
}
