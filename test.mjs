import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(root, 'dist/concordScriptLite.js'), 'utf8');

function makeConfig() {
  return {
    proxies: [{ name: '🇭🇰 HK-01-香港', type: 'vless', server: 'example.com', port: 443 }],
    'proxy-groups': [
      { name: '🚀 节点选择', type: 'select', proxies: ['♻️ 自动选择', '🇭🇰 香港节点', '🚀 手动切换', 'DIRECT'] },
      { name: '🚀 手动切换', type: 'select', proxies: ['🇭🇰 HK-01-香港'], filter: '.*' },
      { name: '♻️ 自动选择', type: 'url-test', proxies: ['🇭🇰 HK-01-香港'], filter: '港|HK', url: 'http://www.gstatic.com/generate_204', interval: 300, tolerance: 50 },
      { name: '🎯 全球直连', type: 'select', proxies: ['DIRECT', '🚀 节点选择'] },
      { name: '🛑 全球拦截', type: 'select', proxies: ['REJECT', 'DIRECT'] },
      { name: '🐟 漏网之鱼', type: 'select', proxies: ['🚀 节点选择', '🎯 全球直连'] },
      { name: '🇭🇰 香港节点', type: 'url-test', proxies: ['🇭🇰 HK-01-香港'], filter: '港|HK', url: 'http://www.gstatic.com/generate_204', interval: 300, tolerance: 50 },
      { name: '🇯🇵 日本节点', type: 'url-test', proxies: ['🇭🇰 HK-01-香港'], filter: '日本|JP', url: 'http://www.gstatic.com/generate_204', interval: 300, tolerance: 50 },
      { name: '🌸 自定义节点', type: 'url-test', proxies: ['🇭🇰 HK-01-香港'] },
      { name: '🌐 DNS 出口', type: 'url-test', proxies: ['🇭🇰 HK-01-香港'], url: 'http://www.gstatic.com/generate_204', interval: 300, tolerance: 50 },
      { name: '🛡️ 遥测拦截', type: 'select', proxies: ['🛑 全球拦截', 'DIRECT'] },
      { name: '📺 字节去广告', type: 'select', proxies: ['🛑 全球拦截', 'DIRECT'] },
      { name: '🤖 AI服务', type: 'select', proxies: ['🚀 节点选择'] },
      { name: '📺 海外流媒体', type: 'select', proxies: ['🚀 节点选择'] },
    ],
    'rule-providers': {
      localareanetwork_0: {
        type: 'http',
        behavior: 'classical',
        format: 'text',
        url: 'https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/LocalAreaNetwork.list',
        path: './ruleset/localareanetwork_0.list',
        interval: 86400,
      },
      bytedance_ads_5: {
        type: 'http',
        behavior: 'classical',
        format: 'text',
        url: 'https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list',
        path: './ruleset/bytedance_ads_5.list',
        interval: 86400,
      },
      cn_16: {
        type: 'http',
        behavior: 'domain',
        format: 'mrs',
        url: 'https://gh-proxy.org/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
        path: './ruleset/cn_16.mrs',
        interval: 86400,
      },
      category_ai__cn_10: {
        type: 'http',
        behavior: 'domain',
        format: 'mrs',
        url: 'https://gh-proxy.org/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs',
        path: './ruleset/category_ai__cn_10.mrs',
        interval: 86400,
      },
    },
    rules: [
      'RULE-SET,localareanetwork_0,🎯 全球直连',
      'RULE-SET,bytedance_ads_5,📺 字节去广告',
      'RULE-SET,cn_16,🎯 全球直连',
      'RULE-SET,category_ai__cn_10,🤖 AI服务',
      'GEOIP,LAN,🎯 全球直连',
      'GEOIP,CN,🎯 全球直连',
      'MATCH,🐟 漏网之鱼',
      'DOMAIN-SUFFIX,openai.com,🤖 OpenAI',
    ],
    dns: {
      enable: true,
      ipv6: false,
      'enhanced-mode': 'fake-ip',
      'fake-ip-range': '198.18.0.1/16',
      'fake-ip-filter': ['geosite:private', 'geosite:category-ntp', 'geosite:cn', '*.lan'],
      'default-nameserver': ['223.5.5.5', '119.29.29.29'],
      nameserver: ['https://8.8.8.8/dns-query#🌐 DNS 出口'],
      'nameserver-policy': { 'geosite:cn': ['223.5.5.5'], 'geosite:geolocation-!cn': ['1.1.1.1'] },
      'proxy-server-nameserver': ['223.5.5.5', '119.29.29.29'],
      'direct-nameserver': ['223.5.5.5', '119.29.29.29'],
      'respect-rules': true,
    },
  };
}

