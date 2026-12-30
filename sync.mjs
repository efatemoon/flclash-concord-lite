import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

const targets = [
  {
    dest: path.join(root, 'upstream/GoogleCN.list'),
    urls: [
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list',
      'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list',
    ],
    validate: (text) => text.includes('DOMAIN-SUFFIX,') || '缺少 DOMAIN-SUFFIX 规则行',
  },
  {
    dest: path.join(root, 'upstream/UnBan.list'),
    urls: [
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/UnBan.list',
      'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/UnBan.list',
    ],
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
  },
  {
    dest: path.join(root, 'upstream/ChinaDomain.list'),
    urls: [
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ChinaDomain.list',
      'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ChinaDomain.list',
    ],
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
  },
  {
    dest: path.join(root, 'upstream/SteamCN.list'),
    urls: [
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Ruleset/SteamCN.list',
      'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Ruleset/SteamCN.list',
    ],
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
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
  {
    dest: path.join(root, 'upstream/hagezi-huawei-onlydomains.txt'),
    urls: [
      'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt',
      'https://gh-proxy.org/https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt',
    ],
    validate: (text) =>
      text.split(/\r?\n/).some((l) => l.trim() && !l.trim().startsWith('#')) || '缺少有效域名行',
  },
  {
    dest: path.join(root, 'upstream/hagezi-tiktok-extended-onlydomains.txt'),
    urls: [
      'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.tiktok.extended-onlydomains.txt',
      'https://gh-proxy.org/https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.tiktok.extended-onlydomains.txt',
    ],
    validate: (text) =>
      text.split(/\r?\n/).some((l) => l.trim() && !l.trim().startsWith('#')) || '缺少有效域名行',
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
    if (fs.existsSync(target.dest)) {
      console.warn(`全部上游地址获取失败，沿用已有文件 ${path.basename(target.dest)}: ${lastErr?.message}`);
      return;
    }
    throw new Error(`全部上游地址获取失败 (${path.basename(target.dest)}): ${lastErr?.message}`);
  }
  fs.mkdirSync(path.dirname(target.dest), { recursive: true });
  fs.writeFileSync(target.dest, content, 'utf8');
  console.log(`Saved ${path.relative(root, target.dest)} (${content.length} chars)`);
}

for (const target of targets) {
  await syncTarget(target);
}
