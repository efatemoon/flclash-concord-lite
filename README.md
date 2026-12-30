# flclash-concord-lite

面向 FlClash + Concord 内核的自动同步仓库，每 12 小时拉取上游并重新构建 1 个覆写脚本 + 4 个分流模板变体。

## 快速开始

1. FlClash → 订阅 → 添加 → 下方任选一个模板链接（推荐用镜像链接）。
2. 覆写 → 导入脚本：`dist/concordScriptLite.js` 的链接（见下文）。
3. 开启 MITM 并安装信任 CA 证书（URL-REGEX 与去广告改写需要）。
4. 选不对变体可随时换链接重订，规则集自动随订阅更新。

## 模板变体选择

所有变体共享同一套规则顺序与冲突处理，只在「去广告强度」和「手机品牌专项」两个维度上不同：

| 变体 | 去广告强度 | 手机品牌专项 | 适合 |
|---|---|---|---|
| 默认版 | 全量（anti-AD mrs + ACL4SSR 去广告） | 华为/荣耀遥测 + 字节系广告 | 华为/荣耀手机 + 用抖音/红果/番茄，想要最强去广告 |
| 轻量版 | 轻量（AdRules mrs + ACL4SSR 去广告） | 华为/荣耀遥测 + 字节系广告 | 担心 anti-AD 误伤，仍要主力拦截 |
| 全量无品牌版 | 全量 | 无 | 非华为/荣耀手机、不用字节系 App |
| 轻量无品牌版 | 轻量（AdRules mrs） | 无 | 非华为/荣耀手机、不用字节系 App，且担心误伤 |

### 四个模板的完整订阅链接

**默认版（全量去广告 + 华为/荣耀/字节专项）**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini
```

**轻量版（AdRules 轻量去广告 + 华为/荣耀/字节专项）**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini
```

**全量无品牌版（全量去广告，无品牌专项）**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini
```

**轻量无品牌版（AdRules 轻量去广告，无品牌专项）**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini
```

> 每个变体的第一行是原始链接，第二行是 `gh-proxy.org` 镜像链接（拉取失败时用）。任选其一填入订阅即可。

