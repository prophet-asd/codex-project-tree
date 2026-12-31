import { messages, languageOf, translate, countText, problem } from './strings.mjs';
let preference = 'auto',
  language = 'en';
let platform = /^mac/i.test(navigator.userAgentData?.platform || navigator.platform)
  ? 'darwin'
  : 'win32';
const t = (key, values) => translate(language, key, values, platform);
const qty = (item, n) => countText(language, item, n);
const errorText = (e, fallback = 'failed') =>
  t(Object.hasOwn(messages, e?.messageKey) ? e.messageKey : fallback);
// Keep the full search purpose as the accessible name on narrow screens.
function resizeSearch() {
  const input = $('#query');
  const width = input.clientWidth;
  input.placeholder = t(width < 122 ? 'searchTiny' : width < 224 ? 'searchShort' : 'search');
}
function localize() {
  language =
    preference === 'auto' ? languageOf(window.treeHost?.locale?.() || navigator.language) : preference;
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.title = t('app');
  $('.search kbd').textContent = platform === 'darwin' ? '⌘ K' : 'Ctrl K';
  $('#language').value = preference;
  $$('[data-text]').forEach((el) => (el.textContent = t(el.dataset.text)));
  $$('[data-title]').forEach((el) => {
    el.title = t(el.dataset.title);
    el.setAttribute('aria-label', el.title);
  });
  $$('[data-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.aria)));
  resizeSearch();
  $('#status').textContent = t(disconnected ? 'disconnected' : data ? 'saved' : 'connecting');
  if (disconnected) $('#warning span').textContent = t(window.treeHost ? 'hostFailed' : 'offline');
  if (!data) return;
  $('#toast').hidden = true;
  render();
}
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const safe = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const shapes = {
  fold: 'm7 4 5 5 5-5M7 20l5-5 5 5',
  unfold: 'm7 8 5-5 5 5M7 16l5 5 5-5',
  all: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  star: 'M12 2.8 15 9l6.8.9-4.9 4.8 1.2 6.6-6.1-3.2-6.1 3.2 1.2-6.6L2.2 9.9 9 9Z',
  tray: 'M3 13 6 5h12l3 8v6H3zM3 13h5l2 3h4l2-3h5',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  menu: 'M3 5h18M3 12h18M3 19h18',
  box: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  newfolder:
    'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM12 10.5v6M9 13.5h6',
  search: 'M18 10.8a7.2 7.2 0 1 1-14.4 0 7.2 7.2 0 1 1 14.4 0Zm-2 5.3 5 5',
  undo: 'M9 4 3 10l6 6M4 10h11a6 6 0 0 1 6 6v3',
  redo: 'm15 4 6 6-6 6m5-6H9a6 6 0 0 0-6 6v3',
  right: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  go: 'M6 18 18 6M7 6h11v11',
  monitor: 'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM12 16v4M8 20h8',
  cloud: 'M6.5 18.5a4.5 4.5 0 0 1-.6-9A6.4 6.4 0 0 1 18.4 11a3.8 3.8 0 1 1-.4 7.5Z',
  link: 'm9.5 14.5 5-5M8 12l-2 2a3.5 3.5 0 0 0 5 5l3-3M10 8l3-3a3.5 3.5 0 0 1 5 5l-2 2',
  rename: 'm4 16 12-12 4 4L8 20l-5 1zM14 6l4 4M12 20h9',
  move: 'M21 11V9a2 2 0 0 0-2-2h-7l-2-3H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7M12 16h9m-4-4 4 4-4 4',
  copy: 'M8 8h12v13H8zM4 16V3h11',
  remove: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4',
  sort: 'M4 6h11M4 12h8M4 18h5M18 7v13m-3-3 3 3 3-3',
  check: 'M4 12l5 5L20 6',
  chat: 'M20 16a2 2 0 0 1-2 2h-8l-6 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2ZM8 9h8M8 13h5',
};
function icon(n, size = 17, fill = 'none') {
  return `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${n === 'more' ? 3.3 : 1.75}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"><path d="${shapes[n]}"/></svg>`;
}
function folderIcon(f, size = 18) {
  return `<svg width="${size}" height="${size}" aria-hidden="true" style="color:var(--${f?.color || 'slate'})" viewBox="0 0 32 28" fill="currentColor"><path d="M1 5a3 3 0 0 1 3-3h8l4 4h12a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z"/><path d="M1 11a2 2 0 0 1 2-2h26a2 2 0 0 1 2 2v12a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="white" opacity=".22"/></svg>`;
}
function ib(act, id, i, title, cl = '') {
  return `<button type="button" class="icon ${cl}" data-act="${act}" data-id="${safe(id)}" title="${safe(title)}" aria-label="${safe(title)}">${icon(i)}</button>`;
}
$$('[data-i]').forEach((e) => {
  e.innerHTML = icon(e.dataset.i);
  if (e.title) e.setAttribute('aria-label', e.title);
});
const token = location.hash.slice(1),
  query = $('#query'),
  dialog = $('#dialog'),
  pop = $('#pop');
let data = null,
  view = 'all',
  q = '',
  sort = 'original',
  busy = false,
  timer,
  drag = null,
  disconnected = false,
  visible = [],
  selected = new Set(),
  collapsed = new Set(),
  showProjects = true,
  railWidth = 0,
  filteredFolds = new Set(),
  popupFor = null;
const folders = () => data.tree.folders,
  projects = () => data.tree.projects;
const folder = (id) => folders().find((f) => f.id === id),
  project = (id) => projects().find((p) => p.id === id);
const parent = () => (folder(view) ? view : '');
const kind = (p) => ({ local: t('local'), chatgpt: 'ChatGPT', link: t('shortcut') })[p.kind];
const projectName = (p) => p.alias || p.name;
const pathOf = (id) => {
  const a = [];
  for (let f = folder(id); f; f = folder(f.parent)) a.unshift(f);
  return a;
};
const trail = (id) =>
  pathOf(id)
    .map((f) => f.name)
    .join(' / ') || t('inbox');
const under = (id, ancestor) => pathOf(id).some((f) => f.id === ancestor);
const inFolder = (id) => projects().filter((p) => under(p.parent, id));
const child = (id) => folders().filter((f) => f.parent === id);
const names = {
  get all() {
    return t('all');
  },
  get stars() {
    return t('starred');
  },
  get inbox() {
    return t('inbox');
  },
};
const showMessage = (msg, undo = false) => {
  clearTimeout(timer);
  const el = $('#toast');
  el.hidden = false;
  el.innerHTML = safe(msg) + (undo ? `<button data-act="undo">${t('undo')}</button>` : '');
  timer = setTimeout(() => (el.hidden = true), 3800);
};
async function api(route, action) {
  if (window.treeHost) return window.treeHost.api(route, action, data?.rev);
  const headers = { 'X-Project-Tree': token };
  const options = {
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(route === 'choose' ? 125000 : 6000),
  };
  if (action) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify({ action, rev: data.rev });
    options.method = 'POST';
  }
  let r;
  try {
    r = await fetch('/' + route, options);
  } catch {
    throw problem('offline');
  }
  const result = await r.json();
  if (!r.ok)
    throw Object.assign(new Error(result.error), { code: r.status, messageKey: result.messageKey });
  return result;
}
function warn(msg) {
  disconnected = !!msg;
  $('#warning').hidden = !msg;
  $('#warning span').textContent = msg || '';
  $('#status').textContent = msg ? t('disconnected') : t('saved');
}
let prefQueue = Promise.resolve();
function remember() {
  const prefs = {
    sort,
    showProjects,
    railWidth,
    language: preference,
    collapsed: [...collapsed].filter((id) => folder(id)),
  };
  prefQueue = prefQueue.then(() => api('view', prefs)).catch(() => showMessage(t('viewFailed')));
}
async function refresh(force = false) {
  if (busy || (!force && (dialog.open || $('#folderDraft')))) return;
  try {
    if (!force && data) {
      const { rev } = await api('ping');
      if (data.rev === rev) {
        if (disconnected) warn('');
        return;
      }
    }
    const latest = await api('state');
    if (!data) {
      if (['darwin', 'win32'].includes(latest.platform)) platform = latest.platform;
      if (latest.view?.collapsed) {
        collapsed = new Set(latest.view.collapsed);
        sort = latest.view.sort || 'original';
        showProjects = latest.view.showProjects !== false;
        railWidth = latest.view.railWidth || 0;
        sizeRail(railWidth);
      }
      if (['auto', 'en', 'zh'].includes(latest.view?.language)) preference = latest.view.language;
      localize();
    }
    if (!busy && (!data || latest.rev >= data.rev)) {
      data = latest;
      warn('');
      render();
    }
  } catch (e) {
    warn(errorText(e, window.treeHost ? 'hostFailed' : 'offline'));
  }
}
async function change(action, msg) {
  if (busy || !data) return false;
  busy = true;
  try {
    const before = data.rev;
    const { type, ...fields } = action;
    data = type === 'project' ? await api('project', fields) : await api('change', action);
    warn('');
    if (dialog.open) dialog.close();
    if (['move', 'restore', 'create', 'dissolve', 'undo', 'redo'].includes(action.type))
      selected.clear();
    if (action.type === 'create' || action.type === 'restore') {
      view = data.focus || 'all';
      q = query.value = '';
      $('#scroll').scrollTop = 0;
    }
    if (action.type === 'dissolve' && view === action.id) view = data.focus || 'all';
    if (data.focus) {
      pathOf(data.focus).forEach((f) => collapsed.delete(f.id));
      remember();
    }
    if (action.type === 'create') document.body.classList.remove('nav');
    render();
    if (action.type === 'create' || action.type === 'move') revealInTree(data.focus);
    showMessage(
      before === data.rev ? t('unchanged') : msg,
      data.canUndo && action.type !== 'undo' && before !== data.rev
    );
    return true;
  } catch (e) {
    if (e.code === 409) {
      if (dialog.open) dialog.close();
      try {
        data = await api('state');
        render();
      } catch {}
    }
    if (dialog.open && $('#err')) $('#err').textContent = errorText(e);
    else if (action.type === 'create' && $('#draftError')) $('#draftError').textContent = errorText(e);
    else showMessage(errorText(e));
    return false;
  } finally {
    busy = false;
  }
}
function navigate(id) {
  view = id || 'all';
  q = query.value = '';
  selected.clear();
  document.body.classList.remove('nav');
  const before = collapsed.size;
  pathOf(view).forEach((f) => collapsed.delete(f.id));
  if (before !== collapsed.size) remember();
  render();
  revealInTree(view);
  $('#scroll').scrollTop = 0;
}
const railContainer = $('#folders');
const rail = $('#rail');
const railHandle = $('#resizeRail');
function sizeRail(width) {
  if (!width) rail.style.removeProperty('--preferred-width');
  else
    rail.style.setProperty('--preferred-width', Math.min(520, Math.max(216, Math.round(width))) + 'px');
}
function setRailWidth(width) {
  railWidth = width ? Math.min(520, Math.max(216, Math.round(width))) : 0;
  sizeRail(railWidth);
  if (data) remember();
}
let resizeStart;
railHandle.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  e.preventDefault();
  resizeStart = { id: e.pointerId, x: e.clientX, width: rail.offsetWidth };
  railHandle.setPointerCapture(e.pointerId);
  document.body.classList.add('resizing');
};
railHandle.onpointermove = (e) => {
  if (resizeStart?.id === e.pointerId) sizeRail(resizeStart.width + e.clientX - resizeStart.x);
};
railHandle.onlostpointercapture = () => {
  if (!resizeStart) return;
  document.body.classList.remove('resizing');
  if (resizeStart.width !== rail.offsetWidth) setRailWidth(rail.offsetWidth);
  resizeStart = null;
};
railHandle.ondblclick = () => setRailWidth(0);
railHandle.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'].includes(e.key)) return;
  e.preventDefault();
  const max = Number(railHandle.getAttribute('aria-valuemax'));
  const width = {
    Home: 216,
    End: max,
    Enter: 0,
    ArrowLeft: rail.offsetWidth - 16,
    ArrowRight: rail.offsetWidth + 16,
  }[e.key];
  setRailWidth(Math.min(width, max));
};
new ResizeObserver(() => {
  railHandle.setAttribute('aria-valuemin', '216');
  railHandle.setAttribute('aria-valuemax', Math.min(520, Math.floor(innerWidth * 0.42)));
  railHandle.setAttribute('aria-valuenow', rail.offsetWidth);
}).observe(rail);

