import { expect } from '@playwright/test';
import { open } from './behavior.js';

const css = (page, id, name, pseudo) => page.locator(id).evaluate((e, [n, p]) => getComputedStyle(e, p)[n], [name, pseudo]);
const button = (page, name) => page.getByRole('button', { name, exact: true });
const press = (page, name) => button(page, name).click();
const slide = (page, name, value) => page.getByRole('slider', { name }).fill(String(value));

/** Cores que chegam à tela, no centro de cada elemento. */
async function colors(page, ...ids) {
  const shot = (await page.screenshot()).toString('base64');
  return page.evaluate(async ([data, list]) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    return list.map((id) => {
      const { x, y, width, height } = document.querySelector(id).getBoundingClientRect();
      return [...context.getImageData(x + width / 2, y + height / 2, 1, 1).data.slice(0, 3)];
    });
  }, [shot, ids]);
}
const near = (rgb, slack = 4) => rgb.map((value) => expect.closeTo(value, -Math.log10(slack * 2)));
const RED = [200, 50, 50];

/** A página inteira como o site a fez, sem o SeeB. */
const original = (page) => page.evaluate(() => {
  const copy = document.documentElement.cloneNode(true);
  copy.querySelectorAll('seeb-widget, svg[aria-hidden]').forEach((element) => element.remove());
  return copy.outerHTML.replace(/\s+(?=<\/body>)/, '');
});

