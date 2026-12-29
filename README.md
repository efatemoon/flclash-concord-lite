# flclash-concord-lite

自动同步上游脚本/模板并注入增强规则的 FlClash 覆写脚本仓库，提供两个脚本：

1. **精简增强版**：基于 `AIsouler/MyClash` 的 `concordScriptLite.js`
2. **ACL4SSR 优化版**：基于 `ACL4SSR/ACL4SSR` 的 `ACL4SSR_Online_Mini_MultiCountry.ini` 模板

两个脚本共用同一套增强开关（`config.json`），默认开启：抖音 / 红果 / 番茄广告过滤 + 华为/荣耀系统遥测过滤；每 12 小时自动同步上游并重新构建。

## 直接使用

在 FlClash 的覆写脚本中任选其一：

**精简增强版（推荐与原脚本习惯一致）：**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

**ACL4SSR 优化版（基于 ACL4SSR_Online_Mini_MultiCountry.ini）：**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/acl4ssrScript.js
```

**调整版 ACL4SSR_Online_Mini_MultiCountry.ini（供 Subconverter 或查看）：**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini
```

如果 raw 访问较慢，可在链接前加 `https://gh-proxy.org/` 镜像前缀。

## 功能开关

修改仓库根目录的 [`config.json`](config.json) 并提交，GitHub Actions 会自动重新构建两个脚本；也可在 Actions 页面手动运行 `Sync upstream & build`。

```json
{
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
}
```

| 字段 | 默认 | 说明 |
|---|---|---|
| `byteDanceAds.enabled` | `true` | 字节系（抖音/红果/番茄）广告过滤总开关 |
| `byteDanceAds.douyin` | `true` | 抖音广告/追踪接口规则 |
| `byteDanceAds.hongguo` | `true` | 红果短剧广告/追踪规则 |
| `byteDanceAds.fanqie` | `true` | 番茄小说章末广告/追踪规则 |
| `byteDanceAds.blockQuic` | `true` | 阻断字节系 UDP 443（QUIC），使流量回落 TCP/TLS 便于 MITM 改写 |
| `androidTelemetry.huaweiHonor` | `true` | 华为/荣耀原生追踪器规则集 `hagezi_huawei` + 补充遥测/广告域名 |
| `androidTelemetry.xiaomi` | `false` | 小米/Redmi 原生追踪器规则集 `hagezi_xiaomi` + 补充遥测域名 |
| `androidTelemetry.oppoRealme` | `false` | OPPO/一加/realme 原生追踪器规则集 + 补充广告域名 |
| `androidTelemetry.vivo` | `false` | vivo/iQOO 原生追踪器规则集 + 补充广告域名 |
| `androidTelemetry.samsung` | `false` | 三星原生追踪器规则集 |
| `androidTelemetry.thirdPartyTracking` | `false` | TalkingData/GrowingIO/AppsFlyer/Adjust/CNZZ/Bugly 等第三方追踪 |
| `bypassPush` | `true` | 放行小米/华为/荣耀推送域名直连，避免广告规则误杀通知 |

> 生成的脚本顶部也包含 `const ENHANCEMENT_OPTIONS = ...;`，可在本地副本直接修改后使用。
> 所有注入规则目标均指向原脚本的拦截策略组（精简版为 `AdBlock`，ACL4SSR 版为 `🛑 全球拦截`）；在 FlClash 中把该组切为放行/直连可一键临时关闭拦截。

## 脚本一：精简增强版（concordScriptLite）

为兼容上游 12 小时自动更新，不修改上游正文，采用尾部包装 + 规则注入：

1. **脚本顶部**：写入 `ENHANCEMENT_OPTIONS` 配置对象。
2. **上游主体**：保留原精简版脚本，仅将 `function main(config)` 重命名为 `function __upstreamMain(config)`，末尾新增 `function main(config)` 调用 `applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS)`。
3. **Rule Providers 注入**：按开关向 `newConfig['rule-providers']` 追加 `hagezi_*` 纯域名规则集（`format: 'text'`、`behavior: 'domain'`，来源 `fastly.jsdelivr.net/gh/hagezi/dns-blocklists@main/wildcard/native.*-onlydomains.txt`）。
4. **规则注入位置**：在 `newConfig.rules` 中定位 `RULE-SET,geolocation-cn,直连`，把遥测规则集、字节系广告域名/关键词/URL-REGEX/QUIC 规则插到它**之前**；推送放行规则放在最前。原因：上游会把国内域名优先 `geolocation-cn -> 直连`，若插在后面会被直连抢先命中导致拦截失效。

