import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(root, 'dist/concordScriptLite.js'), 'utf8');

const mockConfig = {
  proxies: [
    {
      name: '🇭🇰 测试节点',
      type: 'ss',
      server: '1.2.3.4',
      port: 443,
      cipher: 'aes-128-gcm',
      password: '',
    },
  ],
  dns: { enable: true },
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
const providers = res['rule-providers'];
const rules = res.rules;

assert.ok(providers.hagezi_huawei, '默认应包含 hagezi_huawei');
assert.equal(providers.hagezi_xiaomi, undefined, '默认不应包含 hagezi_xiaomi');
assert.equal(providers.hagezi_oppo_realme, undefined, '默认不应包含 hagezi_oppo_realme');
assert.equal(providers.hagezi_vivo, undefined, '默认不应包含 hagezi_vivo');
assert.equal(providers.hagezi_samsung, undefined, '默认不应包含 hagezi_samsung');

assert.ok(rules.includes('RULE-SET,hagezi_huawei,AdBlock'), '应注入华为/荣耀遥测规则集');
assert.ok(rules.includes('DOMAIN-SUFFIX,pangolin-sdk-toutiao.com,AdBlock'), '应注入穿山甲广告域名');
assert.ok(rules.includes('DOMAIN-SUFFIX,novelapp.ixigua.com,AdBlock'), '应注入番茄/红果小说广告域名');
assert.ok(rules.includes('DOMAIN-SUFFIX,activity-ag.awemeughun.com,AdBlock'), '应注入抖音广告域名');
assert.ok(rules.includes('DOMAIN-SUFFIX,xmpush.xiaomi.com,DIRECT'), '应放行小米推送');
assert.ok(rules.some((r) => r.startsWith('AND,((NETWORK,UDP),(DST-PORT,443)') && r.endsWith(',AdBlock')), '应注入字节系 QUIC 阻断');
assert.ok(rules.some((r) => r.startsWith('URL-REGEX,') && r.endsWith(',AdBlock')), '应注入 URL-REGEX 广告规则');

const geoIdx = rules.findIndex((r) => r.startsWith('RULE-SET,geolocation-cn'));
assert.ok(geoIdx > 0, '应存在 geolocation-cn 规则');
for (const marker of [
  'RULE-SET,hagezi_huawei,AdBlock',
  'DOMAIN-SUFFIX,pangolin-sdk-toutiao.com,AdBlock',
  'DOMAIN-SUFFIX,activity-ag.awemeughun.com,AdBlock',
  'DOMAIN-SUFFIX,novelapp.ixigua.com,AdBlock',
  'DOMAIN-SUFFIX,xmpush.xiaomi.com,DIRECT',
]) {
  assert.ok(rules.indexOf(marker) < geoIdx, `${marker} 必须位于 geolocation-cn 之前`);
}

const dup = rules.filter((r, i) => rules.indexOf(r) !== i);
assert.equal(dup.length, 0, `规则不应有重复项: ${dup.slice(0, 5).join(' | ')}`);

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
  dnsLeakProtect: false,
});
const offRes = runWithCode(disabled);
assert.equal(offRes['rule-providers'].hagezi_huawei, undefined, '全关时不应有 hagezi_huawei');
assert.ok(!offRes.rules.some((r) => r.includes('pangolin-sdk-toutiao')), '全关时不应有穿山甲规则');
assert.ok(!offRes.rules.some((r) => r.includes('xmpush.xiaomi.com')), '全关时不应有推送放行规则');
assert.ok(!offRes.dns['nameserver-policy']['rule-set:geolocation-!cn'], 'dnsLeakProtect 关闭时不应改写 DNS 策略');

const dftRes = runWithCode(code);
assert.ok(dftRes.dns['nameserver-policy']['rule-set:geolocation-!cn'], '默认配置应含国外域名 DNS 走代理策略');
assert.ok(dftRes.dns['nameserver-policy']['rule-set:geolocation-cn'], '默认配置应含国内域名 DNS 直连策略');
const noDnsRes = runWithCode(replaceOptions(code, { dnsLeakProtect: false }));
assert.ok(!noDnsRes.dns['nameserver-policy']['rule-set:geolocation-!cn'], 'dnsLeakProtect 显式 false 时应跳过 DNS 改写');

const xiaomiOnly = replaceOptions(code, {
  byteDanceAds: { enabled: true, douyin: false, hongguo: false, fanqie: true, blockQuic: false },
  androidTelemetry: {
    huaweiHonor: false,
    xiaomi: true,
    oppoRealme: false,
    vivo: false,
    samsung: false,
    thirdPartyTracking: true,
  },
  bypassPush: false,
});
const xmRes = runWithCode(xiaomiOnly);
assert.ok(xmRes['rule-providers'].hagezi_xiaomi, '开启小米时应包含 hagezi_xiaomi');
assert.equal(xmRes['rule-providers'].hagezi_huawei, undefined, '关闭华为/荣耀时不应有 hagezi_huawei');
assert.ok(xmRes.rules.includes('DOMAIN-SUFFIX,tracking.miui.com,AdBlock'), '应包含小米补充遥测规则');
assert.ok(xmRes.rules.includes('DOMAIN-SUFFIX,talkingdata.com,AdBlock'), '应包含第三方追踪规则');
assert.ok(!xmRes.rules.some((r) => r.includes('awemeughun')), '关闭抖音时不应有抖音专属规则');
assert.ok(xmRes.rules.includes('DOMAIN-SUFFIX,novelapp.ixigua.com,AdBlock'), '开启番茄时应保留番茄规则');

console.log('All tests passed');