function loadMain(options) {
  let src = code;
  if (options) {
    src = src.replace(
      /const ENHANCEMENT_OPTIONS = [\s\S]*?;\n/,
      `const ENHANCEMENT_OPTIONS = ${JSON.stringify(options, null, 2)};\n`,
    );
  }
  return new Function(`${src}\nreturn { main };`)().main;
}

const main = loadMain();
const input = makeConfig();
const res = main(input);

// 入参不被原地修改
assert.equal(input['proxy-groups'].find((g) => g.name === '♻️ 自动选择').type, 'url-test');
assert.equal(input.rules[4], 'GEOIP,LAN,🎯 全球直连');

// GEOIP -> mrs
assert.ok(!res.rules.some((r) => /^GEOIP,CN,/i.test(r)), 'GEOIP,CN 应被改写');
assert.ok(!res.rules.some((r) => /^GEOIP,LAN,/i.test(r)), 'GEOIP,LAN 应被改写');
assert.ok(res.rules.includes('RULE-SET,geoip_cn,🎯 全球直连'), 'GEOIP,CN 应改写为 geoip_cn 规则集');
assert.ok(res.rules.includes('RULE-SET,geoip_private,🎯 全球直连'), 'GEOIP,LAN 应改写为 geoip_private 规则集');
assert.equal(res['rule-providers'].geoip_cn.format, 'mrs');
assert.equal(res['rule-providers'].geoip_cn.behavior, 'ipcidr');
assert.ok(res['rule-providers'].geoip_cn.url.endsWith('/geo/geoip/cn.mrs'));
assert.equal(res['rule-providers'].geoip_private.format, 'mrs');
assert.ok(res['rule-providers'].geoip_private.url.endsWith('/geo/geoip/private.mrs'));

// MATCH 归位：转换器追加在 MATCH 后的规则现在位于 MATCH 之前
assert.equal(res.rules[res.rules.length - 1], 'MATCH,🐟 漏网之鱼', 'MATCH 应为最后一条规则');
assert.ok(
  res.rules.indexOf('DOMAIN-SUFFIX,openai.com,🤖 OpenAI') < res.rules.length - 1,
  '原 MATCH 后的规则应保留在 MATCH 之前',
);

// smart 组只升级自动选择与四地区 url-test；使用上游脚本的 smart 参数
const groupMap = new Map(res['proxy-groups'].map((g) => [g.name, g]));
for (const name of ['♻️ 自动选择', '🇭🇰 香港节点', '🇯🇵 日本节点']) {
  const group = groupMap.get(name);
  assert.equal(group.type, 'smart', `${name} 应升级为 smart`);
  assert.equal(group.tolerance, 30, `${name} tolerance 应为 30`);
  assert.equal(group.lazy, true, `${name} 应惰性测速`);
  assert.equal(group.interval, 600, `${name} interval 应使用上游参数 600`);
  assert.equal(group.url, 'https://captive.apple.com', `${name} 测速地址应使用上游参数`);
  assert.equal(group.timeout, 5000, `${name} timeout 应使用上游参数 5000`);
  assert.equal(group['max-failed-times'], 3, `${name} 最大失败次数应为 3`);
  assert.equal(group['exclude-type'], 'direct', `${name} 应排除 direct 类型`);
  assert.equal(group['empty-fallback'], 'REJECT', `${name} 应设 empty-fallback REJECT`);
}
assert.equal(groupMap.get('🌐 DNS 出口').type, 'url-test', 'DNS 出口组不应被改为 smart');
assert.equal(groupMap.get('🌸 自定义节点').type, 'url-test', '非地区命名策略组不应被改为 smart');
assert.equal(groupMap.get('🚀 节点选择').type, 'select');

