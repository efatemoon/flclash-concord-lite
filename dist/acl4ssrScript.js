// 自动生成文件：由 upstream/ACL4SSR_Online_Mini_MultiCountry.ini + src/acl4ssrScript.js + patch/enhance.js + config.json 构建，请勿直接手改。
const ENHANCEMENT_OPTIONS = {
  "byteDanceAds": {
    "enabled": true,
    "douyin": true,
    "hongguo": true,
    "fanqie": true,
    "blockQuic": true
  },
  "androidTelemetry": {
    "huaweiHonor": true,
    "xiaomi": false,
    "oppoRealme": false,
    "vivo": false,
    "samsung": false,
    "thirdPartyTracking": false
  },
  "bypassPush": true
};
const ACL4SSR_INI = "[custom]\n; Concord 内核适配版：规则集已切换为 gh-proxy.org 镜像；GEOIP 仅读 mmdb，GEOIP,LAN 保持注释；URL-REGEX 规则需开启 MITM\n; 上游来源：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini\n;不要随意改变关键字，否则会导致出错\n;acl4SSR规则-在线版\n\n;去广告：支持\n;自动测速：支持\n;微软分流：不支持\n;苹果分流：不支持\n;增强中国IP段：不支持\n;增强国外GFW：不支持\n\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/LocalAreaNetwork.list\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/UnBan.list\nruleset=🛑 全球拦截,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/BanAD.list\nruleset=🛑 全球拦截,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/BanProgramAD.list\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/GoogleCN.list\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Ruleset/SteamCN.list\nruleset=🚀 节点选择,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Telegram.list\nruleset=🚀 节点选择,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ProxyMedia.list\nruleset=🚀 节点选择,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ProxyLite.list\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ChinaDomain.list\nruleset=🎯 全球直连,https://gh-proxy.org/https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/ChinaCompanyIp.list\n; Concord GEOIP 仅读 mmdb，不支持 LAN 代码；私有 IP 已由 LocalAreaNetwork.list 覆盖\n;ruleset=🎯 全球直连,[]GEOIP,LAN\nruleset=🎯 全球直连,[]GEOIP,CN\nruleset=🐟 漏网之鱼,[]FINAL\n\ncustom_proxy_group=🚀 节点选择`select`[]♻️ 自动选择`[]🇭🇰 香港节点`[]🇸🇬 狮城节点`[]🇺🇲 美国节点`[]🇯🇵 日本节点`[]🚀 手动切换`[]DIRECT\ncustom_proxy_group=🚀 手动切换`select`.*\ncustom_proxy_group=♻️ 自动选择`url-test`.*`http://www.gstatic.com/generate_204`300,,50\ncustom_proxy_group=🎯 全球直连`select`[]DIRECT`[]🚀 节点选择`[]♻️ 自动选择\ncustom_proxy_group=🛑 全球拦截`select`[]REJECT`[]DIRECT\ncustom_proxy_group=🐟 漏网之鱼`select`[]🚀 节点选择`[]🎯 全球直连`[]♻️ 自动选择`.*\ncustom_proxy_group=🇭🇰 香港节点`url-test`(港|HK|hk|Hong Kong|HongKong|hongkong)`http://www.gstatic.com/generate_204`300,,50\ncustom_proxy_group=🇯🇵 日本节点`url-test`(日本|川日|东京|大阪|泉日|埼玉|沪日|深日|[^-]日|JP|Japan)`http://www.gstatic.com/generate_204`300,,50\ncustom_proxy_group=🇸🇬 狮城节点`url-test`(新加坡|坡|狮城|SG|Singapore)`http://www.gstatic.com/generate_204`300,,50\ncustom_proxy_group=🇺🇲 美国节点`url-test`(美|波特兰|达拉斯|俄勒冈|凤凰城|费利蒙|硅谷|拉斯维加斯|洛杉矶|圣何塞|圣克拉拉|西雅图|芝加哥|US|United States)`http://www.gstatic.com/generate_204`300,,50\n\nenable_rule_generator=true\noverwrite_original_rules=true\n";

