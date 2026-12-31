import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const RAW_BASE = 'https://raw.githubusercontent.com/';

function rawMirror(repoPath) {
  const raw = `${RAW_BASE}${repoPath}`;
  return [raw, `https://gh-proxy.org/${raw}`];
}

function hasDomainLines(text) {
  return text.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    return trimmed && !trimmed.startsWith('#');
  });
}

const targets = [
  {
    dest: 'upstream/GoogleCN.list',
    urls: rawMirror('ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list'),
    validate: (text) => text.includes('DOMAIN-SUFFIX,') || '缺少 DOMAIN-SUFFIX 规则行',
  },
  {
    dest: 'upstream/UnBan.list',
    urls: rawMirror('ACL4SSR/ACL4SSR/master/Clash/UnBan.list'),
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
  },
  {
    dest: 'upstream/ChinaDomain.list',
    urls: rawMirror('ACL4SSR/ACL4SSR/master/Clash/ChinaDomain.list'),
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
  },
  {
    dest: 'upstream/SteamCN.list',
    urls: rawMirror('ACL4SSR/ACL4SSR/master/Clash/Ruleset/SteamCN.list'),
    validate: (text) => text.includes('DOMAIN') || '缺少 DOMAIN 规则行',
  },
  {
    dest: 'upstream/ACL4SSR_Online_Mini_MultiCountry.ini',
    urls: rawMirror('ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini'),
    validate: (text) =>
      (text.includes('ruleset=') && text.includes('custom_proxy_group=')) ||
      '缺少 ruleset= 或 custom_proxy_group=',
  },
  {
    dest: 'upstream/hagezi-huawei-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/hagezi-xiaomi-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.xiaomi-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/hagezi-oppo-realme-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.oppo-realme-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/hagezi-vivo-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.vivo-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/hagezi-samsung-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.samsung-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/hagezi-tiktok-extended-onlydomains.txt',
    urls: rawMirror('hagezi/dns-blocklists/main/wildcard/native.tiktok.extended-onlydomains.txt'),
    validate: (text) => hasDomainLines(text) || '缺少有效域名行',
  },
  {
    dest: 'upstream/concordScriptLite.js',
    urls: rawMirror('AIsouler/MyClash/main/Script/concordScriptLite.js'),
    validate: (text) =>
      (text.includes('function main(config)') &&
        text.includes('smartBaseOption') &&
        text.includes('nameserver-policy')) ||
      '缺少 Concord 覆写脚本关键结构',
  },
  {
    dest: 'upstream/blocker-sdks.json.gz',
    urls: [
      'https://github.com/lihenggui/blocker-catalog/releases/latest/download/v2-sdks.json.gz',
      'https://gh-proxy.org/https://github.com/lihenggui/blocker-catalog/releases/latest/download/v2-sdks.json.gz',
    ],
    // gzip 二进制下载，写入后由构建阶段解压并校验 SDK 条目数量
    binary: true,
  },
];

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  return buffer;
}

async function syncTarget(target) {
  const dest = path.join(root, target.dest);
  let content = null;
  let lastErr;
  for (let attempt = 0; attempt < 2 && !content; attempt++) {
    for (const url of target.urls) {
      try {
        const buffer = await download(url);
        if (!target.binary) {
          const text = buffer.toString('utf8');
          const check = target.validate(text);
          if (check !== true) throw new Error(`内容校验失败：${check}`);
          content = buffer;
        } else {
          if (buffer.length < 4 || buffer[0] !== 0x1f || buffer[1] !== 0x8b) {
            throw new Error('内容校验失败：不是 gzip 文件');
          }
          content = buffer;
        }
        console.log('Fetched', url);
        break;
      } catch (err) {
        lastErr = err;
        console.warn('Fetch failed:', url, err.message);
      }
    }
  }
  if (!content) {
    if (fs.existsSync(dest)) {
      console.warn(`全部上游地址获取失败，沿用已有文件 ${path.basename(dest)}: ${lastErr?.message}`);
      return;
    }
    throw new Error(`全部上游地址获取失败 (${path.basename(dest)}): ${lastErr?.message}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content);
  console.log(`Saved ${target.dest} (${content.length} bytes)`);
}

for (const target of targets) {
  await syncTarget(target);
}
