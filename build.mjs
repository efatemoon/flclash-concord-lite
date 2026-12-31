import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const patch = fs.readFileSync(path.join(root, 'patch/enhance.js'), 'utf8');
const upstreamScript = fs.readFileSync(path.join(root, 'upstream/concordScriptLite.js'), 'utf8');

const MIRROR_PREFIX = 'https://gh-proxy.org/';
const REPO_RAW_BASE = 'https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/';
const META_GEO_BASE = 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/';
const MRS_RULESETS = {
  antiAd: 'https://raw.githubusercontent.com/privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs',
  adRules: 'https://raw.githubusercontent.com/Cats-Team/AdRules/main/adrules-mihomo.mrs',
  ai: `${META_GEO_BASE}geosite/category-ai-!cn.mrs`,
  entertainment: `${META_GEO_BASE}geosite/category-entertainment.mrs`,
  cn: `${META_GEO_BASE}geosite/cn.mrs`,
  geoipCn: `${META_GEO_BASE}geoip/cn.mrs`,
  geoipPrivate: `${META_GEO_BASE}geoip/private.mrs`,
};

const LEGACY_ARTIFACTS = [
  'dist/ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini',
  'dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini',
  'dist/rules/huawei-telemetry.list',
];

const TELEMETRY_UPSTREAM = [
  ['hagezi-huawei-onlydomains.txt', 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt'],
  ['hagezi-xiaomi-onlydomains.txt', 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.xiaomi-onlydomains.txt'],
  ['hagezi-oppo-realme-onlydomains.txt', 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.oppo-realme-onlydomains.txt'],
  ['hagezi-vivo-onlydomains.txt', 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.vivo-onlydomains.txt'],
  ['hagezi-samsung-onlydomains.txt', 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.samsung-onlydomains.txt'],
];

const TELEMETRY_LOCAL = [
  'sources/telemetry-extra.txt',
  'sources/third-party-tracking.txt',
];

// blocker-catalog SDK 目录门控：正则命中 SDK id/名称时才注入对应上报域名，
// 目录更新后新 SDK 若命中映射即自动生效；未命中映射的 SDK 在构建时提示，便于后续补充映射
function loadBlockerSdkMapping() {
  const mappingPath = path.join(root, 'sources/blocker-sdk-endpoints.json');
  const mapping = JSON.parse(fs.readFileSync(mappingPath, 'utf8'));
  if (!Array.isArray(mapping.entries) || mapping.entries.length === 0) {
    throw new Error('blocker-sdk-endpoints.json 缺少 entries');
  }
  for (const entry of mapping.entries) {
    if (!entry.pattern || !Array.isArray(entry.domains) || entry.domains.length === 0) {
      throw new Error(`blocker-sdk-endpoints.json 条目无效: ${JSON.stringify(entry).slice(0, 120)}`);
    }
    try {
      new RegExp(entry.pattern, 'i');
    } catch (err) {
      throw new Error(`blocker-sdk-endpoints.json 正则无效: ${entry.pattern}: ${err.message}`);
    }
  }
  return mapping;
}

function resolveCatalogGatedDomains() {
  const mapping = loadBlockerSdkMapping();
  const gzPath = path.join(root, 'upstream/blocker-sdks.json.gz');
  if (!fs.existsSync(gzPath)) {
    console.warn('blocker-catalog SDK 目录缺失，跳过门控域名注入（仅保留静态遥测域名）');
    return { domains: new Set(), sources: [] };
  }
  const catalog = JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath)));
  const sdks = Array.isArray(catalog.sdks) ? catalog.sdks : [];
  if (sdks.length < 400) {
    throw new Error(`blocker-catalog SDK 目录条目异常: ${sdks.length}`);
  }
  const domains = new Set();
  const sources = [];
  for (const entry of mapping.entries) {
    const regex = new RegExp(entry.pattern, 'i');
    const matched = sdks.filter((sdk) => regex.test(`${sdk.id} ${sdk.name || ''}`));
    if (matched.length === 0) {
      console.warn(`blocker-catalog 中未命中 SDK 映射: ${entry.pattern}，跳过域名 ${entry.domains.join(', ')}`);
      continue;
    }
    for (const domain of entry.domains) domains.add(domain);
    sources.push(
      `blocker-catalog 门控：${entry.pattern}（命中 ${matched.length} 个 SDK：${matched.slice(0, 3).map((sdk) => sdk.id).join(', ')}${matched.length > 3 ? ' 等' : ''}）→ ${entry.domains.join(', ')}`,
    );
  }
  return { domains, sources };
}

function mirrorUrl(url) {
  if (url.startsWith('https://gh-proxy.org/')) return url;
  if (url.startsWith('https://raw.githubusercontent.com/')) return MIRROR_PREFIX + url;
  return url;
}

function parsePrimitive(raw) {
  const text = raw.trim().replace(/,$/, '');
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (/^-?\d+$/.test(text)) return Number(text);
  if (/^-?\d*\.\d+$/.test(text)) return Number(text);
  const quoted = text.match(/^(['"])([^'"]*)\1(?:\s*,\s*(?:\/\/.*)?)?$/);
  if (quoted) return quoted[2];
  return undefined;
}

function extractObjectFields(text, constName, allowedKeys) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*\\{([\\s\\S]*?)\\n\\};`);
  const match = text.match(re);
  if (!match) throw new Error(`上游 concordScriptLite.js 缺少 ${constName} 定义`);
  const fields = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//') || line.startsWith('...')) continue;
    const kv = line.match(/^(?:'([^']+)'|"([^"]+)"|([A-Za-z0-9_-]+))\s*:\s*(.+)$/);
    if (!kv) continue;
    const key = kv[1] || kv[2] || kv[3];
    if (!allowedKeys.includes(key)) continue;
    const value = parsePrimitive(kv[4].replace(/\s+\/\/.*$/, ''));
    if (value !== undefined) fields[key] = value;
  }
  return fields;
}

function extractStringArray(text, constName) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const match = text.match(re);
  if (!match) throw new Error(`上游 concordScriptLite.js 缺少 ${constName} 定义`);
  const values = [];
  for (const item of match[1].matchAll(/'([^']*)'|"([^"]*)"/g)) {
    values.push(item[1] ?? item[2]);
  }
  if (values.length === 0) throw new Error(`上游 concordScriptLite.js 的 ${constName} 为空`);
  return values;
}

function extractUpstreamHosts(text) {
  const match = text.match(/const\s+hosts\s*=\s*\{([\s\S]*?)\n {2}\};/);
  if (!match) throw new Error('上游 concordScriptLite.js 缺少 hosts 定义');
  const hosts = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//')) continue;
    const kv = line.match(/^(['"])([^'"]+)\1\s*:\s*(.+?)\s*,?\s*$/);
    if (!kv) continue;
    const key = kv[2];
    const raw = kv[3].trim().replace(/,$/, '');
    if (raw.startsWith('[') && raw.endsWith(']')) {
      hosts[key] = [...raw.matchAll(/'([^']*)'|"([^"]*)"/g)].map((item) => item[1] ?? item[2]);
    } else {
      const quoted = raw.match(/^(['"])([^'"]*)\1$/);
      if (quoted) hosts[key] = quoted[2];
    }
  }
  if (Object.keys(hosts).length === 0) throw new Error('上游 concordScriptLite.js 的 hosts 为空');
  return hosts;
}

function extractUpstreamOptions(text) {
  const smartKeys = [
    'url',
    'interval',
    'timeout',
    'max-failed-times',
    'empty-fallback',
    'lazy',
    'tolerance',
    'exclude-type',
  ];
  const smart = {
    ...extractObjectFields(text, 'groupBaseOption', smartKeys),
    ...extractObjectFields(text, 'smartBaseOption', smartKeys),
  };
  for (const key of smartKeys) {
    if (smart[key] === undefined) throw new Error(`上游 smartBaseOption 缺少字段: ${key}`);
  }
  return {
    smart,
    dns: {
      chinaDns: extractStringArray(text, 'chinaDns'),
      foreignDns: extractStringArray(text, 'foreignDns'),
      defaultDns: extractStringArray(text, 'defaultDns'),
      proxyServerDns: extractStringArray(text, 'proxyServerDns'),
      hosts: extractUpstreamHosts(text),
    },
  };
}

const upstreamOptions = extractUpstreamOptions(upstreamScript);

function buildLite() {
  const outPath = path.join(root, 'dist/concordScriptLite.js');
  const output = [
    '// 自动生成文件：由 upstream/concordScriptLite.js + patch/enhance.js + config.json 构建，请勿直接手改。',
    `const ENHANCEMENT_OPTIONS = ${JSON.stringify(config, null, 2)};`,
    `const UPSTREAM_OPTIONS = ${JSON.stringify(upstreamOptions, null, 2)};`,
    '',
    patch.trim(),
    '',
    'function main(config) {',
    '  return applyConcordEnhancements(config, ENHANCEMENT_OPTIONS, UPSTREAM_OPTIONS);',
    '}',
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`Built ${path.relative(root, outPath)} (${output.length} chars)`);
}

function readDomainLines(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const domains = new Set();
  for (const raw of lines) {
    const line = raw.trim().toLowerCase();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const stripped = line.replace(/^(?:(?:domain-suffix|domain|host),)/i, '');
    const domain = stripped
      .replace(/^\|\|/, '')
      .replace(/\^$/, '')
      .replace(/^\*\./, '')
      .replace(/^\+\./, '')
      .replace(/^\./, '');
    if (/^[a-z0-9.-]+$/.test(domain) && domain.includes('.')) domains.add(domain);
  }
  return domains;
}

function writeRuleList(outPath, title, sources, domains) {
  const sorted = [...domains].sort();
  const lines = [
    `# ${title}`,
    `# 自动生成，请勿直接手改；由以下来源合并去重生成，共 ${sorted.length} 条`,
    ...sources.map((source) => `# 来源：${source}`),
    ...sorted.map((domain) => `DOMAIN-SUFFIX,${domain}`),
    '',
  ];
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Built ${path.relative(root, outPath)} (${sorted.length} rules)`);
}

function buildRuleLists() {
  const telemetryDomains = new Set();
  const telemetrySources = [];
  for (const [fileName, url] of TELEMETRY_UPSTREAM) {
    const filePath = path.join(root, 'upstream', fileName);
    for (const domain of readDomainLines(filePath)) telemetryDomains.add(domain);
    telemetrySources.push(url);
  }
  for (const local of TELEMETRY_LOCAL) {
    for (const domain of readDomainLines(path.join(root, local))) telemetryDomains.add(domain);
    telemetrySources.push(local);
  }
  const gated = resolveCatalogGatedDomains();
  for (const domain of gated.domains) telemetryDomains.add(domain);
  telemetrySources.push(...gated.sources);
  writeRuleList(
    path.join(root, 'dist/rules/telemetry.list'),
    '全品牌系统遥测与第三方追踪拦截规则集（华为/荣耀、小米、OPPO/realme、vivo、三星与第三方追踪，默认启用）',
    telemetrySources,
    telemetryDomains,
  );

  const cnAiSources = ['sources/cn-ai-direct.txt'];
  const cnAiDomains = new Set();
  for (const domain of readDomainLines(path.join(root, 'sources/cn-ai-direct.txt'))) cnAiDomains.add(domain);
  writeRuleList(
    path.join(root, 'dist/rules/cn-ai-direct.list'),
    '国产 AI 服务直连规则集',
    cnAiSources,
    cnAiDomains,
  );

  const byteSources = [
    'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.tiktok.extended-onlydomains.txt',
    'sources/bytedance-ads-extra.txt',
  ];
  const byteDomains = new Set();
  for (const domain of readDomainLines(path.join(root, 'upstream/hagezi-tiktok-extended-onlydomains.txt'))) {
    byteDomains.add(domain);
  }
  for (const domain of readDomainLines(path.join(root, 'sources/bytedance-ads-extra.txt'))) byteDomains.add(domain);
  writeRuleList(
    path.join(root, 'dist/rules/bytedance-ads.list'),
    '抖音/红果/番茄广告与追踪拦截规则集',
    byteSources,
    byteDomains,
  );

  const pushSources = ['sources/push-bypass.txt'];
  const pushDomains = new Set();
  for (const domain of readDomainLines(path.join(root, 'sources/push-bypass.txt'))) pushDomains.add(domain);
  writeRuleList(
    path.join(root, 'dist/rules/push-bypass.list'),
    '推送通知域名直连白名单（避免误拦截推送导致消息延迟/丢失）',
    pushSources,
    pushDomains,
  );

  const googleCnExcluded = new Set([
    '2mdn.net',
    'googletagservices.com',
    'settings.crashlytics.com',
    'toolbarqueries.google.com',
    'tools.l.google.com',
  ]);
  const googleCnDomains = new Set();
  for (const domain of readDomainLines(path.join(root, 'upstream/GoogleCN.list'))) {
    if (!googleCnExcluded.has(domain)) googleCnDomains.add(domain);
  }
  writeRuleList(
    path.join(root, 'dist/rules/google-cn-direct.list'),
    'Google 国内直连白名单（上游 GoogleCN.list 同步裁剪，其余 Google 域名走代理）',
    [
      '上游：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list（12h 自动同步）',
      `剔除实测失效：${[...googleCnExcluded].join(', ')}`,
    ],
    googleCnDomains,
  );

  const directDnsDomains = new Set([...googleCnDomains, ...cnAiDomains, ...pushDomains]);
  for (const file of ['UnBan.list', 'ChinaDomain.list', 'SteamCN.list']) {
    for (const domain of readDomainLines(path.join(root, 'upstream', file))) directDnsDomains.add(domain);
  }
  const directDnsLines = [
    '# 直连域名 DNS 解析列表（供覆写脚本 nameserver-policy 引用；behavior: domain 的 yaml payload）',
    `# 自动生成，请勿直接手改；来自 google-cn-direct / cn-ai-direct / push-bypass 与 ACL4SSR UnBan/ChinaDomain/SteamCN，共 ${directDnsDomains.size} 条`,
    'payload:',
    ...[...directDnsDomains].sort().map((domain) => `  - '+.${domain}'`),
    '',
  ];
  const directDnsOut = path.join(root, 'dist/rules/direct-domains.yaml');
  fs.mkdirSync(path.dirname(directDnsOut), { recursive: true });
  fs.writeFileSync(directDnsOut, directDnsLines.join('\n'), 'utf8');
  console.log(`Built ${path.relative(root, directDnsOut)} (${directDnsDomains.size} domains)`);
}

function parseUpstreamIni(iniText) {
  const rulesets = new Map();
  const groups = [];
  const extraLines = [];
  let finalGroup = '🐟 漏网之鱼';
  let enableRuleGenerator = false;
  let overwriteOriginalRules = false;

  for (const rawLine of iniText.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#') || line.startsWith('[')) continue;
    if (line.startsWith('ruleset=')) {
      const value = line.slice('ruleset='.length);
      const idx = value.indexOf(',');
      if (idx === -1) continue;
      const group = value.slice(0, idx).trim();
      const def = value.slice(idx + 1).trim();
      if (/^https?:\/\//i.test(def)) {
        const fileName = def.split('?')[0].split('/').pop();
        rulesets.set(fileName, { group, def });
      } else if (/^\[\]FINAL/i.test(def)) {
        finalGroup = group;
      }
    } else if (line.startsWith('custom_proxy_group=')) {
      groups.push(line);
    } else if (line === 'enable_rule_generator=true') {
      enableRuleGenerator = true;
    } else if (line === 'overwrite_original_rules=true') {
      overwriteOriginalRules = true;
    } else {
      extraLines.push(line);
    }
  }
  return { rulesets, groups, extraLines, finalGroup, enableRuleGenerator, overwriteOriginalRules };
}

function splitGroupLine(line) {
  return line.slice('custom_proxy_group='.length).split('`');
}

function buildAcl4ssrIniVariant(variant) {
  const { outName, adMode } = variant;
  const iniPath = path.join(root, 'upstream/ACL4SSR_Online_Mini_MultiCountry.ini');
  const outPath = path.join(root, 'dist', outName);
  const upstreamIni = fs.readFileSync(iniPath, 'utf8');
  if (!upstreamIni.includes('ruleset=') || !upstreamIni.includes('custom_proxy_group=')) {
    throw new Error('ACL4SSR 模板内容无效：缺少 ruleset= 或 custom_proxy_group=');
  }

  const parsed = parseUpstreamIni(upstreamIni);
  const getUrl = (fileName) => {
    const item = parsed.rulesets.get(fileName);
    if (!item) throw new Error(`上游 ACL4SSR 模板缺少规则集: ${fileName}`);
    return mirrorUrl(item.def);
  };
  const rulesetLine = (group, url) => `ruleset=${group},${url}`;

  const telemetryUrl = mirrorUrl(`${REPO_RAW_BASE}dist/rules/telemetry.list`);
  const bytedanceUrl = mirrorUrl(`${REPO_RAW_BASE}dist/rules/bytedance-ads.list`);
  const adUrl = adMode === 'full' ? mirrorUrl(MRS_RULESETS.antiAd) : mirrorUrl(MRS_RULESETS.adRules);
  const adDesc = adMode === 'full' ? 'anti-AD 全量 mrs' : 'AdRules 轻量 mrs';

  const orderedRulesets = [
    rulesetLine('🎯 全球直连', mirrorUrl(MRS_RULESETS.geoipPrivate)),
    rulesetLine('🎯 全球直连', getUrl('LocalAreaNetwork.list')),
    rulesetLine('🎯 全球直连', getUrl('UnBan.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/push-bypass.list`)),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/cn-ai-direct.list`)),
    rulesetLine('🛑 全球拦截', adUrl),
    rulesetLine('🛡️ 遥测拦截', telemetryUrl),
    rulesetLine('📺 字节去广告', bytedanceUrl),
    rulesetLine('🛑 全球拦截', getUrl('BanAD.list')),
    rulesetLine('🛑 全球拦截', getUrl('BanProgramAD.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/google-cn-direct.list`)),
    rulesetLine('🎯 全球直连', getUrl('SteamCN.list')),
    rulesetLine('🤖 AI服务', mirrorUrl(MRS_RULESETS.ai)),
    rulesetLine('📺 海外流媒体', mirrorUrl(MRS_RULESETS.entertainment)),
    rulesetLine('🚀 节点选择', getUrl('Telegram.list')),
    rulesetLine('📺 海外流媒体', getUrl('ProxyMedia.list')),
    rulesetLine('🚀 节点选择', getUrl('ProxyLite.list')),
    rulesetLine('🎯 全球直连', getUrl('ChinaDomain.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(MRS_RULESETS.cn)),
    rulesetLine('🎯 全球直连', getUrl('ChinaCompanyIp.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(MRS_RULESETS.geoipCn)),
    rulesetLine(parsed.finalGroup, '[]FINAL'),
  ];

  const regionLines = [...parsed.groups];
  const existingGroupNames = new Set(regionLines.map((line) => splitGroupLine(line)[0]));
  const extraGroups = [];
  if (!existingGroupNames.has('🤖 AI服务')) {
    extraGroups.push(
      'custom_proxy_group=🤖 AI服务`select`[]🇺🇲 美国节点`[]🇯🇵 日本节点`[]🇸🇬 狮城节点`[]🚀 节点选择`[]🚀 手动切换',
    );
  }
  if (!existingGroupNames.has('📺 海外流媒体')) {
    extraGroups.push(
      'custom_proxy_group=📺 海外流媒体`select`[]🚀 节点选择`[]🇸🇬 狮城节点`[]🇯🇵 日本节点`[]🇺🇲 美国节点`[]🇭🇰 香港节点`[]🚀 手动切换',
    );
  }

  const regionGroupNames = ['🇭🇰 香港节点', '🇯🇵 日本节点', '🇸🇬 狮城节点', '🇺🇲 美国节点'];
  const regionFilters = [];
  for (const name of regionGroupNames) {
    const line = regionLines.find((item) => item.startsWith(`custom_proxy_group=${name}\``));
    if (!line) throw new Error(`上游 ACL4SSR 模板缺少地区策略组: ${name}`);
    const parts = splitGroupLine(line);
    if (parts.length < 5 || !parts[2]) throw new Error(`上游地区策略组格式异常: ${name}`);
    regionFilters.push(parts[2]);
  }

  const autoLine = regionLines.find((line) => line.startsWith('custom_proxy_group=♻️ 自动选择`'));
  if (!autoLine) throw new Error('上游 ACL4SSR 模板缺少 ♻️ 自动选择 策略组');
  const autoParts = splitGroupLine(autoLine);
  if (autoParts.length < 5) throw new Error('上游 ♻️ 自动选择 策略组格式异常');
  autoParts[2] = `(${regionFilters.join('|')})`;
  regionLines[regionLines.indexOf(autoLine)] = `custom_proxy_group=${autoParts.join('`')}`;

  const brandGroupLines = [
    '; 遥测与字节广告拦截组（默认开启，可单独切换为 DIRECT 放行）',
    'custom_proxy_group=🛡️ 遥测拦截`select`[]🛑 全球拦截`[]DIRECT',
    'custom_proxy_group=📺 字节去广告`select`[]🛑 全球拦截`[]DIRECT',
  ];

  const lines = [
    '[custom]',
    `; 模板变体：${outName}`,
    '; 通用 ini 模板（与内核无关）：标准 ACL4SSR 语义，任何支持 mrs 规则集的转换器与 Clash 系内核均可直接使用',
    '; 内核特化优化（smart 策略组、DNS 防泄漏、FlClash 策略组图标、MATCH 归位等）由 dist/concordScriptLite.js 覆写脚本在转换后承担',
    `; 广告强度：${adDesc} + ACL4SSR BanAD/BanProgramAD；遥测与字节广告规则默认全部开启`,
    '; GEOIP：使用 MetaCubeX geoip/private.mrs 与 geoip/cn.mrs，不依赖 mmdb（兼容 FlClash Concord 新内核）',
    '; 自动选择：港/日/新/美四地区合集内的 url-test，避免跨区漂移；策略组图标不写入 ini',
    '; 分流顺序：geoip_private -> LocalAreaNetwork -> UnBan -> push-bypass -> cn-ai-direct -> 广告mrs -> telemetry -> bytedance-ads -> BanAD/BanProgramAD -> google-cn-direct -> SteamCN -> AI服务 -> 海外流媒体 -> Telegram -> ProxyMedia -> ProxyLite -> ChinaDomain -> cn.mrs -> ChinaCompanyIp -> geoip_cn -> FINAL',
    '; 冲突处理：UnBan 与推送白名单在拦截之前；遥测/字节广告在 cn.mrs/ProxyLite 之前；SteamCN 在海外流媒体之前；AI 在 ProxyLite/ChinaDomain 之前；cn.mrs 在 ProxyLite 之后',
    '; 上游来源：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini',
    '',
    ';去广告：支持',
    ';自动测速：支持',
    ';微软分流：不支持',
    ';苹果分流：不支持',
    ';增强中国IP段：不支持',
    ';增强国外GFW：不支持',
    '',
    ...orderedRulesets,
    '',
    ...regionLines,
    ...extraGroups,
    ...brandGroupLines,
    '',
    ...parsed.extraLines,
    'enable_rule_generator=true',
    'overwrite_original_rules=true',
    '',
  ];

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Built ${path.relative(root, outPath)} (${lines.join('\n').length} chars)`);
}

const VARIANTS = [
  { outName: 'ACL4SSR_Online_Mini_MultiCountry.ini', adMode: 'full' },
  { outName: 'ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini', adMode: 'lite' },
];

function cleanupLegacyArtifacts() {
  for (const relativePath of LEGACY_ARTIFACTS) {
    const filePath = path.join(root, relativePath);
    if (fs.existsSync(filePath)) {
      fs.rmSync(filePath);
      console.log(`Removed legacy ${relativePath}`);
    }
  }
}

function buildAllInis() {
  for (const variant of VARIANTS) buildAcl4ssrIniVariant(variant);
}

buildLite();
buildRuleLists();
buildAllInis();
cleanupLegacyArtifacts();
