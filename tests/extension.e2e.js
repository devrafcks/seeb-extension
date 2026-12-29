import { chromium, expect, test as base } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { behavior, open } from './behavior.js';
import { fakeVoice, features, readsAloud } from './features.js';

const SITE = 'http://localhost:4182';
const test = base.extend({
  context: async ({}, use) => {
    const profile = await mkdtemp(join(tmpdir(), 'seeb-'));
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true, viewport: { width: 1200, height: 800 }, args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`] });
    const outside = [];
    context.on('request', (request) => /^https?:/.test(request.url()) && !request.url().startsWith(SITE) && outside.push(request.url()));
    if (context.serviceWorkers().length === 0) await context.waitForEvent('serviceworker');
    await use(context);
    await context.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => undefined);
    expect(outside, 'nenhum pedido a outro servidor').toEqual([]);
  },
  page: async ({ context }, use) => use(context.pages()[0] ?? (await context.newPage())),
});
/** O mesmo que clicar no ícone da barra. */
const clickIcon = (context) => context.serviceWorkers()[0].evaluate(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.action.onClicked.dispatch(tab);
});

for (const [name, run] of Object.entries(behavior)) {
  test(name, async ({ page }) => {
    await page.goto(SITE);
    await run(page);
  });
}

for (const [name, run] of Object.entries(features)) {
  test(name, async ({ page }) => {
    await page.goto(`${SITE}/recursos`);
    await run(page);
  });
}

test('lê em voz alta, troca de voz no meio e lê só a seleção', async ({ page, context }) => {
  // O content script vive num mundo isolado; é lá que a voz precisa ser trocada.
  const cdp = await context.newCDPSession(page);
  let world;
  cdp.on('Runtime.executionContextCreated', ({ context: created }) => created.origin.startsWith('chrome-extension://') && (world = created.id));
  await cdp.send('Runtime.enable');
  await page.goto(`${SITE}/recursos`);
  await page.locator('.launcher').waitFor();
  const inside = async (code) => (await cdp.send('Runtime.evaluate', { expression: code, contextId: world, returnByValue: true })).result.value;
  await inside(`{ ${fakeVoice} }`);
  await readsAloud(page, inside);
});

test('o ícone da barra abre e fecha o painel', async ({ page, context }) => {
  await page.goto(SITE);
  await page.locator('.launcher').waitFor();
  await clickIcon(context);
  await expect(page.locator('.panel')).toBeVisible();
  await clickIcon(context);
  await expect(page.locator('.panel')).toBeHidden();
});

test('uma preferência vale em todas as abas abertas', async ({ page, context }) => {
  await page.goto(SITE);
  const other = await context.newPage();
  await other.goto(SITE);
  await other.locator('.launcher').waitFor();
  await other.keyboard.press('Alt+b');
  await expect.poll(() => page.locator('#text').evaluate((e) => getComputedStyle(e).fontWeight)).toBe('700');
});

test('traz as preferências da versão 1.0', async ({ page, context }) => {
  await context.serviceWorkers()[0].evaluate(() => chrome.storage.local.set({ contrastMode: 'high', lowVisionModeActive: true, letterSpacing: 'wide' }));
  await page.goto(SITE);
  await expect.poll(() => page.locator('html').evaluate((e) => getComputedStyle(e).filter)).toContain('contrast(1.5)');
  expect(await page.locator('#text').evaluate((e) => getComputedStyle(e).fontSize)).toBe('20px');
});

test('funciona em site com política de segurança rígida', async ({ page }) => {
  await page.goto(`${SITE}/restrito`);
  await open(page);
  await page.getByRole('button', { name: 'Fonte legível' }).click();
  await page.getByRole('button', { name: 'Protanopia' }).click();
  expect(await page.locator('#text').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('SeeB Atkinson');
  expect(await page.locator('.launcher').evaluate((e) => getComputedStyle(e).position)).toBe('fixed');
});

test('no site que já tem o widget, não aparece duas vezes', async ({ page }) => {
  await page.goto(`${SITE}/com-widget`);
  await page.waitForTimeout(500);
  await expect(page.locator('seeb-widget')).toHaveCount(1);
  await expect(page.locator('.launcher')).toHaveCount(0);
});
