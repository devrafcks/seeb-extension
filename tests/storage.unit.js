import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalize } from '../node_modules/seeb-widget/src/core/settings.js';
import { fromV1, storage } from '../src/storage.js';

const old = { colorFilter: 'achromatopsia', contrastMode: 'dark', lowVisionModeActive: true, readingGuideActive: true, readingGuideHeight: 40, highlightLineActive: true, highlightColor: '#ADD8E6', letterSpacing: 'normal', wordSpacing: 'medium', panelOpen: true };

test('as preferências da versão 1.0 são mantidas', () => {
  const s = normalize(fromV1(old));
  assert.deepEqual(
    [s.colorBlindness, s.contrast, s.invertColors, s.fontSizeIncreased, s.readingGuide, s.rulerHeight, s.focusLine, s.focusLineColor, s.textSpacing],
    ['monochromatic', 'normal', true, true, true, 40, true, '#add8e6', 'medium'],
  );
  assert.deepEqual(normalize(fromV1({ colorFilter: 'normal' })), normalize(null));
});

test('ao salvar, as chaves antigas dão lugar às novas', async () => {
  const data = { ...old };
  globalThis.chrome = { storage: { local: { get: async (keys) => Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, data[k]])), set: async (v) => void Object.assign(data, v), remove: async (keys) => keys.forEach((k) => delete data[k]) } } };
  assert.equal((await storage.load()).fontSizeIncreased, true);
  await storage.save({ boldText: true });
  assert.deepEqual(Object.keys(data), ['settings']);
  assert.equal((await storage.load()).boldText, true);
});
