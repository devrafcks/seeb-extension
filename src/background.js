/** O ícone da barra abre e fecha o painel da aba. */
chrome.action.onClicked.addListener(async ({ id: tabId }) => {
  if (tabId === undefined) return;
  try {
    await chrome.tabs.sendMessage(tabId, 'toggle');
  } catch {
    // Aba aberta antes da instalação ou página do próprio navegador.
    await chrome.action.setBadgeText({ tabId, text: '!' });
    await chrome.action.setTitle({ tabId, title: 'Recarregue a página para usar o SeeB. Páginas do próprio navegador não aceitam extensões.' });
  }
});
