// The `page` the scrapers drive: one Chrome window of its own.
const HOOK_ID = 'tz-blinkit-hook';

export async function installBlinkitHook() {
  await removeBlinkitHook();
  await chrome.scripting.registerContentScripts([{
    id: HOOK_ID,
    matches: ['https://blinkit.com/*'],
    js: ['hook.js'],
    runAt: 'document_start',
    world: 'MAIN',
    persistAcrossSessions: false,
  }]);
}

export async function removeBlinkitHook() {
  await chrome.scripting.unregisterContentScripts({ ids: [HOOK_ID] }).catch(() => {});
}

export async function openPage() {
  let tabId = null;

  const ensureTab = async () => {
    if (tabId !== null && await chrome.tabs.get(tabId).catch(() => null)) return;
    // A normal visible window: pages in hidden or minimised tabs often stop loading content.
    const win = await chrome.windows.create({ url: 'about:blank', focused: true, width: 1100, height: 850 });
    tabId = win.tabs[0].id;
  };

  return {
    async goto(url) {
      await ensureTab();
      let listener;
      let timer;
      const loaded = new Promise(resolve => {
        let started = false;
        listener = (id, change) => {
          if (id !== tabId) return;
          if (change.status === 'loading') started = true;
          if (change.status === 'complete' && started) resolve();
        };
        chrome.tabs.onUpdated.addListener(listener);
        timer = setTimeout(resolve, 45000); // carry on: callers check the page content themselves
      });
      try {
        const current = await chrome.tabs.get(tabId);
        // Setting the same URL again may not start a navigation, so reload instead.
        if (current.url === url) await chrome.tabs.reload(tabId);
        else await chrome.tabs.update(tabId, { url });
        await loaded;
      } finally {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
      }
    },
    async run(func, ...args) {
      if (!(await chrome.tabs.get(tabId).catch(() => null))) throw new Error('The sync window was closed.');
      try {
        const [result] = await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func, args });
        return result?.result ?? null;
      } catch (e) {
        // The page is between two documents; the caller polls again.
        if (/frame .* removed|cannot be scripted|error page/i.test(e.message)) return null;
        throw e;
      }
    },
    async close() {
      if (tabId !== null) await chrome.tabs.remove(tabId).catch(() => {});
    },
  };
}