function revealInTree(id) {
  if (id && rail.offsetWidth)
    railContainer
      .querySelector('[data-item="' + CSS.escape(id) + '"]')
      ?.scrollIntoView({ block: 'nearest' });
}
function projectLeaf(p, depth) {
  const source = p.kind === 'chatgpt' ? 'cloud' : p.kind === 'link' ? 'link' : 'monitor';
  const name = projectName(p);
  return `<div class="navleaf ${source}" data-item="${p.id}" data-drag="${p.id}" draggable="true" style="--depth:${Math.min(7, depth)}">
    ${link(p, name, 'default', 0, 'leaf-link', source)}
    ${p.star ? icon('star', 12, 'currentColor') : ''}
    ${ib('pmenu', p.id, 'more', t('projectActions'))}</div>`;
}
function railContents() {
  const byParent = new Map();
  const tree = new Map();
  const counts = new Map();
  const include = (id) => {
    while (id && !tree.has(id)) {
      const f = folder(id);
      tree.set(id, f);
      id = f.parent;
    }
  };
  const add = (key, value) => {
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(value);
  };
  const items = q ? visible : projects();
  for (const p of items) {
    if (q) include(p.parent);
    for (const f of pathOf(p.parent)) counts.set(f.id, (counts.get(f.id) || 0) + 1);
  }
  if (q) for (const f of folders()) if (f.name.toLowerCase().includes(q)) include(f.id);
  for (const f of folders()) if (!q || tree.has(f.id)) add(f.parent, f);
  if (showProjects) for (const p of items) add(p.parent, p);
  return { byParent, counts };
}
function sidebar() {
  const fold = $('#fold'),
    leaves = $('#leaves');
  const { byParent, counts } = railContents();
  const folded = q ? filteredFolds : collapsed;
  const parents = folders().filter((f) => byParent.has(f.id));
  const isFolded = parents.some((f) => folded.has(f.id));
  fold.title = isFolded ? t('expandAll') : t('collapseAll');
  fold.disabled = !parents.length;
  fold.setAttribute('aria-label', fold.title);
  fold.innerHTML = icon(isFolded ? 'unfold' : 'fold', 16);
  leaves.title = showProjects ? t('hideProjects') : t('showProjects');
  leaves.setAttribute('aria-label', leaves.title);
  leaves.setAttribute('aria-pressed', String(showProjects));
  leaves.innerHTML = icon('monitor', 16);
  $('#quick').innerHTML = [
    ['all', 'all', projects().length],
    ['stars', 'star', projects().filter((p) => p.star).length],
    ['inbox', 'tray', projects().filter((p) => !p.parent).length],
  ]
    .map(
      ([id, i, n]) =>
        `<button class="navrow ${!q && view === id ? 'active' : ''}" data-act="nav" data-id="${id}" ${id === 'stars' ? '' : 'data-drop=""'}>${icon(i, 18)}${names[id]}<span class="qty">${n}</span></button>`
    )
    .join('');
  const html = [];
  const stack = (byParent.get('') || [])
    .slice()
    .reverse()
    .map((item) => [item, 0]);
  let loose = false;
  while (stack.length) {
    const [item, depth] = stack.pop();
    if (!item.id.startsWith('f-')) {
      if (!depth && !loose) {
        loose = true;
        html.push(`<div class="unfiled">${t('unfiledProjects')}</div>`);
      }
      html.push(projectLeaf(item, depth));
      continue;
    }
    const { id } = item;
    const children = byParent.get(id) || [];
    const expanded = !folded.has(id);
    const title = trail(id);
    html.push(`<div draggable="true" class="navrow tree ${depth ? 'subtree' : 'tree-root'} ${!q && view === id ? 'active' : ''}" data-drag="${id}" data-drop="${id}" data-item="${id}" style="--depth:${Math.min(7, depth)}">
      ${children.length ? `<button class="arrow" aria-expanded="${expanded}" data-act="toggle" data-id="${id}" title="${expanded ? t('collapse') : t('expand')}" aria-label="${safe((expanded ? t('collapse') : t('expand')) + ' ' + title)}">${icon(expanded ? 'down' : 'right', 14)}</button>` : '<span class="no-arrow"></span>'}
      <button class="navgo" data-act="nav" data-id="${id}" title="${safe(title)}">${folderIcon(item)}<span>${safe(item.name)}</span></button>
      <span class="qty">${counts.get(id) || 0}</span>
      <button class="navtool" data-act="create" data-id="${id}" title="${t('newChild')}">${icon('plus', 15)}</button>
      <button class="navtool" data-act="fmenu" data-id="${id}" title="${t('more')}">${icon('more', 15)}</button></div>`);
    if (expanded) for (let i = children.length - 1; i >= 0; i--) stack.push([children[i], depth + 1]);
  }
  railContainer.innerHTML =
    html.join('') || `<div class="empty">${q ? t('noResults') : t('startFolder')}</div>`;
}
function card(f) {
  const k = child(f.id).length;
  return `<div class="card" draggable="true" data-drag="${f.id}" data-drop="${f.id}" data-item="${f.id}" style="--fc:var(--${f.color})">
    <button class="cardlink" data-act="nav" data-id="${f.id}" title="${safe(trail(f.id))}">${folderIcon(f, 32)}
    <h3 class="trunc">${safe(f.name)}</h3><p class="trunc">${qty('project', inFolder(f.id).length)}${k ? ' · ' + qty('child', k) : ''}</p></button>
    <div class="group">${ib('create', f.id, 'plus', t('newChild'))}${ib('fmenu', f.id, 'more', t('folderActions'))}</div></div>`;
}
function projectLink(p, mode = 'default', idx = 0) {
  if (p.kind === 'chatgpt') return 'https://chatgpt.com/g/' + p.id + '/project';
  return p.thread && mode === 'default'
    ? 'codex://threads/' + p.thread
    : 'codex://new?path=' + encodeURIComponent(p.roots[idx]);
}
function link(p, label, mode = 'default', idx = 0, cls = 'open', symbol = 'go') {
  const title =
    p.kind === 'chatgpt'
      ? t('openCloudTitle')
      : p.thread && mode === 'default'
        ? t('resumeTitle')
        : t('newTitle', { path: p.roots[idx] });
  if (cls === 'leaf-link') {
    const info = [projectName(p), p.alias ? p.name : '', kind(p), ...p.roots, title]
      .filter(Boolean)
      .join('\n');
    return `<a class="leaf-link" draggable="false" data-launch="${safe(p.id)}" data-mode="${p.thread ? 'continue' : 'new'}" data-index="0" title="${safe(info)}" aria-label="${safe(t('jumpToProject', { name: label }) + ' · ' + kind(p))}" rel="noreferrer noopener" ${p.kind === 'chatgpt' ? 'target="_blank"' : ''} href="${safe(projectLink(p))}">${icon(symbol, 15)}<span>${safe(label)}</span></a>`;
  }
  return `<a class="${cls}" title="${safe(title)}" data-launch="${safe(p.id)}" data-mode="${p.thread && mode === 'default' ? 'continue' : 'new'}" data-index="${idx}" rel="noreferrer noopener" ${p.kind === 'chatgpt' ? 'target="_blank"' : ''} href="${safe(projectLink(p, mode, idx))}">${cls === 'open' ? safe(label) + icon('go', 14) : icon(symbol, 16) + safe(label)}</a>`;
}
function row(p) {
  const cloud = p.kind === 'chatgpt',
    id = p.id,
    here = trail(p.parent),
    checked = selected.has(id);
  return `<div class="entry ${checked ? 'chosen' : ''}" draggable="true" data-item="${id}" data-drag="${id}">
   <div class="pname"><input type="checkbox" aria-label="${safe(t('selectProject', { name: projectName(p) }))}" ${checked ? 'checked' : ''} data-pick="${id}">
    <span class="mark ${cloud ? 'cloud' : p.kind === 'link' ? 'link' : ''}">${icon(cloud ? 'cloud' : p.kind === 'link' ? 'link' : 'monitor', 18)}</span>
    <div class="text" title="${safe([p.name, ...p.roots].join('\n'))}"><strong>${safe(projectName(p))}</strong>
     <div class="sub"><span>${kind(p)}</span>${p.roots.length > 1 ? `<span>· ${qty('directory', p.roots.length)}</span>` : ''}<span class="smallpath trunc">· ${safe(here)}</span></div>
    </div></div>
   <button class="place" data-act="nav" data-id="${p.parent || 'inbox'}" title="${safe(here)}">${p.parent ? folderIcon(folder(p.parent), 16) : icon('tray', 16)}<span class="trunc">${safe(here)}</span></button>
   <div class="subactions"><button class="icon star ${p.star ? 'on' : ''}" data-act="star" data-id="${id}" title="${p.star ? t('unstar') : t('star')}" aria-pressed="${p.star}">${icon('star', 16, p.star ? 'currentColor' : 'none')}</button>
    <button class="quick-move tiny" data-act="move" data-id="${id}" title="${safe(t('moveNamed', { name: projectName(p) }))}" aria-label="${safe(t('moveNamed', { name: projectName(p) }))}">${icon('move', 16)}<span>${t('move')}</span></button>
    ${link(p, cloud ? t('open') : p.thread ? t('resume') : t('newChat'))}${ib('pmenu', id, 'more', t('projectActions'))}</div></div>`;
}
function render() {
  if (!data) return;
  if (!folder(view) && !names[view]) view = 'all';
  pop.hidden = true;
  $('#version').textContent = data.appVersion ? 'v' + data.appVersion : '';
  $('#undo').disabled = !data.canUndo;
  $('#redo').disabled = !data.canRedo;
  const current = folder(view),
    scope = parent(),
    match = (s) => s.toLowerCase().includes(q);
  const cards = q
    ? folders().filter((f) => match(f.name))
    : view === 'all' || current
      ? child(scope)
      : [];
  visible = q
    ? projects().filter((p) => match([p.alias, p.name, kind(p), ...p.roots, trail(p.parent)].join('\n')))
    : view === 'all'
      ? [...projects()]
      : view === 'stars'
        ? projects().filter((p) => p.star)
        : view === 'inbox'
          ? projects().filter((p) => !p.parent)
          : inFolder(view);
  if (sort === 'alpha')
    visible.sort((a, b) =>
      projectName(a).localeCompare(projectName(b), document.documentElement.lang, { numeric: true })
    );
  if (sort === 'folder')
    visible.sort((a, b) =>
      trail(a.parent).localeCompare(trail(b.parent), document.documentElement.lang, { numeric: true })
    );
  sidebar();
  const local = visible.filter((p) => p.kind === 'local').length,
    cloud = visible.filter((p) => p.kind === 'chatgpt').length,
    other = visible.length - local - cloud;
  const info = [
    local && qty('local', local),
    cloud && qty('chatgpt', cloud),
    other && qty('shortcut', other),
  ]
    .filter(Boolean)
    .join(' · ');
  const title = q ? t('results') : current?.name || names[view];
  const crumb =
    q || view !== 'all'
      ? `<div class="crumb"><button data-drop="" data-act="nav" data-id="all">${t('all')}</button>${
          q
            ? ''
            : pathOf(scope)
                .slice(0, -1)
                .map(
                  (f) =>
                    `${icon('right', 13)}<button data-act="nav" data-id="${f.id}" data-drop="${f.id}">${safe(f.name)}</button>`
                )
                .join('')
        }${icon('right', 13)}<span>${safe(q ? query.value : title)}</span></div>`
      : '';
  const empty = q
    ? [t('noResults'), t('trySearch')]
    : view === 'stars'
      ? [t('noStars'), t('starHint')]
      : view === 'inbox'
        ? [t('allFiled'), t('fileHint')]
        : [t('empty'), projects().length ? t('emptyHint') : t('firstHint')];
  selected = new Set([...selected].filter((id) => visible.some((p) => p.id === id)));
  $('#body').innerHTML =
    crumb +
    `<div class="titleline">${current && !q ? folderIcon(current, 28) : ''}<h1>${safe(title)}</h1><span class="badge">${visible.length}</span>${!q && current ? ib('fmenu', view, 'more', t('currentActions')) : ''}${current && !q ? `<button class="btn end bring" data-act="bring" data-id="${scope}">${icon('move', 16)}${t('bring')}</button>` : ''}</div>
   <div class="detail">${safe(info || t('none'))}${current && cards.length && !q ? ' · ' + t('includes') : ''}</div>
   ${cards.length ? `<div class="grid">${cards.map(card).join('')}</div>` : ''}
   <div class="sectionbar"><h2>${q ? t('matching') : current ? t('inFolder') : t('list')}</h2>
   ${view === 'all' && !q ? `<span class="hint">${t('dragHint')}</span>` : ''}
   <button class="tiny end" data-act="sort">${icon('sort', 15)}${{ original: t('defaultOrder'), folder: t('byFolder'), alpha: t('byName') }[sort]}${icon('down', 13)}</button></div>
   <div id="bulk"></div>
   ${
     visible.length
       ? `<div class="table"><div class="thead"><label class="group"><input type="checkbox" id="all" title="${t('selectAll')}">${t('name')}</label><span>${t('location')}</span><span>${t('actions')}</span></div>${visible.map(row).join('')}</div>`
       : `<div class="empty">${icon(q ? 'search' : view === 'stars' ? 'star' : 'folder', 32)}<strong>${empty[0]}</strong><span>${empty[1]}</span></div>`
   }`;
  updateSelection();
}
function updateSelection() {
  if (!$('#all')) return;
  $('#all').checked = selected.size === visible.length;
  $('#all').indeterminate = selected.size > 0 && selected.size < visible.length;
  $('.table').classList.toggle('multi', !!selected.size);
  $$('[data-pick]').forEach((e) => {
    e.checked = selected.has(e.dataset.pick);
    e.closest('.entry').classList.toggle('chosen', e.checked);
  });
  $('#bulk').innerHTML = selected.size
    ? `<div class="actionbar"><strong>${t('selected', { n: selected.size })}</strong><button class="btn end" data-act="groupSelection" title="${t('groupSelection')}">${icon('newfolder', 16)}${t('groupSelection')}</button><button class="btn" data-act="bulk">${icon('move', 15)}${t('moveTo')}</button>${ib('clear', '', 'close', t('clear'))}</div>`
    : '';
}

