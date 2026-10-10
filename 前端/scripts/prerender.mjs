// 构建后预渲染：为核心路由生成静态 HTML（含 title/description/OG，view-source 可见正文）
//
// 原理：本地起静态服务器（含 history 回退）→ 用本机 Chrome (CDP) 依次访问每个路由，
// 等应用渲染完成后抓取 documentElement.outerHTML 写回 dist/<route>/index.html。
// 元信息不在这里计算：页面内的 applyRouteMeta() 自行注入，本脚本只通过
// window.__seo.setOrigin() 指定线上站点源，保证 og:url / og:image 用正式域名。
//
// 用法：
//   node scripts/prerender.mjs [dist目录] [--site-url https://你的域名]
// 环境变量：CHROME_PATH（指定浏览器可执行文件）、SITE_URL（同 --site-url）
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist'));
const SITE_URL = (() => {
  const i = process.argv.indexOf('--site-url');
  return (i > 0 ? process.argv[i + 1] : undefined) ?? process.env.SITE_URL ?? null;
})();

/* ===== 预渲染路由清单（校门详情从构建产物里的 gates.json 枚举，不手维护） ===== */
function collectRoutes() {
  const gates = JSON.parse(readFileSync(path.join(DIST, 'data', 'gates.json'), 'utf8'));
  return [
    '/',
    '/manual',
    '/manual/gates',
    '/manual/promotions',
    '/manual/explore',
    ...gates.map(g => `/gate/${g.id}`),
  ];
}

/* ===== 静态服务器：文件存在则返回文件，否则回退 index.html（history 路由部署参考实现） ===== */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.txt': 'text/plain',
};

async function serveStatic(root, port) {
  const server = createServer(async (req, res) => {
    try {
      let urlPath = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      let file = path.join(root, urlPath);
      try {
        const s = await stat(file);
        if (s.isDirectory()) file = path.join(file, 'index.html');
      } catch {
        file = path.join(root, 'index.html'); // SPA 回退
      }
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise(r => server.listen(port, '127.0.0.1', r));
  return server;
}

/* ===== Chrome CDP ===== */
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    `${process.env.LOCALAPPDATA ?? ''}/Google/Chrome/Application/chrome.exe`,
    '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const hit = candidates.find(p => existsSync(p));
  if (!hit) throw new Error('未找到 Chrome，请设置 CHROME_PATH 环境变量');
  return hit;
}

async function waitForEndpoint(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Chrome 调试端口未就绪');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg.result);
        this.pending.delete(msg.id);
      }
    };
  }
  ready() { return new Promise(r => { this.ws.onopen = r; }); }
  send(method, params = {}) {
    return new Promise(resolve => {
      const id = ++this.id;
      this.pending.set(id, resolve);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`页面脚本出错: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`);
    return r.result?.value;
  }
  close() { this.ws.close(); }
}

async function main() {
  const routes = collectRoutes();
  const port = 4178;
  const debugPort = 9345;
  const server = await serveStatic(DIST, port);
  const profile = path.join(DIST, '..', '.prerender-profile');
  const chrome = spawn(findChrome(), [
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
    '--window-size=1440,2000', 'about:blank',
  ], { stdio: 'ignore', detached: false });

  try {
    await waitForEndpoint(debugPort);
    const listRes = await fetch(`http://127.0.0.1:${debugPort}/json`);
    const tab = (await listRes.json()).find(t => t.type === 'page');
    const cdp = new CDP(tab.webSocketDebuggerUrl);
    await cdp.ready();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    for (const route of routes) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}${route}` });
      // 等数据加载 + 进场动画完成（无滚动触发动画，固定等待即可）
      await new Promise(r => setTimeout(r, 3500));
      if (SITE_URL) {
        await cdp.evaluate(`window.__seo && window.__seo.setOrigin(${JSON.stringify(SITE_URL)})`);
        await new Promise(r => setTimeout(r, 300));
      }
      const html = await cdp.evaluate('document.documentElement.outerHTML');
      const marker = await cdp.evaluate('document.title');
      if (!html || html.length < 2000) throw new Error(`${route} 渲染结果异常（HTML 过短）`);

      const outFile = route === '/'
        ? path.join(DIST, 'index.html')
        : path.join(DIST, route, 'index.html');
      await mkdir(path.dirname(outFile), { recursive: true });
      await writeFile(outFile, '<!doctype html>\n' + html, 'utf8');
      console.log(`✔ ${route}  →  ${path.relative(DIST, outFile)}  (${(html.length / 1024).toFixed(0)} KB, title: ${marker})`);
    }
    console.log(`\n预渲染完成：${routes.length} 个路由 → ${DIST}`);
  } finally {
    chrome.kill('SIGKILL');
    server.close();
    await new Promise(r => setTimeout(r, 500));
  }
}

main().catch(e => { console.error('预渲染失败:', e.message); process.exit(1); });