> anti-AD 官方目前只有一份 `mihomo.mrs` 全量产物，没有官方 lite 版（已核实 anti-ad.net 与其 GitHub 仓库全树）。
> 「轻量」变体改用 [AdRules](https://github.com/Cats-Team/AdRules)（Cats-Team，3700+ star，每日构建，专为移动设备优化的 lite 聚合规则）的 `adrules-mihomo.mrs` 替代 anti-AD，保留完整 mrs 拦截能力同时降低误伤。

模板直链（把 `文件名` 换成上表任意一个）：

```text
原始：https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/文件名
镜像：https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/文件名
```

## 精简增强版脚本（FlClash 覆写脚本）

```text
原始：https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
镜像：https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

### 专项规则集直链（带品牌专项的变体自动引用，无需单独订阅）

- 华为/荣耀系统遥测与广告：`dist/rules/huawei-telemetry.list`，由 `hagezi native.huawei-onlydomains.txt` + [`sources/huawei-telemetry-extra.txt`](sources/huawei-telemetry-extra.txt) 合并去重生成
- 抖音/红果/番茄广告与追踪：`dist/rules/bytedance-ads.list`，由 `hagezi native.tiktok.extended-onlydomains.txt` + [`sources/bytedance-ads-extra.txt`](sources/bytedance-ads-extra.txt) 合并去重生成

```text
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/huawei-telemetry.list
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list
```

- 国产 AI 服务直连：`dist/rules/cn-ai-direct.list`，保护 moonshot.cn、dashscope.aliyuncs.com、coze.cn、trae.com.cn、bigmodel.cn 等国内 AI 站不被误走代理（AdRules/anti-AD 与 cn.mrs 均未完整收录这些域名）

```text
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/cn-ai-direct.list
```

> 带品牌专项的变体会自动引用前两个规则集；cn-ai-direct 所有变体都引用；NoBrand 变体不引用品牌专项。

## ini 模板的 Concord 优化点

所有变体均含以下针对 Concord 内核的适配，直接填订阅即可生效，无需脚本：

1. **GEOIP 适配**：Concord 的 `GEOIP` 只读 mmdb，已把 `GEOIP,CN` 替换为 `geoip/cn.mrs`，并禁用不支持的 `GEOIP,LAN`（私有 IP 由 `LocalAreaNetwork.list` 覆盖）。
2. **地区内智能选择**：`♻️ 自动选择` 由上游的全局 url-test 改为 **smart 类型 + 地区节点合集**（港/日/新/美的节点正则并集），只在这些地区内智能选路，不会漂移到其他地区；另为 4 个地区组各生成 1 个隐藏的 `地区-智能选择` 组（`smart` 类型），节点范围与地区组正则完全一致（只在地区内选路）。Concord smart 按真实流量评分选路，比 url-test 更能避免“测速好但实际超时”；原地区组保留 url-test 行为供 mihomo 回退。
3. **品牌专项独立组**：带品牌变体中华为/荣耀遥测、字节广告分别指向独立的 `🛡️ 遥测拦截`、`📺 字节去广告` 组（默认 `🛑 全球拦截`），可在面板中单独切换为 `DIRECT` 放行。
4. **规则集镜像**：全部规则集走 `gh-proxy.org` 镜像，国内拉取稳定。
5. **Google 直连白名单**：上游 `GoogleCN.list` 30 条域名在 2026 年实测已过半直连不可达（`.l.google.com` 家族被墙、265.com 已停摆），照搬会导致大量 Google 请求直连超时拖慢体验。改用自建 `google-cn-direct.list`（16 条，全部逐一实测）：证书基础设施（`crl/ocsp.pki.goog`）、下载 CDN（`dl.google.com`/`cache.pack.google.com`）、Play 推送（`mtalk.google.com` 家族，5228 端口实测可达）、`recaptcha.net` 接入点。其余 Google 域名全部走代理，搜索/Gmail/YouTube 不再直连超时。
6. **策略组图标**：全部策略组带 [lishiyaa0/FlClash-icons](https://github.com/lishiyaa0/FlClash-icons) 图标——地区/选择类用 mihomo 套件（select/networktest/all/direct/block/match + 四面国旗），语义图标用 color/dark 套件更准确的（AI服务→AIA、海外流媒体→GlobalMedia、遥测拦截→Hijacking、字节去广告→AdBlack、智能选择→Magic），全部 URL 已逐一在线校验。图标仅影响显示，不影响分流；不需要时删掉 icon: 参数即可。

### 可选叠加：DNS 防泄漏脚本

ini 模板由订阅转换器生成配置，DNS 段取决于转换器默认值。若需强制防泄漏 DNS（国外域名查询走代理出口、国内域名走国内 DNS），可再叠加覆写脚本 `dist/concordScriptLite.js`；不想要脚本行为时，模板单独使用即可。

## 脚本功能开关（config.json）

| 开关 | 默认 | 说明 |
|---|---|---|
| `byteDanceAds.*` | 开 | 抖音/红果/番茄广告与 QUIC 拦截 |
| `androidTelemetry.*` | 仅华为/荣耀 | 各品牌系统遥测拦截 |
| `bypassPush` | 开 | 小米/华为/荣耀推送域名直连 |
| `dnsLeakProtect` | 开 | 国外域名 DNS 走代理出口、国内域名走国内 DNS；设为 `false` 则完全不改写 DNS |

## 去广告强度说明

- **全量**：anti-AD mrs（约 5 万域名）+ ACL4SSR 自带 `BanAD`/`BanProgramAD`，拦截面最大，覆盖大部分统计/日志/广告域名，但存在少量误伤可能（放行域名已由 `UnBan` 前置解决）。
- **轻量**：改用 [AdRules](https://github.com/Cats-Team/AdRules) `adrules-mihomo.mrs`（约 1.4 万域名，移除易误伤规则、为移动设备优化）+ ACL4SSR 自带 `BanAD`/`BanProgramAD`，兼顾拦截与低误伤，适合手机日常使用。

> 模板内的所有规则集链接已统一加 `https://gh-proxy.org/` 镜像前缀，避免 raw 拉取失败。

## 功能开关（仅作用于精简增强版脚本）

修改根目录 [`config.json`](config.json) 并提交，GitHub Actions 会自动重新构建；也可在 Actions 页面手动运行 `Sync upstream & build`。默认只开启华为/荣耀（`huaweiHonor: true`），其余安卓厂商默认关闭。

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
| `androidTelemetry.huaweiHonor` | `true` | 华为/荣耀原生追踪器 `hagezi_huawei` + 补充遥测/广告域名 |
| `androidTelemetry.xiaomi` | `false` | 小米/Redmi 原生追踪器 `hagezi_xiaomi` + 补充遥测域名 |
| `androidTelemetry.oppoRealme` | `false` | OPPO/一加/realme 原生追踪器 + 补充广告域名 |
| `androidTelemetry.vivo` | `false` | vivo/iQOO 原生追踪器 + 补充广告域名 |
| `androidTelemetry.samsung` | `false` | 三星原生追踪器 |
| `androidTelemetry.thirdPartyTracking` | `false` | TalkingData/GrowingIO/AppsFlyer/Adjust/CNZZ/Bugly 等第三方追踪 |
| `bypassPush` | `true` | 放行小米/华为/荣耀推送域名直连，避免误杀通知 |

### 脚本接入方式

为兼容上游 12 小时自动更新，不修改上游正文，只在首尾做包装与规则注入：

1. 顶部写入 `ENHANCEMENT_OPTIONS` 配置对象。
2. 将上游唯一的 `function main(config)` 重命名为 `function __upstreamMain(config)`，末尾新增 `function main(config)` 调用 `applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS)`。
3. 按开关向 `newConfig['rule-providers']` 追加 `hagezi_*` 纯域名规则集。
4. 在 `newConfig.rules` 中定位 `RULE-SET,geolocation-cn,直连`，将遥测与字节广告规则插到它之前；推送放行规则放最前。

## ACL4SSR 优化模板说明

上游模板：`https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini`

构建脚本每次读取上游原模板，**原样保留** 11 条 URL 规则集、10 个策略组、`enable_rule_generator=true`、`overwrite_original_rules=true` 与 `FINAL`，仅在其上做 Concord 适配、规则补充和冲突排序。

### 新增 7 条规则集（全部通过链接获取）

MetaCubeX 规则集前缀：`https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/`

| 规则集 | 去向策略组 | 说明 |
|---|---|---|
| `anti-ad.github.io/master/docs/mihomo.mrs` | 🛑 全球拦截 | 通用广告拦截 |
| `dist/rules/huawei-telemetry.list` | 🛑 全球拦截 | 本仓库生成，华为/荣耀系统遥测与广告 |
| `dist/rules/bytedance-ads.list` | 🛑 全球拦截 | 本仓库生成，抖音/红果/番茄广告与追踪 |
| `geosite/category-ai-!cn.mrs` | 🤖 AI服务 | 海外 AI 服务 |
| `geosite/category-entertainment.mrs` | 📺 海外流媒体 | 海外流媒体 |
| `geosite/cn.mrs` | 🎯 全球直连 | 国内域名 |
| `geoip/cn.mrs` | 🎯 全球直连 | 国内 IP（含 IPv4/IPv6），替代原 `GEOIP,CN` |

### 相对原模板的调整

- 全部规则集 URL 统一加 `https://gh-proxy.org/` 镜像前缀。
- 原 `GEOIP,CN` 改为注释，由 `geoip/cn.mrs` 替代；`GEOIP,LAN` 保持注释（Concord 仅读 mmdb，私有 IP 已由 `LocalAreaNetwork.list` 覆盖）。
- 新增 `🤖 AI服务` 策略组（默认 `🇺🇲 美国节点`，不含 DIRECT 与香港）与 `📺 海外流媒体` 策略组（默认 `🚀 节点选择`，不含 DIRECT）。
- 原 `ProxyMedia.list` 的归属从 `🚀 节点选择` 改为 `📺 海外流媒体`（仍为代理分流）。

### 最终规则顺序

```text
LocalAreaNetwork(直连) -> UnBan(放行) -> cn-ai-direct(国产 AI 直连)
-> 广告 mrs（全量=anti-AD / 轻量=AdRules） -> huawei-telemetry -> bytedance-ads -> BanAD -> BanProgramAD(拦截)
-> GoogleCN -> SteamCN(直连)
-> category-ai-!cn(AI服务) -> category-entertainment(海外流媒体)
-> Telegram(节点选择) -> ProxyMedia(海外流媒体) -> ProxyLite(节点选择)
-> ChinaDomain -> cn.mrs -> ChinaCompanyIp -> geoip/cn.mrs(直连)
-> FINAL(漏网之鱼)
```

> NoBrand 变体不含 `huawei-telemetry` 与 `bytedance-ads` 两段，其余顺序完全一致。

### 冲突与重叠处理依据

| 冲突点 | 处理方式 |
|---|---|
| `UnBan` 与广告规则 | 10 个放行域名会被 `anti-AD`/`BanAD`/`BanProgramAD` 拦截（如 `tracking.miui.com`、`msg.umeng.com`、`app.adjust.com`、`vd.l.qq.com`）→ `UnBan` 放最前；与 `huawei-telemetry`/`bytedance-ads` 无冲突 |
| `anti-AD`/`AdRules` 与 `BanAD`/`BanProgramAD` | `anti-AD` 分别覆盖 556/566（98.2%）与 945/990（95.5%）；`BanAD` 补 23 条 keyword，`BanProgramAD` 补 1 条 keyword、10 条 DOMAIN、19 条 IP-CIDR → 保留两者作补充，排在广告 mrs 后；轻量变体用 AdRules 替代 anti-AD，同理排在其前 |
| 华为/荣耀遥测与 `cn.mrs` | `hagezi` 华为列表 147 条中 143 条位于 `cn.mrs` 内 → 遥测规则排在 `cn.mrs`/`ProxyLite` 之前 |
| 字节广告与 `anti-AD` | `anti-AD` 仅覆盖 52 条，缺少 `pangle.io`、`i18n-pglstatp.com`、`novelapp.ixigua.com`、`byteorge.com` 等 → 专项规则排在 `anti-AD` 后、`BanAD` 前 |
| `category-ai-!cn` 与代理/国内规则 | 与 `ProxyLite` 双向重叠 38/61，与 `cn.mrs` 重叠 7 个国际站域名（`kimi.ai`、`minimax.io`、`qwen.ai` 等）→ AI 规则排最前，走独立 `🤖 AI服务` 组；`kimi.ai`/`qwen.ai`/`qwenlm.ai`/`minimax.io` 同时被 `cn.mrs` 收录（上游争议域名），AI 代理优先符合「国际站需代理」的实际可用性 |
| `category-entertainment` 与直连/代理规则 | 与 `SteamCN` 重叠 15 条（`SteamCN` 排前直连，含 `steamchina.com`）、与 `UnBan` 重叠 2 条、与 `cn.mrs` 重叠 37 条、与 `ProxyMedia` 重叠 148 条 → `UnBan`、`SteamCN` 排其前，流媒体统一走 `📺 海外流媒体` 组 |
| `cn.mrs` 与 `ProxyLite`/`ChinaDomain` | `ProxyLite` 与 `cn.mrs` 重叠 219 条（代理优先），`ChinaDomain` 与 `cn.mrs` 同去向直连且仍补 85 个独有域名 → `cn.mrs` 排在 `ProxyLite` 后，与 `ChinaDomain` 同位置 |
| `geoip/cn` 与 `ChinaCompanyIp`/`GEOIP,CN` | `geoip/cn.mrs` 含 2,796 个 IPv4 + 874 个 IPv6 段，保留 `ChinaCompanyIp` 补 113 个国内云厂商 IP；原 `GEOIP,CN` 重复且依赖 mmdb → 注释 `GEOIP,CN`，改用 `geoip/cn.mrs` |

### 模板结构自检

- 18 条 URL 规则集全部唯一，12+4（地区智能选择）+2（品牌专项，仅带品牌变体）个策略组名称唯一、无循环引用，规则集目标组均有定义，`FINAL` 在最后。
- 自建规则集合并去重后 0 重复行；上游 ACL4SSR `.list` 存在少量自身重复行（`BanProgramAD` 6 条、`ProxyLite` 25 条、`ProxyMedia` 1 条、`ChinaDomain` 1 条），匹配到第一条即停，不影响结果。
- 拦截组内部、代理组内部、直连组内部的重叠均同去向，无错误分流；跨类别重叠由上述顺序解决。
- 通过 Concord `v0.1.1` 的 `concord -t` 与 `concord -t --android` 校验（0 warning）。新增 smart 组与品牌专项组后需重新过一遍 `concord -t`。

### 规则集冲突量化分析（基于实际数据）

下载各源明文域名做了两两重叠统计（anti-AD 114857 域名、BanAD 566 后缀、BanProgramAD 985 后缀、ChinaDomain 591 后缀、ProxyLite 360 后缀），结论：

| 重叠对 | 数量 | 处理方式 |
|---|---|---|
| anti-AD∩BanAD / ∩BanProgramAD | 556 / 937 | 同为拦截去向，重叠无害；BanAD/BanProgramAD 额外提供 23 条 keyword 规则（anti-AD 没有），保留补盲 |
| anti-AD∩ChinaDomain（直连冲突） | 13 | 全部为国内统计/CDN 域名（umengcloud、qhupdate、bootcss 等），anti-AD 拦它们是有意为之（遥测类）；UnBan+ChinaDomain 前置可救回需要的，其余按拦截处理 |
| anti-AD∩ProxyLite（代理冲突） | 11 | 均为境外广告/统计域名（2mdn、amplitude、sentry 等），拦截优先于代理是正确行为，无需处理 |
| anti-AD∩UnBan | 0（后缀级） | UnBan 31 域名全部有效；注意 msg.umengcloud.com 会被 umengcloud.com 后缀拦（anti-AD 有意拦友盟统计，UnBan 只放行了 errlog/msg.umeng.com） |
| 拦截集∩ChinaDomain | 2（xdrig/baidustatic） | 广告 CDN 域名被双源拦截，属预期行为（拦截在直连前生效） |
| ChinaDomain∩ProxyLite | 0 | 直连/代理无冲突 |
| 华为∩字节 / 华为∩ChinaDomain / 字节∩ChinaDomain / 字节∩ProxyLite | 0 | 自建专项与上游零冲突 |

排序保证：UnBan(2) → 广告拦截(4-8) → 直连补充(9-10) → 代理类(11-15) → 国内直连(16-19) → FINAL。任何跨类重叠都由“先命中先生效”的顺序决定唯一去向，不存在误分流。

### 防泄漏体系（三层）

1. **ini 层**：广告拦截在国内直连前、代理规则在国内域名/IP 直连前、`UnBan` 放行优先、AI/流媒体不放直连、`FINAL` 走 `🐟 漏网之鱼`、`♻️ 自动选择` 限定地区内（不会把流量送去非预期地区的节点，避免出口 IP 与 DNS 解析地区不一致）。
2. **脚本层（可选）**：`dnsLeakProtect` 开启时，国外域名 DNS 查询走代理出口（1.1.1.1/dns.google via 默认代理），国内域名走国内 DNS 直连，`proxy-server-nameserver` 全加密 DNS。
3. **客户端配合**：`fake-ip` 模式 + 拦截 fake-ip 返回（上游脚本已含 fake-ip-filter：private/fakeip_filter/cn 规则集）。

## 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- 每 12 小时运行一次（cron `17 */12 * * *`，UTC 00:17 / 12:17）
- 同步 4 个上游：`concordScriptLite.js`、`ACL4SSR_Online_Mini_MultiCountry.ini`、`hagezi native.huawei-onlydomains.txt`、`hagezi native.tiktok.extended-onlydomains.txt`（raw 失败时自动回退 `gh-proxy.org`）
- 构建时一次性生成 `dist/rules/*.list` 与全部 4 个模板变体（全量/轻量去广告 × 品牌/无品牌），上游更新后所有变体同步生效
- 提交阶段检测整个 `dist/` 目录，任一产物变化即提交推送
- 支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、`sources/`、构建或测试脚本后 push 也会触发重建
- **保活**：GitHub 会在仓库连续 60 天无提交后停用定时任务；工作流包含独立的 `keepalive` job，即使同步/构建失败也会运行，在距上次提交满 30 天时自动提交 `state/heartbeat.json` 心跳

## 本地运行

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs     # 拉取 4 个上游源
node build.mjs    # 生成脚本、规则集与模板
node test.mjs     # 校验精简增强版脚本
node test-ini.mjs # 校验优化后的 ACL4SSR 模板
```

## 目录结构

```text
.
├── .github/workflows/sync.yml                 # 12 小时同步 + 构建 + 测试 + 保活
├── config.json                                # 精简增强版功能开关
├── patch/enhance.js                           # 精简增强版注入逻辑
├── sources/cn-ai-direct.txt                   # 国产 AI 直连补充域名源
├── sources/huawei-telemetry-extra.txt         # 华为/荣耀遥测补充域名源
├── sources/bytedance-ads-extra.txt            # 抖音/红果/番茄广告补充域名源
├── upstream/concordScriptLite.js              # 上游精简版脚本（自动同步）
├── upstream/ACL4SSR_Online_Mini_MultiCountry.ini # 上游 ACL4SSR 模板（自动同步）
├── upstream/hagezi-huawei-onlydomains.txt     # 上游华为/荣耀追踪器列表（自动同步）
├── upstream/hagezi-tiktok-extended-onlydomains.txt # 上游字节追踪器列表（自动同步）
├── dist/concordScriptLite.js                  # 精简增强版最终脚本
├── dist/ACL4SSR_Online_Mini_MultiCountry.ini             # 全量去广告 + 品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini      # AdRules 轻量去广告 + 品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini     # 全量去广告，无品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini # AdRules 轻量去广告，无品牌专项
├── dist/rules/cn-ai-direct.list               # 自动生成的国产 AI 直连规则集
├── dist/rules/huawei-telemetry.list           # 自动生成的华为/荣耀遥测规则集
├── dist/rules/bytedance-ads.list              # 自动生成的抖音/红果/番茄广告规则集
├── build.mjs                                  # 构建脚本
├── sync.mjs                                   # 上游拉取脚本
├── test.mjs                                   # 精简增强版自检
├── test-ini.mjs                               # 优化模板自检
└── package.json
```

## 兼容性与注意事项

- 精简增强版与 ACL4SSR 模板均已通过 Concord `v0.1.1` 的 `concord -t` 与 `concord -t --android` 校验；`concord -t` 不实际下载远程规则集，运行时需保证 `gh-proxy.org` 可访问。
- Concord 支持 `mrs`（`domain`/`ipcidr`）、`text`（`domain`/`classical`）、`AND`/`OR`/`NOT`、`NETWORK`、`DST-PORT`、`URL-REGEX`、`no-resolve`、`dns.fallback` 的 `#策略组` 后缀、`fallback-filter`、`fake-ip-filter`、`sniffer`、`smart` 组与 `empty-fallback`。
- Subconverter 转换此模板时需支持 `.mrs` 规则集。
- FlClash 需开启 **MITM** 并安装信任 CA 证书，`URL-REGEX` 与模块改写才能解密 HTTPS 生效。
- Android VPN 若为白名单模式（仅代理已选应用），需把目标 App 加入列表；过滤系统遥测需使用黑名单/全局接管模式。
- 若 `bypassDomain` 包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com`，对应 App 流量会绕过代理，相关去广告不生效。
- 代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
