import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(root, 'dist/acl4ssrScript.js'), 'utf8');

const mockConfig = {
  'mixed-port': 7890,
  'allow-lan': false,
  sniffer: { enable: true },
  proxies: [
    { name: '🇭🇰 香港 01', type: 'ss', server: '1.1.1.1', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🇯🇵 日本 01', type: 'ss', server: '1.1.1.2', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🇸🇬 新加坡 01', type: 'ss', server: '1.1.1.3', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🇺🇲 美国 01', type: 'ss', server: '1.1.1.4', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🇬🇧 三毛机场 - 剩余流量：82 GB', type: 'ss', server: '1.1.1.5', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🌍 星链 - 如节点失效，请点击更新节点', type: 'ss', server: '1.1.1.6', port: 443, cipher: 'aes-128-gcm', password: '' },
    { name: '🇭🇰 香港原生IP-1|勿跑大流量', type: 'ss', server: '1.1.1.7', port: 443, cipher: 'aes-128-gcm', password: '' },
  ],
};

function runWithCode(src) {
  const factory = new Function(`${src}\nreturn { main };`);
  return factory().main(mockConfig);
}

function replaceOptions(src, opts) {
  return src.replace(
    /const ENHANCEMENT_OPTIONS = [\s\S]*?;\n/,
    `const ENHANCEMENT_OPTIONS = ${JSON.stringify(opts, null, 2)};\n`,
  );
}

const res = runWithCode(code);
const proxies = res.proxies;
const groups = res['proxy-groups'];
const providers = res['rule-providers'];
const rules = res.rules;

assert.equal(proxies.length, 5, '应过滤掉 2 个信息节点并保留含“勿跑大流量”的可用节点');
assert.ok(proxies.some((p) => p.name.includes('勿跑大流量')), '不应误杀含“勿跑大流量”的可用节点');
assert.ok(!proxies.some((p) => p.name.includes('剩余流量')), '应过滤剩余流量信息节点');
assert.ok(!proxies.some((p) => p.name.includes('失效')), '应过滤失效提示信息节点');

const groupNames = groups.map((g) => g.name);
for (const expected of [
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
]) {
  assert.ok(groupNames.includes(expected), `缺少模板策略组: ${expected}`);
}

const proxySet = new Set(proxies.map((p) => p.name));
const groupSet = new Set(groupNames);
const builtin = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);
for (const group of groups) {
  assert.ok(Array.isArray(group.proxies) && group.proxies.length > 0, `${group.name} 成员不能为空`);
  for (const member of group.proxies) {
    assert.ok(
      proxySet.has(member) || groupSet.has(member) || builtin.has(member),
      `${group.name} 引用了不存在的成员: ${member}`,
    );
  }
}

const nodeSelect = groups.find((g) => g.name === '🚀 节点选择');
assert.deepEqual(nodeSelect.proxies.slice(0, 7), [
  '♻️ 自动选择',
  '🇭🇰 香港节点',
  '🇸🇬 狮城节点',
  '🇺🇲 美国节点',
  '🇯🇵 日本节点',
  '🚀 手动切换',
  'DIRECT',
]);

const autoSelect = groups.find((g) => g.name === '♻️ 自动选择');
assert.equal(autoSelect.type, 'url-test');
assert.equal(autoSelect.url, 'http://www.gstatic.com/generate_204');
assert.equal(autoSelect.interval, 300);
assert.equal(autoSelect.tolerance, 50);
assert.ok(!autoSelect.proxies.some((n) => n.includes('剩余流量') || n.includes('失效')), '自动选择不应包含信息节点');