/** Cada recurso do painel, medido pelo que muda na tela. A extensão roda estes mesmos testes. */
export const features = {
  'daltonismo: cada filtro muda as cores, preserva o cinza e desliga': async (page) => {
    await open(page);
    const before = await colors(page, '#red', '#green', '#blue', '#gray');
    expect(before[0]).toEqual(RED);
    const seen = new Set();
    for (const name of ['Protanopia', 'Deuteranopia', 'Tritanopia']) {
      await press(page, name);
      const now = await colors(page, '#red', '#green', '#blue', '#gray');
      expect(now[3]).toEqual(near([128, 128, 128]));
      expect(now.slice(0, 3)).not.toEqual(before.slice(0, 3));
      seen.add(JSON.stringify(now));
    }
    expect(seen.size).toBe(3);
    await press(page, 'Monocromático');
    for (const [r, g, b] of await colors(page, '#red', '#green', '#blue')) expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(3);
    await page.getByRole('group', { name: 'Daltonismo' }).getByRole('button', { name: 'Normal' }).click();
    expect(await colors(page, '#red', '#green', '#blue', '#gray')).toEqual(before);
  },

  'contraste, brilho e saturação': async (page) => {
    await open(page);
    const [red] = await colors(page, '#red');
    await press(page, 'Alto');
    const [strong] = await colors(page, '#red');
    expect(strong[0] - strong[1]).toBeGreaterThan(red[0] - red[1]);
    await page.getByRole('group', { name: 'Contraste' }).getByRole('button', { name: 'Normal' }).click();
    await slide(page, 'Brilho', 50);
    expect(await colors(page, '#gray')).toEqual([near([64, 64, 64])]);
    await slide(page, 'Brilho', 150);
    expect(await colors(page, '#gray')).toEqual([near([192, 192, 192])]);
    await slide(page, 'Brilho', 100);
    await slide(page, 'Saturação', 0);
    const [[r, g, b]] = await colors(page, '#red');
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(3);
    await slide(page, 'Saturação', 100);
    expect(await colors(page, '#red')).toEqual([red]);
  },

  'inverter e modo escuro: fundo escuro, fotos com a cor certa': async (page) => {
    await open(page);
    await press(page, 'Inverter cores');
    expect(await css(page, 'html', 'filter')).toBe('invert(1)');
    expect(await colors(page, '#photo', '#framed', '#card')).toEqual([near(RED), near(RED), near(RED)]);
    await press(page, 'Modo escuro');
    await expect(button(page, 'Inverter cores')).toHaveAttribute('aria-pressed', 'false');
    const [photo, framed, card] = await colors(page, '#photo', '#framed', '#card');
    expect(Math.max(...(await colors(page, '#deck'))[0])).toBeLessThan(60);
    for (const [r, g, b] of [photo, framed, card]) {
      expect(r).toBeGreaterThan(g + 80);
      expect(r).toBeGreaterThan(b + 80);
    }
    expect(photo).toEqual(near(framed));
    // Foto que entra depois, como em listas que carregam ao rolar.
    await page.evaluate(() => Object.assign(document.querySelector('#deck').appendChild(document.createElement('div')), { id: 'later', style: 'width:200px;height:100px;background:url(photo.png) center/cover' }));
    await expect.poll(async () => (await colors(page, '#later'))[0][0]).toBeGreaterThan(150);
    await page.evaluate(() => document.querySelector('#later').remove());
    await press(page, 'Modo escuro');
    expect(await colors(page, '#photo', '#card')).toEqual([near(RED), near(RED)]);
  },

  'texto: negrito, sublinhado, fonte e espaçamento': async (page) => {
    await open(page);
    await press(page, 'Negrito');
    expect(await css(page, '#text', 'fontWeight')).toBe('700');
    await press(page, 'Sublinhar links');
    expect(await css(page, '#plain', 'textDecorationLine')).toBe('underline');
    const width = () => page.locator('#plain').evaluate((e) => e.getBoundingClientRect().width);
    const serif = await width();
    await press(page, 'Fonte legível');
    await expect.poll(width).not.toBe(serif);
    expect(await css(page, '#text', 'fontFamily')).toContain('SeeB Atkinson');
    expect(await css(page, '#glyph', 'fontFamily')).toBe('monospace');
    const spacing = async () => parseFloat(await css(page, '#text', 'letterSpacing')) || 0;
    const steps = [await spacing()];
    for (const name of ['Médio', 'Largo']) {
      await press(page, name);
      steps.push(await spacing());
    }
    expect(steps).toEqual([0, 1.28, 2.4].map((value) => expect.closeTo(value, 1)));
  },

  'guia de leitura segue o mouse e o teclado, na altura escolhida': async (page) => {
    await open(page);
    await press(page, 'Guia de leitura');
    await slide(page, 'Altura da régua', 80);
    const guide = page.locator('.guide');
    await page.mouse.move(300, 400);
    expect(await guide.boundingBox()).toEqual({ x: 0, y: 360, width: 1200, height: 80 });
    await page.locator('#action').focus();
    const [action, box] = [await page.locator('#action').boundingBox(), await guide.boundingBox()];
    expect(box.y + 40).toBeCloseTo(action.y + action.height / 2, 0);
    await page.locator('#action').click();
    await press(page, 'Guia de leitura');
    await expect(guide).toBeHidden();
  },

  'linha de foco com a cor escolhida, no mouse e no teclado': async (page) => {
    await open(page);
    await press(page, 'Linha de foco');
    await page.getByLabel('Cor da linha de foco').fill('#113355');
    await page.locator('#other').hover();
    expect([await css(page, '#other', 'backgroundColor'), await css(page, '#other', 'color')]).toEqual(['rgb(17, 51, 85)', 'rgb(255, 255, 255)']);
    await page.locator('#action').focus();
    expect(await css(page, '#action', 'backgroundColor')).toBe('rgb(17, 51, 85)');
    expect(await css(page, '#other', 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
  },

  'ocultar imagens e fundos': async (page) => {
    await open(page);
    await press(page, 'Ocultar imagens');
    expect(await colors(page, '#photo', '#framed')).toEqual([[255, 255, 255], [255, 255, 255]]);
    expect(await colors(page, '#back', '#pseudo')).toEqual([near(RED), near([50, 140, 50])]);
    await press(page, 'Ocultar fundos');
    expect(await colors(page, '#back', '#pseudo', '#red')).toEqual([[255, 255, 255], [255, 255, 255], near(RED)]);
  },

  'parar animações e reduzir transparência': async (page) => {
    await open(page);
    const x = () => page.locator('#spin').evaluate((e) => e.getBoundingClientRect().x);
    const moving = await x();
    await page.waitForTimeout(150);
    expect(await x()).not.toBe(moving);
    await press(page, 'Parar animações');
    await page.waitForTimeout(100);
    const still = await x();
    await page.waitForTimeout(200);
    expect(await x()).toBe(still);
    await press(page, 'Reduzir transparência');
    expect(await colors(page, '#half')).toEqual([[0, 0, 0]]);
    await press(page, 'Reduzir transparência');
    expect((await colors(page, '#half'))[0][0]).toBeGreaterThan(100);
  },

  'realçar foco, cursor grande e links destacados': async (page) => {
    await open(page);
    for (const name of ['Realçar foco', 'Cursor grande', 'Links destacados']) await press(page, name);
    await page.locator('#action').focus();
    expect(await css(page, '#action', 'outline')).toBe('3px solid rgb(255, 107, 0)');
    for (const id of ['body', '#plain', '#action']) expect(await css(page, id, 'cursor')).toContain('data:image/svg+xml');
    expect(await css(page, '#plain', 'outlineColor')).toBe('rgb(0, 102, 204)');
  },

  'cores e lugar do botão': async (page) => {
    await open(page);
    await page.getByLabel('Cor do ícone e do cabeçalho').fill('#ffe066');
    await page.getByLabel('Cor do fundo do painel').fill('#101010');
    const style = (selector, name) => page.locator(selector).evaluate((e, n) => getComputedStyle(e)[n], name);
    expect([await style('.launcher', 'backgroundColor'), await style('header', 'color'), await style('.panel', 'color')]).toEqual(['rgb(255, 224, 102)', 'rgb(16, 36, 58)', 'rgb(255, 255, 255)']);
    const [right, bottom] = [1200 - 78, 800 - 78];
    for (const [name, x, y] of [['Em cima, à esquerda', 20, 20], ['Em cima, no centro', 571, 20], ['Em cima, à direita', right, 20], ['À esquerda', 20, 371], ['À direita', right, 371], ['Embaixo, à esquerda', 20, bottom], ['Embaixo, no centro', 571, bottom], ['Embaixo, à direita', right, bottom]]) {
      await press(page, name);
      const spot = await page.locator('.launcher').evaluate((e) => e.getBoundingClientRect().toJSON());
      expect([Math.abs(spot.x - x) < 10, Math.abs(spot.y - y) < 10], name).toEqual([true, true]);
    }
  },

  'cada atalho da lista faz o que diz': async (page) => {
    await open(page);
    const on = (name) => expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
    for (const [key, name] of [['t', 'Ampliar texto'], ['b', 'Negrito'], ['u', 'Sublinhar links'], ['l', 'Fonte legível'], ['g', 'Guia de leitura'], ['f', 'Linha de foco'], ['i', 'Inverter cores'], ['d', 'Modo escuro'], ['h', 'Ocultar imagens'], ['p', 'Parar animações'], ['j', 'Realçar foco'], ['m', 'Cursor grande'], ['k', 'Links destacados'], ['c', 'Alto'], ['e', 'Médio'], ['e', 'Largo'], ['2', 'Protanopia'], ['3', 'Deuteranopia'], ['4', 'Tritanopia'], ['5', 'Monocromático']]) {
      await page.keyboard.press(`Alt+${key}`);
      await on(name);
    }
    await page.keyboard.press('Alt+r');
    await expect(page.locator('.option[aria-pressed="true"]')).toHaveCount(5);
    await page.keyboard.press('Alt+a');
    await expect(page.locator('.panel')).toBeHidden();
  },

  'tudo ligado ao mesmo tempo e depois redefinido: a página volta idêntica': async (page) => {
    await page.locator('.launcher').waitFor();
    const before = await original(page);
    await open(page);
    for (const name of ['Protanopia', 'Alto', 'Ampliar texto', 'Negrito', 'Sublinhar links', 'Fonte legível', 'Largo', 'Guia de leitura', 'Linha de foco', 'Modo escuro', 'Ocultar imagens', 'Ocultar fundos', 'Parar animações', 'Realçar foco', 'Reduzir transparência', 'Cursor grande', 'Links destacados']) await press(page, name);
    await slide(page, 'Brilho', 120);
    await page.locator('#other').hover();
    expect(await page.locator('#bar').evaluate((e) => e.getBoundingClientRect().y)).toBe(0);
    expect(await original(page)).not.toBe(before);
    await press(page, 'Redefinir tudo');
    expect(await original(page)).toBe(before);
    await page.waitForTimeout(300);
    await page.reload();
    await page.locator('.launcher').waitFor();
    expect(await original(page)).toBe(before);
  },

  'cabe no celular, inteiro': async (page) => {
    await page.setViewportSize({ width: 320, height: 560 });
    await open(page);
    const { x, width } = await page.locator('.panel').evaluate((e) => new Promise((done) => setTimeout(() => done(e.getBoundingClientRect().toJSON()), 400)));
    expect([x, width]).toEqual([0, 320]);
    await press(page, 'Redefinir tudo');
    expect(await page.locator('.page').first().evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  },
};

/** Motor de voz de mentira, para conferir o que é falado sem fazer barulho. */
export const fakeVoice = `
  globalThis.said = [];
  let current = null;
  const voices = [{ name: 'Microsoft Daniel', lang: 'pt-BR' }, { name: 'Microsoft Maria', lang: 'pt-BR' }, { name: 'Zira', lang: 'en-US' }];
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  Object.defineProperty(globalThis, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => voices, cancel() { current = null; },
    speak(speech) { current = speech; said.push([speech.text, speech.voice?.name, speech.rate]); },
  } });
  globalThis.endPhrase = () => { const speech = current; current = null; speech?.onend(); };
`;
/** inside(código) roda no mundo em que o SeeB está: a página, ou o mundo isolado da extensão. */
export async function readsAloud(page, inside) {
  await open(page);
  const start = button(page, 'Ler em voz alta');
  await start.click();
  await expect(button(page, 'Parar leitura')).toBeVisible();
  expect(await inside('said.at(-1)')).toEqual(['Título da página', 'Microsoft Maria', 1]);
  await inside('endPhrase()');
  expect((await inside('said.at(-1)'))[0]).toBe('Primeira frase do texto.');
  // Trocar voz e velocidade continua da mesma frase.
  await press(page, 'Masculina');
  await slide(page, 'Velocidade', 1.5);
  expect(await inside('said.at(-1)')).toEqual(['Primeira frase do texto.', 'Microsoft Daniel', 1.5]);
  await press(page, 'Parar leitura');
  await expect(start).toBeVisible();
  const total = await inside('said.length');
  await inside('endPhrase()');
  expect(await inside('said.length')).toBe(total);
  // Com seleção, lê só ela, e clicar no botão não a desfaz.
  await page.locator('#other').selectText();
  await start.click();
  expect((await inside('said.at(-1)'))[0]).toBe('Outro parágrafo para a leitura.');
  await inside('endPhrase()');
  await expect(start).toBeVisible();
}
