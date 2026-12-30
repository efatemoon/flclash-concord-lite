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

  // DNS 防泄漏加固：国外域名 DNS 查询走代理出口、国内域名走国内 DNS，仅在用户未显式关闭时应用
  if (opt.dnsLeakProtect !== false && newConfig.dns && typeof newConfig.dns === 'object') {
    const dns = { ...newConfig.dns };
    const policy = { ...(dns['nameserver-policy'] || {}) };
    policy['rule-set:geolocation-!cn'] = ['1.1.1.1#默认代理', 'https://dns.google/dns-query#默认代理'];
    policy['rule-set:geolocation-cn'] = ['223.5.5.5#DIRECT', '119.29.29.29#DIRECT'];
    dns['nameserver-policy'] = policy;
    newConfig.dns = dns;
  }

  return newConfig;
}
