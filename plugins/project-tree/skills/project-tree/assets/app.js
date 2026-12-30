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
  const options = { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) };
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
  const prefs = { sort, language: preference, collapsed: [...collapsed].filter((id) => folder(id)) };
  prefQueue = prefQueue.then(() => api('view', prefs)).catch(() => showMessage(t('viewFailed')));
}
async function refresh(force = false) {
  if (busy || (!force && dialog.open)) return;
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
    data = await api('change', action);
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
  pathOf(view)
    .slice(0, -1)
    .forEach((f) => collapsed.delete(f.id));
  if (before !== collapsed.size) remember();
  render();
  $('#scroll').scrollTop = 0;
}
function rows() {
  const out = [],
    pending = child('')
      .reverse()
      .map((f) => [f, 0]);
  while (pending.length) {
    const [f, d] = pending.pop();
    out.push({ f, d });
    if (!collapsed.has(f.id)) for (const c of child(f.id).reverse()) pending.push([c, d + 1]);
  }
  return out;
}
function sidebar() {
  const fold = $('#fold'),
    isFolded = folders().some((f) => collapsed.has(f.id) && child(f.id).length);
  fold.title = isFolded ? t('expandAll') : t('collapseAll');
  fold.setAttribute('aria-label', fold.title);
  fold.innerHTML = icon(isFolded ? 'unfold' : 'fold', 16);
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
  $('#folders').innerHTML =
    rows()
      .map(({ f, d }) => {
        const id = f.id,
          kids = child(id).length,
          expanded = !collapsed.has(id);
        return `<div draggable="true" class="navrow tree ${!q && view === id ? 'active' : ''}" data-drag="${id}" data-drop="${id}" data-item="${id}" style="margin-left:${17 * d}px">
    ${kids ? `<button class="arrow" aria-expanded="${expanded}" data-act="toggle" data-id="${id}" title="${expanded ? t('collapse') : t('expand')}">${icon(expanded ? 'down' : 'right', 14)}</button>` : '<span style="width:21px"></span>'}
    <button class="navgo" data-act="nav" data-id="${id}" title="${safe(trail(id))}">${folderIcon(f)}<span class="trunc">${safe(f.name)}</span></button>
    <span class="qty">${inFolder(id).length}</span>
    <button class="navtool" data-act="create" data-id="${id}" title="${t('newChild')}">${icon('plus', 15)}</button>
    <button class="navtool" data-act="fmenu" data-id="${id}" title="${t('more')}">${icon('more', 15)}</button></div>`;
      })
      .join('') || `<div class="empty">${t('startFolder')}</div>`;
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
    ${link(p, cloud ? t('open') : p.thread ? t('resume') : t('newChat'))}${ib('pmenu', id, 'more', t('projectActions'))}</div></div>`;
}
function render() {
  if (!data) return;
  if (!folder(view) && !names[view]) view = 'all';
  pop.hidden = true;
  sidebar();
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
    `<div class="titleline">${current && !q ? folderIcon(current, 28) : ''}<h1>${safe(title)}</h1><span class="badge">${visible.length}</span>${!q && current ? ib('fmenu', view, 'more', t('currentActions')) : ''}</div>
   <div class="detail">${safe(info || t('none'))}${current && cards.length && !q ? ' · ' + t('includes') : ''}</div>
   ${cards.length ? `<div class="grid">${cards.map(card).join('')}</div>` : ''}
   <div class="sectionbar"><h2>${q ? t('matching') : current ? t('inFolder') : t('list')}</h2>
   ${view === 'all' && !q ? `<span class="hint">${t('dragHint')}</span>` : ''}
   <button class="tiny end" data-act="sort">${icon('sort', 15)}${{ original: t('defaultOrder'), folder: t('byFolder'), alpha: t('byName') }[sort]}${icon('down', 13)}</button></div>
   <div id="bulk"></div>
   ${
     visible.length
       ? `<div class="table"><div class="thead"><label class="group"><input type="checkbox" id="all" title="${t('selectAll')}">${t('name')}</label><span>${t('location')}</span><span>${t('actions')}</span></div>${visible.map(row).join('')}</div>`
       : `<div class="empty">${icon(q ? 'search' : view === 'stars' ? 'star' : 'folder', 32)}<strong>${empty[0]}</strong><span>${empty[1]}</span>${!q && current ? `<button class="btn" data-act="bring">${icon('move')}${t('bring')}</button>` : ''}</div>`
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
    ? `<div class="actionbar"><strong>${t('selected', { n: selected.size })}</strong><button class="btn end" data-act="bulk">${icon('move', 15)}${t('moveTo')}</button>${ib('clear', '', 'close', t('clear'))}</div>`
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
  dialog.innerHTML = `<form id="form"><div class="dialoghead"><h2>${safe(title)}</h2>${ib('cancel', '', 'close', t('close'), 'end')}</div>${html}
   <div class="err" role="alert" id="err"></div>
   ${submit ? `<div class="bottom"><button type="button" class="btn" data-act="cancel">${t('cancel')}</button><button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${safe(ok)}</button></div>` : ''}</form>`;
  $('#form').onsubmit = (e) => {
    e.preventDefault();
    if (submit && !busy) submit(new FormData(e.target));
  };
  if (!dialog.open) dialog.showModal();
  const input = dialog.querySelector('input[type=text]');
  if (input) {
    input.focus();
    input.select();
  }
}
const field = (title, name, placeholder = '', value = '', required = false, max = 100) =>
  `<label class="field">${safe(title)}<input autocomplete="off" type="text" name="${name}" maxlength="${max}" placeholder="${safe(placeholder)}" value="${safe(value)}" ${required ? 'required' : ''}></label>`;
function createAt(id) {
  modal(
    id ? t('newChild') : t('newFolder'),
    `<p>${t('where')} · ${safe(id ? trail(id) : t('root'))}</p>` +
      field(t('folderName'), 'name', t('folderExample'), '', true, 512) +
      `<p>${t('pathHint')}</p>`,
    (d) => change({ type: 'create', parent: id, name: d.get('name') }, t('created')),
    t('create')
  );
}
function moveItems(ids) {
  const own = folder(ids[0]);
  const choices = [
    { id: '', name: own ? t('root') : t('inbox') },
    ...folders()
      .filter((f) => !ids.some((id) => under(f.id, id)))
      .map((f) => ({ id: f.id, name: trail(f.id), color: f.color })),
  ];
  const current = (own || project(ids[0])).parent;
  const same = ids.every((id) => (folder(id) || project(id)).parent === current);
  const items = choices
    .map(
      (f) =>
        `<label title="${safe(f.name)}"><input type="radio" name="dest" required value="${f.id}" ${same && f.id === current ? 'checked' : ''}>${f.id ? folderIcon(f, 16) : icon('tray', 16)}<span class="trunc">${safe(f.name)}</span></label>`
    )
    .join('');
  modal(
    t('moveTo'),
    `<p>${ids.length === 1 ? safe(own?.name || projectName(project(ids[0]))) : t('selected', { n: ids.length })}</p><div class="destinations">${items}</div>`,
    (d) => {
      const dest = d.get('dest');
      change(
        { type: 'move', parent: dest, ids },
        t('moved', { dest: dest ? trail(dest) : own ? t('root') : t('inbox') })
      );
    },
    t('move')
  );
}
function bringTo(id) {
  const remain = projects().filter((p) => p.parent !== id);
  const items = remain
    .map(
      (p) =>
        `<label><input type="checkbox" name="ids" value="${p.id}"><span class="trunc">${safe(projectName(p))} · ${kind(p)}</span></label>`
    )
    .join('');
  modal(
    t('bring'),
    `<p>${safe(t('bringDesc', { dest: trail(id) }))}</p><div class="destinations">${items || `<p>${t('noOther')}</p>`}</div>`,
    (d) => change({ type: 'move', parent: id, ids: d.getAll('ids') }, t('brought')),
    t('bringSubmit')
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
  toggle: (id) => {
    if (collapsed.has(id)) collapsed.delete(id);
    else collapsed.add(id);
    sidebar();
    remember();
  },
  fold: () => {
    const parents = folders()
      .filter((f) => child(f.id).length)
      .map((f) => f.id);
    collapsed = new Set(parents.some((id) => collapsed.has(id)) ? [] : parents);
    sidebar();
    remember();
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
  link: () => {
    const dest = q ? '' : parent();
    modal(
      t('linkFolder'),
      `<p>${safe(t('linkDesc', { dest: trail(dest) }))}</p>` +
        field(t('fullPath'), 'path', t('pathExample'), '', true, 4096) +
        field(t('linkName'), 'name', t('linkFallback')),
      async (d) => {
        if (
          await change(
            { type: 'link', name: d.get('name'), path: d.get('path'), parent: dest },
            t('linked')
          )
        )
          navigate(dest || 'inbox');
      },
      t('add')
    );
  },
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
  selected.clear();
  render();
  $('#scroll').scrollTop = 0;
};
document.addEventListener('keydown', (e) => {
  if (!data || dialog.open || e.isComposing) return;
  const key = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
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
  if (e.target === query) return;
  if (mod && e.shiftKey && key === 'n') {
    e.preventDefault();
    actionMap.newHere();
  }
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
    if (e.target.closest('a,input,button:not(.cardlink):not(.navgo):not(.place)')) return;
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
  if (!item || e.target.closest('a')) {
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
