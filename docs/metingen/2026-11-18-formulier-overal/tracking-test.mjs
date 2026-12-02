// Trackingtest: vuurt generate_lead (form_id=offerte-aanvraag) als het offerteformulier op een andere pagina staat?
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
const verstuurd = []; const gedrukt = [];
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId: sid } = await send('Target.attachToTarget', { targetId, flatten: true });
for (const d of ['Page', 'Runtime', 'Network']) await send(d + '.enable', {}, sid);
// Alleen de verzamelpunten van Google blokkeren; GTM zelf laadt wel, anders is er niets te testen.
await send('Network.setBlockedURLs', { urls: ['*clarity.ms*', '*apollo.io*', '*google-analytics.com/g/collect*', '*analytics.google.com*', '*googleadservices*', '*doubleclick*', '*google.com/pagead*', '*google.com/ccm*'] }, sid);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sid);
await send('Fetch.enable', { patterns: [{ urlPattern: '*rootedgoods.min.js*' }, { urlPattern: '*rootedgoods.min.css*' }, { urlPattern: 'https://rootedgoods.eu/eindejaarsgeschenken', resourceType: 'Document' }, { urlPattern: '*custom-form/send*' }] }, sid);
const stop = { v: false };
(async () => { while (!stop.v) { await sleep(100); for (let i = events.length - 1; i >= 0; i--) { const e = events[i];
  if (e.method === 'Network.requestWillBeSent' && /collect|googleadservices|conversion/.test(e.params.request.url) && /google|doubleclick/.test(e.params.request.url)) { verstuurd.push(e.params.request.url); events.splice(i, 1); continue; }
  if (e.method !== 'Fetch.requestPaused' || e.sessionId !== sid) continue; events.splice(i, 1);
  const u = e.params.request.url; const rid = e.params.requestId; const ok = (ct, b) => send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: ct }], body: Buffer.from(b).toString('base64') }, sid);
  if (/custom-form\/send/.test(u) && e.params.request.method === 'POST') { gedrukt.push('POST onderschept, niet verstuurd: ' + u); await ok('text/html; charset=utf-8', '<html><body>test</body></html>'); }
  else if (/rootedgoods\.min\.js/.test(u)) await ok('application/javascript; charset=utf-8', JS);
  else if (/rootedgoods\.min\.css/.test(u)) await ok('text/css; charset=utf-8', CSS);
  else if (e.params.resourceType === 'Document' && /eindejaarsgeschenken$/.test(u)) await ok('text/html; charset=utf-8', OFFERTE_HTML);
  else await send('Fetch.continueRequest', { requestId: rid }, sid); } } })();
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__dl=[];' }, sid);
await send('Page.navigate', { url: 'https://rootedgoods.eu/eindejaarsgeschenken' }, sid);
const t0 = Date.now(); while (Date.now() - t0 < 60000) { await sleep(300); if (events.some(e => e.method === 'Page.loadEventFired' && e.sessionId === sid)) break; }
await sleep(3000);
const ev = async x => (await send('Runtime.evaluate', { returnByValue: true, expression: x }, sid)).result.value;
console.log('cookiebalk zichtbaar:', await ev(`!!document.querySelector('.js-cookie-accept-all-button')`));
await ev(`(function(){var b=document.querySelector('.js-cookie-accept-all-button');if(b)b.click();return 1})()`);
await sleep(3000);
verstuurd.length = 0;
// Velden invullen met duidelijke testwaarden en het formulier laten submitten.
await ev(`(function(){var f=document.querySelector('.block-cioform-container form');f.querySelector('[name=request-inquiry]').value='TEST, graag negeren';f.querySelector('[name=request-name]').value='Test Test';f.querySelector('[name=request-email]').value='test@example.com';f.querySelector('[name=request-company]').value='Test';return 1})()`);
await ev(`document.querySelector('.block-cioform-container form > button[type=submit]').click()`);
await sleep(6000);
const dl = await ev(`(window.dataLayer||[]).filter(function(x){return x&&(x.event||'').indexOf('gtm.')===0&&/form/i.test(x.event)||x&&x.event==='generate_lead'}).map(function(x){return{event:x.event,id:x['gtm.elementId']||null,url:x['gtm.elementUrl']||null}})`);
const rapport = { pad: await ev('location.pathname'), dataLayerFormEvents: dl, gtmFormEventsMetFormId: dl.filter(x => x.id === 'form_018e5c1092a47207896e05675fea9324').length, verzamelverzoeken: verstuurd.map(u => ({ en: (u.match(/[?&]en=([^&]+)/) || [])[1] || null, formId: decodeURIComponent((u.match(/[?&]ep\.form_id=([^&]+)/) || [])[1] || ''), host: u.split('?')[0] })), onderschept: gedrukt };
fs.writeFileSync(path.join(HIER, 'tracking-uitvoer.json'), JSON.stringify(rapport, null, 1)); console.log(JSON.stringify(rapport, null, 1));
stop.v = true; chrome.kill();