如果上游未来改变 `function main(config)` 签名，构建会直接报错而不会发布错误脚本。

## 脚本二：ACL4SSR 优化版（ACL4SSR_Online_Mini_MultiCountry.ini）

自动同步上游模板 [`ACL4SSR_Online_Mini_MultiCountry.ini`](https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini)，在保留模板分流语义的前提下做以下优化：

1. **策略组兼容与容错**
   - 保留模板全部组名与顺序：`🚀 节点选择`、`🚀 手动切换`、`♻️ 自动选择`、`🎯 全球直连`、`🛑 全球拦截`、`🐟 漏网之鱼`、`🇭🇰 香港节点`、`🇯🇵 日本节点`、`🇸🇬 狮城节点`、`🇺🇲 美国节点`。
   - 按模板正则自动归类节点；某地区无节点时自动跳过该组并从其它组引用中剔除，不产生悬空引用。
   - 过滤剩余流量、到期、重置、失效提示等信息节点，避免自动测速误选；同时不误杀含“勿跑大流量”等正常节点。
2. **规则集与分流顺序优化**
   - 直接加载模板中的 ACL4SSR `.list` 规则集（`behavior: classical`、`format: text`），URL 自动加 `gh-proxy.org` 镜像前缀，避免 Subconverter 转换依赖。
   - 补全私有 IP 直连 `private_ip`（`mrs`）放在最前；用 `cn_ip`（`mrs`）替代 `GEOIP,CN`，避免依赖本地 geoip 数据下载。
   - 规则顺序：`private_ip` → `LocalAreaNetwork` → `UnBan` → `BanAD` → `BanProgramAD` → 注入增强（华为/荣耀遥测、字节广告、QUIC）→ `GoogleCN` → `SteamCN` → `Telegram` → `ProxyMedia` → `ProxyLite` → `ChinaDomain` → `ChinaCompanyIp` → `cn_ip` → `MATCH,🐟 漏网之鱼`；推送放行规则放最前。确保广告/遥测优先于国内直连且不被 `UnBan`/广告规则误杀。
3. **DNS 防泄漏优化**
   - `fake-ip` 模式，`default-nameserver` / `proxy-server-nameserver` / `direct-nameserver` 使用国内直连 DNS（223.5.5.5、119.29.29.29）。
   - `nameserver` 用国内 DoH（doh.pub、alidns），`fallback` 走 `#🚀 节点选择` 代理解析境外域名，开启 `fallback-filter`（CN geoip + 240.0.0.0/4）防止 DNS 污染与泄漏。
4. **保留原订阅附加配置**
   - 透传原订阅的 `sniffer`、`tun`、`geox-url`、`external-controller` 等字段，避免丢弃嗅探导致 MITM 模块无法还原域名。
5. **增强复用**
   - 复用 `patch/enhance.js`，目标拦截组映射为 `🛑 全球拦截`，注入位置锚定在 `RULE-SET,acl4ssr_google_cn` 之前（即 BanProgramAD 之后、GoogleCN 之前），确保国内直连规则不会抢先放行遥测/字节广告域名。
6. **调整版 INI 产物**
   - 构建时同步生成 `dist/ACL4SSR_Online_Mini_MultiCountry.ini`，并直接嵌入 `dist/acl4ssrScript.js` 的 `ACL4SSR_INI`，保证两者一致。
   - 调整内容：全部 `ruleset=` 规则集 URL 加上 `https://gh-proxy.org/` 镜像前缀；`GEOIP,LAN` 保持注释并注明 Concord 的 GEOIP 仅读 mmdb、私有 IP 已由 `LocalAreaNetwork.list` 覆盖；保留 `GEOIP,CN`、10 个 `custom_proxy_group` 以及 `enable_rule_generator` / `overwrite_original_rules`。
   - 获取地址：`https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini`

## 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- 每 12 小时运行一次（cron `17 */12 * * *`，UTC 00:17 / 12:17）
- 同步 `concordScriptLite.js` 与 `ACL4SSR_Online_Mini_MultiCountry.ini` 两个上游
- 支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、`src/`、构建脚本后 push 也会触发重建
- **保活机制**：GitHub 会在仓库连续 60 天无提交活动后自动停用定时任务；工作流在无上游变化且距上次提交满 30 天时自动提交 `state/heartbeat.json` 心跳，避免定时任务被停用

