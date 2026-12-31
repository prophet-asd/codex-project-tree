// Optional layout tests. The plugin and the core tests need no browser dependency.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
}
const runner = fileURLToPath(
  new URL('../plugins/project-tree/skills/project-tree/scripts/tree.mjs', import.meta.url)
);

test(
  'the sidebar Retry button opens a fresh SDK connection after a failed handshake',
  {
    skip: !chromium && 'Install Playwright with Chromium or Edge for layout tests',
    timeout: 30000,
  },
  async () => {
    const home = mkdtempSync(join(tmpdir(), 'project-tree-ui-'));
    const env = { ...process.env, PROJECT_TREE_HOME: home };
    const server = fileURLToPath(new URL('../plugins/project-tree/server/main.mjs', import.meta.url));
    const options = { env, encoding: 'utf8', windowsHide: true, timeout: 7000 };
    let browser;
    try {
      const file = join(home, 'seed.json');
      writeFileSync(
        file,
        JSON.stringify([
          {
            projectKind: 'local',
            projectId: randomUUID(),
            label: 'Atlas',
            path: home,
            folder: 'Studio',
          },
        ])
      );
      execFileSync(process.execPath, [runner, 'sync', file], options);
      const input =
        [
          ['resources/read', { uri: 'ui://project-tree/home-v1-5-0.html' }],
          ['tools/call', { name: 'open_project_tree', arguments: {} }],
        ]
          .map(([method, params], i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, method, params }))
          .join('\n') + '\n';
      const [pageResult, initial] = execFileSync(process.execPath, [server], {
        ...options,
        input,
        maxBuffer: 2 * 1024 * 1024,
      })
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line).result);
      const channel =
        process.env.PROJECT_TREE_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined);
      browser = await chromium.launch({ headless: true, channel });
      const page = await browser.newPage({ locale: 'zh-CN' });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(6000);
      await page.setContent(
        '<iframe sandbox="allow-scripts allow-forms" width="1024" height="700"></iframe>'
      );
      await page.evaluate(
        ({ html, initial }) => {
          const frame = document.querySelector('iframe');
          const reply = (data) => frame.contentWindow.postMessage({ jsonrpc: '2.0', ...data }, '*');
          window.attempts = 0;
          window.toolCalls = [];
          addEventListener('message', (event) => {
            const req = event.data;
            if (event.source !== frame.contentWindow || req?.jsonrpc !== '2.0') return;
            if (req.method === 'ui/initialize') {
              if (++window.attempts === 1) {
                reply({ id: req.id, error: { code: -32603, message: 'Temporary outage' } });
              } else {
                reply({
                  id: req.id,
                  result: {
                    protocolVersion: req.params.protocolVersion,
                    hostInfo: { name: 'test-host', version: '1' },
                    hostCapabilities: { serverTools: {} },
                    hostContext: { locale: 'zh-CN', displayMode: 'fullscreen', platform: 'desktop' },
                  },
                });
              }
            } else if (req.method === 'ui/notifications/initialized') {
              reply({ method: 'ui/notifications/tool-result', params: initial });
            } else if (req.method === 'tools/call') {
              window.toolCalls.push(req.params.name);
              reply({ id: req.id, result: initial });
            }
          });
          frame.srcdoc = html;
        },
        { html: pageResult.contents[0].text, initial }
      );
      const app = page.frameLocator('iframe');
      await app.locator('#warning [data-act=retry]').click();
      await app.locator('.navleaf').first().waitFor();
      assert.equal(await app.locator('.navleaf a').innerText(), 'Atlas');
      assert.equal(await app.locator('#warning').isVisible(), false);
      assert.equal(await page.evaluate(() => window.attempts), 2);
      assert((await page.evaluate(() => window.toolCalls)).every((name) => name === 'get_tree'));
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      rmSync(home, { recursive: true, force: true });
    }
  }
);

