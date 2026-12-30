import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const patch = fs.readFileSync(path.join(root, 'patch/enhance.js'), 'utf8');

const MIRROR_PREFIX = 'https://gh-proxy.org/';
const REPO_RAW_BASE = 'https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/';
const MRS_RULESETS = {
  antiAd: 'https://raw.githubusercontent.com/privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs',
  adRules: 'https://raw.githubusercontent.com/Cats-Team/AdRules/main/adrules-mihomo.mrs',
  ai: 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs',
  entertainment: 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-entertainment.mrs',
  cn: 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
};

function mirrorUrl(url) {
  if (url.startsWith('https://gh-proxy.org/')) return url;
  if (url.startsWith('https://raw.githubusercontent.com/')) return MIRROR_PREFIX + url;
  return url;
}

function buildLite() {
  const outPath = path.join(root, 'dist/concordScriptLite.js');
  const output = [
    '// 自动生成文件：由 patch/enhance.js + config.json 构建，请勿直接手改。',
    `const ENHANCEMENT_OPTIONS = ${JSON.stringify(config, null, 2)};`,
    '',
    patch.trim(),
    '',
    'function main(config) {',
    '  return applyConcordEnhancements(config, ENHANCEMENT_OPTIONS);',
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
    const domain = stripped.replace(/^\|\|/, '').replace(/\^$/, '').replace(/^\*\./, '').replace(/^\+\./, '').replace(/^\./, '');
    if (/^[a-z0-9.-]+$/.test(domain) && domain.includes('.')) domains.add(domain);
  }
  return domains;
}