// === 增强层 ===
function applyConcordEnhancements(newConfig, options, hooks) {
  if (!newConfig || typeof newConfig !== 'object') return newConfig;

  const opt = options || {};
  const hookOpt = hooks || {};
  const byteOpt = opt.byteDanceAds || {};
  const teleOpt = opt.androidTelemetry || {};
  const target = hookOpt.target || 'AdBlock';

  const rules = Array.isArray(newConfig.rules) ? newConfig.rules.slice() : [];
  const providers =
    newConfig['rule-providers'] && typeof newConfig['rule-providers'] === 'object'
      ? { ...newConfig['rule-providers'] }
      : {};

  const pushRules = [];
  const injectRules = [];
  const addPush = (rule) => {
    if (rule && !pushRules.includes(rule)) pushRules.push(rule);
  };
  const addRule = (rule) => {
    if (rule && !injectRules.includes(rule)) injectRules.push(rule);
  };
  const addDomain = (domain) => addRule(`DOMAIN-SUFFIX,${domain},${target}`);
  const addUrlRegex = (regex) => addRule(`URL-REGEX,${regex},${target}`);

  if (opt.bypassPush !== false) {
    addPush('DOMAIN-SUFFIX,xmpush.xiaomi.com,DIRECT');
    addPush('DOMAIN-SUFFIX,push-api.cloud.huawei.com,DIRECT');
    addPush('DOMAIN-SUFFIX,push-api.cloud.hihonor.com,DIRECT');
  }

  const telemetryProviders = [
    ['huaweiHonor', 'hagezi_huawei', 'native.huawei-onlydomains.txt'],
    ['xiaomi', 'hagezi_xiaomi', 'native.xiaomi-onlydomains.txt'],
    ['oppoRealme', 'hagezi_oppo_realme', 'native.oppo-realme-onlydomains.txt'],
    ['vivo', 'hagezi_vivo', 'native.vivo-onlydomains.txt'],
    ['samsung', 'hagezi_samsung', 'native.samsung-onlydomains.txt'],
  ];

  for (const [key, name, file] of telemetryProviders) {
    if (!teleOpt[key]) continue;
    if (!providers[name]) {
      providers[name] = {
        type: 'http',
        format: 'text',
        interval: 86400,
        behavior: 'domain',
        url: `https://fastly.jsdelivr.net/gh/hagezi/dns-blocklists@main/wildcard/${file}`,
        path: `./ruleset/${name}.txt`,
      };
    }
    addRule(`RULE-SET,${name},${target}`);
  }

  if (teleOpt.huaweiHonor) {
    [
      'hiad.vmall.com',
      'ad.hicloud.com',
      'metrics.data.hicloud.com',
      'metrics2.data.hicloud.com',
      'logservice.hicloud.com',
      'datacollector-dra.dt.hicloud.com',
      'adx-dre.op.hicloud.com',
      'events-dra.op.hicloud.com',
      'ads-drcn.platform.hihonorcloud.com',
      'ads-dra.platform.hihonorcloud.com',
      'rms-behavior-collect-drcn.hihonorcdn.com',
    ].forEach(addDomain);
  }

  if (teleOpt.xiaomi) {
    ['ad.mi.com', 'mistat.xiaomi.com', 'sdkconfig.ad.xiaomi.com', 'api.ad.xiaomi.com', 'tracking.miui.com'].forEach(addDomain);
  }

  if (teleOpt.oppoRealme) {
    ['ads.oppomobile.com', 'adsfs.oppomobile.com', 'ads.heytapmobi.com', 'adsfs.heytapimage.com'].forEach(addDomain);
  }

  if (teleOpt.vivo) {
    [
      'adlog.vivo.com.cn',
      'adreq.vivo.com.cn',
      'adsdk.vivo.com.cn',
      'adxlog.vivo.com.cn',
      'tracking-adnet.vivo.com.cn',
      'ads-marketing-vivofs.vivo.com.cn',
    ].forEach(addDomain);
  }

  if (teleOpt.thirdPartyTracking) {
    [
      'talkingdata.com',
      'talkingdata.net',
      'growingio.com',
      'appsflyer.com',
      'adjust.io',
      'app-measurement.com',
      'cnzz.com',
    ].forEach(addDomain);
    addRule(`DOMAIN,ios.bugly.qq.com,${target}`);
    addRule(`DOMAIN,android.bugly.qq.com,${target}`);
  }

  const byteEnabled = byteOpt.enabled !== false;
  const douyinOn = byteEnabled && byteOpt.douyin !== false;
  const hongguoOn = byteEnabled && byteOpt.hongguo !== false;
  const fanqieOn = byteEnabled && byteOpt.fanqie !== false;
  const anyByte = douyinOn || hongguoOn || fanqieOn;

  if (anyByte) {
    [
      'DOMAIN-SUFFIX,pangolin-sdk-toutiao.com',
      'DOMAIN-SUFFIX,pangolin-sdk-toutiao-b.com',
      'DOMAIN-SUFFIX,pangolin-sdk-toutiao1.com',
      'DOMAIN-SUFFIX,pglstatp-toutiao.com',
      'DOMAIN-SUFFIX,pangle.io',
      'DOMAIN-SUFFIX,i18n-pglstatp.com',
      'DOMAIN-SUFFIX,dsp.toutiao.com',
      'DOMAIN-SUFFIX,adshare.toutiao.com',
      'DOMAIN-SUFFIX,byteorge.com',
      'DOMAIN,ad.toutiao.com',
      'DOMAIN,partner.toutiao.com',
      'DOMAIN,track.toutiao.com',
      'DOMAIN,nativeapp.toutiao.com',
      'DOMAIN,dm.toutiao.com',
      'DOMAIN,dm.bytedance.com',
      'DOMAIN,dm.pstatp.com',
      'DOMAIN,s3a.pstatp.com',
      'DOMAIN,mssdk-bu.bytedance.com',
      'DOMAIN,ug-sinfonlinea.bytedance.com',
      'DOMAIN,bds.snssdk.com',
      'DOMAIN,log.snssdk.com',
      'DOMAIN,extlog.snssdk.com',
      'DOMAIN,toblog.ctobsnssdk.com',
      'DOMAIN,i-lq.snssdk.com',
      'DOMAIN,is-lq.snssdk.com',
      'DOMAIN,security-lq.snssdk.com',
      'DOMAIN,mcs.snssdk.com',
      'DOMAIN,gurd.snssdk.com',
      'DOMAIN,sdfp.snssdk.com',
      'DOMAIN,pangolin.snssdk.com',
      'DOMAIN,gecko-pangle-lf.snssdk.com',
      'DOMAIN,lf-ad-ies.bytecdn.cn',
      'DOMAIN,dig.bdurl.net',
      'DOMAIN,apd-pcdnwxlogin.teg.tencent-cloud.net',
      'DOMAIN,api.iegadp.qq.com',
    ].forEach((rule) => addRule(`${rule},${target}`));

    addRule(`DOMAIN-KEYWORD,-ad-sign.byteimg.com,${target}`);
    addRule(`DOMAIN-KEYWORD,api-access.pangolin-sdk-toutiao,${target}`);
    addRule(`DOMAIN-KEYWORD,log-api.pangolin-sdk-toutiao,${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,-ad-),(DOMAIN-SUFFIX,byteimg.com)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,ssdk-),(DOMAIN-SUFFIX,pangle.io)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,pangolin),(DOMAIN-SUFFIX,sgsnssdk.com)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,lf),(DOMAIN-KEYWORD,-analytics.bytescm.com)),${target}`);
  }

  if (douyinOn) {
    addDomain('activity-ag.awemeughun.com');
    addUrlRegex('^https?://webcast-open\\.douyin\\.com/webcast/openapi/feed/');
    addUrlRegex('^https?://beta-luna\\.douyin\\.com/luna/commerce/v2/commerce_info');
  }

  if (hongguoOn || fanqieOn) {
    ['novelapp.ixigua.com', 'default.ixigua.com'].forEach(addDomain);
    [
      '^https?://.+\\.(pglstatp-toutiao|pstatp)\\.com/(obj|img)/(ad-app-package|ad)/.+',
      '^https?://.+\\.(pglstatp-toutiao|pstatp)\\.com/(obj|img)/web\\.business\\.image/.+',
      '^https?://.+\\.(pglstatp-toutiao|pstatp)\\.com/obj/ad-pattern/renderer',
      '^https?://gurd\\.snssdk\\.com/src/server/v3/package',
      '^https?://.+\\.byteimg\\.com/tos-cn-i-1yzifmftcy/(.+)-jpeg\\.jpeg',
      '^https?://.+\\.pstatp\\.com/obj/mosaic-legacy/.+\\?from=ad',
      '^https?://.+\\.pstatp\\.com/bytecom/resource/track_log/src/.+',
      '^https?://.+\\.snssdk\\.com/video/play/1/toutiao/.+/mp4',
      '^https?://.+\\.snssdk\\.com/api/ad/.+',
      '^https?://.+\\.byteimg\\.com/ad-app-package',
      '^https?://.+\\.byteimg\\.com/web\\.business\\.image',
    ].forEach(addUrlRegex);
  }

  if (anyByte && byteOpt.blockQuic !== false) {
    addRule(
      `AND,((NETWORK,UDP),(DST-PORT,443),(OR,((DOMAIN-SUFFIX,snssdk.com),(DOMAIN-SUFFIX,pstatp.com),(DOMAIN-SUFFIX,byteimg.com),(DOMAIN-SUFFIX,amemv.com),(DOMAIN-SUFFIX,douyin.com),(DOMAIN-SUFFIX,ixigua.com),(DOMAIN-SUFFIX,pangolin-sdk-toutiao.com),(DOMAIN-SUFFIX,pglstatp-toutiao.com),(DOMAIN-SUFFIX,pangle.io),(DOMAIN-SUFFIX,bytedance.com)))),${target}`,
    );
  }

  const existing = new Set(rules);
  const toPush = pushRules.filter((rule) => !existing.has(rule));
  if (toPush.length > 0) {
    rules.unshift(...toPush);
  }

  const toInsert = injectRules.filter((rule) => !existing.has(rule));
  if (toInsert.length > 0) {
    const anchors = Array.isArray(hookOpt.insertBefore)
      ? hookOpt.insertBefore
      : [hookOpt.insertBefore || 'RULE-SET,geolocation-cn'];
    let idx = rules.findIndex((rule) => typeof rule === 'string' && anchors.some((anchor) => rule.startsWith(anchor)));
    if (idx === -1) {
      const matchIdx = rules.findIndex((rule) => typeof rule === 'string' && (rule === 'MATCH' || rule.startsWith('MATCH,')));
      idx = matchIdx === -1 ? 0 : matchIdx;
    }
    rules.splice(idx, 0, ...toInsert);
  }

  newConfig.rules = rules;
  newConfig['rule-providers'] = providers;
  return newConfig;
}