// FlClash 图标：按组名注入，且走 gh-proxy 镜像
for (const [name, file] of [
  ['🚀 节点选择', 'mihomo/select.png'],
  ['♻️ 自动选择', 'mihomo/networktest.png'],
  ['🇭🇰 香港节点', 'mihomo/Hongkong.png'],
  ['🇯🇵 日本节点', 'mihomo/Japan_1.png'],
  ['🤖 AI服务', 'color/AIA.png'],
  ['📺 海外流媒体', 'dark/GlobalMedia.png'],
  ['🛡️ 遥测拦截', 'dark/Hijacking.png'],
  ['📺 字节去广告', 'color/AdBlack.png'],
]) {
  assert.equal(
    groupMap.get(name).icon,
    `https://gh-proxy.org/https://raw.githubusercontent.com/lishiyaa0/FlClash-icons/main/${file}`,
    `${name} 图标不正确`,
  );
}
assert.equal(groupMap.get('🌐 DNS 出口').icon, undefined, '无映射的组不应写入 icon');

// 字节系高级规则：只补 URL-REGEX / AND / QUIC，不重复 ini 规则集已有的域名黑名单
assert.ok(!res.rules.includes('DOMAIN-SUFFIX,pangolin-sdk-toutiao.com,📺 字节去广告'), '不应重复注入域名规则');
const regexRules = res.rules.filter((r) => r.startsWith('URL-REGEX,') && r.endsWith(',📺 字节去广告'));
assert.equal(regexRules.length, 13, '2 条抖音 + 11 条红果/番茄 URL-REGEX 应全部注入');
assert.ok(
  res.rules.some((r) => r.startsWith('AND,((NETWORK,UDP),(DST-PORT,443)') && r.endsWith(',📺 字节去广告')),
  '应注入字节系 QUIC 阻断',
);
assert.ok(res.rules.includes('DOMAIN-KEYWORD,-ad-sign.byteimg.com,📺 字节去广告'));
const byteRuleIdx = res.rules.findIndex((r) => r === 'RULE-SET,bytedance_ads_5,📺 字节去广告');
const firstExtraIdx = res.rules.findIndex((r) => r.startsWith('DOMAIN-KEYWORD,-ad-sign.byteimg.com'));
assert.ok(firstExtraIdx === byteRuleIdx + 1, '高级规则应紧跟字节规则集规则之后');

// DNS 防泄漏加固：rule-set:<provider> 表达（Concord 不使用 geosite: 前缀）
assert.equal(res.dns['respect-rules'], true);
assert.deepEqual(res.dns.nameserver, [
  'https://1.1.1.1/dns-query#🌐 DNS 出口',
  'https://8.8.8.8/dns-query#🌐 DNS 出口',
]);
const policy = res.dns['nameserver-policy'];
assert.ok(!Object.keys(policy).some((key) => key.startsWith('geosite:')), 'nameserver-policy 不应残留 geosite: 键');
assert.deepEqual(policy['rule-set:cn_16'], [
  'https://223.5.5.5/dns-query#DIRECT',
  'https://doh.pub/dns-query#DIRECT',
]);
assert.equal(policy['rule-set:geosite_private'], 'system', '局域网域名应用 system DNS');
assert.deepEqual(policy['rule-set:direct_domains'], policy['rule-set:cn_16'], '直连域名列表应走国内 DoH');
assert.deepEqual(policy['rule-set:category_ai__cn_10'], [
  'https://1.1.1.1/dns-query#🤖 AI服务',
  'https://8.8.8.8/dns-query#🤖 AI服务',
], 'AI 域名 DNS 应走对应策略组出口');
assert.deepEqual(res.dns['proxy-server-nameserver'], policy['rule-set:cn_16']);
assert.deepEqual(res.dns['direct-nameserver'], policy['rule-set:cn_16']);
assert.equal(res.dns['direct-nameserver-follow-policy'], true);
assert.equal(res.dns['use-hosts'], true);
assert.equal(res.dns.ipv6, false, 'DNS 加固应关闭 IPv6 解析防泄漏');
const v6 = makeConfig();
v6.dns.ipv6 = true;
v6.ipv6 = true;
assert.equal(main(v6).dns.ipv6, false, '配置中开启 IPv6 时也应关闭防泄漏');
assert.equal(main(v6).ipv6, false, '顶层 ipv6 应关闭');