function menu(anchor, html, point) {
  popupFor = anchor;
  pop.innerHTML = html;
  pop.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const w = pop.offsetWidth,
    h = pop.offsetHeight;
  const x = point ? point.x : rect.right - w,
    y = point ? point.y : rect.bottom + 5;
  pop.style.left = Math.max(6, Math.min(innerWidth - w - 7, x)) + 'px';
  pop.style.top =
    Math.max(
      6,
      Math.min(innerHeight - h - 6, y + h + 5 < innerHeight ? y : point ? point.y - h : rect.top - h - 5)
    ) + 'px';
}
function option(act, id, symbol, name, danger = false) {
  return `<button class="rowbtn ${danger ? 'danger' : ''}" data-act="${act}" data-id="${safe(id)}">${icon(symbol, 16)}${safe(name)}</button>`;
}
function folderMenu(el, id, point) {
  menu(
    el,
    option('create', id, 'newfolder', t('newChild')) +
      option('newProject', id, 'plus', t('newProject')) +
      option('bring', id, 'plus', t('bring')) +
      option('rename', id, 'rename', t('renameColor')) +
      option('move', id, 'move', t('moveMenu')) +
      '<hr>' +
      option('dissolve', id, 'remove', t('dissolve'), true),
    point
  );
}
function projectMenu(el, id, point) {
  const p = project(id);
  menu(
    el,
    (p.kind === 'chatgpt'
      ? link(p, t('openCloud'), 'default', 0, 'rowbtn', 'go')
      : (p.thread ? link(p, t('continueChat'), 'default', 0, 'rowbtn', 'chat') : '') +
        p.roots
          .map((v, i) =>
            link(
              p,
              t('newChat') + (p.roots.length > 1 ? ' · ' + v.split(/[\\/]/).pop() : ''),
              'new',
              i,
              'rowbtn',
              'go'
            )
          )
          .join('')) +
      '<hr>' +
      option('move', id, 'move', t('moveMenu')) +
      option('alias', id, 'rename', t('setAlias')) +
      option('info', id, 'box', t('details')) +
      (p.kind !== 'chatgpt' ? option('copy', id, 'copy', t('copyRoot')) : '') +
      (p.kind === 'link' ? '<hr>' + option('unlink', id, 'remove', t('unlink'), true) : ''),
    point
  );
}
function modal(title, html, submit, ok = t('ok'), danger = false) {
  dialog.innerHTML = `<form id="form"><div class="dialoghead"><h2 id="dialogTitle">${safe(title)}</h2>${ib('cancel', '', 'close', t('close'), 'end')}</div>${html}
   <div class="err" role="alert" id="err"></div>
   ${submit ? `<div class="bottom"><button type="button" class="btn" data-act="cancel">${t('cancel')}</button><button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${safe(ok)}</button></div>` : ''}</form>`;
  $('#form').onsubmit = (e) => {
    e.preventDefault();
    if (submit && !busy) submit(new FormData(e.target));
  };
  dialog.setAttribute('aria-labelledby', 'dialogTitle');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const input = dialog.querySelector('input[type=text],input[type=search]');
  if (input) {
    input.focus();
    input.select();
  }
}
const field = (title, name, placeholder = '', value = '', required = false, max = 100) =>
  `<label class="field">${safe(title)}<input autocomplete="off" type="text" name="${name}" maxlength="${max}" placeholder="${safe(placeholder)}" value="${safe(value)}" ${required ? 'required' : ''}></label>`;