test(
  'project names have visible space and common actions work on narrow and wide screens',
  {
    skip: !chromium && 'Install Playwright with Chromium or Edge for layout tests',
    timeout: 60000,
  },
  async () => {
    const home = mkdtempSync(join(tmpdir(), 'project-tree-ui-'));
    const env = { ...process.env, PROJECT_TREE_HOME: home };
    const seed = [
      {
        projectKind: 'local',
        projectId: randomUUID(),
        label: 'Atlas',
        path: join(home, 'Atlas'),
        folder: 'Design/Icons',
      },
      {
        projectKind: 'chatgpt',
        projectId: 'g-p-' + randomUUID().replaceAll('-', ''),
        label: 'Field notes',
        folder: 'Research',
      },
      {
        projectKind: 'local',
        projectId: randomUUID(),
        label: 'Atlas',
        path: join(home, 'Archive'),
        folder: 'Research',
      },
      {
        projectKind: 'local',
        projectId: randomUUID(),
        label: '观测样本'.repeat(40),
        path: join(home, 'Sky'),
      },
    ];
    const fixture = join(home, 'items.json');
    let browser, server;
    try {
      writeFileSync(fixture, JSON.stringify(seed));
      execFileSync(process.execPath, [runner, 'sync', fixture], { env, windowsHide: true });
      server = spawn(process.execPath, [runner, 'serve'], { env, windowsHide: true, stdio: 'ignore' });
      const session = join(home, 'session.json');
      for (let i = 0; i < 100 && !existsSync(session); i++) await delay(60);
      const { port, token } = JSON.parse(readFileSync(session, 'utf8'));
      const origin = 'http://127.0.0.1:' + port;
      const channel =
        process.env.PROJECT_TREE_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined);
      browser = await chromium.launch({ headless: true, channel });
      const page = await browser.newPage({ locale: 'zh-CN' });
      const errors = [];
      page.setDefaultTimeout(6000);
      page.on('pageerror', (e) => errors.push(e.message));
      const $ = (s) => page.locator(s);
      const click = (s) => $(s).first().click();
      const closed = () => $('dialog').waitFor({ state: 'hidden' });
      await page.goto(origin + '/#' + token);
      await $('.navleaf').first().waitFor();
      assert.equal(await $('.navleaf').count(), 4);
      const leaf = $('.navleaf a').first();
      assert.equal(await leaf.innerText(), 'Atlas');
      assert.equal(
        await leaf.getAttribute('href'),
        'codex://new?path=' + encodeURIComponent(seed[0].path)
      );
      await $('.tree').filter({ hasText: 'Icons' }).locator('.arrow').click();
      assert.equal(await $('.navleaf').count(), 3);
      await $('#query').fill('Atlas');
      assert.equal(await $('.navleaf').count(), 2);
      await $('#query').fill('');
      assert.equal(await $('.navleaf').count(), 3);
      await click('#fold');
      assert.equal(await $('.navleaf').count(), 4);
      await click('#leaves');
      assert.equal(await $('.navleaf').count(), 0);
      await click('#leaves');
      const initialWidth = await $('#rail').evaluate((el) => el.offsetWidth);
      const saved = page.waitForResponse(
        (r) => r.url().endsWith('/view') && r.request().postDataJSON().action.railWidth > 0
      );
      await $('#resizeRail').press('ArrowRight');
      assert((await saved).ok());
      await page.reload();
      await $('.navleaf').first().waitFor();
      assert.equal(await $('#rail').evaluate((el) => el.offsetWidth), initialWidth + 16);
      await $('#resizeRail').press('Enter');
      assert.equal(await $('#rail').evaluate((el) => el.offsetWidth), initialWidth);
      const moved = page.waitForResponse((r) => r.url().endsWith('/change'));
      await leaf.dragTo($('.tree').filter({ hasText: 'Research' }));
      assert((await moved).ok());
      await $('.entry .place').first().filter({ hasText: 'Research' }).waitFor();
      await click('#undo');
      await $('.entry .place').first().filter({ hasText: 'Icons' }).waitFor();
      for (const width of [1280, 800, 700, 375, 320]) {
        await page.setViewportSize({ width, height: 740 });
        if (width < 700) await click('header [data-act=rail]');
        assert(await $('#rail').isVisible());
        assert(
          await $('.navleaf a span').evaluateAll(
            (labels) =>
              labels.length === 4 &&
              labels.every((el) => el.clientWidth > 0 && el.scrollWidth <= el.clientWidth + 1)
          )
        );
        if (width < 700) await click('.brand [data-act=rail]');
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      await click('.cardlink');
      await click('.bring');
      for (const width of [1320, 680, 375, 320]) {
        await page.setViewportSize({ width, height: 725 });
        const sizes = await $('.destinations label').evaluateAll((labels) =>
          labels.map((row) => {
            const check = row.querySelector('input'),
              name = row.querySelector('strong');
            return {
              label: row.clientWidth,
              scroll: row.scrollWidth,
              box: check.getBoundingClientRect().width,
              text: name.getBoundingClientRect().width,
              name: name.textContent,
              source: row.querySelector('small').textContent,
            };
          })
        );
        assert.equal(sizes.length, 4);
        for (const r of sizes) {
          assert(r.box > 0 && r.box < 30 && r.text > 25 && r.scroll <= r.label + 1, JSON.stringify(r));
          assert(r.source.length > 0);
        }
        assert.equal(sizes[0].name, 'Atlas');
        assert.notEqual(sizes[0].source, sizes[2].source);
      }
      await $('#filterItems').fill('nothing-matches');
      await $('#noChoices').waitFor();
      assert(await $('dialog [type=submit]').isDisabled());
      await $('#filterItems').fill('Field');
      await click('#pickVisible');
      await $('#filterItems').fill('Archive');
      await click('.destinations label:visible');
      assert.equal(await $('dialog [name=ids]:checked').count(), 2);
      await click('dialog [type=submit]');
      await closed();
      assert.equal(await $('.entry').count(), 3);
      await click('#undo');
      await $('.entry').nth(1).waitFor({ state: 'detached' });
      await page.setViewportSize({ width: 1200, height: 780 });
      await click('.crumb [data-id=all]');
      await $('#language').selectOption('en');
      await click('.entry .quick-move');
      await $('#filterItems').fill('Research');
      await click('.destinations button:visible');
      await closed();
      assert.equal(await $('.entry .place').first().innerText(), 'Research');
      await click('.entry [data-pick]');
      await $('.entry [data-pick]').nth(1).click();
      await click('[data-act=groupSelection]');
      await $('dialog [name=name]').fill('Team/Week 1');
      await page.keyboard.press('Enter');
      await $('h1:text-is("Week 1")').waitFor();
      assert.equal(await $('.entry').count(), 2);
      await click('#undo');
      await $('h1:text-is("All projects")').waitFor();
      assert.equal(await $('.entry').count(), 4);
      await click('[data-act=newHere]');
      assert(await $('#folderDraft input').evaluate((e) => e === document.activeElement));
      await page.keyboard.type('New/Folder');
      await page.keyboard.press('Enter');
      await $('h1:text-is("Folder")').waitFor();
      await click('header [data-act=newProject]');
      await $('dialog [name=path]').fill(home);
      await $('dialog [name=name]').fill('First project');
      await page.keyboard.press('Enter');
      await closed();
      await $('.entry.recent').waitFor();
      assert.equal(await $('.entry strong').innerText(), 'First project');
      await click('#undo');
      await $('.entry').waitFor({ state: 'detached' });
      assert(existsSync(join(home, 'First project')));
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      if (server?.pid && server.exitCode === null) {
        const finished = once(server, 'close');
        server.kill();
        await finished;
      }
      rmSync(home, { recursive: true, force: true });
    }
  }
);