// 自动补充的 DNS 专用 domain provider（复用已有 cn provider，不重复）
const providersAfter = res['rule-providers'];
assert.equal(providersAfter.geosite_cn, undefined, '已有 cn.mrs provider 时应复用 cn_16');
assert.equal(providersAfter.geosite_private.behavior, 'domain');
assert.equal(providersAfter.geosite_private.format, 'mrs');
assert.ok(providersAfter.geosite_private.url.endsWith('/geosite/private.mrs'));
assert.equal(providersAfter.geosite_ntp.behavior, 'domain');
assert.ok(providersAfter.geosite_ntp.url.endsWith('/geosite/category-ntp.mrs'));
assert.equal(providersAfter.direct_domains.behavior, 'domain');
assert.equal(providersAfter.direct_domains.format, undefined, 'direct_domains 使用默认 yaml 格式（省略 format）');
assert.ok(providersAfter.direct_domains.url.endsWith('/dist/rules/direct-domains.yaml'));

// fake-ip-filter 改写为 rule-set:<provider>，不残留 geosite: 前缀
assert.ok(res.dns['fake-ip-filter'].includes('rule-set:geosite_private'));
assert.ok(res.dns['fake-ip-filter'].includes('rule-set:geosite_ntp'));
assert.ok(res.dns['fake-ip-filter'].includes('rule-set:cn_16'));
assert.ok(res.dns['fake-ip-filter'].includes('*.lan'));
assert.ok(!res.dns['fake-ip-filter'].some((e) => e.startsWith('geosite:')), 'fake-ip-filter 不应残留 geosite: 前缀');

// hosts 基础引导项
assert.ok(res.hosts['doh.pub'].includes('1.12.12.12'));
assert.ok(res.hosts['dns.google'].includes('8.8.8.8'));
assert.equal(res.hosts['services.googleapis.cn'], 'services.googleapis.com');

// 全关开关：不改写 GEOIP / smart / DNS / 图标 / 高级规则
const off = loadMain({
  geoipToMrs: false,
  smartGroups: false,
  dnsLeakProtect: false,
  groupIcons: false,
  byteDanceAds: { enabled: false },
})(makeConfig());
assert.ok(off.rules.includes('GEOIP,CN,🎯 全球直连'), '关闭 geoipToMrs 后应保留 GEOIP,CN');
assert.ok(off.rules.includes('GEOIP,LAN,🎯 全球直连'), '关闭 geoipToMrs 后应保留 GEOIP,LAN');
assert.equal(off['rule-providers'].geoip_cn, undefined);
assert.equal(off['proxy-groups'][2].type, 'url-test');
assert.equal(off['proxy-groups'][2].icon, undefined);
assert.deepEqual(off.dns.nameserver, ['https://8.8.8.8/dns-query#🌐 DNS 出口']);
assert.equal(off.dns['proxy-server-nameserver'][0], '223.5.5.5');
assert.ok(!off.rules.some((r) => r.startsWith('URL-REGEX,')));
assert.equal(off.rules[off.rules.length - 1], 'MATCH,🐟 漏网之鱼', '规则归位始终有效');
assert.equal(off['rule-providers'].geosite_private, undefined);
assert.equal(off['rule-providers'].direct_domains, undefined);
assert.equal(off.hosts, undefined, '关闭 DNS 加固时不应写入 hosts');

