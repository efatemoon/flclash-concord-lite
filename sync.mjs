import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dest = path.join(root, 'upstream/concordScriptLite.js');
const urls = [
  'https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js',
  'https://gh-proxy.org/https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js',
];

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!/\bfunction\s+main\s*\(\s*config\s*\)/.test(text)) {
    throw new Error('内容校验失败：缺少 function main(config)');
  }
  return text;
}

let content = '';
let lastErr;
for (let attempt = 0; attempt < 2 && !content; attempt++) {
  for (const url of urls) {
    try {
      content = await download(url);
      console.log('Fetched', url);
      break;
    } catch (err) {
      lastErr = err;
      console.warn('Fetch failed:', url, err.message);
    }
  }
}

if (!content) {
  console.error('全部上游地址获取失败:', lastErr?.message);
  process.exit(1);
}

fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, content, 'utf8');
console.log(`Saved upstream/concordScriptLite.js (${content.length} chars)`);