for (const expectedProvider of [
  'private_ip',
  'cn_ip',
  'acl4ssr_local_area_network',
  'acl4ssr_un_ban',
  'acl4ssr_ban_ad',
  'acl4ssr_ban_program_ad',
  'acl4ssr_google_cn',
  'acl4ssr_steam_cn',
  'acl4ssr_telegram',
  'acl4ssr_proxy_media',
  'acl4ssr_proxy_lite',
  'acl4ssr_china_domain',
  'acl4ssr_china_company_ip',
  'hagezi_huawei',
]) {
  assert.ok(providers[expectedProvider], `缺少 rule-provider: ${expectedProvider}`);
}
assert.equal(providers.hagezi_xiaomi, undefined, '默认不应包含 hagezi_xiaomi');
assert.ok(
  providers.acl4ssr_local_area_network.url.startsWith('https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/'),
  'ACL4SSR 规则集应使用 gh-proxy 镜像',
);
assert.equal(providers.acl4ssr_local_area_network.behavior, 'classical');
assert.equal(providers.acl4ssr_local_area_network.format, 'text');

const idx = (prefix) => rules.findIndex((r) => r.startsWith(prefix));
const order = [
  'DOMAIN-SUFFIX,xmpush.xiaomi.com,DIRECT',
  'RULE-SET,private_ip,🎯 全球直连,no-resolve',
  'RULE-SET,acl4ssr_local_area_network,🎯 全球直连',
  'RULE-SET,acl4ssr_un_ban,🎯 全球直连',
  'RULE-SET,acl4ssr_ban_ad,🛑 全球拦截',
  'RULE-SET,acl4ssr_ban_program_ad,🛑 全球拦截',
  'RULE-SET,hagezi_huawei,🛑 全球拦截',
  'DOMAIN-SUFFIX,pangolin-sdk-toutiao.com,🛑 全球拦截',
  'RULE-SET,acl4ssr_google_cn,🎯 全球直连',
  'RULE-SET,acl4ssr_steam_cn,🎯 全球直连',
  'RULE-SET,acl4ssr_telegram,🚀 节点选择',
  'RULE-SET,acl4ssr_proxy_media,🚀 节点选择',
  'RULE-SET,acl4ssr_proxy_lite,🚀 节点选择',
  'RULE-SET,acl4ssr_china_domain,🎯 全球直连',
  'RULE-SET,acl4ssr_china_company_ip,🎯 全球直连',
  'RULE-SET,cn_ip,🎯 全球直连',
  'MATCH,🐟 漏网之鱼',
];
let prev = -1;
for (const expected of order) {
  const i = rules.indexOf(expected);
  assert.ok(i > prev, `规则顺序异常: ${expected} (index=${i}, prev=${prev})`);
  prev = i;
}
assert.equal(idx('MATCH,'), rules.length - 1, 'MATCH 应在规则末尾');

assert.ok(res.dns.fallback.every((d) => d.includes('#🚀 节点选择')), 'DNS fallback 应走 🚀 节点选择');
assert.ok(res.dns['proxy-server-nameserver'].every((d) => !d.includes('#')), 'proxy-server-nameserver 应直连');
assert.equal(res.dns['enhanced-mode'], 'fake-ip');
assert.equal(res.sniffer.enable, true, '应保留原 config.sniffer');

const disabled = replaceOptions(code, {
  byteDanceAds: { enabled: false, douyin: false, hongguo: false, fanqie: false, blockQuic: false },
  androidTelemetry: {
    huaweiHonor: false,
    xiaomi: false,
    oppoRealme: false,
    vivo: false,
    samsung: false,
    thirdPartyTracking: false,
  },
  bypassPush: false,
});
const offRes = runWithCode(disabled);
assert.equal(offRes['rule-providers'].hagezi_huawei, undefined, '全关时不应有 hagezi_huawei');
assert.ok(!offRes.rules.some((r) => r.includes('pangolin-sdk-toutiao')), '全关时不应有字节广告规则');
assert.ok(!offRes.rules.some((r) => r.includes('xmpush.xiaomi.com')), '全关时不应有推送放行规则');
assert.ok(offRes.rules.includes('RULE-SET,acl4ssr_ban_ad,🛑 全球拦截'), '全关时模板规则仍完整');

console.log('All ACL4SSR tests passed');