// 无品牌组（NoBrand 变体）：不注入字节高级规则
const noBrand = makeConfig();
noBrand['proxy-groups'] = noBrand['proxy-groups'].filter((g) => g.name !== '📺 字节去广告');
noBrand.rules = noBrand.rules.filter((r) => !r.endsWith(',📺 字节去广告'));
const noBrandRes = main(noBrand);
assert.ok(!noBrandRes.rules.some((r) => r.startsWith('URL-REGEX,')), '无字节专项组时不应注入高级规则');

// 复用已有 geoip/cn.mrs provider，不新增同名重复 provider
const reuse = makeConfig();
reuse['rule-providers'].cn_18 = {
  type: 'http',
  behavior: 'ipcidr',
  format: 'mrs',
  url: 'https://gh-proxy.org/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs',
  path: './ruleset/cn_18.mrs',
  interval: 86400,
};
const reuseRes = main(reuse);
assert.equal(reuseRes['rule-providers'].geoip_cn, undefined, '已有 cn.mrs provider 时不应重复添加');
assert.ok(reuseRes.rules.includes('RULE-SET,cn_18,🎯 全球直连'));

// 无 DNS 出口组时回退到 🚀 节点选择；无任何代理组时 foreign 服务器不带 # 后缀
const noDnsGroup = makeConfig();
noDnsGroup['proxy-groups'] = noDnsGroup['proxy-groups'].filter((g) => g.name !== '🌐 DNS 出口');
const noDnsGroupRes = main(noDnsGroup);
assert.deepEqual(noDnsGroupRes.dns.nameserver, [
  'https://1.1.1.1/dns-query#🚀 节点选择',
  'https://8.8.8.8/dns-query#🚀 节点选择',
]);

const noGroups = makeConfig();
delete noGroups['proxy-groups'];
const noGroupsRes = main(noGroups);
assert.ok(noGroupsRes.rules.includes('RULE-SET,geoip_cn,🎯 全球直连'));
assert.deepEqual(noGroupsRes.dns.nameserver, ['https://1.1.1.1/dns-query', 'https://8.8.8.8/dns-query']);

// 配置未提供 cn.mrs domain provider 时自动补充 geosite_cn
const noCn = makeConfig();
delete noCn['rule-providers'].cn_16;
noCn.rules = noCn.rules.filter((r) => !r.includes('cn_16'));
const noCnRes = main(noCn);
assert.equal(noCnRes['rule-providers'].geosite_cn.behavior, 'domain');
assert.ok(noCnRes['rule-providers'].geosite_cn.url.endsWith('/geosite/cn.mrs'));
assert.ok(Array.isArray(noCnRes.dns['nameserver-policy']['rule-set:geosite_cn']));

// 已有 hosts 条目不被覆盖
const keepHosts = makeConfig();
keepHosts.hosts = { 'doh.pub': ['9.9.9.9'] };
const keepHostsRes = main(keepHosts);
assert.deepEqual(keepHostsRes.hosts['doh.pub'], ['9.9.9.9'], '已有 hosts 项应保留');
assert.ok(keepHostsRes.hosts['dns.google'], '缺失的 hosts 项应补充');

// 空配置安全
assert.deepEqual(main({}), {});

// 上游参数提取与生成脚本一致性
assert.match(code, /const UPSTREAM_OPTIONS = /, '生成脚本应包含从上游提取的参数');
const upstreamScript = fs.readFileSync(path.join(root, 'upstream/concordScriptLite.js'), 'utf8');
assert.ok(upstreamScript.includes("'exclude-type': 'direct'"), '应同步上游 smart exclude-type 参数');
assert.ok(upstreamScript.includes("'empty-fallback': 'REJECT'"), '应同步上游 empty-fallback 参数');
assert.ok(upstreamScript.includes("url: 'https://captive.apple.com'"), '应同步上游测速地址');
assert.ok(upstreamScript.includes("'services.googleapis.cn': 'services.googleapis.com'"), '应同步上游 hosts 规则');