## 本地运行

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs        # 拉取上游脚本与 ACL4SSR 模板（raw 失败时回退 gh-proxy）
node build.mjs       # 生成 dist/concordScriptLite.js 和 dist/acl4ssrScript.js
node test.mjs        # 校验精简增强版
node test-acl4ssr.mjs # 校验 ACL4SSR 优化版
```

## 目录结构

```text
.
├── .github/workflows/sync.yml            # 12 小时同步 + 构建 + 测试 + 保活
├── config.json                           # 共用功能开关配置
├── patch/enhance.js                      # 共用增强注入逻辑
├── src/acl4ssrScript.js                  # ACL4SSR 模板解析与优化逻辑
├── upstream/concordScriptLite.js         # 上游精简版脚本（自动同步）
├── upstream/ACL4SSR_Online_Mini_MultiCountry.ini # 上游 ACL4SSR 模板（自动同步）
├── dist/concordScriptLite.js             # 精简增强版最终脚本
├── dist/acl4ssrScript.js                 # ACL4SSR 优化版最终脚本
├── dist/ACL4SSR_Online_Mini_MultiCountry.ini # 调整版 ACL4SSR 模板（Concord 适配）
├── build.mjs                             # 构建脚本
├── sync.mjs                              # 上游拉取脚本
├── test.mjs                              # 精简增强版自检
├── test-acl4ssr.mjs                      # ACL4SSR 优化版自检
└── package.json
```

## Concord 内核兼容性

FlClash 使用的 Concord 内核（Rust 编写，兼容 Clash/mihomo 配置）已实测适配本仓库两个脚本生成的配置：

- 用 Concord `v0.1.1` 官方 Windows 二进制执行 `concord -t` 与 `concord -t --android` 校验三个真实订阅生成的 6 份配置：全部通过（exit 0、0 warning、0 error）。
- 额外用 `concord -t` 以 `type: inline, behavior: classical` 验证 `ProxyMedia.list` 全量 310 条（含带 `\/` 的 `URL-REGEX` 与 `PROCESS-NAME`）：`{"warnings":[]}` 通过；Concord 文本规则集解析会跳过 `#`、`//` 注释与空行。
- 仅出现原订阅节点自带的 `sni`/`servername`/`metadata` 被忽略的 `info` 提示；精简增强版另有上游脚本原有的 `NETWORK,UDP,REJECT` 位于 `MATCH` 之后的 `rule_unreachable`（`info`，非增强层引入）；ACL4SSR 版无任何非节点提示。
- Concord 支持本仓库用到的全部特性：`rule-providers` 的 `mrs`（`ipcidr`）、`text`（`domain` / `classical`）、`AND`/`OR`/`NOT` 逻辑规则、`NETWORK`、`DST-PORT`、`URL-REGEX`、`no-resolve`、`dns.fallback` 的 `#策略组` 后缀、`fallback-filter`、`fake-ip-filter`、`sniffer`、`smart` 组与 `empty-fallback`。
- 差异提醒：
  - Concord 对非法/不支持的配置更严格，会直接拒绝整个 profile；本仓库脚本生成结果已通过 `concord -t` 校验。
  - Concord 默认 `dns.fallback-filter.geoip` 为 `false`；ACL4SSR 版已显式设置 `geoip: true` 和 `geoip-code: CN`。
  - `URL-REGEX` 规则在 Concord 中需 MITM 开启并读取 HTTP 请求后才匹配，未开启时继续匹配后续规则；两个脚本均已配置域名级规则兜底，且 FlClash 需开启 MITM 模块。
  - Concord 原生支持 MITM 及 Surge `.sgmodule`、Loon 插件、Quantumult X、Stash 模块，FlClash 内的去广告模块可直接生效。
  - `concord -t` 只校验配置加载，不实际下载远程规则集，运行时仍需保证 `gh-proxy.org` 与 `fastly.jsdelivr.net` 可访问。

## 使用注意事项

- FlClash 需开启 **MITM** 并安装信任 CA 证书，`URL-REGEX` 与模块改写才能解密 HTTPS 生效。
- Android VPN 若为白名单模式，需把目标 App 加入白名单；要过滤系统遥测需改为黑名单/全局接管模式，白名单模式下系统服务流量不走 VPN。
- 若 `bypassDomain` 里包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com`，对应 App 流量会绕过代理，相关去广告不生效。
- 仅靠 FlClash 代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
- `hagezi_huawei` 已包含华为与荣耀（`hihonor`）原生追踪器域名，不含推送/支付/账号主域；如出现误伤，可临时把拦截组切为放行/直连或在 `config.json` 关闭对应开关。
