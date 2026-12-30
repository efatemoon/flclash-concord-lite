import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const patch = fs.readFileSync(path.join(root, 'patch/enhance.js'), 'utf8');

const MIRROR_PREFIX = 'https://gh-proxy.org/';
const REPO_RAW_BASE = 'https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/';
const ICON_BASE = 'https://raw.githubusercontent.com/lishiyaa0/FlClash-icons/main/mihomo/';
// 策略组图标：与组名前缀精确匹配，全取自 mihomo 套件（已逐个校验 URL 存在）
const GROUP_ICONS = {
  '🚀 节点选择': 'select.png',
  '♻️ 自动选择': 'networktest.png',
  '🚀 手动切换': 'all.png',
  '🎯 全球直连': 'direct.png',
  '🛑 全球拦截': 'block.png',
  '🐟 漏网之鱼': 'match.png',
  '🇭🇰 香港节点': 'Hongkong.png',
  '🇯🇵 日本节点': 'Japan_1.png',
  '🇸🇬 狮城节点': 'Singapore.png',
  '🇺🇲 美国节点': 'America.png',
  '🤖 AI服务': '../color/AIA.png',
  '📺 海外流媒体': '../dark/GlobalMedia.png',
  '🛡️ 遥测拦截': '../dark/Hijacking.png',
  '📺 字节去广告': '../color/AdBlack.png',
  // 地区智能选择组：按「地区-智能选择」命名规则生成，用色版 Magic 图标
  '🇭🇰 香港-智能选择': '../color/Magic.png',
  '🇯🇵 日本-智能选择': '../color/Magic.png',
  '🇸🇬 狮城-智能选择': '../color/Magic.png',
  '🇺🇲 美国-智能选择': '../color/Magic.png',
};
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

  // Google 直连白名单：上游 GoogleCN.list 30 条中，2024 后实测仅下列域名在国内可直连。
  // 分三类保留：证书基础设施（crl/ocsp，Chrome 必需低延迟）、下载 CDN（dl/cache.pack，有国内边缘）、
  // 特定服务（recaptcha.net 接入点、mtalk Play 推送 5228 端口直连可达、265.com）。
  // 其余（tools、safebrowsing-cache 等 HTTP 可达但无实际用途）与 .l.google.com 家族（实测被墙）全部改走代理。
  const googleCnDirect = [
    // 证书基础设施：Chrome/系统级校验，直连快且必要
    'crl.pki.goog',
    'ocsp.pki.goog',
    // 下载 CDN：国内有边缘节点
    'dl.google.com',
    'cache.pack.google.com',
    // 特定服务接入点：国内可达
    'recaptcha.net',
    '265.com',
    // Google Play 推送（5228 端口实测国内直连可达，不直连会导致推送延迟/掉线）
    'mtalk.google.com',
    'alt1-mtalk.google.com',
    'alt2-mtalk.google.com',
    'alt3-mtalk.google.com',
    'alt4-mtalk.google.com',
    'alt5-mtalk.google.com',
    'alt6-mtalk.google.com',
    'alt7-mtalk.google.com',
    'alt8-mtalk.google.com',
  ];
  writeRuleList(
    path.join(root, 'dist/rules/google-cn-direct.list'),
    'Google 国内直连白名单（实测直连可达域名，其余 Google 域名走代理）',
    ['基于 ACL4SSR GoogleCN.list 的 2026 年可达性实测裁剪（16 条，原 30 条）'],
    googleCnDirect,
  );
}

function iconSuffix(name) {
  const file = GROUP_ICONS[name];
  if (!file) return '';
  // ../color/x.png 相对 mihomo/ 回退到上级目录解析
  const url = new URL(file, ICON_BASE).href;
  return '`icon:' + url;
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
  // 地区组追加节点级智能选择子组，与地区 url-test 组同节点范围（地区内智能选择），保留原 url-test 供 mihomo 回退
  const regionSmartGroups = [];
  const regionLines = [];
  for (const line of parsed.groups) {
    const parts = line.slice('custom_proxy_group='.length).split('`');
    const [name, type, filter, testUrl, params] = parts;
    if (type !== 'url-test' || name === '♻️ 自动选择') { regionLines.push(line); continue; }
    regionLines.push(line);
    const smartName = name.replace('节点', '-智能选择');
    if (smartName === name) continue;
    regionSmartGroups.push(
      `custom_proxy_group=${smartName}\`smart\`${filter}\`${testUrl}\`${params}\`tolerance:30\`hidden:true`,
    );
  }
  // ♻️ 自动选择改为地区内智能：与地区组同节点正则，避免 url-test 全局测速串区+防泄漏区域漂移
  const autoLine = regionLines.find((l) => l.startsWith('custom_proxy_group=♻️ 自动选择'));
  if (autoLine) {
    const parts = autoLine.slice('custom_proxy_group='.length).split('`');
    const regionPatterns = ['港', 'HK', 'hk', 'Hong Kong', 'HongKong', 'hongkong', '日本', '东京', '大阪', 'JP', 'Japan', '新加坡', '坡', '狮城', 'SG', 'Singapore', '美', '洛杉矶', '圣何塞', '西雅图', '芝加哥', 'US', 'United States'];
    const regionFilter = `(${regionPatterns.join('|')})`;
    const autoIdx = regionLines.indexOf(autoLine);
    regionLines[autoIdx] = `custom_proxy_group=♻️ 自动选择\`smart\`${regionFilter}\`${parts[3]}\`${parts[4]}\`tolerance:30`;
  }

  // 为带图标的组名追加 icon: 前缀参数（订阅转换器会写入 proxy-groups 的 icon 字段）
  const iconizedGroups = [...regionLines, ...regionSmartGroups, ...extraGroups, ...brandGroupLines].map(
    (line) => {
      if (!line.startsWith('custom_proxy_group=')) return line;
      const name = line.slice('custom_proxy_group='.length).split('`')[0];
      const suffix = iconSuffix(name);
      return suffix ? line + suffix : line;
    },
  );

  const lines = [
    '[custom]',
    `; 模板变体：${outName}`,
    '; Concord 内核适配版：规则集统一使用 gh-proxy.org 镜像；GEOIP,LAN 禁用；GEOIP,CN 由 geoip/cn.mrs 替代',
    '; 广告强度：' + adDesc + '；品牌专项：' + brandDesc + '；测速：地区组内 smart 智能选择（节点范围与地区组一致），url-test 为 mihomo 兼容回退',
    '; 图标：策略组图标来自 lishiyaa0/FlClash-icons（mihomo 套件），仅影响面板显示，可整行删除后不影响分流',
    '; 分流顺序：私有直连 -> UnBan 放行 -> 广告/遥测拦截 -> Google白名单(仅实测可直连)/SteamCN 直连 -> AI服务/海外流媒体代理 -> Telegram/ProxyMedia/ProxyLite 代理 -> ChinaDomain/cn.mrs/ChinaCompanyIp/geoip-cn 直连 -> FINAL 漏网之鱼',
    '; Google 处理：不用上游 GoogleCN.list（其 30 条中过半已直连不可达），改用自建 google-cn-direct.list（16 条实测可达：证书/下载CDN/Play推送/recaptcha），其余 Google 域名全部走代理',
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
    ...iconizedGroups,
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