// Concord 新内核 schema 兼容性：只使用内核声明的字段与规则类型
const CONCORD_GROUP_TYPES = new Set(['select', 'url-test', 'fallback', 'load-balance', 'smart']);
const CONCORD_GROUP_KEYS = new Set([
  'name',
  'type',
  'proxies',
  'use',
  'use-position',
  'url',
  'interval',
  'timeout',
  'max-failed-times',
  'empty-fallback',
  'lazy',
  'disable-udp',
  'filter',
  'exclude-filter',
  'exclude-type',
  'expected-status',
  'include-all',
  'include-all-proxies',
  'include-all-providers',
  'hidden',
  'icon',
  'tolerance',
  'policy-priority',
  'default-selected',
  'strategy',
  'hash-key',
]);
const CONCORD_DNS_KEYS = new Set([
  'enable',
  'enhanced-mode',
  'nameserver',
  'default-nameserver',
  'nameserver-policy',
  'proxy-server-nameserver',
  'direct-nameserver',
  'direct-nameserver-follow-policy',
  'use-hosts',
  'use-system-hosts',
  'respect-rules',
  'fake-ip-range',
  'fake-ip-filter',
  'fake-ip-filter-mode',
  'fake-ip-ttl',
  'fake-ip-disable-mapping',
  'ipv6',
  'fallback',
  'fallback-lazy-query',
  'fallback-filter',
  'ipv6-timeout',
  'prefer-h3',
  'cache-algorithm',
  'cache-max-size',
  'fake-ip-range6',
  'proxy-server-nameserver-policy',
  'listen',
  'listen-routing-mark',
]);
const CONCORD_RULE_TYPES = new Set([
  'DOMAIN',
  'DOMAIN-SUFFIX',
  'DOMAIN-KEYWORD',
  'DOMAIN-REGEX',
  'GEOSITE',
  'GEOIP',
  'SRC-GEOIP',
  'IP-CIDR',
  'IP-CIDR6',
  'SRC-IP-CIDR',
  'IP-SUFFIX',
  'SRC-IP-SUFFIX',
  'SRC-PORT',
  'DST-PORT',
  'IN-PORT',
  'PROCESS-NAME',
  'PROCESS-PATH',
  'PROCESS-NAME-REGEX',
  'PROCESS-PATH-REGEX',
  'PROCESS-NAME-WILDCARD',
  'PROCESS-PATH-WILDCARD',
  'NETWORK',
  'UID',
  'IN-TYPE',
  'IN-USER',
  'AND',
  'OR',
  'NOT',
  'RULE-SET',
  'MATCH',
  'SUB-RULE',
  'IP-ASN',
  'SRC-IP-ASN',
  'DOMAIN-WILDCARD',
  'DSCP',
  'IN-NAME',
  'REMATCH-NAME',
  'URL-REGEX',
  'USER-AGENT',
  'SCRIPT',
]);
for (const group of res['proxy-groups']) {
  assert.ok(CONCORD_GROUP_TYPES.has(group.type), `Concord 不支持的策略组类型: ${group.type}`);
  for (const key of Object.keys(group)) {
    assert.ok(CONCORD_GROUP_KEYS.has(key), `Concord 不支持的策略组字段: ${group.name}.${key}`);
  }
}
for (const key of Object.keys(res.dns)) {
  assert.ok(CONCORD_DNS_KEYS.has(key), `Concord 不支持的 DNS 字段: ${key}`);
}
for (const rule of res.rules) {
  const type = rule.split(',')[0];
  assert.ok(CONCORD_RULE_TYPES.has(type), `Concord 不支持的规则类型: ${type}`);
  if (type === 'URL-REGEX') {
    assert.equal(rule.split(',').length, 3, 'URL-REGEX 载荷不应包含未转义逗号');
  }
}
assert.deepEqual(res.dns['fake-ip-filter'], [...new Set(res.dns['fake-ip-filter'])], 'fake-ip-filter 不应重复');
assert.ok(!Object.keys(res.dns['nameserver-policy']).some((key) => key.startsWith('geosite:')), 'DNS 策略不应依赖 geosite 数据库');

console.log('All tests passed');
