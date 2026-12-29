const KEY = 'settings';
/** Quem gravou, para a aba não reagir ao que ela mesma salvou. */
const TAB = crypto.randomUUID();

/** Traduz as chaves da versão 1.0 da extensão para as do núcleo atual. */
export function fromV1(old) {
  const spaced = [old.letterSpacing, old.wordSpacing];
  return {
    colorBlindness: old.colorFilter === 'achromatopsia' ? 'monochromatic' : old.colorFilter,
    contrast: old.contrastMode === 'high' ? 'high' : 'normal',
    invertColors: old.contrastMode === 'dark',
    fontSizeIncreased: old.lowVisionModeActive,
    readingGuide: old.readingGuideActive,
    rulerHeight: old.readingGuideHeight,
    focusLine: old.highlightLineActive,
    focusLineColor: old.highlightColor,
    textSpacing: spaced.includes('wide') ? 'wide' : spaced.includes('medium') ? 'medium' : 'normal',
  };
}
const V1 = ['colorFilter', 'contrastMode', 'lowVisionModeActive', 'readingGuideActive', 'readingGuideHeight', 'highlightLineActive', 'highlightColor', 'letterSpacing', 'wordSpacing', 'panelOpen'];

/** Uma preferência só para todos os sites, guardada no navegador. */
export const storage = {
  async load() {
    const saved = await chrome.storage.local.get([KEY, ...V1]);
    if (saved[KEY]) return saved[KEY];
    return V1.some((key) => key in saved) ? fromV1(saved) : null;
  },
  async save(settings) {
    await chrome.storage.local.set({ [KEY]: { ...settings, by: TAB } }).catch(() => undefined);
    await chrome.storage.local.remove(V1).catch(() => undefined);
  },
  clear: () => chrome.storage.local.clear().catch(() => undefined),
  /** Mudou numa aba, muda em todas. */
  watch: (callback) => chrome.storage.local.onChanged.addListener((changes) => KEY in changes && changes[KEY].newValue?.by !== TAB && callback(changes[KEY].newValue)),
};