// === ACL4SSR 模板优化脚本 ===
const ACL4SSR_MRS_BASE = 'https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/';
const ACL4SSR_DIRECT_GROUP = '🎯 全球直连';
const ACL4SSR_FINAL_GROUP = '🐟 漏网之鱼';

function parseAcl4ssrIni(iniText) {
  const rulesets = [];
  const groups = [];
  for (const rawLine of String(iniText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#') || line.startsWith('[')) continue;
    if (line.startsWith('ruleset=')) {
      const value = line.slice('ruleset='.length).trim();
      const idx = value.indexOf(',');
      if (idx === -1) continue;
      const group = value.slice(0, idx).trim();
      const def = value.slice(idx + 1).trim();
      if (group && def) rulesets.push({ group, def });
    } else if (line.startsWith('custom_proxy_group=')) {
      const parts = line.slice('custom_proxy_group='.length).split('`').map((s) => s.trim());
      if (parts.length >= 3 && parts[0]) {
        groups.push({ name: parts[0], type: parts[1] || 'select', members: parts.slice(2) });
      }
    }
  }
  return { rulesets, groups };
}

function isInfoProxyName(name) {
  return /剩余|到期|过期|重置|官网|网址|客服|订阅|已用|联系|邮箱|工单|通知|失效|更新节点|余额|套餐|欢迎|群组|频道|@|https?:\/\/|t\.me\/|expire|traffic|流量\s*[:：]/iu.test(
    name,
  );
}

function filterAcl4ssrProxies(originalProxies) {
  const list = Array.isArray(originalProxies) ? originalProxies : [];
  const seen = new Set();
  const proxies = [];
  for (const proxy of list) {
    if (!proxy || typeof proxy.name !== 'string' || !proxy.name.trim()) continue;
    const type = String(proxy.type || '').toLowerCase();
    if (type === 'direct' || type === 'reject' || type === 'rematch' || type === 'tailscale' || type === 'dns') continue;
    if (isInfoProxyName(proxy.name)) continue;
    if (seen.has(proxy.name)) continue;
    seen.add(proxy.name);
    proxies.push(proxy);
  }
  if (proxies.length === 0) {
    throw new Error('配置文件中未找到任何可用代理节点');
  }
  return proxies;
}

function buildAcl4ssrProxyGroups(groupConfigs, nodeNames) {
  const builtin = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);

  const parsed = groupConfigs.map((group) => {
    const matched = [];
    const seen = new Set();
    const fixedRefs = [];
    const urlParams = { url: 'http://www.gstatic.com/generate_204', interval: 300, tolerance: 50 };
    const members = group.members;

    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (/^https?:\/\//i.test(m)) {
        urlParams.url = m;
        const next = members[i + 1];
        if (next !== undefined) {
          if (next.includes(',')) {
            const seg = next.split(',');
            if (seg[0] && /^\d+$/.test(seg[0])) urlParams.interval = Number(seg[0]);
            if (seg[2] && /^\d+$/.test(seg[2])) urlParams.tolerance = Number(seg[2]);
          } else if (/^\d+$/.test(next)) {
            urlParams.interval = Number(next);
          }
          i += 1;
        }
        continue;
      }
      if (!m) continue;
      if (m.startsWith('[]')) {
        const ref = m.slice(2).trim();
        if (ref) fixedRefs.push(ref);
        continue;
      }
      if (m === '.*') {
        for (const name of nodeNames) {
          if (!seen.has(name)) {
            seen.add(name);
            matched.push(name);
          }
        }
        continue;
      }
      let re;
      try {
        re = new RegExp(m, 'i');
      } catch {
        continue;
      }
      for (const name of nodeNames) {
        if (re.test(name) && !seen.has(name)) {
          seen.add(name);
          matched.push(name);
        }
      }
    }

    return { ...group, matched, fixedRefs, urlParams };
  });

  const available = new Set([...builtin, ...nodeNames]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const group of parsed) {
      if (available.has(group.name)) continue;
      if (group.matched.length > 0 || group.fixedRefs.some((ref) => available.has(ref))) {
        available.add(group.name);
        changed = true;
      }
    }
  }

  const result = [];
  for (const group of parsed) {
    if (!available.has(group.name)) continue;
    const proxies = [];
    const seen = new Set();
    const push = (item) => {
      if (item && available.has(item) && !seen.has(item)) {
        seen.add(item);
        proxies.push(item);
      }
    };
    for (const ref of group.fixedRefs) push(ref);
    for (const name of group.matched) push(name);
    if (proxies.length === 0) continue;

    const type = group.type || 'select';
    const out = { name: group.name, type, proxies };
    if (type === 'url-test' || type === 'fallback' || type === 'load-balance') {
      out.url = group.urlParams.url;
      out.interval = group.urlParams.interval;
      out.tolerance = group.urlParams.tolerance;
    }
    result.push(out);
  }
  return result;
}

