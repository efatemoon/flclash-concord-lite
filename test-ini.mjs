import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const VARIANTS = [
  ['ACL4SSR_Online_Mini_MultiCountry.ini', { adMode: 'full', includeBrand: true }],
  ['ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini', { adMode: 'lite', includeBrand: true }],
  ['ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini', { adMode: 'full', includeBrand: false }],
  ['ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini', { adMode: 'lite', includeBrand: false }],
];
for (const [fileName, opts] of VARIANTS) {
  verifyIni(fileName, opts);
}
verifyRuleLists();
console.log('All INI tests passed');

function verifyIni(fileName, { adMode, includeBrand }) {
const ini = fs.readFileSync(path.join(root, 'dist', fileName), 'utf8');
const lines = ini.split(/\r?\n/).map((l) => l.trim());
const activeRulesetLines = lines.filter((l) => l.startsWith('ruleset='));
const groupLines = lines.filter((l) => l.startsWith('custom_proxy_group='));

// 1. 必需规则集存在且无重复 URL
const alwaysExpected = [
  'efatemoon/flclash-concord-lite/main/dist/rules/cn-ai-direct.list',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-entertainment.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs',
];
const optionalExpected = [
  ['privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs', adMode === 'full'],
  ['Cats-Team/AdRules/main/adrules-mihomo.mrs', adMode === 'lite'],
  ['efatemoon/flclash-concord-lite/main/dist/rules/huawei-telemetry.list', includeBrand],
  ['efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list', includeBrand],
];
for (const expected of alwaysExpected) {
  const count = activeRulesetLines.filter((l) => l.includes(expected)).length;
  assert.equal(count, 1, `${fileName}: 规则集应出现且仅出现一次: ${expected}, 实际 ${count}`);
}
for (const [expected, shouldHave] of optionalExpected) {
  const count = activeRulesetLines.filter((l) => l.includes(expected)).length;
  if (shouldHave) assert.equal(count, 1, `${fileName}: 缺少规则集 ${expected}`);
  else assert.equal(count, 0, `${fileName}: 不应包含规则集 ${expected}`);
}

// 2. 所有 URL 规则集使用 gh-proxy 镜像，无重复 URL
const urls = [];
for (const line of activeRulesetLines) {
  if (!line.includes('https://')) continue;
  const url = line.slice(line.indexOf('http'));
  assert.ok(
    url.startsWith('https://gh-proxy.org/https://raw.githubusercontent.com/'),
    `规则集 URL 应使用 gh-proxy 镜像: ${url}`,
  );
  urls.push(url);
}
const minUrls = 17 + (includeBrand ? 2 : 0);
assert.equal(urls.length, minUrls, `${fileName}: 应有 ${minUrls} 个 URL 规则集，实际 ${urls.length}`);
assert.equal(new Set(urls).size, urls.length, '不应有重复的规则集 URL');
assert.ok(!urls.some((u) => u.includes('GoogleCN.list')), '不应再引用上游 GoogleCN.list（已由自建 google-cn-direct 替代）');
assert.ok(urls.some((u) => u.includes('google-cn-direct.list')), '应引用自建 google-cn-direct.list');

// 3. 顺序与冲突处理断言
const findIdx = (needle) => activeRulesetLines.findIndex((l) => l.includes(needle));
const orderedNeedles = [
  'LocalAreaNetwork.list',
  'UnBan.list',
  'cn-ai-direct.list',
  ...(adMode === 'full' ? ['mihomo.mrs'] : ['adrules-mihomo.mrs']),
  ...(includeBrand ? ['huawei-telemetry.list', 'bytedance-ads.list'] : []),
  'BanAD.list',
  'BanProgramAD.list',
  'google-cn-direct.list',
  'SteamCN.list',
  'category-ai-!cn.mrs',
  'category-entertainment.mrs',
  'Telegram.list',
  'ProxyMedia.list',
  'ProxyLite.list',
  'ChinaDomain.list',
  'geosite/cn.mrs',
  'ChinaCompanyIp.list',
  'geoip/cn.mrs',
];
let prev = -1;
for (const needle of orderedNeedles) {
  const idx = findIdx(needle);
  assert.ok(idx > prev, `规则顺序异常: ${needle} (idx=${idx}, prev=${prev})`);
  prev = idx;
}
assert.ok(findIdx('cn-ai-direct.list') < findIdx(adMode === 'full' ? 'mihomo.mrs' : 'adrules-mihomo.mrs'), `${fileName}: 国产 AI 直连必须在广告拦截之前`);
assert.ok(findIdx('cn-ai-direct.list') < findIdx('category-ai-!cn.mrs'), `${fileName}: 国产 AI 直连必须在海外 AI 代理之前`);
assert.ok(findIdx('UnBan.list') < findIdx('BanAD.list'), `${fileName}: UnBan 必须在拦截规则集之前`);
if (includeBrand) {
  assert.ok(findIdx('UnBan.list') < findIdx('huawei-telemetry.list'), `${fileName}: UnBan 必须在华为遥测规则集之前`);
  assert.ok(findIdx('huawei-telemetry.list') < findIdx('geosite/cn.mrs'), `${fileName}: 华为遥测必须在 cn.mrs 之前`);
  assert.ok(findIdx('bytedance-ads.list') < findIdx('geosite/cn.mrs'), `${fileName}: 字节广告必须在 cn.mrs 之前`);
}
assert.ok(findIdx('SteamCN.list') < findIdx('category-entertainment.mrs'), `${fileName}: SteamCN 必须在 category-entertainment 之前`);
assert.ok(findIdx('category-ai-!cn.mrs') < findIdx('ProxyLite.list'), `${fileName}: AI 必须在 ProxyLite 之前`);
if (adMode === 'full') assert.ok(findIdx('mihomo.mrs') < findIdx('geosite/cn.mrs'), `${fileName}: anti-AD 必须在 cn.mrs 之前`);
else assert.ok(findIdx('adrules-mihomo.mrs') < findIdx('geosite/cn.mrs'), `${fileName}: AdRules 必须在 cn.mrs 之前`);
assert.ok(findIdx('ProxyLite.list') < findIdx('geosite/cn.mrs'), 'cn.mrs 必须在 ProxyLite 之后');
assert.ok(activeRulesetLines[activeRulesetLines.length - 1].endsWith('[]FINAL'), `${fileName}: FINAL 应为最后一条有效规则`);

// 4. GEOIP,LAN / GEOIP,CN 必须保持注释
assert.ok(!activeRulesetLines.some((l) => l.includes('GEOIP,LAN')), `${fileName}: GEOIP,LAN 必须保持注释`);
assert.ok(!activeRulesetLines.some((l) => l.includes('GEOIP,CN')), `${fileName}: GEOIP,CN 必须保持注释，由 geoip/cn.mrs 替代`);
assert.ok(ini.includes(';ruleset=🎯 全球直连,[]GEOIP,LAN'));
assert.ok(ini.includes(';ruleset=🎯 全球直连,[]GEOIP,CN'));

// 5. 策略组：原 10 个 + AI服务 + 海外流媒体 = 12 个；带品牌变体另加 2 个专项组；全部变体为 4 个地区组各加 1 个 Concord smart 智能选择组
const expectedGroups = 12 + (includeBrand ? 2 : 0) + 4;
assert.equal(groupLines.length, expectedGroups, `应有 ${expectedGroups} 个策略组，实际 ${groupLines.length}`);
const groupMap = new Map(groupLines.map((l) => {
  const parts = l.slice('custom_proxy_group='.length).split('`');
  return [parts[0], parts];
}));
for (const name of ['🚀 节点选择', '🚀 手动切换', '♻️ 自动选择', '🎯 全球直连', '🛑 全球拦截', '🐟 漏网之鱼', '🇭🇰 香港节点', '🇯🇵 日本节点', '🇸🇬 狮城节点', '🇺🇲 美国节点', '🤖 AI服务', '📺 海外流媒体']) {
  assert.ok(groupMap.has(name), `缺少策略组: ${name}`);
}
const aiGroup = groupMap.get('🤖 AI服务');
assert.equal(aiGroup[1], 'select');
assert.equal(aiGroup[2], '[]🇺🇲 美国节点', 'AI 组默认应选美国节点防泄露');
assert.ok(!aiGroup.join('`').includes('DIRECT') && !aiGroup.join('`').includes('香港'), 'AI 组不应包含 DIRECT 或香港');
const mediaGroup = groupMap.get('📺 海外流媒体');
assert.equal(mediaGroup[1], 'select');
assert.equal(mediaGroup[2], '[]🚀 节点选择');
assert.ok(!mediaGroup.join('`').includes('DIRECT'), '海外流媒体组不应包含 DIRECT');

// 5.1 Concord smart 智能选择组：4 个地区组各配 1 个，隐藏且与地区组同节点范围（地区内选路）
for (const [base, pattern] of [
  ['🇭🇰 香港节点', '(港|HK|hk|Hong Kong|HongKong|hongkong)'],
  ['🇯🇵 日本节点', '(日本|川日|东京|大阪|泉日|埼玉|沪日|深日|[^-]日|JP|Japan)'],
  ['🇸🇬 狮城节点', '(新加坡|坡|狮城|SG|Singapore)'],
  ['🇺🇲 美国节点', '(美|波特兰|达拉斯|俄勒冈|凤凰城|费利蒙|硅谷|拉斯维加斯|洛杉矶|圣何塞|圣克拉拉|西雅图|芝加哥|US|United States)'],
]) {
  const smartName = base.replace('节点', '-智能选择');
  const smart = groupMap.get(smartName);
  assert.ok(smart, `缺少 smart 智能选择组: ${smartName}`);
  assert.equal(smart[1], 'smart', `${smartName} 应为 smart 类型`);
  assert.equal(smart[2], pattern, `${smartName} 节点范围应与地区组一致`);
  assert.ok(smart.join('`').includes('hidden:true'), `${smartName} 应隐藏`);
}

// 5.2 品牌专项组：带品牌变体存在且可选 DIRECT，规则集指向专项组
if (includeBrand) {
  const teleGroup = groupMap.get('🛡️ 遥测拦截');
  const byteGroup = groupMap.get('📺 字节去广告');
  assert.ok(teleGroup && byteGroup, '带品牌变体应有遥测拦截与字节去广告组');
  assert.ok(teleGroup.join('`').includes('[]DIRECT'), '遥测拦截组应可切换 DIRECT');
  assert.ok(byteGroup.join('`').includes('[]DIRECT'), '字节去广告组应可切换 DIRECT');
  const teleIdx = activeRulesetLines.findIndex((l) => l.includes('huawei-telemetry.list'));
  const byteIdx = activeRulesetLines.findIndex((l) => l.includes('bytedance-ads.list'));
  assert.ok(activeRulesetLines[teleIdx].startsWith('ruleset=🛡️ 遥测拦截,'), '华为遥测规则集应指向专项组');
  assert.ok(activeRulesetLines[byteIdx].startsWith('ruleset=📺 字节去广告,'), '字节广告规则集应指向专项组');
} else {
  assert.ok(!groupMap.has('🛡️ 遥测拦截') && !groupMap.has('📺 字节去广告'), '无品牌变体不应有专项组');
  const teleIdx = activeRulesetLines.findIndex((l) => l.includes('huawei-telemetry.list'));
  assert.equal(teleIdx, -1, '无品牌变体不应有华为遥测规则集');
}

// 5.3 图标后缀：所有有图标映射的组都必须带 icon: 参数，指向 lishiyaa0/FlClash-icons
for (const [name, parts] of groupMap) {
  const isSmart = parts[1] === 'smart';
  const iconParam = parts.find((p) => p.startsWith('icon:'));
  if (isSmart && name.endsWith('-智能选择')) {
    assert.ok(iconParam && iconParam === 'icon:https://raw.githubusercontent.com/lishiyaa0/FlClash-icons/main/color/Magic.png', `${name} 智能选择组应用 Magic 图标`);
  } else {
    assert.ok(iconParam, `${name} 应带 icon 图标参数`);
    assert.ok(iconParam.startsWith('icon:https://raw.githubusercontent.com/lishiyaa0/FlClash-icons/main/'), `${name} 图标应指向 FlClash-icons 仓库`);
  }
}

// 5.4 自动选择：smart 类型且节点范围为多地区合集（非全部节点，防跨区漂移）
const auto = groupMap.get('♻️ 自动选择');
assert.equal(auto[1], 'smart', '自动选择应为 smart 类型');
assert.ok(auto[2].includes('Hong Kong') && auto[2].includes('Singapore'), '自动选择节点范围应覆盖各地区');
assert.notEqual(auto[2], '.*', '自动选择不应引用全部节点');
assert.ok(!auto.join('`').includes('hidden:true'), '自动选择应显示在面板');

// 6. 生成的专项规则集文件校验
}