function writeRuleList(outPath, title, sources, domains) {
  const sorted = [...domains].sort();
  const lines = [
    `# ${title}`,
    `# 自动生成，请勿直接手改；由以下来源合并去重生成，共 ${sorted.length} 条`,
    ...sources.map((s) => `# 来源：${s}`),
    ...sorted.map((d) => `DOMAIN-SUFFIX,${d}`),
    '',
  ];
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Built ${path.relative(root, outPath)} (${sorted.length} rules)`);
}

function buildRuleLists() {
  const huaweiSources = [
    'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt',
    'sources/huawei-telemetry-extra.txt',
  ];
  const huaweiDomains = new Set();
  for (const d of readDomainLines(path.join(root, 'upstream/hagezi-huawei-onlydomains.txt'))) huaweiDomains.add(d);
  for (const d of readDomainLines(path.join(root, 'sources/huawei-telemetry-extra.txt'))) huaweiDomains.add(d);
  writeRuleList(
    path.join(root, 'dist/rules/huawei-telemetry.list'),
    '华为/荣耀系统遥测与广告拦截规则集',
    huaweiSources,
    huaweiDomains,
  );

  const cnAiSources = [
    'sources/cn-ai-direct.txt',
  ];
  const cnAiDomains = new Set();
  for (const d of readDomainLines(path.join(root, 'sources/cn-ai-direct.txt'))) cnAiDomains.add(d);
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
  for (const d of readDomainLines(path.join(root, 'upstream/hagezi-tiktok-extended-onlydomains.txt'))) byteDomains.add(d);
  for (const d of readDomainLines(path.join(root, 'sources/bytedance-ads-extra.txt'))) byteDomains.add(d);
  writeRuleList(
    path.join(root, 'dist/rules/bytedance-ads.list'),
    '抖音/红果/番茄广告与追踪拦截规则集',
    byteSources,
    byteDomains,
  );

  const pushSources = ['sources/push-bypass.txt'];
  const pushDomains = new Set();
  for (const d of readDomainLines(path.join(root, 'sources/push-bypass.txt'))) pushDomains.add(d);
  writeRuleList(
    path.join(root, 'dist/rules/push-bypass.list'),
    '推送通知域名直连白名单（避免误拦截推送导致消息延迟/丢失）',
    pushSources,
    pushDomains,
  );

  // Google 直连白名单：以上游 GoogleCN.list（12h 自动同步）为主，仅剔除 2026-12-30 本机逐一实测确认失效的 5 条：
  // 2mdn.net / googletagservices.com / settings.crashlytics.com（DNS 无法解析，且 2mdn 为广告联盟）；
  // toolbarqueries.google.com / tools.l.google.com（443 连接超时，直连会拖慢请求）。
  // 其余条目（含证书 crl/ocsp.pki.goog、下载 dl/cache.pack.google.com、mtalk* 5228 推送、recaptcha.net、
  // dl.l.google.com、tools.google.com、safebrowsing-cache.google.com 等）经实测可达，随上游更新自动生效。
  const googleCnExcluded = new Set([
    '2mdn.net',
    'googletagservices.com',
    'settings.crashlytics.com',
    'toolbarqueries.google.com',
    'tools.l.google.com',
  ]);
  const googleCnDomains = new Set();
  for (const d of readDomainLines(path.join(root, 'upstream/GoogleCN.list'))) {
    if (!googleCnExcluded.has(d)) googleCnDomains.add(d);
  }
  writeRuleList(
    path.join(root, 'dist/rules/google-cn-direct.list'),
    'Google 国内直连白名单（上游 GoogleCN.list 同步裁剪，其余 Google 域名走代理）',
    [
      '上游：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list（12h 自动同步）',
      `剔除 2026-12-30 实测失效：${[...googleCnExcluded].join(', ')}`,
    ],
    googleCnDomains,
  );

  // 直连域名的 DNS 解析列表（behavior: domain + yaml payload），供 FlClash+Concord 脚本在 nameserver-policy 里指向国内 DoH；
  // 避免 Google CN/国产 AI/推送等直连域名被代理侧境外 DNS 解析出国境 IP 导致直连超时或变慢。
  const directDnsDomains = new Set([...googleCnDomains, ...cnAiDomains, ...pushDomains]);
  // 合并上游直连规则集的域名，保证所有直连域名 DNS 都走国内 DoH（不把直连域名拿去代理侧境外解析）
  for (const file of ['UnBan.list', 'ChinaDomain.list', 'SteamCN.list']) {
    for (const d of readDomainLines(path.join(root, 'upstream', file))) directDnsDomains.add(d);
  }
  const directDnsLines = [
    '# 直连域名 DNS 解析列表（供覆写脚本 nameserver-policy 引用；behavior: domain 的 yaml payload）',
    `# 自动生成，请勿直接手改；来自 google-cn-direct / cn-ai-direct / push-bypass 与 ACL4SSR UnBan/ChinaDomain/SteamCN，共 ${directDnsDomains.size} 条`,
    'payload:',
    ...[...directDnsDomains].sort().map((d) => `  - '+.${d}'`),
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

function buildAcl4ssrIniVariant(variant) {
  const { outName, adMode, includeBrand } = variant;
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
  const huaweiUrl = mirrorUrl(`${REPO_RAW_BASE}dist/rules/huawei-telemetry.list`);
  const bytedanceUrl = mirrorUrl(`${REPO_RAW_BASE}dist/rules/bytedance-ads.list`);
  const brandRulesetTargets = includeBrand
    ? { huawei: '🛡️ 遥测拦截', bytedance: '📺 字节去广告' }
    : { huawei: '🛑 全球拦截', bytedance: '🛑 全球拦截' };

  const brandRulesets = includeBrand
    ? [
        rulesetLine(brandRulesetTargets.huawei, huaweiUrl),
        rulesetLine(brandRulesetTargets.bytedance, bytedanceUrl),
      ]
    : [];
  const adRulesets = adMode === 'full'
    ? [rulesetLine('🛑 全球拦截', mirrorUrl(MRS_RULESETS.antiAd))]
    : [rulesetLine('🛑 全球拦截', mirrorUrl(MRS_RULESETS.adRules))];
  const adDesc = adMode === 'full' ? 'anti-AD 全量' : 'AdRules 轻量';
  const brandDesc = includeBrand ? '华为/荣耀遥测 + 字节广告' : '不含品牌专项规则';
  const brandGroupLines = includeBrand
    ? [
        '; 品牌专项组（可单独切换为 DIRECT）',
        'custom_proxy_group=🛡️ 遥测拦截`select`[]🛑 全球拦截`[]DIRECT',
        'custom_proxy_group=📺 字节去广告`select`[]🛑 全球拦截`[]DIRECT',
      ]
    : [];

  const orderedRulesets = [
    rulesetLine('🎯 全球直连', getUrl('LocalAreaNetwork.list')),
    rulesetLine('🎯 全球直连', getUrl('UnBan.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/push-bypass.list`)),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/cn-ai-direct.list`)),
    ...adRulesets,
    ...brandRulesets,
    rulesetLine('🛑 全球拦截', getUrl('BanAD.list')),
    rulesetLine('🛑 全球拦截', getUrl('BanProgramAD.list')),
    // Google 直连白名单：仅保留实测直连可达且必要的（见下表），其余全走代理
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
    rulesetLine('🎯 全球直连', '[]GEOIP,CN'),
    rulesetLine(parsed.finalGroup, '[]FINAL'),
  ];

  const existingGroupNames = new Set(
    parsed.groups.map((line) => line.slice('custom_proxy_group='.length).split('`')[0]),
  );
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
  const regionLines = [...parsed.groups];
  // ♻️ 自动选择：限定港日新美四地区内 url-test，避免全局测速串区与跨区漂移
  const autoLine = regionLines.find((l) => l.startsWith('custom_proxy_group=♻️ 自动选择'));
  if (autoLine) {
    const parts = autoLine.slice('custom_proxy_group='.length).split('`');
    const regionPatterns = ['港', 'HK', 'hk', 'Hong Kong', 'HongKong', 'hongkong', '日本', '东京', '大阪', 'JP', 'Japan', '新加坡', '坡', '狮城', 'SG', 'Singapore', '美', '洛杉矶', '圣何塞', '西雅图', '芝加哥', 'US', 'United States'];
    const regionFilter = `(${regionPatterns.join('|')})`;
    const autoIdx = regionLines.indexOf(autoLine);
    regionLines[autoIdx] = `custom_proxy_group=♻️ 自动选择\`url-test\`${regionFilter}\`${parts[3]}\`${parts[4]}`;
  }

  const lines = [
    '[custom]',
    `; 模板变体：${outName}`,
    '; 通用 ini 模板（与内核无关）：规则集、策略组保持标准 ACL4SSR 语义，任何支持 mrs 规则集的订阅转换器与 Clash 系内核均可直接使用',
    '; 内核特化优化（GEOIP→mrs、smart 策略组、DNS 防泄漏、FlClash 策略组图标、MATCH 规则归位等）由 dist/concordScriptLite.js 覆写脚本在转换后承担',
    '; 广告强度：' + adDesc + '；品牌专项：' + brandDesc + '；自动测速为港日新美四地区内的 url-test',
    '; 策略组图标不写在 ini 中（非标准字段会被部分转换器丢弃或误解析），由覆写脚本按组名写入 FlClash 的 icon 字段',
    '; 分流顺序：私有直连 -> UnBan/推送放行 -> 广告/遥测拦截 -> Google白名单(仅实测可直连)/SteamCN 直连 -> AI服务/海外流媒体代理 -> Telegram/ProxyMedia/ProxyLite 代理 -> ChinaDomain/cn.mrs/ChinaCompanyIp/GEOIP-CN 直连 -> FINAL 漏网之鱼',
    '; Google 处理：上游 GoogleCN.list 每 12h 自动同步，仅剔除 5 条 2026-12-30 实测失效域名（2mdn.net/googletagservices.com/settings.crashlytics.com/toolbarqueries.google.com/tools.l.google.com），其余随上游更新；未在 Google 直连表内的 Google 域名全部走代理',
    '; 冲突处理：UnBan 与推送白名单在广告/遥测拦截前；品牌专项与拦截规则集在 cn.mrs/ProxyLite 前；SteamCN 在 category-entertainment 前；AI 在 ProxyLite/ChinaDomain 前；cn.mrs 在 ProxyLite 后',
    adMode === 'full'
      ? '; 上游来源：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini'
      : '; 上游来源：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini；本变体用 AdRules mrs 替代 anti-AD mrs 作为广告拦截源',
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
  { outName: 'ACL4SSR_Online_Mini_MultiCountry.ini', adMode: 'full', includeBrand: true, label: '全量去广告 + 华为/荣耀/字节专项' },
  { outName: 'ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini', adMode: 'lite', includeBrand: true, label: '轻量去广告 + 华为/荣耀/字节专项' },
  { outName: 'ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini', adMode: 'full', includeBrand: false, label: '全量去广告，不含品牌专项' },
  { outName: 'ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini', adMode: 'lite', includeBrand: false, label: '轻量去广告，不含品牌专项' },
];

function buildAllInis() {
  for (const variant of VARIANTS) buildAcl4ssrIniVariant(variant);
}

buildLite();
buildRuleLists();
buildAllInis();