function toAcl4ssrMirrorUrl(url) {
  return url.startsWith('https://raw.githubusercontent.com/') ? `https://gh-proxy.org/${url}` : url;
}

function acl4ssrProviderNameFromUrl(url) {
  const file = url
    .split('?')[0]
    .split('/')
    .pop()
    .replace(/\.(list|txt|yaml|yml|mrs)$/i, '');
  const snake = file
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return `acl4ssr_${snake || 'rules'}`;
}

function buildAcl4ssrDnsConfig(ipv6Enabled) {
  return {
    enable: true,
    ipv6: ipv6Enabled === true,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/16',
    'fake-ip-filter': [
      '*.lan',
      '*.local',
      'localhost',
      '*.arpa',
      'dns.msftncsi.com',
      'www.msftconnecttest.com',
      'www.msftncsi.com',
    ],
    'default-nameserver': ['223.5.5.5', '119.29.29.29'],
    'proxy-server-nameserver': ['223.5.5.5', '119.29.29.29'],
    'direct-nameserver': ['223.5.5.5', '119.29.29.29'],
    'direct-nameserver-follow-policy': true,
    nameserver: ['https://doh.pub/dns-query', 'https://dns.alidns.com/dns-query'],
    fallback: ['https://dns.google/dns-query#🚀 节点选择', 'https://1.1.1.1/dns-query#🚀 节点选择'],
    'fallback-filter': {
      geoip: true,
      'geoip-code': 'CN',
      ipcidr: ['240.0.0.0/4'],
    },
  };
}

