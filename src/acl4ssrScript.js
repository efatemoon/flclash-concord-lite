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
