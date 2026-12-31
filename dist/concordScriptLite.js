// 自动生成文件：由 upstream/concordScriptLite.js + patch/enhance.js + config.json 构建，请勿直接手改。
const ENHANCEMENT_OPTIONS = {
  "geoipToMrs": true,
  "smartGroups": true,
  "dnsLeakProtect": true,
  "groupIcons": true,
  "byteDanceAds": {
    "enabled": true,
    "douyin": true,
    "hongguo": true,
    "fanqie": true,
    "blockQuic": true
  }
};
const UPSTREAM_OPTIONS = {
  "smart": {
    "timeout": 5000,
    "url": "https://captive.apple.com",
    "max-failed-times": 3,
    "empty-fallback": "REJECT",
    "interval": 600,
    "lazy": true,
    "tolerance": 30,
    "exclude-type": "direct"
  },
  "dns": {
    "chinaDns": [
      "223.5.5.5#DIRECT",
      "119.29.29.29#DIRECT"
    ],
    "foreignDns": [
      "1.1.1.1#默认代理",
      "https://dns.google/dns-query#默认代理"
    ],
    "defaultDns": [
      "114.114.114.114#DIRECT",
      "tls://223.5.5.5#DIRECT",
      "https://1.12.12.12/dns-query#DIRECT"
    ],
    "proxyServerDns": [
      "114.114.114.114#DIRECT",
      "tls://223.5.5.5#DIRECT",
      "https://doh.pub/dns-query#DIRECT"
    ],
    "hosts": {
      "doh.pub": [
        "1.12.12.12",
        "120.53.53.53"
      ],
      "dns.google": [
        "8.8.8.8",
        "8.8.4.4"
      ],
      "services.googleapis.cn": "services.googleapis.com"
    }
  }
};

const ICON_ROOT = 'https://gh-proxy.org/https://raw.githubusercontent.com/lishiyaa0/FlClash-icons/main/';
const GEOIP_MRS_BASE = 'https://gh-proxy.org/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/';
const GEOSITE_MRS_BASE = 'https://gh-proxy.org/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/';
const REPO_RULES_BASE = 'https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/';

// FlClash 策略组图标：按组名精确匹配 FlClash-icons 资源路径
const GROUP_ICONS = {
  '🚀 节点选择': 'mihomo/select.png',
  '♻️ 自动选择': 'mihomo/networktest.png',
  '🚀 手动切换': 'mihomo/all.png',
  '🎯 全球直连': 'mihomo/direct.png',
  '🛑 全球拦截': 'mihomo/block.png',
  '🐟 漏网之鱼': 'mihomo/match.png',
  '🇭🇰 香港节点': 'mihomo/Hongkong.png',
  '🇯🇵 日本节点': 'mihomo/Japan_1.png',
  '🇸🇬 狮城节点': 'mihomo/Singapore.png',
  '🇺🇲 美国节点': 'mihomo/America.png',
  '🤖 AI服务': 'color/AIA.png',
  '📺 海外流媒体': 'dark/GlobalMedia.png',
  '🛡️ 遥测拦截': 'dark/Hijacking.png',
  '📺 字节去广告': 'color/AdBlack.png',
};

function findDnsProxyGroup(groups) {
  if (!Array.isArray(groups)) return '';
  const preferred = ['🌐 DNS 出口', '🚀 节点选择', '节点选择', '默认代理', 'Proxy', '代理'];
  for (const name of preferred) {
    if (groups.some((group) => group && group.name === name)) return name;
  }
  const auto = groups.find((group) => group && group.name === '♻️ 自动选择');
  if (auto) return auto.name;
  const candidate = groups.find((group) => {
    if (!group || !Array.isArray(group.proxies)) return false;
    if (group.name === '🎯 全球直连' || group.name === '🛑 全球拦截') return false;
    return group.proxies.some(
      (member) =>
        typeof member === 'string' &&
        !['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS'].includes(member.toUpperCase()),
    );
  });
  return candidate ? candidate.name : '';
}