function main(config) {
  const sourceConfig = config && typeof config === 'object' ? config : {};
  const { rulesets, groups } = parseAcl4ssrIni(typeof ACL4SSR_INI === 'string' ? ACL4SSR_INI : '');
  const proxies = filterAcl4ssrProxies(sourceConfig.proxies);
  const nodeNames = proxies.map((p) => p.name);
  const proxyGroups = buildAcl4ssrProxyGroups(groups, nodeNames);

  const providers = {
    private_ip: {
      type: 'http',
      format: 'mrs',
      interval: 86400,
      behavior: 'ipcidr',
      url: `${ACL4SSR_MRS_BASE}geoip/private.mrs`,
      path: './ruleset/private_ip.mrs',
    },
    cn_ip: {
      type: 'http',
      format: 'mrs',
      interval: 86400,
      behavior: 'ipcidr',
      url: `${ACL4SSR_MRS_BASE}geoip/cn.mrs`,
      path: './ruleset/cn_ip.mrs',
    },
  };

  const rules = [`RULE-SET,private_ip,${ACL4SSR_DIRECT_GROUP},no-resolve`];
  const addRule = (rule) => {
    if (rule && !rules.includes(rule)) rules.push(rule);
  };

  for (const ruleset of rulesets) {
    const { group, def } = ruleset;
    if (/^https?:\/\//i.test(def)) {
      const name = acl4ssrProviderNameFromUrl(def);
      providers[name] = {
        type: 'http',
        behavior: 'classical',
        format: 'text',
        interval: 86400,
        url: toAcl4ssrMirrorUrl(def),
        path: `./ruleset/${name}.list`,
      };
      addRule(`RULE-SET,${name},${group}`);
    } else if (/^\[\]GEOIP,LAN/i.test(def)) {
      addRule(`RULE-SET,private_ip,${group},no-resolve`);
    } else if (/^\[\]GEOIP,CN/i.test(def)) {
      addRule(`RULE-SET,cn_ip,${group}`);
    } else if (/^\[\]FINAL/i.test(def)) {
      addRule(`MATCH,${group}`);
    } else if (def.startsWith('[]')) {
      addRule(`${def.slice(2)},${group}`);
    }
  }

  if (!rules.some((r) => r.startsWith('MATCH,'))) {
    addRule(`MATCH,${ACL4SSR_FINAL_GROUP}`);
  }

  const baseConfig = {
    ...sourceConfig,
    proxies,
    'proxy-groups': proxyGroups,
    'rule-providers': providers,
    rules,
    dns: buildAcl4ssrDnsConfig(sourceConfig.ipv6 === true),
    hosts: {
      ...(sourceConfig.hosts || {}),
      'doh.pub': ['1.12.12.12', '120.53.53.53'],
      'dns.google': ['8.8.8.8', '8.8.4.4'],
      'services.googleapis.cn': 'services.googleapis.com',
    },
    'mixed-port': sourceConfig['mixed-port'] || 7890,
    'allow-lan': sourceConfig['allow-lan'] === true,
    mode: 'rule',
    'unified-delay': true,
    'tcp-concurrent': true,
    'find-process-mode': 'strict',
    ipv6: sourceConfig.ipv6 === true,
    profile: {
      'store-selected': true,
      'store-fake-ip': true,
    },
  };

  const googleCnAnchors = Object.keys(providers)
    .filter((name) => name.includes('google_cn'))
    .map((name) => `RULE-SET,${name}`);
  const insertBefore = googleCnAnchors.length > 0 ? googleCnAnchors : ['RULE-SET,acl4ssr_china_domain'];

  return applyConcordEnhancements(baseConfig, ENHANCEMENT_OPTIONS, {
    target: '🛑 全球拦截',
    insertBefore,
  });
}
