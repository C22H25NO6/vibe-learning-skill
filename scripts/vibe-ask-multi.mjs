// 打开 Vibe Learning 项目页，连续问几个问题，每个等回答写完并截图。
// 用法: node vibe-ask-multi.mjs <项目页 URL> <问题列表文件(每行一个)> <截图目录> [每条最多等几秒，默认300]
// 环境变量 CHROME 可指定浏览器路径。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findBrowser() {
  if (process.env.CHROME && fs.existsSync(process.env.CHROME)) return process.env.CHROME;
  const win = process.platform === 'win32';
  const cands = [];
  if (win) {
    for (const d of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      cands.push(path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      cands.push(path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    }
  } else if (process.platform === 'darwin') {
    cands.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    cands.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    cands.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  }
  return cands.find((f) => f && fs.existsSync(f));
}

const [url, qFile, outDir, waitSec = '300'] = process.argv.slice(2);
if (!url || !qFile || !outDir) {
  console.error('用法: node vibe-ask-multi.mjs <项目页 URL> <问题列表文件> <截图目录> [最多等几秒]');
  process.exit(2);
}
const questions = fs.readFileSync(qFile, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const chrome = findBrowser();
if (!chrome) throw new Error('找不到 Chrome/Edge，请用 CHROME 指定路径。');
fs.mkdirSync(outDir, { recursive: true });
const prof = fs.mkdtempSync(path.join(path.resolve(outDir), 'prof-'));
const p = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--window-size=1500,950', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let ws;
try {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let tabs;
  for (let i = 0; i < 150; i++) {
    try {
      const port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      tabs = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
      if (tabs.some((t) => t.type === 'page')) break;
    } catch {} await sleep(200);
  }
  if (!tabs?.some((t) => t.type === 'page')) throw new Error('浏览器调试端口未就绪');
  ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', (m) => { const o = JSON.parse(m.data); if (o.id && pend.has(o.id)) { pend.get(o.id)(o.result); pend.delete(o.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }))?.result?.value;
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(outDir, name + '.png'), Buffer.from(r.data, 'base64')); };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url });
  await sleep(2500);
  let n = 0;
  for (const q of questions) {
    n++;
    const before = Number(await ev(`document.querySelectorAll('#main .qa').length`)) || 0;
    const ok = await ev(`(()=>{const t=document.getElementById('ask-input'); if(!t) return 'no-input'; t.value=${JSON.stringify(q)}; t.dispatchEvent(new Event('input')); document.getElementById('ask-form').requestSubmit(); return 'sent'})()`);
    console.log('[' + n + '] submit:', ok, '| before=', before, '|', q);
    if (ok !== 'sent') break;
    const t0 = Date.now();
    let done = false;
    for (;;) {
      await sleep(3000);
      const st = await ev(`JSON.stringify({pending:!!document.getElementById('pending'), qa:document.querySelectorAll('#main .qa').length, status:document.getElementById('ask-status').textContent})`);
      const o = JSON.parse(st || '{}');
      if (o.qa > before && !o.pending) { console.log('[' + n + '] answered in', Math.round((Date.now() - t0) / 1000) + 's', st); done = true; break; }
      if (Date.now() - t0 > Number(waitSec) * 1000) { console.log('[' + n + '] TIMEOUT', st); await shot('q' + n + '-timeout'); break; }
    }
    await sleep(1500);
    await shot('q' + n);
    if (!done) break;
  }
  const fin = await ev(`JSON.stringify({qa:document.querySelectorAll('#main .qa').length, figs:document.querySelectorAll('#main .view-fig').length})`);
  console.log('final:', fin);
} finally {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: 2147483646, method: 'Browser.close' }));
  if (p.exitCode === null) { const closed = new Promise((r) => p.once('exit', r)); await Promise.race([closed, new Promise((r) => setTimeout(r, 5000))]); if (p.exitCode === null) p.kill(); }
  ws?.close();
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {}
}
