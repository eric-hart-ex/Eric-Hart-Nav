const fs = require('fs');
const path = require('path');
const source = process.argv[2] || 'C:/Users/SUNLETS/Desktop/bookmarks_2026_12_10.html';
const html = fs.readFileSync(source, 'utf8');
const root = { id: 'root', title: 'Eric-Hart WorkSpace', children: [] };
const stack = [root]; let id = 0; const excluded = [];
const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
for (const line of html.split(/\r?\n/)) {
  let m = line.match(/<H3\b[^>]*>(.*?)<\/H3>/);
  if (m) { const title = decode(m[1]); if (title !== '书签栏') { const folder = { id: `f-${++id}`, title, children: [] }; stack[stack.length - 1].children.push(folder); stack.push(folder); } continue; }
  m = line.match(/<A\b[^>]*HREF="([^"]+)"[^>]*>(.*?)<\/A>/);
  if (m) {
    const url = m[1], title = decode(m[2]);
    const reason = /api[_-]?key|access[_-]?token|client[_-]?secret|auth[_-]?token|password=|secret=|signature=|blob:/i.test(url) ? '疑似凭据或临时链接' : /console\.cloud\.google\.com|\/dashboard|\/members\/|\/account\/|\/my\/|\/sign[-_]?in|\/login|seller\.tiktokglobalshop\.com|subscription|sub\.|机场|节点/i.test(url) ? '账户、后台、控制台或订阅入口' : /localhost|127\.0\.0\.1|192\.168\.|10\./i.test(url) ? '本地或内网地址' : '';
    if (reason) excluded.push({ title, reason }); else stack[stack.length - 1].children.push({ id: `b-${++id}`, title, url });
  }
  if (line.includes('</DL>') && stack.length > 1) stack.pop();
}
const dataDir = path.resolve(__dirname, '..', 'data'); fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, 'bookmarks.json'), JSON.stringify(root, null, 2));
fs.writeFileSync(path.join(dataDir, 'exclusions.json'), JSON.stringify(excluded, null, 2));
console.log(`Imported ${count(root)} bookmarks; excluded ${excluded.length}`);
function count(node) { return (node.children || []).reduce((n, c) => n + (c.url ? 1 : count(c)), 0); }
