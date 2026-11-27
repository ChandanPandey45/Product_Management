import { exec, spawn } from 'child_process';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import util from 'util';

const execPromise = util.promisify(exec);

export function isCdpPortOpen(): Promise<boolean> {
  return new Promise(resolve => {
    const req = http.get('http://127.0.0.1:9222/json/version', res => resolve(res.statusCode === 200));
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

export function findChrome(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  return candidates.find(c => c && fs.existsSync(c)) || null;
}

/** Starts the shared automation Chrome (debug port 9222) if it is not already running. */
export async function ensureChrome(profileDir: string, startUrl: string, log: string[]) {
  if (await isCdpPortOpen()) return true;
  const chrome = findChrome();
  if (!chrome) {
    log.push('Chrome not found. Set CHROME_PATH env var.');
    return false;
  }
  const child = spawn(chrome, ['--remote-debugging-port=9222', `--user-data-dir=${profileDir}`, startUrl], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    if (await isCdpPortOpen()) return true;
  }
  log.push('Chrome started but debugging port 9222 did not open.');
  return false;
}

const LOCK_FILE = path.join(os.tmpdir(), 'tranzita-sync.lock');
const LOCK_MAX_AGE_MS = 45 * 60 * 1000;

function processAlive(pid: number) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

/**
 * Only one sync (Blinkit or Amazon) may drive the shared automation Chrome at a time.
 * The lock is a file in the OS temp dir, so it also works across two dev servers.
 * A lock left by a dead process, or older than 45 minutes, is ignored.
 */
export function acquireSyncLock(source: string): { ok: true; release: () => void } | { ok: false; message: string } {
  try {
    if (fs.existsSync(LOCK_FILE)) {
      const held = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf-8'));
      const fresh = Date.now() - Number(held.startedAt) < LOCK_MAX_AGE_MS;
      if (fresh && held.pid !== process.pid && processAlive(Number(held.pid))) {
        return { ok: false, message: `A ${held.source} sync is already running. Wait for it to finish (or close it) before starting another.` };
      }
      if (fresh && held.pid === process.pid) {
        return { ok: false, message: `A ${held.source} sync is already running. Wait for it to finish before starting another.` };
      }
    }
  } catch { /* unreadable lock = stale */ }
  try { fs.writeFileSync(LOCK_FILE, JSON.stringify({ pid: process.pid, source, startedAt: Date.now() })); } catch { /* best effort */ }
  return {
    ok: true,
    release: () => {
      try {
        const held = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf-8'));
        if (held.pid === process.pid) fs.unlinkSync(LOCK_FILE);
      } catch { /* already gone */ }
    },
  };
}

export function pythonFor(dir: string) {
  const venv = process.platform === 'win32'
    ? path.join(dir, 'blinkit-venv', 'Scripts', 'python.exe')
    : path.join(dir, 'blinkit-venv', 'bin', 'python');
  return fs.existsSync(venv) ? venv : process.platform === 'win32' ? 'python' : 'python3';
}

export async function runPython(py: string, script: string, cwd: string, timeoutMs: number, extraEnv: Record<string, string> = {}) {
  try {
    const res = await execPromise(`"${py}" "${script}"`, {
      cwd,
      timeout: timeoutMs,
      maxBuffer: 20 * 1024 * 1024,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1', ...extraEnv },
    });
    return { ok: true, stdout: res.stdout, stderr: res.stderr || '' };
  } catch (err: any) {
    return { ok: false, stdout: err.stdout || '', stderr: err.stderr || err.message || '' };
  }
}
