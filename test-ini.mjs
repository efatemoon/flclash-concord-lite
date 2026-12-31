import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const VARIANTS = [
  ['ACL4SSR_Online_Mini_MultiCountry.ini', { adMode: 'full' }],
  ['ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini', { adMode: 'lite' }],
];

// 只允许产出两个模板，且旧版单品牌规则集已移除
const distInis = fs
  .readdirSync(path.join(root, 'dist'))
  .filter((name) => name.endsWith('.ini'))
  .sort();
assert.deepEqual(
  distInis,
  VARIANTS.map(([name]) => name).sort(),
  'dist/ 应只包含全量广告过滤与轻量广告过滤两个模板',
);
assert.ok(!fs.existsSync(path.join(root, 'dist/rules/huawei-telemetry.list')), '旧单品牌规则集应已移除');

for (const [fileName, opts] of VARIANTS) {
  verifyIni(fileName, opts);
}
verifyRuleLists();
console.log('All INI tests passed');

function verifyIni(fileName, { adMode }) {
  const ini = fs.readFileSync(path.join(root, 'dist', fileName), 'utf8');
  const lines = ini.split(/\r?\n/).map((l) => l.trim());
  const activeRulesetLines = lines.filter((l) => l.startsWith('ruleset='));
  const groupLines = lines.filter((l) => l.startsWith('custom_proxy_group='));

  // 1. 必需规则集存在且无重复 URL
  const alwaysExpected = [
    'MetaCubeX/meta-rules-dat/meta/geo/geoip/private.mrs',
    'MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs',
    'efatemoon/flclash-concord-lite/main/dist/rules/push-bypass.list',
    'efatemoon/flclash-concord-lite/main/dist/rules/cn-ai-direct.list',
    'efatemoon/flclash-concord-lite/main/dist/rules/telemetry.list',
    'efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list',
    'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs',
    'MetaCubeX/meta-rules-dat/meta/geo/geosite/category-entertainment.mrs',
    'MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
  ];
  const adExpected = adMode === 'full'
    ? 'privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs'
    : 'Cats-Team/AdRules/main/adrules-mihomo.mrs';
  for (const expected of [...alwaysExpected, adExpected]) {
    const count = activeRulesetLines.filter((l) => l.includes(expected)).length;
    assert.equal(count, 1, `${fileName}: 规则集应出现且仅出现一次: ${expected}, 实际 ${count}`);
  }
  for (const unexpected of [
    'privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs',
    'Cats-Team/AdRules/main/adrules-mihomo.mrs',
  ]) {
    if (unexpected === adExpected) continue;
    assert.equal(
      activeRulesetLines.filter((l) => l.includes(unexpected)).length,
      0,
      `${fileName}: 不应包含另一种广告源 ${unexpected}`,
    );
  }

  // 2. 所有 URL 规则集使用 gh-proxy 镜像，无重复 URL，数量 21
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
  assert.equal(urls.length, 21, `${fileName}: 应有 21 个 URL 规则集，实际 ${urls.length}`);
  assert.equal(new Set(urls).size, urls.length, '不应有重复的规则集 URL');
  assert.ok(!urls.some((u) => u.includes('GoogleCN.list')), '不应再引用上游 GoogleCN.list（已由自建 google-cn-direct 替代）');
  assert.ok(urls.some((u) => u.includes('google-cn-direct.list')), '应引用自建 google-cn-direct.list');

  // 3. 顺序与冲突处理断言
  const findIdx = (needle) => activeRulesetLines.findIndex((l) => l.includes(needle));
  const adNeedle = adMode === 'full' ? 'mihomo.mrs' : 'adrules-mihomo.mrs';
  const orderedNeedles = [
    'geoip/private.mrs',
    'LocalAreaNetwork.list',
    'UnBan.list',
    'push-bypass.list',
    'cn-ai-direct.list',
    adNeedle,
    'telemetry.list',
    'bytedance-ads.list',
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
    assert.ok(idx > prev, `${fileName}: 规则顺序异常: ${needle} (idx=${idx}, prev=${prev})`);
    prev = idx;
  }
  assert.ok(findIdx('cn-ai-direct.list') < findIdx(adNeedle), `${fileName}: 国产 AI 直连必须在广告拦截之前`);
  assert.ok(findIdx('cn-ai-direct.list') < findIdx('category-ai-!cn.mrs'), `${fileName}: 国产 AI 直连必须在海外 AI 代理之前`);
  assert.ok(findIdx('UnBan.list') < findIdx('BanAD.list'), `${fileName}: UnBan 必须在拦截规则集之前`);
  assert.ok(findIdx('UnBan.list') < findIdx('push-bypass.list'), `${fileName}: 推送白名单应在 UnBan 之后`);
  assert.ok(findIdx('push-bypass.list') < findIdx(adNeedle), `${fileName}: 推送白名单必须在广告拦截之前`);
  assert.ok(findIdx('UnBan.list') < findIdx('telemetry.list'), `${fileName}: UnBan 必须在遥测规则集之前`);
  assert.ok(findIdx('telemetry.list') < findIdx('geosite/cn.mrs'), `${fileName}: 遥测拦截必须在 cn.mrs 之前`);
  assert.ok(findIdx('bytedance-ads.list') < findIdx('geosite/cn.mrs'), `${fileName}: 字节广告必须在 cn.mrs 之前`);
  assert.ok(findIdx('SteamCN.list') < findIdx('category-entertainment.mrs'), `${fileName}: SteamCN 必须在 category-entertainment 之前`);
  assert.ok(findIdx('category-ai-!cn.mrs') < findIdx('ProxyLite.list'), `${fileName}: AI 必须在 ProxyLite 之前`);
  assert.ok(findIdx(adNeedle) < findIdx('geosite/cn.mrs'), `${fileName}: 广告规则集必须在 cn.mrs 之前`);
  assert.ok(findIdx('ProxyLite.list') < findIdx('geosite/cn.mrs'), 'cn.mrs 必须在 ProxyLite 之后');
  assert.ok(findIdx('ChinaCompanyIp.list') < findIdx('geoip/cn.mrs'), 'geoip/cn.mrs 应在 ChinaCompanyIp 之后');
  assert.ok(activeRulesetLines[activeRulesetLines.length - 1].endsWith('[]FINAL'), `${fileName}: FINAL 应为最后一条有效规则`);

  // 4. 通用模板不再依赖 GEOIP/GEOSITE 规则；geoip 使用 mrs 规则集
  assert.ok(
    !activeRulesetLines.some((l) => /\[\]GEOIP/i.test(l)),
    `${fileName}: 通用模板不应包含依赖 mmdb 的 GEOIP 规则`,
  );
  assert.ok(
    activeRulesetLines[0].startsWith('ruleset=🎯 全球直连,') &&
      activeRulesetLines[0].includes('geoip/private.mrs'),
    `${fileName}: geoip/private.mrs 应位于规则最前`,
  );

  // 5. 策略组：原 10 个 + AI服务 + 海外流媒体 + 遥测拦截 + 字节去广告 = 14 个（两个模板相同）
  const expectedGroups = 14;
  assert.equal(groupLines.length, expectedGroups, `应有 ${expectedGroups} 个策略组，实际 ${groupLines.length}`);
  const groupMap = new Map(
    groupLines.map((l) => {
      const parts = l.slice('custom_proxy_group='.length).split('`');
      return [parts[0], parts];
    }),
  );
  const requiredGroups = [
    '🚀 节点选择',
    '🚀 手动切换',
    '♻️ 自动选择',
    '🎯 全球直连',
    '🛑 全球拦截',
    '🐟 漏网之鱼',
    '🇭🇰 香港节点',
    '🇯🇵 日本节点',
    '🇸🇬 狮城节点',
    '🇺🇲 美国节点',
    '🤖 AI服务',
    '📺 海外流媒体',
    '🛡️ 遥测拦截',
    '📺 字节去广告',
  ];
  for (const name of requiredGroups) {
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

  // 5.2 遥测与字节广告默认指向拦截组且可切换 DIRECT
  for (const [name, needle] of [
    ['🛡️ 遥测拦截', 'telemetry.list'],
    ['📺 字节去广告', 'bytedance-ads.list'],
  ]) {
    const group = groupMap.get(name);
    assert.ok(group, `缺少策略组: ${name}`);
    assert.equal(group[1], 'select');
    assert.deepEqual(group.slice(2), ['[]🛑 全球拦截', '[]DIRECT'], `${name} 默认应指向 🛑 全球拦截`);
    const ruleIdx = activeRulesetLines.findIndex((l) => l.includes(needle));
    assert.ok(activeRulesetLines[ruleIdx].startsWith(`ruleset=${name},`), `${needle} 应指向 ${name}`);
  }

  // 5.3 图标与 smart 属于 FlClash 客户端能力，不写入通用 ini
  for (const line of groupLines) {
    assert.ok(!line.includes('icon:'), `${fileName}: 通用 ini 不应写非标准 icon: 参数: ${line}`);
    assert.ok(!line.includes('`smart`'), `${fileName}: 通用 ini 不应写 Concord 专属 smart 组: ${line}`);
  }

  // 5.4 自动选择：url-test 类型，正则覆盖上游港/日/新/美四地区（非全部节点，防跨区漂移）
  const auto = groupMap.get('♻️ 自动选择');
  assert.equal(auto[1], 'url-test', '自动选择应为 url-test 类型（smart 适配由覆写脚本承担）');
  assert.ok(!auto[2].includes('.*'), '自动选择不应引用全部节点');
  for (const token of ['港', 'Hong Kong', '日本', 'Japan', '新加坡', 'Singapore', '美', 'United States']) {
    assert.ok(auto[2].includes(token), `自动选择范围应包含地区正则: ${token}`);
  }

  // 5.5 规则目标组均存在，避免空组引用
  for (const line of activeRulesetLines) {
    const target = line.slice('ruleset='.length).split(',')[0].trim();
    assert.ok(groupMap.has(target), `${fileName}: 规则目标策略组不存在: ${target}`);
  }

  assert.ok(lines.includes('enable_rule_generator=true'), '应保留 enable_rule_generator=true');
  assert.ok(lines.includes('overwrite_original_rules=true'), '应保留 overwrite_original_rules=true');
}

function verifyRuleLists() {
  const telemetryList = fs.readFileSync(path.join(root, 'dist/rules/telemetry.list'), 'utf8');
  const byteList = fs.readFileSync(path.join(root, 'dist/rules/bytedance-ads.list'), 'utf8');
  const pushList = fs.readFileSync(path.join(root, 'dist/rules/push-bypass.list'), 'utf8');
  const telemetrySources = [
    ['telemetry.list', telemetryList, 500, [
      'DOMAIN-SUFFIX,ad.hicloud.com',
      'DOMAIN-SUFFIX,metrics.data.hicloud.com',
      'DOMAIN-SUFFIX,ads-drcn.platform.hihonorcloud.com',
      'DOMAIN-SUFFIX,sdkconfig.ad.xiaomi.com',
      'DOMAIN-SUFFIX,ads.heytapmobi.com',
      'DOMAIN-SUFFIX,adlog.vivo.com.cn',
      'DOMAIN-SUFFIX,appsflyer.com',
      // 第三方追踪静态补充
      'DOMAIN-SUFFIX,beacon.qq.com',
      'DOMAIN-SUFFIX,tpstelemetry.tencent.com',
      'DOMAIN-SUFFIX,galileotelemetry.tencent.com',
      'DOMAIN-SUFFIX,shuzilm.cn',
      // blocker-catalog SDK 门控域名（上游目录命中后注入）
      'DOMAIN-SUFFIX,umeng.com',
      'DOMAIN-SUFFIX,mmstat.com',
      'DOMAIN-SUFFIX,bugly.qq.com',
      'DOMAIN-SUFFIX,zhugeio.com',
      'DOMAIN-SUFFIX,applovin.com',
      'DOMAIN-SUFFIX,inmobi.com',
      'DOMAIN-SUFFIX,vungle.com',
      'DOMAIN-SUFFIX,mintegral.com',
      'DOMAIN-SUFFIX,unityads.unity3d.com',
      'DOMAIN-SUFFIX,klevin.cloud',
    ]],
    ['bytedance-ads.list', byteList, 100, [
      'DOMAIN-SUFFIX,pangle.io',
      'DOMAIN-SUFFIX,novelapp.ixigua.com',
      'DOMAIN-SUFFIX,byteorge.com',
      'DOMAIN-SUFFIX,pangolin-sdk-toutiao.com',
    ]],
    ['push-bypass.list', pushList, 3, [
      'DOMAIN-SUFFIX,xmpush.xiaomi.com',
      'DOMAIN-SUFFIX,push-api.cloud.huawei.com',
      'DOMAIN-SUFFIX,push-api.cloud.hihonor.com',
    ]],
  ];
  for (const [label, content, minRules, mustHave] of telemetrySources) {
    const active = content.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    assert.ok(active.length >= minRules, `${label} 规则数过少: ${active.length}`);
    for (const line of active) {
      assert.match(line, /^DOMAIN-SUFFIX,[a-z0-9.-]+$/, `${label} 存在非法规则行: ${line}`);
    }
    assert.equal(new Set(active).size, active.length, `${label} 不应有重复规则`);
    for (const needle of mustHave) {
      assert.ok(active.includes(needle), `${label} 缺少关键规则: ${needle}`);
    }
  }

  // blocker-catalog SDK 目录与映射文件有效性
  const catalogGz = fs.readFileSync(path.join(root, 'upstream/blocker-sdks.json.gz'));
  assert.ok(catalogGz.length > 100000, 'blocker-catalog SDK 目录不应为空');
  const catalog = JSON.parse(zlib.gunzipSync(catalogGz));
  assert.ok(Array.isArray(catalog.sdks) && catalog.sdks.length >= 400, 'SDK 目录条目应不少于 400');
  const mapping = JSON.parse(fs.readFileSync(path.join(root, 'sources/blocker-sdk-endpoints.json'), 'utf8'));
  assert.ok(Array.isArray(mapping.entries) && mapping.entries.length >= 8, 'SDK 映射条目应不少于 8');
  for (const entry of mapping.entries) {
    assert.ok(entry.pattern && Array.isArray(entry.domains) && entry.domains.length > 0, '映射条目应包含 pattern 与 domains');
    const matched = catalog.sdks.filter((sdk) => new RegExp(entry.pattern, 'i').test(`${sdk.id} ${sdk.name || ''}`));
    assert.ok(matched.length > 0, `映射 pattern 应命中目录中的 SDK: ${entry.pattern}`);
  }

  // 三星遥测源确实并入总遥测规则集
  const samsungDomains = fs
    .readFileSync(path.join(root, 'upstream/hagezi-samsung-onlydomains.txt'), 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l && !l.startsWith('#'));
  const telemetrySet = new Set(
    telemetryList
      .split(/\r?\n/)
      .filter((l) => l.startsWith('DOMAIN-SUFFIX,'))
      .map((l) => l.slice('DOMAIN-SUFFIX,'.length)),
  );
  assert.ok(
    samsungDomains.some((d) => telemetrySet.has(d)),
    'telemetry.list 应包含三星遥测域名',
  );

  // google-cn-direct.list：等于上游 GoogleCN.list 去掉 5 条实测失效域名
  const excluded = new Set([
    '2mdn.net',
    'googletagservices.com',
    'settings.crashlytics.com',
    'toolbarqueries.google.com',
    'tools.l.google.com',
  ]);
  const upstreamGoogle = fs
    .readFileSync(path.join(root, 'upstream/GoogleCN.list'), 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('//'))
    .map((l) => {
      const m = l.match(/^(?:DOMAIN-SUFFIX|DOMAIN),([^,\s]+)/i);
      return m ? m[1].toLowerCase() : null;
    })
    .filter(Boolean);
  const expectedGoogle = [...new Set(upstreamGoogle)].filter((d) => !excluded.has(d)).sort();
  const googleActive = fs
    .readFileSync(path.join(root, 'dist/rules/google-cn-direct.list'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'));
  const googleDomains = googleActive.map((l) => l.replace(/^DOMAIN-SUFFIX,/, '')).sort();
  assert.deepEqual(googleDomains, expectedGoogle, 'google-cn-direct 应等于上游列表剔除实测失效项');
  for (const d of excluded) {
    assert.ok(!googleDomains.includes(d), `google-cn-direct 不应包含实测失效域名: ${d}`);
  }
  for (const d of ['dl.google.com', 'crl.pki.goog', 'recaptcha.net', '265.com']) {
    assert.ok(googleDomains.includes(d), `google-cn-direct 缺少核心可达域名: ${d}`);
  }

  // direct-domains.yaml：供脚本 DNS nameserver-policy 使用的 domain 规则集
  const directDnsText = fs.readFileSync(path.join(root, 'dist/rules/direct-domains.yaml'), 'utf8');
  assert.ok(directDnsText.includes('payload:'), 'direct-domains.yaml 应包含 payload 列表');
  const directDns = directDnsText
    .split(/\r?\n/)
    .filter((l) => l.trim().startsWith('- '))
    .map((l) => l.trim().replace(/^- ['"]?/, '').replace(/['"]?$/, ''));
  assert.ok(directDns.length > 600, 'direct-domains.yaml 数量异常');
  for (const domain of directDns) {
    assert.match(domain, /^\+\.[a-z0-9.-]+$/, `direct-domains.yaml 存在非法项: ${domain}`);
  }
  assert.equal(new Set(directDns).size, directDns.length, 'direct-domains.yaml 不应有重复');
  for (const domain of ['+.dl.google.com', '+.crl.pki.goog', '+.moonshot.cn', '+.xmpush.xiaomi.com', '+.bokecc.com', '+.ol.epicgames.com', '+.csgo.wmsj.cn']) {
    assert.ok(directDns.includes(domain), `direct-domains.yaml 缺少直连域名: ${domain}`);
  }
  for (const d of excluded) {
    assert.ok(!directDns.includes(`+.${d}`), `direct-domains.yaml 不应包含实测失效域名: ${d}`);
  }
}
