import { expect } from '@playwright/test';

const box = (page, id) => page.locator(id).evaluate((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return { x, y, width, height }; });
const css = (page, id, name) => page.locator(id).evaluate((e, n) => getComputedStyle(e)[n], name);
export const open = async (page) => {
  await page.locator('.launcher').waitFor();
  await page.keyboard.press('Alt+a');
  await expect(page.getByRole('dialog', { name: 'Acessibilidade SeeB' })).toBeVisible();
};
const button = (page, name) => page.getByRole('button', { name, exact: true });

/** O que widget e extensão têm em comum. A extensão roda estes mesmos testes. */
export const behavior = {
  'não muda nada no site até alguém ligar um recurso': async (page) => {
    await page.locator('.launcher').waitFor();
    expect(await page.evaluate(() => ({
      same: children.every((child) => child.parentElement === document.body) && [...document.body.children].filter((e) => e.localName !== 'seeb-widget').length === children.length,
      root: document.documentElement.getAttributeNames(),
      font: getComputedStyle(document.body).fontFamily,
    }))).toEqual({ same: true, root: ['lang'], font: 'sans-serif' });
  },

  'abre, navega e fecha só com o teclado': async (page) => {
    const launcher = page.locator('.launcher');
    await launcher.waitFor();
    await page.locator('#field').focus();
    await page.keyboard.press('Tab');
    await expect(launcher).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button(page, 'Fechar o painel')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Atalhos' })).toBeFocused();
    await expect(page.getByText('Alt + D')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');
    await expect(button(page, 'Normal').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(button(page, 'Protanopia')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(launcher).toBeFocused();
    await expect(page.locator('.panel')).toBeHidden();
    expect(await page.evaluate(() => keys.filter((key) => key === 'ArrowRight' || key === 'Escape'))).toEqual([]);
  },

  'filtros não soltam o menu fixo nem alcançam o painel': async (page) => {
    await open(page);
    await page.evaluate(() => scrollTo(0, 600));
    const before = await box(page, '#bar');
    for (const name of ['Modo escuro', 'Protanopia', 'Alto']) await button(page, name).click();
    expect(await css(page, 'html', 'filter')).toContain('invert(0.9)');
    expect(await box(page, '#bar')).toEqual(before);
    expect(before.y).toBe(0);
    // A cor que chega à tela: página escura, painel como sempre.
    const shot = await page.screenshot();
    const at = (x, y) => page.evaluate(async ([data, px, py]) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      context.drawImage(image, 0, 0);
      return [...context.getImageData(px, py, 1, 1).data.slice(0, 3)];
    }, [shot.toString('base64'), x, y]);
    expect(Math.max(...(await at(400, 500)))).toBeLessThan(60);
    expect(await at(870, 300)).toEqual([230, 237, 243]);
  },

  'amplia só o texto, uma vez, e devolve o tamanho certo': async (page) => {
    await open(page);
    const sizes = () => page.evaluate(() => ['#text', '#bold', '#small', '#field'].map((id) => parseFloat(getComputedStyle(document.querySelector(id)).fontSize)));
    const before = await sizes();
    await button(page, 'Ampliar texto').click();
    const bigger = before.map((size) => expect.closeTo(size * 1.25, 1));
    expect(await sizes()).toEqual(bigger);
    expect(parseFloat(await css(page, '#small', 'lineHeight'))).toBeCloseTo(22.5, 0);
    await page.evaluate(() => document.querySelector('#text').append(Object.assign(document.createElement('em'), { id: 'late', textContent: ' chegou depois' })));
    await expect.poll(() => css(page, '#late', 'fontSize')).toBe('20px');
    expect(await sizes()).toEqual(bigger);
    await button(page, 'Ampliar texto').click();
    expect(await sizes()).toEqual(before);
    expect(await page.evaluate(() => document.querySelectorAll('body [style]').length)).toBe(0);
  },

  'transparência e animações não revelam nem somem com nada': async (page) => {
    await open(page);
    await button(page, 'Reduzir transparência').click();
    await button(page, 'Parar animações').click();
    expect(await css(page, '#ghost', 'opacity')).toBe('0');
    expect(await css(page, '#faint', 'opacity')).toBe('1');
    await expect.poll(() => css(page, '#fade', 'opacity')).toBe('1');
  },

  'atalhos mudam a página e AltGr não': async (page) => {
    await page.locator('.launcher').waitFor();
    await page.keyboard.press('Alt+b');
    expect(await css(page, '#text', 'fontWeight')).toBe('700');
    await page.keyboard.press('Alt+f');
    await page.locator('#small').hover();
    expect(await css(page, '#small', 'backgroundColor')).toBe('rgb(174, 213, 242)');
    await page.keyboard.press('Alt+g');
    await expect(page.locator('.guide')).toBeVisible();
    await page.keyboard.press('Control+Alt+i');
    expect(await css(page, 'html', 'filter')).toBe('none');
    await page.keyboard.press('Alt+r');
    expect(await css(page, '#text', 'fontWeight')).toBe('400');
    await expect(page.locator('.guide')).toBeHidden();
    expect(await page.evaluate(() => [document.documentElement.getAttributeNames(), document.querySelectorAll('[data-seeb-line]').length])).toEqual([['lang'], 0]);
  },

  'lembra as preferências na próxima visita': async (page) => {
    await open(page);
    await button(page, 'Modo escuro').click();
    await button(page, 'Embaixo, à esquerda').click();
    await page.waitForTimeout(400);
    await page.reload();
    await expect.poll(() => css(page, 'html', 'filter')).toContain('invert');
    const { x, y } = await box(page, '.launcher');
    expect([x, y]).toEqual([20, 800 - 58 - 20]);
  },

  'arrastar muda o lugar do botão sem abrir o painel': async (page) => {
    await page.locator('.launcher').waitFor();
    const from = await box(page, '.launcher');
    await page.mouse.move(from.x + 29, from.y + 29);
    await page.mouse.down();
    await page.mouse.move(300, 300, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('.panel')).toBeHidden();
    expect((await box(page, '.launcher')).x).toBeCloseTo(271, 0);
    await page.locator('.launcher').click();
    await expect(page.locator('.panel')).toBeVisible();
  },

  'janela modal do site também recebe os filtros': async (page) => {
    await page.locator('.launcher').waitFor();
    await page.keyboard.press('Alt+i');
    await page.evaluate(() => document.querySelector('#dialog').showModal());
    expect(await css(page, '#dialog', 'filter')).toBe('invert(1)');
  },

  'funciona com uma janela modal aberta, e volta ao lugar quando ela fecha': async (page) => {
    await page.locator('.launcher').waitFor();
    await page.evaluate(() => document.querySelector('#dialog').showModal());
    await page.locator('.launcher').click();
    await button(page, 'Negrito').click();
    expect(await css(page, '#text', 'fontWeight')).toBe('700');
    await page.evaluate(() => document.querySelector('#dialog').close());
    await button(page, 'Negrito').click();
    expect(await css(page, '#text', 'fontWeight')).toBe('400');
    expect(await page.evaluate(() => document.querySelector('seeb-widget').parentElement === document.body)).toBe(true);
  },

  'funciona quando o site congela a página e prende o foco': async (page) => {
    await page.locator('.launcher').waitFor();
    await page.evaluate(() => {
      for (const element of document.body.children) if (element.localName !== 'main') { element.inert = true; element.setAttribute('aria-hidden', 'true'); }
      const field = document.querySelector('#field');
      document.addEventListener('focusin', (event) => field.contains(event.target) || field.focus());
      window.outside = 0;
      document.addEventListener('pointerdown', (event) => document.querySelector('main').contains(event.target) || window.outside++);
    });
    await open(page);
    await expect(button(page, 'Fechar o painel')).toBeFocused();
    await button(page, 'Negrito').click();
    await expect(button(page, 'Negrito')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.outside)).toBe(0);
  },
};