function applyConcordEnhancements(config, options, upstreamOptions) {
  if (!config || typeof config !== 'object') return config;
  const opt = options || {};
  const upstream = upstreamOptions || {};
  const result = { ...config };

  const groups = Array.isArray(result['proxy-groups'])
    ? result['proxy-groups'].map((group) => (group && typeof group === 'object' ? { ...group } : group))
    : null;
  if (groups) result['proxy-groups'] = groups;

  let rules = Array.isArray(result.rules) ? result.rules.slice() : [];
  const providers =
    result['rule-providers'] && typeof result['rule-providers'] === 'object'
      ? { ...result['rule-providers'] }
      : {};

  const findGeoipProvider = (file) =>
    Object.keys(providers).find((name) => {
      const provider = providers[name];
      return (
        provider &&
        typeof provider.url === 'string' &&
        provider.url.replace(/^https:\/\/gh-proxy\.org\//, '').endsWith(`/geoip/${file}`)
      );
    });

  const ensureGeoipProvider = (file, defaultName) => {
    const existing = findGeoipProvider(file);
    if (existing) return existing;
    providers[defaultName] = {
      type: 'http',
      behavior: 'ipcidr',
      format: 'mrs',
      url: `${GEOIP_MRS_BASE}${file}`,
      path: `./ruleset/${defaultName}.mrs`,
      interval: 86400,
    };
    return defaultName;
  };

  // GEOIP 适配：Concord 的 GEOIP 只读 mmdb，把 CN/LAN 改写为 mrs ipcidr 规则集
  if (opt.geoipToMrs !== false) {
    if (rules.some((rule) => typeof rule === 'string' && /^GEOIP,CN(,|$)/i.test(rule))) {
      const provider = ensureGeoipProvider('cn.mrs', 'geoip_cn');
      rules = rules.map((rule) => {
        if (typeof rule !== 'string') return rule;
        const match = rule.match(/^GEOIP,CN,([^,]+)(,.*)?$/i);
        return match ? `RULE-SET,${provider},${match[1]}${match[2] || ''}` : rule;
      });
    }
    if (rules.some((rule) => typeof rule === 'string' && /^GEOIP,LAN(,|$)/i.test(rule))) {
      const provider = ensureGeoipProvider('private.mrs', 'geoip_private');
      rules = rules.map((rule) => {
        if (typeof rule !== 'string') return rule;
        const match = rule.match(/^GEOIP,LAN,([^,]+)(,.*)?$/i);
        return match ? `RULE-SET,${provider},${match[1]}${match[2] || ''}` : rule;
      });
    }
  }

  // smart 策略组：使用 smart 检测参数，只升级自动选择与四地区组
  if (opt.smartGroups !== false && groups) {
    const smartOptions = {
      url: 'https://captive.apple.com',
      interval: 600,
      timeout: 5000,
      'max-failed-times': 3,
      'empty-fallback': 'REJECT',
      lazy: true,
      tolerance: 30,
      'exclude-type': 'direct',
      ...(upstream.smart || {}),
      type: 'smart',
    };
    for (const group of groups) {
      if (!group || group.type !== 'url-test') continue;
      const isAuto = group.name === '♻️ 自动选择';
      const isRegion = typeof group.name === 'string' && /^(?:🇭🇰|🇯🇵|🇸🇬|🇺🇲).*节点$/.test(group.name);
      if (!isAuto && !isRegion) continue;
      Object.assign(group, smartOptions);
    }
  }

  // 字节系高级拦截：域名名单由 ini 的遥测/字节规则集承担，这里只补模板规则集表达不了的 URL-REGEX / AND / QUIC
  const byteOpt = opt.byteDanceAds || {};
  const byteGroup = groups ? groups.find((group) => group && group.name === '📺 字节去广告') : null;
  if (byteOpt.enabled !== false && byteGroup) {
    const target = '📺 字节去广告';
    const extraRules = [];
    const addRule = (rule) => {
      if (rule && !rules.includes(rule) && !extraRules.includes(rule)) extraRules.push(rule);
    };
    const douyinOn = byteOpt.douyin !== false;
    const hongguoOn = byteOpt.hongguo !== false;
    const fanqieOn = byteOpt.fanqie !== false;

    addRule(`DOMAIN-KEYWORD,-ad-sign.byteimg.com,${target}`);
    addRule(`DOMAIN-KEYWORD,api-access.pangolin-sdk-toutiao,${target}`);
    addRule(`DOMAIN-KEYWORD,log-api.pangolin-sdk-toutiao,${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,-ad-),(DOMAIN-SUFFIX,byteimg.com)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,ssdk-),(DOMAIN-SUFFIX,pangle.io)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,pangolin),(DOMAIN-SUFFIX,sgsnssdk.com)),${target}`);
    addRule(`AND,((DOMAIN-KEYWORD,lf),(DOMAIN-KEYWORD,-analytics.bytescm.com)),${target}`);

    if (douyinOn) {
      addRule(`URL-REGEX,^https?://webcast-open\\.douyin\\.com/webcast/openapi/feed/,${target}`);
      addRule(`URL-REGEX,^https?://beta-luna\\.douyin\\.com/luna/commerce/v2/commerce_info,${target}`);
    }
    if (hongguoOn || fanqieOn) {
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
      ].forEach((regex) => addRule(`URL-REGEX,${regex},${target}`));
    }
    if ((douyinOn || hongguoOn || fanqieOn) && byteOpt.blockQuic !== false) {
      addRule(
        `AND,((NETWORK,UDP),(DST-PORT,443),(OR,((DOMAIN-SUFFIX,snssdk.com),(DOMAIN-SUFFIX,pstatp.com),(DOMAIN-SUFFIX,byteimg.com),(DOMAIN-SUFFIX,amemv.com),(DOMAIN-SUFFIX,douyin.com),(DOMAIN-SUFFIX,ixigua.com),(DOMAIN-SUFFIX,pangolin-sdk-toutiao.com),(DOMAIN-SUFFIX,pglstatp-toutiao.com),(DOMAIN-SUFFIX,pangle.io),(DOMAIN-SUFFIX,bytedance.com)))),${target}`,
      );
    }

    if (extraRules.length > 0) {
      let insertIdx = -1;
      for (let i = 0; i < rules.length; i++) {
        if (typeof rules[i] === 'string' && rules[i].endsWith(`,${target}`)) insertIdx = i;
      }
      if (insertIdx === -1) {
        const fallbackIdx = rules.findIndex(
          (rule) =>
            typeof rule === 'string' &&
            (rule.endsWith(',🛑 全球拦截') || /^MATCH(,|$)/i.test(rule) || /^FINAL(,|$)/i.test(rule)),
        );
        insertIdx = fallbackIdx === -1 ? rules.length : fallbackIdx;
      } else {
        insertIdx += 1;
      }
      rules.splice(insertIdx, 0, ...extraRules);
    }
  }

  // 规则兜底排序：MATCH / FINAL 必须位于最后，转换器追加在模板之后的规则才不会变成死规则
  const catchAll = [];
  rules = rules.filter((rule) => {
    if (typeof rule === 'string' && (/^MATCH(,|$)/i.test(rule) || /^FINAL(,|$)/i.test(rule))) {
      catchAll.push(rule);
      return false;
    }
    return true;
  });
  if (catchAll.length > 0) rules.push(...catchAll);

  if (Array.isArray(result.rules) || rules.length > 0) result.rules = rules;

  // DNS 防泄漏加固：nameserver-policy 统一使用 rule-set:<provider> 表达，避免依赖 GeoSite 数据库
  // 国外域名走代理出口 DoH、国内/直连域名走国内 DoH、局域网走 system、节点域名解析全加密直连
  if (opt.dnsLeakProtect !== false && result.dns && typeof result.dns === 'object') {
    result.ipv6 = false;
    const dns = { ...result.dns };
    dns.enable = true;
    dns.ipv6 = false;
    if (!dns['enhanced-mode']) {
      dns['enhanced-mode'] = 'fake-ip';
      dns['fake-ip-range'] = '198.18.0.1/16';
    }
    const proxyGroup = findDnsProxyGroup(groups);
    const proxySuffix = proxyGroup ? `#${proxyGroup}` : '';
    const foreignBase = ['https://1.1.1.1/dns-query', 'https://8.8.8.8/dns-query'];
    const foreignServers = foreignBase.map((server) => `${server}${proxySuffix}`);
    const domesticServers = ['https://223.5.5.5/dns-query#DIRECT', 'https://doh.pub/dns-query#DIRECT'];

    const findDomainProvider = (urlSuffix) =>
      Object.keys(providers).find((name) => {
        const provider = providers[name];
        return (
          provider &&
          provider.behavior === 'domain' &&
          typeof provider.url === 'string' &&
          provider.url.replace(/^https:\/\/gh-proxy\.org\//, '').endsWith(urlSuffix)
        );
      });
    const ensureDomainProvider = (urlSuffix, defaultName, url, pathName, format) => {
      const existing = findDomainProvider(urlSuffix);
      if (existing) return existing;
      providers[defaultName] = {
        type: 'http',
        behavior: 'domain',
        ...(format ? { format } : {}),
        url,
        path: `./ruleset/${pathName}`,
        interval: 86400,
      };
      return defaultName;
    };

    const cnProvider = ensureDomainProvider(
      '/geosite/cn.mrs',
      'geosite_cn',
      `${GEOSITE_MRS_BASE}cn.mrs`,
      'geosite_cn.mrs',
      'mrs',
    );
    const privateProvider = ensureDomainProvider(
      '/geosite/private.mrs',
      'geosite_private',
      `${GEOSITE_MRS_BASE}private.mrs`,
      'geosite_private.mrs',
      'mrs',
    );
    const ntpProvider = ensureDomainProvider(
      '/geosite/category-ntp.mrs',
      'geosite_ntp',
      `${GEOSITE_MRS_BASE}category-ntp.mrs`,
      'geosite_ntp.mrs',
      'mrs',
    );
    const directDomainsProvider = ensureDomainProvider(
      '/dist/rules/direct-domains.yaml',
      'direct_domains',
      `${REPO_RULES_BASE}direct-domains.yaml`,
      'direct_domains.yaml',
      null,
    );

    dns['respect-rules'] = true;
    if (dns['use-hosts'] === undefined) dns['use-hosts'] = true;
    if (dns['use-system-hosts'] === undefined) dns['use-system-hosts'] = true;
    dns['default-nameserver'] =
      Array.isArray(dns['default-nameserver']) && dns['default-nameserver'].length > 0
        ? dns['default-nameserver']
        : ['223.5.5.5', '119.29.29.29'];
    dns.nameserver = foreignServers;
    dns['proxy-server-nameserver'] = domesticServers;
    dns['direct-nameserver'] = domesticServers;
    if (dns['direct-nameserver-follow-policy'] === undefined) dns['direct-nameserver-follow-policy'] = true;

    const policy = {};
    if (dns['nameserver-policy'] && typeof dns['nameserver-policy'] === 'object') {
      for (const [key, value] of Object.entries(dns['nameserver-policy'])) {
        if (/^geosite:/i.test(key)) continue;
        policy[key] = value;
      }
    }
    policy[`rule-set:${cnProvider}`] = domesticServers;
    policy[`rule-set:${privateProvider}`] = 'system';
    policy[`rule-set:${directDomainsProvider}`] = domesticServers;

    // 代理组对应的域名规则集：DNS 走同一策略组出口，避免 DNS 解析地区与出口节点不一致
    const groupNames = new Set((groups || []).map((group) => group && group.name).filter(Boolean));
    const excludedTargets = new Set(['🎯 全球直连', '🛑 全球拦截', 'DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);
    for (const rule of rules) {
      if (typeof rule !== 'string') continue;
      const match = rule.match(/^RULE-SET,([^,]+),([^,]+)/i);
      if (!match) continue;
      const [, providerName, target] = match;
      const provider = providers[providerName];
      if (!provider || provider.behavior !== 'domain') continue;
      if (!groupNames.has(target) || excludedTargets.has(target)) continue;
      if (providerName === cnProvider || providerName === privateProvider) continue;
      policy[`rule-set:${providerName}`] = foreignBase.map((server) => `${server}#${target}`);
    }
    dns['nameserver-policy'] = policy;

    if (dns['enhanced-mode'] === 'fake-ip') {
      const rawFilter = Array.isArray(dns['fake-ip-filter']) ? dns['fake-ip-filter'].slice() : [];
      const filter = [];
      const addFilter = (entry) => {
        if (entry && !filter.includes(entry)) filter.push(entry);
      };
      for (const entry of rawFilter) {
        if (typeof entry !== 'string') continue;
        if (entry === 'geosite:private') addFilter(`rule-set:${privateProvider}`);
        else if (entry === 'geosite:category-ntp') addFilter(`rule-set:${ntpProvider}`);
        else if (entry === 'geosite:cn') addFilter(`rule-set:${cnProvider}`);
        else if (/^geosite:/i.test(entry)) continue;
        else addFilter(entry);
      }
      addFilter(`rule-set:${privateProvider}`);
      addFilter(`rule-set:${ntpProvider}`);
      addFilter(`rule-set:${cnProvider}`);
      for (const basic of ['*.lan', '*.local', 'localhost', '*.arpa']) addFilter(basic);
      dns['fake-ip-filter'] = filter;
    }

    const hosts = result.hosts && typeof result.hosts === 'object' ? { ...result.hosts } : {};
    const upstreamHosts = (upstream.dns && upstream.dns.hosts) || {};
    const hostPlan = {
      'doh.pub': ['1.12.12.12', '120.53.53.53'],
      'dns.google': ['8.8.8.8', '8.8.4.4'],
      'services.googleapis.cn': 'services.googleapis.com',
      ...upstreamHosts,
    };
    for (const [key, value] of Object.entries(hostPlan)) {
      if (key in hosts) continue;
      hosts[key] = Array.isArray(value) ? [...value] : value;
    }
    result.hosts = hosts;

    result.dns = dns;
  }

  if (Object.keys(providers).length > 0) result['rule-providers'] = providers;

  // FlClash 策略组图标：按组名直接写入 icon 字段，仅作用于客户端显示
  if (opt.groupIcons !== false && groups) {
    for (const group of groups) {
      if (!group || typeof group.name !== 'string') continue;
      const file = GROUP_ICONS[group.name];
      if (file && !group.icon) group.icon = ICON_ROOT + file;
    }
  }

  return result;
}

function main(config) {
  return applyConcordEnhancements(config, ENHANCEMENT_OPTIONS, UPSTREAM_OPTIONS);
}
