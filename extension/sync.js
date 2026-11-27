import { scrapeBlinkit } from './lib/blinkit.js';
import { scrapeAmazon } from './lib/amazon.js';
import { isoDate } from './lib/blinkit-parse.js';
import { openPage, installBlinkitHook, removeBlinkitHook } from './lib/chrome-page.js';

const START_DATE = '2026-06-01';
const CHECKPOINT_MAX_AGE = 24 * 3600 * 1000;
const $ = id => document.getElementById(id);

let controller = null;

function log(line) {
  const box = $('log');
  box.textContent += `${line}\n`;
  box.scrollTop = box.scrollHeight;
}

function status(message, tone = '') {
  $('status').textContent = message;
  $('status').className = tone;
}

function sleeper(signal) {
  return ms => new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('Stopped.', 'AbortError'));
    if (signal.aborted) return abort();
    const onAbort = () => { clearTimeout(timer); abort(); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', onAbort); resolve(); }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

// Finished orders are remembered for a day, so a re-run only reads the failed ones.
const checkpoint = {
  async load() {
    const { blinkitProgress: saved } = await chrome.storage.local.get('blinkitProgress');
    return saved && Date.now() - saved.savedAt < CHECKPOINT_MAX_AGE ? saved.orders : {};
  },
  async save(orders) {
    await chrome.storage.local.set({ blinkitProgress: { savedAt: Date.now(), orders } });
  },
  async clear() {
    await chrome.storage.local.remove('blinkitProgress');
  },
};

/** Reads the app settings and makes sure Chrome lets us reach that address. Call straight from a click. */
async function appSettings() {
  let url;
  try {
    url = new URL($('appUrl').value.trim());
  } catch {
    throw new Error('Enter your app address, for example https://your-app.vercel.app');
  }
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') throw new Error('The app address must start with https://');
  const key = $('key').value.trim();
  if (!key) throw new Error('Enter the import key.');
  // No await may come before this, or Chrome refuses to show the permission prompt.
  const allowed = await chrome.permissions.request({ origins: [`${url.protocol}//${url.hostname}/*`] });
  if (!allowed) throw new Error('Permission to reach your app was not granted.');
  await chrome.storage.local.set({ appUrl: url.origin, importKey: key });
  return { origin: url.origin, key };
}

async function callApi(app, source, body) {
  let response;
  try {
    response = await fetch(`${app.origin}/api/${source}/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-import-key': app.key },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(`Could not reach ${app.origin}. Check the address and your internet connection.`);
  }
  const data = await response.json().catch(() => null);
  if (!data) {
    throw new Error(`The app answered HTTP ${response.status} without data. Is the latest version deployed, and is the address your public one?`);
  }
  return data;
}

function dateRange() {
  const today = isoDate(new Date());
  let from = $('from').value || START_DATE;
  let to = $('to').value || today;
  if (from < START_DATE) from = START_DATE;
  if (to > today) to = today;
  if (from > to) throw new Error('"From" must not be after "To".');
  return { from, to };
}

function setRunning(running) {
  for (const id of ['blinkit', 'amazon', 'test']) $(id).disabled = running;
  $('stop').disabled = !running;
}

async function run(source, settings) {
  const label = source === 'blinkit' ? 'Blinkit' : 'Amazon';
  let page = null;
  try {
    const app = await settings;
    const range = dateRange();
    const preview = $('preview').checked;
    controller = new AbortController();
    setRunning(true);
    $('log').textContent = '';
    status(`Syncing ${label}…`);

    // Check the app and key first, so a typo does not show up after ten minutes of reading.
    const ping = await callApi(app, source, { ping: true });
    if (!ping.success) throw new Error(ping.message);

    if (source === 'blinkit') await installBlinkitHook();
    page = await openPage();
    const sleep = sleeper(controller.signal);
    const progress = (done, total) => {
      $('bar').hidden = false;
      $('bar').max = total;
      $('bar').value = done;
    };
    const scrape = source === 'blinkit' ? scrapeBlinkit : scrapeAmazon;
    const result = await scrape({ page, ...range, log, sleep, checkpoint, progress, known: ping.known });
    if (!result.orders.length) {
      const message = ping.known?.length
        ? `No new ${label} orders from ${range.from} to ${range.to}. Saved orders were not changed.`
        : `No ${label} orders found from ${range.from} to ${range.to}. Nothing was changed.`;
      if (!ping.known?.length) throw new Error(message);
      if (!preview) await checkpoint.clear();
      log(message);
      status(message, 'good');
      await page.close();
      return;
    }

    log(`Read ${result.orders.length} orders. ${preview ? 'Checking' : 'Saving'}…`);
    const reply = await callApi(app, source, { ...range, ...result, dryRun: preview });
    if (!reply.success) throw new Error(reply.message);
    if (source === 'blinkit' && !preview) await checkpoint.clear();
    log(reply.message);
    status(reply.message, 'good');
    await page.close();
  } catch (e) {
    // The shop window stays open after a failure so you can see what it showed.
    const message = e.name === 'AbortError' ? 'Stopped. Nothing was uploaded.' : e.message;
    log(message);
    status(message, 'bad');
  } finally {
    if (source === 'blinkit') await removeBlinkitHook();
    controller = null;
    setRunning(false);
  }
}

// Only one sync at a time, even if this page is open twice.
function start(source) {
  const settings = appSettings(); // started inside the click so the permission prompt is allowed
  settings.catch(() => {}); // reported by run()
  navigator.locks.request('tranzita-sync', { ifAvailable: true }, async lock => {
    if (!lock) return status('A sync is already running in another tab.', 'bad');
    await run(source, settings);
  });
}

async function testConnection() {
  try {
    const app = await appSettings();
    status('Connecting…');
    const reply = await callApi(app, 'blinkit', { ping: true });
    status(reply.success ? 'Connected to your app.' : reply.message, reply.success ? 'good' : 'bad');
  } catch (e) {
    status(e.message, 'bad');
  }
}

$('blinkit').addEventListener('click', () => start('blinkit'));
$('amazon').addEventListener('click', () => start('amazon'));
$('test').addEventListener('click', testConnection);
$('stop').addEventListener('click', () => controller?.abort());
window.addEventListener('beforeunload', event => { if (controller) event.preventDefault(); });

const saved = await chrome.storage.local.get(['appUrl', 'importKey']);
$('appUrl').value = saved.appUrl || '';
$('key').value = saved.importKey || '';
$('from').value = START_DATE;
$('to').value = isoDate(new Date());