function verifyRuleLists() {
const huaweiList = fs.readFileSync(path.join(root, 'dist/rules/huawei-telemetry.list'), 'utf8');
const byteList = fs.readFileSync(path.join(root, 'dist/rules/bytedance-ads.list'), 'utf8');
for (const [label, content, mustHave] of [
  ['huawei-telemetry.list', huaweiList, ['DOMAIN-SUFFIX,ad.hicloud.com', 'DOMAIN-SUFFIX,metrics.data.hicloud.com', 'DOMAIN-SUFFIX,ads-drcn.platform.hihonorcloud.com']],
  ['bytedance-ads.list', byteList, ['DOMAIN-SUFFIX,pangle.io', 'DOMAIN-SUFFIX,novelapp.ixigua.com', 'DOMAIN-SUFFIX,byteorge.com', 'DOMAIN-SUFFIX,pangolin-sdk-toutiao.com']],
]) {
  const active = content.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  assert.ok(active.length > 100, `${label} 规则数过少: ${active.length}`);
  for (const line of active) {
    assert.match(line, /^DOMAIN-SUFFIX,[a-z0-9.-]+$/, `${label} 存在非法规则行: ${line}`);
  }
  assert.equal(new Set(active).size, active.length, `${label} 不应有重复规则`);
  for (const needle of mustHave) {
    assert.ok(active.includes(needle), `${label} 缺少关键规则: ${needle}`);
  }
}
}
