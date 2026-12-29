import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const ini = fs.readFileSync(path.join(root, 'dist/ACL4SSR_Online_Mini_MultiCountry.ini'), 'utf8');
const lines = ini.split(/\r?\n/).map((l) => l.trim());
const activeRulesetLines = lines.filter((l) => l.startsWith('ruleset='));
const groupLines = lines.filter((l) => l.startsWith('custom_proxy_group='));

// 1. 5 个用户提供的 mrs 规则集 + 2 个本仓库自动更新规则集全部存在，无重复 URL
const expectedRulesets = [
  'privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs',
  'efatemoon/flclash-concord-lite/main/dist/rules/huawei-telemetry.list',
  'efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-entertainment.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
  'MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs',
];
for (const expected of expectedRulesets) {
  const count = activeRulesetLines.filter((l) => l.includes(expected)).length;
  assert.equal(count, 1, `规则集应出现且仅出现一次: ${expected}, 实际 ${count}`);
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
assert.equal(urls.length, 18, `应有 18 个 URL 规则集，实际 ${urls.length}`);
assert.equal(new Set(urls).size, urls.length, '不应有重复的规则集 URL');

// 3. 顺序与冲突处理断言
const findIdx = (needle) => activeRulesetLines.findIndex((l) => l.includes(needle));
const orderedNeedles = [
  'LocalAreaNetwork.list',
  'UnBan.list',
  'mihomo.mrs',
  'huawei-telemetry.list',
  'bytedance-ads.list',
  'BanAD.list',
  'BanProgramAD.list',
  'GoogleCN.list',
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
assert.ok(findIdx('UnBan.list') < findIdx('huawei-telemetry.list'), 'UnBan 必须在华为遥测规则集之前');
assert.ok(findIdx('UnBan.list') < findIdx('bytedance-ads.list'), 'UnBan 必须在字节广告规则集之前');
assert.ok(findIdx('huawei-telemetry.list') < findIdx('geosite/cn.mrs'), '华为遥测必须在 cn.mrs 之前');
assert.ok(findIdx('bytedance-ads.list') < findIdx('geosite/cn.mrs'), '字节广告必须在 cn.mrs 之前');
assert.ok(findIdx('SteamCN.list') < findIdx('category-entertainment.mrs'), 'SteamCN 必须在 category-entertainment 之前');
assert.ok(findIdx('category-ai-!cn.mrs') < findIdx('ProxyLite.list'), 'AI 必须在 ProxyLite 之前');
assert.ok(findIdx('mihomo.mrs') < findIdx('geosite/cn.mrs'), 'anti-AD 必须在 cn.mrs 之前');
assert.ok(findIdx('ProxyLite.list') < findIdx('geosite/cn.mrs'), 'cn.mrs 必须在 ProxyLite 之后');
assert.ok(activeRulesetLines[activeRulesetLines.length - 1].endsWith('[]FINAL'), 'FINAL 应为最后一条有效规则');

// 4. GEOIP,LAN / GEOIP,CN 必须保持注释
assert.ok(!activeRulesetLines.some((l) => l.includes('GEOIP,LAN')), 'GEOIP,LAN 必须保持注释');
assert.ok(!activeRulesetLines.some((l) => l.includes('GEOIP,CN')), 'GEOIP,CN 必须保持注释，由 geoip/cn.mrs 替代');
assert.ok(ini.includes(';ruleset=🎯 全球直连,[]GEOIP,LAN'));
assert.ok(ini.includes(';ruleset=🎯 全球直连,[]GEOIP,CN'));

// 5. 策略组：原 10 个 + AI服务 + 海外流媒体 = 12 个
assert.equal(groupLines.length, 12, `应有 12 个策略组，实际 ${groupLines.length}`);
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

// 6. 生成的专项规则集文件校验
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

// 7. 开关配置保留
assert.ok(lines.includes('enable_rule_generator=true'));
assert.ok(lines.includes('overwrite_original_rules=true'));

console.log('All INI tests passed');
