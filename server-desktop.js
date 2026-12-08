const http = require('http');
const fs = require('fs');
const path = require('path');

const appRoot = __dirname;
const publicDir = path.join(appRoot, 'public');
const readmeDir = path.join(appRoot, 'ReadMe');
fs.mkdirSync(readmeDir, { recursive: true });

let md = null;
try {
  const MarkdownIt = require('markdown-it');
  md = new MarkdownIt({ html: true, linkify: true, typographer: true });
} catch {}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function enviarJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://127.0.0.1');
  const pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === '/api/files' && req.method === 'GET') {
    const files = fs.readdirSync(readmeDir).filter(f => /\.md$/i.test(f)).sort();
    return enviarJson(res, 200, { files, readmeDir });
  }

  if (pathname.startsWith('/markdown-editor/api/files/')) {
    const nome = path.basename(pathname.replace('/markdown-editor/api/files/', ''));
    const alvo = path.join(readmeDir, nome);
    if (req.method === 'GET') {
      if (!fs.existsSync(alvo)) return enviarJson(res, 404, { erro: 'Nao encontrado' });
      return enviarJson(res, 200, { sucesso: true, file: nome, content: fs.readFileSync(alvo, 'utf8') });
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      let raw = '';
      req.on('data', c => raw += c);
      req.on('end', () => {
        const { content = '' } = JSON.parse(raw || '{}');
        fs.writeFileSync(alvo, String(content), 'utf8');
        return enviarJson(res, 200, { sucesso: true, ok: true, file: nome });
      });
      return;
    }
  }

  if (pathname === '/markdown-editor/api/preview' && req.method === 'POST') {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      const { content = '' } = JSON.parse(raw || '{}');
      const html = md ? md.render(String(content)) : `<pre>${String(content).replace(/</g, '&lt;')}</pre>`;
      return enviarJson(res, 200, { sucesso: true, html });
    });
    return;
  }

  const rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(publicDir, rel);
  if (filePath.startsWith(publicDir) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    return fs.createReadStream(filePath).pipe(res);
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(0, '127.0.0.1', () => {
  process.stdout.write(`READY:${server.address().port}\n`);
});