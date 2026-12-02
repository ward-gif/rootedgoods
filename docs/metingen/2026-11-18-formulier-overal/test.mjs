// Test: werkt het offerteformulier op een andere pagina dan /offerte, met onze lokale JS en CSS?
// Draait headless Chromium, vervangt rootedgoods.min.js/css door de lokale bestanden, en serveert op
// https://rootedgoods.eu/eindejaarsgeschenken de HTML van /offerte met het inline-introblok (simulatie van
// "formulierblok op een themapagina"). Er wordt NIETS verstuurd.
// Gebruik: node test.mjs   -> schrijft uitvoer.json en screenshots
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HIER = path.dirname(fileURLToPath(import.meta.url)); const REPO = path.resolve(HIER, '../../..');
const BIN = process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const JS = fs.readFileSync(path.join(REPO, 'rootedgoods.js')); const CSS = fs.readFileSync(path.join(REPO, 'rootedgoods.css'));
const INLINE = fs.readFileSync(path.join(REPO, 'blokken-def/offerte-inline.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const r = await fetch('https://rootedgoods.eu/offerte', { headers: { 'User-Agent': UA } });
if (!r.ok) { console.error('AFGEBROKEN: /offerte gaf', r.status); process.exit(1); }
const OFFERTE_HTML = await r.text();
const chrome = spawn(BIN, ['--headless', '--remote-debugging-port=0', '--no-first-run', '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'rg-fm-')), '--lang=nl-NL'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('geen DevTools')), 20000); });
const ws = new WebSocket(wsUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } else events.push(m); };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uit = {};
async function scenario(naam, url, { width, nep }) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: sid } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime', 'Network']) await send(d + '.enable', {}, sid);
  await send('Network.setBlockedURLs', { urls: ['*clarity.ms*', '*apollo.io*', '*google-analytics*', '*googletagmanager*', '*doubleclick*', '*googleadservices*'] }, sid);
  await send('Network.setUserAgentOverride', { userAgent: UA }, sid).catch(() => {});
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, sid);
  await send('Fetch.enable', { patterns: [{ urlPattern: '*rootedgoods.min.js*' }, { urlPattern: '*rootedgoods.min.css*' }, ...(nep ? [{ urlPattern: url, resourceType: 'Document' }] : [])] }, sid);
  const stop = { v: false };
  (async () => { while (!stop.v) { await sleep(100); for (let i = events.length - 1; i >= 0; i--) { const e = events[i]; if (e.method !== 'Fetch.requestPaused' || e.sessionId !== sid) continue; events.splice(i, 1);
    const u = e.params.request.url; const rid = e.params.requestId;
    if (/rootedgoods\.min\.js/.test(u)) await send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript; charset=utf-8' }], body: JS.toString('base64') }, sid);
    else if (/rootedgoods\.min\.css/.test(u)) await send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/css; charset=utf-8' }], body: CSS.toString('base64') }, sid);
    else if (nep && e.params.resourceType === 'Document') await send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }], body: Buffer.from(OFFERTE_HTML).toString('base64') }, sid);
    else await send('Fetch.continueRequest', { requestId: rid }, sid); } } })();
  await send('Page.navigate', { url }, sid);
  const t0 = Date.now(); while (Date.now() - t0 < 60000) { await sleep(300); if (events.some(e => e.method === 'Page.loadEventFired' && e.sessionId === sid)) break; }
  await sleep(2500);
  if (nep) await send('Runtime.evaluate', { expression: `(function(){document.querySelectorAll('.rg-contact-head').forEach(function(e){e.remove()});var b=document.querySelector('.cms-block-cioform');var d=document.createElement('div');d.innerHTML=${JSON.stringify(INLINE)};b.parentNode.insertBefore(d.firstElementChild,b);})()` }, sid);
  await sleep(500);
  const { result } = await send('Runtime.evaluate', { returnByValue: true, expression: `(function(){
    var forms=[].map.call(document.querySelectorAll('.block-cioform-container form'),function(f){var id=f.querySelector('input[name=cioFormId]');var b=f.querySelector(':scope > button[type=submit]');var r=f.getBoundingClientRect();return{formDomId:f.id,cioFormId:id&&id.value,knop:b&&b.textContent.trim(),actie:f.getAttribute('action'),breedte:Math.round(r.width),boven:Math.round(r.top+scrollY)}});
    var h=document.querySelector('.rg-contact-head__title');var hs=h&&getComputedStyle(h);
    var sub=document.querySelector('.rg-contact-head__sub');
    return{pad:location.pathname,forms:forms,kop:h&&{tag:h.tagName,tekst:h.textContent.trim(),fontSize:hs.fontSize,fontFamily:hs.fontFamily.slice(0,30),kleur:hs.color},subBreedte:sub&&Math.round(sub.getBoundingClientRect().width),horizontaleScroll:document.documentElement.scrollWidth>innerWidth,stray:(document.body.innerText.match(/Formular Titel/g)||[]).length}})()` }, sid);
  uit[naam] = result.value;
  const sh = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, clip: nep ? undefined : undefined }, sid);
  if (nep) { const el = await send('Runtime.evaluate', { returnByValue: true, expression: `(function(){var h=document.querySelector('.rg-contact-head--inline');window.scrollTo(0,h.getBoundingClientRect().top+scrollY-20);return 1})()` }, sid); await sleep(300); const sh2 = await send('Page.captureScreenshot', { format: 'png' }, sid); fs.writeFileSync(path.join(HIER, naam + '.png'), Buffer.from(sh2.data, 'base64')); }
  stop.v = true; await send('Target.closeTarget', { targetId });
}
await scenario('A-offerte-live', 'https://rootedgoods.eu/offerte', { width: 1280 });
await scenario('B-contact-live', 'https://rootedgoods.eu/contact', { width: 1280 });
await scenario('C-andere-pagina-desktop', 'https://rootedgoods.eu/eindejaarsgeschenken', { width: 1280, nep: true });
await scenario('D-andere-pagina-mobiel', 'https://rootedgoods.eu/eindejaarsgeschenken', { width: 390, nep: true });
fs.writeFileSync(path.join(HIER, 'uitvoer.json'), JSON.stringify(uit, null, 1)); console.log(JSON.stringify(uit, null, 1));
chrome.kill();
