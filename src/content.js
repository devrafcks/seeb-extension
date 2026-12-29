import { mount } from 'seeb-widget/core';
import { storage } from './storage.js';

// Página XML, SVG ou PDF: não há onde pôr o painel.
if (document.body && document.documentElement instanceof HTMLElement) {
  const ready = mount(storage);
  chrome.runtime.onMessage.addListener((message) => {
    if (message !== 'toggle') return;
    void ready.then((seeb) => {
      if (seeb) seeb.togglePanel();
      // O site já tem o widget SeeB: o ícone da extensão abre o dele.
      else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true, bubbles: true, cancelable: true }));
    });
  });
}
