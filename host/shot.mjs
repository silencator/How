import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core';
// node shot.mjs <page.html?query> <out.png> <canvas id>
const [,, url, out, id = "s"] = process.argv, M = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const sv = http.createServer((q, r) => { const f = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(process.cwd()) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': M[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await puppeteer.launch({ headless: true, protocolTimeout: 900000, executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
const p = await b.newPage(); p.on('console', (m) => ['error', 'warn', 'warning'].includes(m.type()) && console.log(m.text())); p.on('pageerror', (e) => { console.log('ERR', e.message); b.process().kill('SIGKILL'); process.exit(1); });
await p.goto(`http://127.0.0.1:${sv.address().port}/${url}`); await p.waitForFunction('window.__ready', { timeout: 60000 });
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await p.evaluate((i) => document.getElementById(i).toDataURL('image/png').split(',')[1], id), 'base64')); console.log(out);
setTimeout(() => process.exit(0), 200); b.process().kill('SIGKILL');