function folderChoices(exclude = '') {
  const list = [],
    stack = child('').reverse();
  while (stack.length) {
    const f = stack.pop();
    if (f.id === exclude) continue;
    list.push(f);
    stack.push(...child(f.id).reverse());
  }
  return list;
}
function destinationField(id, top, label = t('where')) {
  const options = [{ id: '', name: top }, ...folderChoices()]
    .map(
      (f) =>
        `<option value="${f.id}" ${f.id === id ? 'selected' : ''}>${safe(f.id ? trail(f.id) : top)}</option>`
    )
    .join('');
  return `<label class="where">${safe(label)}<select name="parent">${options}</select></label>`;
}
function createAt(id) {
  if (busy) return;
  document.body.classList.remove('nav');
  const previous = $('#folderDraft');
  const name = previous?.elements.namedItem('name').value || '';
  previous?.remove();
  $('.detail').insertAdjacentHTML(
    'afterend',
    `<form id="folderDraft" aria-label="${t('newFolder')}">
     <div class="draft-row">
       ${folderIcon(folder(id), 22)}
       <input type="text" name="name" required maxlength="512" autocomplete="off" aria-label="${t('folderName')}" placeholder="${t('draftHint')}">
       ${destinationField(id, t('root'))}
       <button class="btn primary" type="submit">${t('create')}</button>
       ${ib('cancelDraft', '', 'close', t('cancel'))}
     </div><div id="draftError" role="alert"></div>
    </form>`
  );
  const form = $('#folderDraft'),
    input = form.elements.namedItem('name');
  input.value = name;
  input.oninput = () => ($('#draftError').textContent = '');
  form.onsubmit = (e) => {
    e.preventDefault();
    change({ type: 'create', name: input.value, parent: form.elements.parent.value }, t('created'));
  };
  form.scrollIntoView({ block: 'nearest' });
  input.focus();
}
function groupItems(id, ids, name = '') {
  modal(
    t('groupSelection'),
    field(t('folderName'), 'name', t('folderExample'), name, true, 512) +
      destinationField(id, t('root')) +
      `<p class="help-text">${t('pathHint')}</p>`,
    (d) =>
      change(
        { type: 'create', parent: d.get('parent'), name: d.get('name'), ids },
        t('createdWithItems', { n: ids.length })
      ),
    t('groupCount', { n: ids.length })
  );
}
function projectDialog(dest) {
  const formState = { fresh: { path: data.projectHome, name: '' }, existing: { path: '', name: '' } };
  function show(mode) {
    const fresh = mode === 'fresh';
    const values = formState[mode];
    const nameField = field(
      t(fresh ? 'projectName' : 'linkName'),
      'name',
      t(fresh ? 'nameExample' : 'linkFallback'),
      values.name,
      fresh
    );
    const pathField = `<div class="path-field">${field(t(fresh ? 'saveIn' : 'fullPath'), 'path', t('pathExample'), values.path, true, 4096)}
        <button type="button" class="btn" id="browse">${icon('folder', 16)}${t('browse')}</button></div>`;
    modal(
      t('newProject'),
      `<div class="modes"><button type="button" data-mode="fresh" aria-pressed="${fresh}">${t('blankProject')}</button>
        <button type="button" data-mode="existing" aria-pressed="${!fresh}">${t('useExisting')}</button></div>` +
        (fresh ? nameField + pathField : pathField + nameField) +
        destinationField(dest, t('inbox'), t('projectGroup')) +
        `<label class="launch-check"><input type="checkbox" name="open">${t('launchAfter')}</label>` +
        `<p class="help-text">${t(fresh ? 'createNotice' : 'existingNotice')}</p>`,
      async (d) => {
        const parent = d.get('parent'),
          name = d.get('name'),
          path = d.get('path');
        const action = fresh
          ? { type: 'project', name, base: path, parent }
          : { type: 'link', name, path, parent };
        if (!(await change(action, t(fresh ? 'projectCreated' : 'linked')))) return;
        const id = data.linkedId;
        navigate(parent || 'inbox');
        revealInTree(id);
        const added = $('.entry[data-item="' + id + '"]');
        added?.scrollIntoView({ block: 'nearest' });
        added?.classList.add('recent');
        if (d.has('open')) added?.querySelector('a.open')?.click();
      },
      t(fresh ? 'create' : 'add')
    );
    const form = $('#form'),
      browse = $('#browse'),
      path = form.elements.path;
    path.title = path.value;
    path.oninput = () => (path.title = path.value);
    for (const tab of $$('.modes button'))
      tab.onclick = () => {
        if (tab.dataset.mode === mode || busy) return;
        dest = form.elements.parent.value;
        formState[mode] = { name: form.elements.namedItem('name').value, path: path.value };
        show(tab.dataset.mode);
      };
    browse.onclick = async () => {
      if (busy) return;
      busy = true;
      $('#err').textContent = '';
      browse.disabled = true;
      const label = browse.innerHTML;
      browse.textContent = t('choosing');
      form.querySelector('[type=submit]').disabled = true;
      try {
        const result = await api('choose', {});
        if (form.isConnected && result.path) {
          path.value = path.title = result.path;
          path.setCustomValidity('');
          if (fresh) form.elements.namedItem('name').focus();
          else form.querySelector('[type=submit]').focus();
        }
      } catch (e) {
        if (form.isConnected) $('#err').textContent = errorText(e, 'chooseFailed');
      } finally {
        busy = false;
        browse.innerHTML = label;
        browse.disabled = false;
        form.querySelector('[type=submit]').disabled = false;
      }
    };
  }
  show('fresh');
}
function filterField(key) {
  return `<input type="search" id="filterItems" autocomplete="off" placeholder="${t(key)}" aria-label="${t(key)}">`;
}
// Keep every row in the DOM so selections survive searches, including hidden ones.
function filterItems(items, onFilter) {
  const filter = $('#filterItems');
  const rows = $$('.destinations > [data-choice]');
  const normalize = (text) =>
    text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s*[/\\]\s*/g, '/');
  const keys = items.map(normalize);
  filter.oninput = () => {
    const terms = normalize(filter.value).trim().split(/\s+/);
    rows.forEach((el, i) => (el.hidden = !terms.every((term) => keys[i].includes(term))));
    $('#noChoices').hidden = rows.some((el) => !el.hidden);
    $('.destinations').scrollTop = 0;
    onFilter?.();
  };
  filter.oninput();
  return rows;
}
function moveItems(ids) {
  const own = folder(ids[0]);
  const current = (own || project(ids[0])).parent;
  const same = ids.every((id) => (folder(id) || project(id)).parent === current);
  const choices = [
    { id: '', name: own ? t('root') : t('inbox') },
    ...folderChoices(own?.id).map((f) => ({ ...f, name: trail(f.id) })),
  ];
  const items = choices
    .map(
      (f) =>
        `<button type="button" data-choice="${f.id}" title="${safe(f.name)}" ${same && f.id === current ? 'disabled' : ''}>
       ${f.id ? folderIcon(f, 19) : icon('tray', 18)}<span class="choice-name">${safe(f.name)}</span>
       ${same && f.id === current ? `<small>${t('current')}</small>` : icon('right', 14)}
     </button>`
    )
    .join('');
  modal(
    t('moveTo'),
    `<p class="subject">${ids.length === 1 ? safe(own?.name || projectName(project(ids[0]))) : t('selected', { n: ids.length })}</p>` +
      filterField('findFolder') +
      `<div class="destinations">${items}<p id="noChoices" hidden>${t('noFolderFound')}</p></div>` +
      (own
        ? ''
        : `<button type="button" class="rowbtn create-move" id="createMove">${icon('newfolder', 17)}${t('groupSelection')}</button>`)
  );
  const rows = filterItems(choices.map((f) => f.name));
  rows.forEach(
    (el, i) =>
      (el.onclick = () =>
        change({ type: 'move', parent: choices[i].id, ids }, t('moved', { dest: choices[i].name })))
  );
  const filter = $('#filterItems');
  if (!own) $('#createMove').onclick = () => groupItems(q ? '' : parent(), ids, filter.value.trim());
  filter.onkeydown = (e) => {
    if (e.isComposing || !['Enter', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const matches = rows.filter((x) => !x.hidden && !x.disabled);
    if (e.key === 'Enter' && matches.length === 1 && filter.value.trim()) matches[0].click();
    else matches[0]?.focus();
  };
}
function bringTo(id) {
  const remain = projects().filter((p) => p.parent !== id);
  const desc = `<p class="subject">${safe(t('bringDesc', { dest: trail(id) }))}</p>`;
  if (!remain.length) {
    modal(
      t('bring'),
      desc +
        `<p>${t(projects().length ? 'noOther' : 'firstHint')}</p>` +
        `<button type="button" class="btn primary" data-act="newProject" data-id="${id}">${icon('plus')}${t('newProject')}</button>`
    );
    return;
  }
  const labels = remain.map((p) => projectName(p));
  const items = remain
    .map((p, i) => {
      const name = labels[i],
        here = trail(p.parent);
      const detail = [kind(p), here];
      if (p.alias && p.name !== p.alias) detail.push(p.name);
      if (p.roots.length && labels.indexOf(name) !== labels.lastIndexOf(name)) detail.push(p.roots[0]);
      return `<label data-choice="${p.id}" title="${safe([name, p.name !== name ? p.name : '', here, ...p.roots].filter(Boolean).join('\n'))}">
     <input type="checkbox" name="ids" value="${p.id}">
     <span class="pick-info"><strong>${safe(name)}</strong><small>${safe(detail.join(' · '))}</small></span>
     ${icon(p.kind === 'chatgpt' ? 'cloud' : p.kind === 'link' ? 'link' : 'monitor', 17)}
     </label>`;
    })
    .join('');
  modal(
    t('bring'),
    desc +
      filterField('findProject') +
      `<div class="pick-bar"><label><input type="checkbox" id="pickVisible"> <span></span></label>
       <button type="button" class="tiny end" id="clearPicks">${t('clear')}</button></div>` +
      `<div class="destinations">${items}<p id="noChoices" hidden>${t('noResults')}</p></div>`,
    (d) => {
      const ids = d.getAll('ids');
      if (ids.length) change({ type: 'move', parent: id, ids }, t('broughtCount', { n: ids.length }));
    },
    t('bringSubmit')
  );
  const checks = $$('.destinations input');
  const all = $('#pickVisible'),
    clear = $('#clearPicks'),
    submit = $('#form [type=submit]');
  const shown = () => checks.filter((box) => !box.closest('label').hidden);
  function update() {
    const visible = shown(),
      count = checks.filter((box) => box.checked).length;
    const picked = visible.filter((box) => box.checked).length;
    all.checked = !!visible.length && picked === visible.length;
    all.indeterminate = !!picked && picked !== visible.length;
    all.disabled = !visible.length;
    $('.pick-bar span').textContent = t('pickShown', { n: visible.length });
    clear.hidden = !count;
    submit.disabled = !count;
    submit.textContent = count ? t('moveCount', { n: count }) : t('bringSubmit');
  }
  all.onchange = () => {
    shown().forEach((box) => (box.checked = all.checked));
    update();
  };
  clear.onclick = () => {
    checks.forEach((box) => (box.checked = false));
    update();
  };
  $('.destinations').onchange = update;
  filterItems(
    remain.map((p) => [p.alias, p.name, kind(p), ...p.roots, trail(p.parent)].join('\n')),
    update
  );
}
async function backup() {
  const blob = new Blob([JSON.stringify(data.tree, null, 2)], { type: 'application/json' });
  const name = t('backupName') + new Date().toISOString().slice(0, 10) + '.json';
  if (window.treeHost) {
    try {
      if (await window.treeHost.download(blob, name)) return;
    } catch (e) {
      $('#err').textContent = t('exportFailed');
      return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function tools() {
  const guides = [
    ['organize', 'organizeGuide'],
    ['openGuideTitle', 'openGuide'],
    ['refreshTitle', 'refreshGuide'],
    ['syncTitle', 'syncGuide'],
    ['localTitle', 'localGuide'],
  ];
  const copy = guides
    .map(
      ([heading, body]) => '<p><strong>' + safe(t(heading)) + '</strong><br>' + safe(t(body)) + '</p>'
    )
    .join('');
  modal(
    t('help'),
    copy +
      '<div class="rule"></div>' +
      option('export', '', 'download', t('export')) +
      option('import', '', 'upload', t('import')) +
      option('reload', '', 'undo', t('reload'))
  );
}
const actionMap = {
  rail: () => document.body.classList.toggle('nav'),
  nav: (id) => navigate(id),
  leaves: () => {
    showProjects = !showProjects;
    sidebar();
    remember();
  },
  toggle: (id) => {
    const folded = q ? filteredFolds : collapsed;
    if (folded.has(id)) folded.delete(id);
    else folded.add(id);
    sidebar();
    railContainer
      .querySelector('[data-act="toggle"][data-id="' + CSS.escape(id) + '"]')
      ?.focus({ preventScroll: true });
    if (!q) remember();
  },
  fold: () => {
    const { byParent } = railContents();
    const parents = folders()
      .map((f) => f.id)
      .filter((id) => byParent.has(id));
    const folded = q ? filteredFolds : collapsed;
    const next = new Set(parents.some((id) => folded.has(id)) ? [] : parents);
    if (q) filteredFolds = next;
    else collapsed = next;
    sidebar();
    if (!q) remember();
  },
  newHere: () => createAt(q ? '' : parent()),
  create: (id) => createAt(id),
  fmenu: (id, el) => folderMenu(el, id),
  pmenu: (id, el) => projectMenu(el, id),
  sort: (id, el) =>
    menu(
      el,
      [
        ['original', t('defaultOrder')],
        ['alpha', t('byName')],
        ['folder', t('byFolder')],
      ]
        .map(([k, v]) => option('order', k, k === sort ? 'check' : 'sort', v))
        .join('')
    ),
  order: (id) => {
    sort = id;
    render();
    remember();
  },
  rename: (id) => {
    const f = folder(id);
    const colors = [
      ['jade', t('jade')],
      ['blue', t('blue')],
      ['gold', t('gold')],
      ['plum', t('plum')],
      ['rose', t('rose')],
      ['slate', t('slate')],
    ]
      .map(
        ([c, n]) =>
          `<input type="radio" name="color" value="${c}" style="--fc:var(--${c})" title="${n}" aria-label="${n}" ${c === f.color ? 'checked' : ''}>`
      )
      .join('');
    modal(
      t('editFolder'),
      field(t('folderName'), 'name', '', f.name, true) +
        `<div class="field">${t('color')}</div><div class="colors">${colors}</div>`,
      (d) => change({ type: 'rename', id, name: d.get('name'), color: d.get('color') }, t('updated')),
      t('save')
    );
  },
  move: (id) => moveItems([id]),
  bring: (id) => bringTo(id || view),
  bulk: () => moveItems([...selected]),
  groupSelection: () => groupItems(q ? '' : parent(), [...selected]),
  cancelDraft: () => {
    $('#folderDraft')?.remove();
    $('[data-act=newHere]').focus();
  },
  clear: () => {
    selected.clear();
    updateSelection();
  },
  dissolve: (id) => {
    const f = folder(id);
    modal(
      t('dissolve'),
      `<p>${safe(t(f.parent ? 'dissolveChild' : 'dissolveTop', { name: f.name, dest: trail(f.parent) }))}</p>`,
      () => change({ type: 'dissolve', id }, t('dissolved')),
      t('confirmDissolve'),
      true
    );
  },
  alias: (id) => {
    const p = project(id);
    modal(
      t('alias'),
      `<p>${t('originalName')} · ${safe(p.name)}</p>` +
        field(t('aliasHere'), 'name', t('aliasHint'), p.alias),
      (d) => change({ type: 'alias', id, name: d.get('name') }, t('aliasSaved')),
      t('save')
    );
  },
  newProject: (id) => projectDialog(id || (q ? '' : parent())),
  unlink: (id) =>
    modal(
      t('unlink'),
      `<p>${safe(t('unlinkDesc', { name: projectName(project(id)) }))}</p>`,
      () => change({ type: 'unlink', id }, t('unlinked')),
      t('remove'),
      true
    ),
  info: (id) => {
    const p = project(id);
    modal(
      t('details'),
      `<p><strong>${safe(p.name)}</strong><br>${kind(p)}　·　${safe(trail(p.parent))}</p>` +
        p.roots
          .map(
            (r, i) =>
              `<p>${i ? t('otherDir') : t('mainDir')}<br>${safe(r)}</p>` +
              link(p, t('newHere'), 'new', i, 'rowbtn')
          )
          .join('') +
        (p.thread || p.kind === 'chatgpt'
          ? link(p, p.thread ? t('continueChat') : t('openChatGPT'), 'default', 0, 'rowbtn', 'chat')
          : '')
    );
  },
  copy: async (id) => {
    const text = project(id).roots[0];
    try {
      await navigator.clipboard.writeText(text);
      showMessage(t('copied'));
    } catch {
      modal(t('copyPath'), field(t('copyHint'), 'path', '', text));
    }
  },
  star: (id) => change({ type: 'star', id }, project(id).star ? t('unstarred') : t('starAdded')),
  undo: () => change({ type: 'undo' }, t('undone')),
  redo: () => change({ type: 'redo' }, t('redone')),
  tools,
  export: backup,
  import: () => $('#backup').click(),
  reload: () => {
    dialog.close();
    refresh(true);
  },
  cancel: () => dialog.close(),
};

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-launch]');
  if (a && !window.treeHost && a.dataset.mode === 'new') {
    const item = project(a.dataset.launch);
    const root = item?.roots[Number(a.dataset.index)];
    if (root && root.startsWith('/') !== (platform === 'darwin')) {
      e.preventDefault();
      pop.hidden = true;
      if (dialog.open && $('#err')) $('#err').textContent = t('foreignPath');
      else showMessage(t('foreignPath'));
      return;
    }
  }
  if (a && window.treeHost) {
    e.preventDefault();
    pop.hidden = true;
    const { launch, mode, index } = a.dataset;
    if (!project(launch)) return;
    window.treeHost
      .launch(launch, mode, Number(index), project(launch).kind === 'chatgpt')
      .catch((err) => {
        const msg = errorText(err, 'launchFailed');
        if (dialog.open && $('#err')) $('#err').textContent = msg;
        else showMessage(msg);
      });
    return;
  }
  const b = e.target.closest('[data-act]');
  const already = b && b === popupFor && !pop.hidden;
  if (!e.target.closest('#pop') || b) pop.hidden = true;
  if (b?.dataset.act === 'retry') {
    refresh(true);
    return;
  }
  if (!data || !b || already) return;
  const { act, id } = b.dataset;
  if (Object.hasOwn(actionMap, act)) actionMap[act](id ?? '', b);
});
$('#shade').onclick = () => document.body.classList.remove('nav');
$('#scroll').onscroll = () => (pop.hidden = true);
window.onresize = () => (pop.hidden = true);
document.addEventListener('contextmenu', (e) => {
  const el = e.target.closest('[data-item]');
  if (!el) return;
  e.preventDefault();
  const id = el.dataset.item;
  (folder(id) ? folderMenu : projectMenu)(el, id, { x: e.clientX, y: e.clientY });
});
document.addEventListener('change', (e) => {
  const id = e.target.dataset.pick;
  if (id) {
    if (e.target.checked) selected.add(id);
    else selected.delete(id);
    updateSelection();
  }
  if (e.target.id === 'all') {
    selected = e.target.checked ? new Set(visible.map((p) => p.id)) : new Set();
    updateSelection();
  }
});
$('#backup').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    if (file.size > 4 * 1024 * 1024) throw new Error();
    const obj = JSON.parse(await file.text());
    if (obj?.version !== 1 || !Array.isArray(obj.folders) || !Array.isArray(obj.projects))
      throw new Error();
    modal(
      t('restore'),
      `<p>${safe(t('restoreDesc', { folders: qty('folder', obj.folders.length), projects: qty('project', obj.projects.length) }))}</p>`,
      () => change({ type: 'restore', data: obj }, t('restored')),
      t('restoreOk')
    );
  } catch {
    $('#err').textContent = t('invalidFile');
  }
};
query.oninput = () => {
  if (!data) return;
  q = query.value.trim().toLowerCase();
  filteredFolds.clear();
  railContainer.scrollTop = 0;
  selected.clear();
  render();
  $('#scroll').scrollTop = 0;
};
document.addEventListener('keydown', (e) => {
  if (!data || dialog.open || e.isComposing) return;
  const key = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
  if (e.target.closest('#folderDraft')) {
    if (key === 'escape') {
      e.preventDefault();
      actionMap.cancelDraft();
    }
    return;
  }
  if (key === 'escape') {
    if (!pop.hidden) pop.hidden = true;
    else if (document.body.classList.contains('nav')) document.body.classList.remove('nav');
    else if (selected.size) actionMap.clear();
    else if (q) {
      e.preventDefault();
      query.value = '';
      query.oninput();
    } else query.blur();
  }
  if (mod && key === 'k') {
    e.preventDefault();
    query.focus();
    query.select();
  }
  if (mod && e.shiftKey && key === 'n') {
    e.preventDefault();
    actionMap.newHere();
    return;
  }
  if (e.target === query) return;
  if (mod && (key === 'z' || key === 'y')) {
    e.preventDefault();
    const redo = key === 'y' || e.shiftKey;
    if (redo ? data.canRedo : data.canUndo) actionMap[redo ? 'redo' : 'undo']();
  }
});
const clearTarget = () => $$('.target').forEach((x) => x.classList.remove('target'));
function finishDrag() {
  drag = null;
  clearTarget();
  $$('.dragging').forEach((el) => el.classList.remove('dragging'));
}
function moveDrag(ids, target) {
  if (!target || !ids) return;
  const targetId = target.dataset.drop;
  if (ids.some((id) => under(targetId, id))) return;
  change(
    { type: 'move', ids, parent: targetId },
    t('moved', { dest: targetId ? trail(targetId) : folder(ids[0]) ? t('root') : t('inbox') })
  );
}
// Chromium hosts can swallow native drop events across sandboxed frames.
// Keep drags inside the app frame with pointer capture and explicit hit testing.
function installInFrameDrag() {
  let start = null,
    ghost = null,
    blockUntil = 0;
  document.body.classList.add('embedded');
  const end = () => {
    if (start && document.body.hasPointerCapture(start.id))
      document.body.releasePointerCapture(start.id);
    if (ghost) ghost.remove();
    if (drag) blockUntil = performance.now() + 280;
    start = ghost = null;
    finishDrag();
  };
  const hit = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
  document.addEventListener('pointerdown', (e) => {
    blockUntil = 0;
    if (!e.isPrimary || e.button !== 0 || e.pointerType === 'touch' || busy || dialog.open) return;
    if (e.target.closest('a:not(.leaf-link),input,button:not(.cardlink):not(.navgo):not(.place)'))
      return;
    const src = e.target.closest('[data-drag]');
    if (src) start = { src, id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!(e.buttons & 1)) {
      end();
      return;
    }
    if (!drag) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return;
      const id = start.src.dataset.drag;
      drag = selected.has(id) ? [...selected] : [id];
      pop.hidden = true;
      start.src.classList.add('dragging');
      document.body.setPointerCapture(start.id);
      ghost = document.createElement('div');
      ghost.className = 'ghost trunc';
      ghost.textContent =
        drag.length > 1
          ? t('dragMany', { n: drag.length })
          : folder(id)?.name || projectName(project(id));
      document.body.appendChild(ghost);
    }
    e.preventDefault();
    ghost.style.left = Math.max(0, Math.min(innerWidth - ghost.offsetWidth - 4, e.clientX + 15)) + 'px';
    ghost.style.top = Math.max(0, Math.min(innerHeight - ghost.offsetHeight - 4, e.clientY + 12)) + 'px';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const scroller = el?.closest('#folders,#scroll');
    if (scroller) {
      const r = scroller.getBoundingClientRect();
      if (e.clientY < r.top + 26) scroller.scrollTop -= 15;
      else if (e.clientY > r.bottom - 26) scroller.scrollTop += 15;
    }
    const target = hit(e);
    clearTarget();
    if (target && !drag.some((id) => under(target.dataset.drop, id))) target.classList.add('target');
  });
  document.addEventListener('pointerup', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const ids = drag,
      target = hit(e);
    end();
    moveDrag(ids, target);
  });
  window.addEventListener('blur', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && start) end();
  });
  document.addEventListener(
    'click',
    (e) => {
      if (e.detail && performance.now() < blockUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
        blockUntil = 0;
      }
    },
    true
  );
}
if (window.treeHost) installInFrameDrag();
document.addEventListener('dragstart', (e) => {
  if (window.treeHost) {
    e.preventDefault();
    return;
  }
  const item = e.target.closest('[data-drag]');
  if (!item || e.target.closest('a:not(.leaf-link)')) {
    e.preventDefault();
    return;
  }
  const id = item.dataset.drag;
  drag = selected.has(id) ? [...selected] : [id];
  e.dataTransfer.setData(
    'text/plain',
    drag.map((i) => folder(i)?.name || projectName(project(i))).join(', ')
  );
  e.dataTransfer.effectAllowed = 'move';
  item.classList.add('dragging');
  pop.hidden = true;
});
document.addEventListener('dragover', (e) => {
  if (!drag) return;
  const target = e.target.closest('[data-drop]');
  if (!target) {
    clearTarget();
    return;
  }
  e.preventDefault();
  if (drag.some((id) => under(target.dataset.drop, id))) {
    clearTarget();
    e.dataTransfer.dropEffect = 'none';
    return;
  }
  if (!target.classList.contains('target')) {
    clearTarget();
    target.classList.add('target');
  }
  e.dataTransfer.dropEffect = 'move';
});
document.addEventListener('dragleave', (e) => {
  const t = e.target.closest('[data-drop]');
  if (t && !t.contains(e.relatedTarget)) t.classList.remove('target');
});
document.addEventListener('dragend', finishDrag);
document.addEventListener('drop', (e) => {
  e.preventDefault();
  const target = e.target.closest('[data-drop]'),
    ids = drag;
  finishDrag();
  moveDrag(ids, target);
});
$('#language').onchange = (e) => {
  preference = e.target.value;
  localize();
  if (data) remember();
};
document.addEventListener(
  'invalid',
  (e) => {
    if (e.target.validity.valueMissing)
      e.target.setCustomValidity(t(e.target.type === 'radio' ? 'pickOne' : 'required'));
  },
  true
);
document.addEventListener('input', (e) => {
  if (e.target.form) for (const field of e.target.form.elements) field.setCustomValidity?.('');
});
localize();
new ResizeObserver(resizeSearch).observe(query);
window.addEventListener('focus', () => refresh());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
if (!window.treeHost)
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 15000);
refresh(true);
