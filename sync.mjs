import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

const targets = [
  {
    dest: path.join(root, 'upstream/concordScriptLite.js'),
    urls: [
      'https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js',
      'https://gh-proxy.org/https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js',
    ],
    validate: (text) => /\bfunction\s+main\s*\(\s*config\s*\)/.test(text) || '缺少 function main(config)',
  },
  {
    dest: path.join(root, 'upstream/ACL4SSR_Online_Mini_MultiCountry.ini'),
    urls: [
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini',
      'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini',
    ],
    validate: (text) =>
      (text.includes('ruleset=') && text.includes('custom_proxy_group=')) ||
      '缺少 ruleset= 或 custom_proxy_group=',
  },
];

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function syncTarget(target) {
  let content = '';
  let lastErr;
  for (let attempt = 0; attempt < 2 && !content; attempt++) {
    for (const url of target.urls) {
      try {
        const text = await download(url);
        const check = target.validate(text);
        if (check !== true) throw new Error(`内容校验失败：${check}`);
        content = text;
        console.log('Fetched', url);
        break;
      } catch (err) {
        lastErr = err;
        console.warn('Fetch failed:', url, err.message);
      }
    }
  }
  if (!content) {
    throw new Error(`全部上游地址获取失败 (${path.basename(target.dest)}): ${lastErr?.message}`);
  }
  fs.mkdirSync(path.dirname(target.dest), { recursive: true });
  fs.writeFileSync(target.dest, content, 'utf8');
  console.log(`Saved ${path.relative(root, target.dest)} (${content.length} chars)`);
}

for (const target of targets) {
  await syncTarget(target);
}
