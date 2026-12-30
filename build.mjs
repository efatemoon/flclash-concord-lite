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
  cnIp: 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs',
};

function mirrorUrl(url) {
  if (url.startsWith('https://gh-proxy.org/')) return url;
  if (url.startsWith('https://raw.githubusercontent.com/')) return MIRROR_PREFIX + url;
  return url;
}

function buildLite() {
  const upstreamPath = path.join(root, 'upstream/concordScriptLite.js');
  const outPath = path.join(root, 'dist/concordScriptLite.js');
  const upstream = fs.readFileSync(upstreamPath, 'utf8');

  const mainRe = /\bfunction\s+main\s*\(\s*config\s*\)\s*\{/g;
  const matches = upstream.match(mainRe) || [];
  if (matches.length !== 1) {
    throw new Error(`上游脚本应恰好包含 1 处 function main(config) 定义，实际找到 ${matches.length} 处`);
  }

  const renamed = upstream.replace(
    /\bfunction\s+main\s*\(\s*config\s*\)\s*\{/,
    'function __upstreamMain(config) {',
  );

  const output = [
    '// 自动生成文件：由 upstream/concordScriptLite.js + patch/enhance.js + config.json 构建，请勿直接手改。',
    `const ENHANCEMENT_OPTIONS = ${JSON.stringify(config, null, 2)};`,
    '',
    renamed.trimEnd(),
    '',
    '// === 增强层 ===',
    patch.trim(),
    '',
    'function main(config) {',
    '  return applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS);',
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
    const domain = line.replace(/^\|\|/, '').replace(/\^$/, '').replace(/^\*\./, '').replace(/^\+\./, '').replace(/^\./, '');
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

  const brandRulesets = includeBrand
    ? [
        rulesetLine('🛑 全球拦截', huaweiUrl),
        rulesetLine('🛑 全球拦截', bytedanceUrl),
      ]
    : [];
  const adRulesets = adMode === 'full'
    ? [rulesetLine('🛑 全球拦截', mirrorUrl(MRS_RULESETS.antiAd))]
    : [rulesetLine('🛑 全球拦截', mirrorUrl(MRS_RULESETS.adRules))];
  const adDesc = adMode === 'full' ? 'anti-AD 全量' : 'AdRules 轻量';
  const brandDesc = includeBrand ? '华为/荣耀遥测 + 字节广告' : '不含品牌专项规则';

  const orderedRulesets = [
    rulesetLine('🎯 全球直连', getUrl('LocalAreaNetwork.list')),
    rulesetLine('🎯 全球直连', getUrl('UnBan.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(`${REPO_RAW_BASE}dist/rules/cn-ai-direct.list`)),
    ...adRulesets,
    ...brandRulesets,
    rulesetLine('🛑 全球拦截', getUrl('BanAD.list')),
    rulesetLine('🛑 全球拦截', getUrl('BanProgramAD.list')),
    rulesetLine('🎯 全球直连', getUrl('GoogleCN.list')),
    rulesetLine('🎯 全球直连', getUrl('SteamCN.list')),
    rulesetLine('🤖 AI服务', mirrorUrl(MRS_RULESETS.ai)),
    rulesetLine('📺 海外流媒体', mirrorUrl(MRS_RULESETS.entertainment)),
    rulesetLine('🚀 节点选择', getUrl('Telegram.list')),
    rulesetLine('📺 海外流媒体', getUrl('ProxyMedia.list')),
    rulesetLine('🚀 节点选择', getUrl('ProxyLite.list')),
    rulesetLine('🎯 全球直连', getUrl('ChinaDomain.list')),
    rulesetLine('🎯 全球直连', mirrorUrl(MRS_RULESETS.cn)),
    rulesetLine('🎯 全球直连', getUrl('ChinaCompanyIp.list')),
    '; Concord GEOIP 仅读 mmdb，不支持 LAN；私有 IP 已由 LocalAreaNetwork.list 覆盖',
    ';ruleset=🎯 全球直连,[]GEOIP,LAN',
    '; GEOIP,CN 已由下方 geoip/cn.mrs 覆盖，避免重复匹配与 mmdb 依赖',
    ';ruleset=🎯 全球直连,[]GEOIP,CN',
    rulesetLine('🎯 全球直连', mirrorUrl(MRS_RULESETS.cnIp)),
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

  const lines = [
    '[custom]',
    `; 模板变体：${outName}`,
    '; Concord 内核适配版：规则集统一使用 gh-proxy.org 镜像；GEOIP,LAN 禁用；GEOIP,CN 由 geoip/cn.mrs 替代',
    '; 广告强度：' + adDesc + '；品牌专项：' + brandDesc,
    '; 分流顺序：私有直连 -> UnBan 放行 -> 广告/遥测拦截 -> GoogleCN/SteamCN 直连 -> AI服务/海外流媒体代理 -> Telegram/ProxyMedia/ProxyLite 代理 -> ChinaDomain/cn.mrs/ChinaCompanyIp/geoip-cn 直连 -> FINAL 漏网之鱼',
    '; 冲突处理：UnBan 在广告/遥测拦截前；品牌专项与拦截规则集在 cn.mrs/ProxyLite 前；SteamCN 在 category-entertainment 前；AI 在 ProxyLite/ChinaDomain 前；cn.mrs 在 ProxyLite 后；GEOIP,CN 由 geoip/cn.mrs 去重替代',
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
    ...parsed.groups,
    ...extraGroups,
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
