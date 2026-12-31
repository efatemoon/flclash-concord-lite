# flclash-concord-lite

面向 **FlClash + Concord 新内核** 的两层订阅方案：**通用 ACL4SSR ini 模板** + **转换后覆写脚本**。所有上游源每 12 小时自动同步、构建、测试并保活。

- **产物只有两个通用模板**：全量广告过滤、轻量广告过滤。所有遥测与品牌广告规则默认开启（华为/荣耀、小米、OPPO/realme、vivo、三星、第三方追踪、字节系广告）。
- **脚本只在模板转换后的配置上做定点增强**（GEOIP 兜底→mrs、smart 策略组、DNS 防泄漏、FlClash 图标、MATCH 归位、字节高级规则），不重写模板规则与策略组。
- **单独用模板，或模板 + 脚本一起用**，都保证分流稳定、低延迟且 DNS 防泄漏；两种用法在下方分别给出 FlClash 配置。

---

## 1. 快速开始

### 方案 A：模板 + 覆写脚本（FlClash + Concord 推荐）

1. 在自部署 MiSub（或其它支持 mrs 的订阅转换器）中，添加本仓库的模板链接（见 [第 3 节](#3-通用-ini-模板)），转换你的机场订阅。
2. FlClash → 订阅 → 添加并更新转换后的订阅。
3. FlClash → 配置覆写（脚本）→ 新建/导入：`dist/concordScriptLite.js`，并绑定到该订阅。
4. 按 [第 6 节 方案 A 客户端设置](#6-flclash-客户端配置推荐) 设置常规、网络、DNS、MITM。
5. 重载配置后，策略组中 `♻️ 自动选择` 与四地区组应为 `smart` 类型；不满足时检查是否误启用了其它覆写脚本。

### 方案 B：仅使用通用模板（不启用脚本）

1. 同样用 MiSub 转换订阅并添加到 FlClash。
2. **不要**绑定覆写脚本。
3. 按 [第 6 节 方案 B 客户端设置](#6-flclash-客户端配置推荐) 补齐 DNS 覆写，并关闭内核 IPv6。
4. 模板已内置 `.mrs` 版 IP 规则，无需 mmdb/GEOIP 数据库；分流与拦截完整生效，只是没有 smart 升级与自动图标。

### 订阅模板链接（二选一）

```text
# 全量广告过滤（anti-AD mrs + BanAD/BanProgramAD + 全量遥测/字节规则）
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini

# 轻量广告过滤（AdRules mrs + BanAD/BanProgramAD + 全量遥测/字节规则）
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini
```

### 覆写脚本链接（方案 A）

```text
原始：https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
镜像：https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

> 只启用本仓库这一个覆写脚本；不要同时启用其它会重写规则、策略组或 DNS 的脚本。

---

## 2. 架构与分流流程

| 层 | 产物 | 负责 | 不负责 |
|---|---|---|---|
| 通用 ini 模板 | `dist/ACL4SSR_Online_Mini_MultiCountry*.ini`（2 个） | 规则集、规则顺序、冲突消解、广告强度、遥测/字节规则、策略组结构、地区自动选择范围 | 内核专属 `smart`/`icon`/DNS 字段 |
| 覆写脚本 | `dist/concordScriptLite.js`（由 `patch/enhance.js` + `config.json` + 上游参数构建） | smart 组、DNS 防泄漏、GEOIP 兜底改写、FlClash 图标、MATCH 归位、字节 URL-REGEX/AND/QUIC | 不重写模板规则/策略组，不重复域名黑名单 |
| FlClash 客户端 | 常规 / 网络 / DNS / MITM 设置 | TUN 接管、IPv6 关闭、排除域名、DNS 覆写（仅方案 B）、MITM/CA | — |

```text
机场节点 + MiSub 转换器
        │  按通用 ini 生成规则、策略组、rule-providers
        ▼
FlClash 订阅配置（规则完整、无 mmdb 依赖）
        │  [可选] 方案 A：FlClash 先执行覆写脚本，再应用客户端覆写补丁
        ▼
最终运行配置 → Concord 内核
```

> FlClash 配置合成顺序为：**订阅源配置 → 覆写脚本 → 客户端覆写补丁**。因此方案 A 下客户端 DNS 覆写项会覆盖脚本结果，必须保持为空；常规页 IPv6 覆写同样会覆盖脚本的 `ipv6: false`。

---

## 3. 通用 ini 模板

两个模板唯一区别是广告拦截源，其它规则、遥测与策略组完全一致：

| 模板 | 广告源 | 遥测与字节规则 | 适用 |
|---|---|---|---|
| `ACL4SSR_Online_Mini_MultiCountry.ini` | anti-AD `mihomo.mrs`（约 5 万域名）+ ACL4SSR BanAD/BanProgramAD | 全部默认开启 | 想要最强拦截、可接受少量误伤 |
| `ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini` | AdRules `adrules-mihomo.mrs`（约 1.4 万域名，移动优化）+ ACL4SSR BanAD/BanProgramAD | 全部默认开启 | 担心误伤、移动端日常使用 |

### 3.1 模板做了哪些处理

1. **基于上游 ACL4SSR 模板重排与补强**：保留 `LocalAreaNetwork`、`UnBan`、`BanAD`、`BanProgramAD`、`SteamCN`、`Telegram`、`ProxyMedia`、`ProxyLite`、`ChinaDomain`、`ChinaCompanyIp` 与 `FINAL` 语义，所有 URL 统一加 `https://gh-proxy.org/` 镜像。
2. **全部遥测规则默认开启**：合并 hagezi 华为/荣耀、小米、OPPO/realme、vivo、三星五份原生追踪列表 + 静态补充（`sources/telemetry-extra.txt`、`sources/third-party-tracking.txt`）+ blocker-catalog SDK 门控域名，生成 `telemetry.list`（约 1550 条）；字节广告合并为 `bytedance-ads.list`（约 990 条）。两者分别指向 `🛡️ 遥测拦截`、`📺 字节去广告`，默认走 `🛑 全球拦截`；需要临时放行时在面板切换为 `DIRECT`。
3. **不再依赖 mmdb/GEOIP/GEOSITE 规则**：私有 IP 与国内 IP 分别使用 `geoip/private.mrs`、`geoip/cn.mrs`（`behavior: ipcidr`、`format: mrs`），适配 FlClash Concord 新内核，同时加载更快、无需下载大体积 mmdb。
4. **策略组精简且防泄漏**：
   - `🤖 AI服务`：默认 `🇺🇲 美国节点`，成员不含 `DIRECT` 与香港节点。
   - `📺 海外流媒体`：默认 `🚀 节点选择`，不含 `DIRECT`；原 `ProxyMedia.list` 改归此组。
   - `🐟 漏网之鱼`：默认走 `🚀 节点选择`（代理优先）。
   - `♻️ 自动选择`：`url-test` 节点范围由上游港/日/新/美四地区组正则合并而成，避免跨区漂移；转为 `smart` 由脚本完成。
5. **Google 直连小表**：基于上游 `GoogleCN.list` 每 12 小时同步，只剔除 5 条实测失效域名（`2mdn.net`、`googletagservices.com`、`settings.crashlytics.com`、`toolbarqueries.google.com`、`tools.l.google.com`）；其余 Google 域名全部走代理。
6. **通用性约束**：ini 中不含 `smart`、`icon:`、`GEOIP,CN` 等内核或非标准字段；`test-ini.mjs` 强制校验，任何支持 mrs 的转换器均可消费。

### 3.2 规则顺序

```text
geoip/private.mrs（私有 IP 直连）
→ LocalAreaNetwork（私网域名直连）
→ UnBan（放行）
→ push-bypass（推送白名单直连）
→ cn-ai-direct（国产 AI 直连）
→ 广告 mrs（anti-AD / AdRules，拦截）
→ telemetry（全品牌遥测，拦截；可切 DIRECT）
→ bytedance-ads（字节广告，拦截；可切 DIRECT）
→ BanAD → BanProgramAD（拦截）
→ google-cn-direct（Google 国内直连）
→ SteamCN（国内 Steam 直连）
→ category-ai-!cn（→ 🤖 AI服务）
→ category-entertainment（→ 📺 海外流媒体）
→ Telegram（→ 🚀 节点选择）
→ ProxyMedia（→ 📺 海外流媒体）
→ ProxyLite（→ 🚀 节点选择）
→ ChinaDomain → geosite/cn.mrs → ChinaCompanyIp → geoip/cn.mrs（直连）
→ FINAL（→ 🐟 漏网之鱼）
```

关键冲突处理：

- `UnBan`、推送白名单、国产 AI 白名单位于广告/遥测拦截之前，避免被误杀。
- 遥测、字节广告位于 `ProxyLite` / `geosite/cn.mrs` 之前，避免国内规则抢先直连。
- `SteamCN` 位于 `category-entertainment` 之前，保证 Steam 国内域名直连。
- `category-ai-!cn` 位于 `ProxyLite` 与国内直连之前，避免海外 AI 被国内规则抢走。
- `geosite/cn.mrs` 位于 `ProxyLite` 之后，避免代理域名被国内域名集抢先直连。

### 3.3 专项规则集

| 规则集 | 来源与更新 | 去向 |
|---|---|---|
| `dist/rules/telemetry.list` | hagezi 五品牌列表（12h 同步）+ `sources/telemetry-extra.txt` + `sources/third-party-tracking.txt` + blocker-catalog SDK 门控域名 | 🛡️ 遥测拦截 |
| `dist/rules/bytedance-ads.list` | hagezi TikTok Extended（12h 同步）+ `sources/bytedance-ads-extra.txt` | 📺 字节去广告 |
| `dist/rules/push-bypass.list` | `sources/push-bypass.txt` | 🎯 全球直连 |
| `dist/rules/cn-ai-direct.list` | `sources/cn-ai-direct.txt` | 🎯 全球直连 |
| `dist/rules/google-cn-direct.list` | 上游 `GoogleCN.list` 同步后剔除 5 条失效域名（约 24 条） | 🎯 全球直连 |
| `dist/rules/direct-domains.yaml` | 由 google-cn-direct / cn-ai-direct / push-bypass + 上游 UnBan/ChinaDomain/SteamCN 合并（约 680 条），仅脚本 DNS 策略引用 | 不参与 ini 分流 |

---

## 4. FlClash + Concord 覆写脚本

脚本针对 **FlClash 0.9.x + Concord 新内核**（`schema/config-schema.json` 已核对的策略组字段、规则类型与 DNS 字段）编写，并在构建时从同步的上游 `AIsouler/MyClash/concordScriptLite.js` 提取所需参数，**只取适用于本模板的优化**，不注入上游的节点处理、策略组或整套规则：

| 能力 | 行为 | 上游/来源关联 |
|---|---|---|
| smart 策略组 | 只把 `♻️ 自动选择` 与 `🇭🇰/🇯🇵/🇸🇬/🇺🇲` 四地区 `url-test` 组改为 `smart`：`url: https://captive.apple.com`、`interval: 600`、`timeout: 5000`、`max-failed-times: 3`、`tolerance: 30`、`lazy: true`、`exclude-type: direct`、`empty-fallback: REJECT`。`🌐 DNS 出口` 与自定义组保持原样 | 构建时从上游 `groupBaseOption`/`smartBaseOption` 提取 |
| GEOIP 兜底改写 | 若输入配置含 `GEOIP,CN`/`GEOIP,LAN`，改写为 `geoip_cn`/`geoip_private` mrs 规则集并复用已有 provider；本模板已使用 mrs，通常不触发 | 模板标准分流能力在 Concord 的兜底 |
| DNS 防泄漏加固 | ① 强制 `dns.enable`、`dns.ipv6: false`、顶层 `ipv6: false`、`respect-rules: true`、`use-hosts/use-system-hosts: true`；② `nameserver` 为 `1.1.1.1/8.8.8.8` DoH 经实际代理组（优先 `🌐 DNS 出口`）出口；③ `nameserver-policy` 全部使用 `rule-set:<provider>`，不再使用 `geosite:` 前缀：国内/直连域名走国内 DoH（`223.5.5.5`、`doh.pub`），私网走 `system`，AI/流媒体等域名规则集走对应策略组出口；④ 注入 `geosite_private`、`geosite_ntp`、`direct_domains` provider，并复用上游转换输出的 `geosite/cn.mrs` provider；⑤ `proxy-server-nameserver`/`direct-nameserver` 为国内 DoH，`direct-nameserver-follow-policy: true`；⑥ `fake-ip-filter` 改为 `rule-set:` 并补齐 `*.lan/*.local/localhost/*.arpa`；⑦ `hosts` 补 `doh.pub`、`dns.google`、`services.googleapis.cn` | 沿用上游的 `rule-set:` DNS 策略写法、按策略组出口映射与 hosts 配置，并升级为 DoH 与更严格的防泄漏 |
| FlClash 图标 | 按组名写入 `proxy-groups[].icon`，URL 走 `gh-proxy.org` 镜像的 `lishiyaa0/FlClash-icons`；无映射的组不写 | 模板无法表达的非标准字段 |
| MATCH 归位 | 把 `MATCH`/`FINAL` 移到规则末尾；MiSub 会把 `🤖 OpenAI` 等 AI 规则追加在 `MATCH` 之后，归位后这些规则才会生效 | 修复转换器追加规则死规则问题 |
| 字节高级规则 | 仅当存在 `📺 字节去广告` 组时，紧跟该组规则集后插入 3 条 `DOMAIN-KEYWORD`、4 条 `AND`、13 条 `URL-REGEX`（抖音 2 + 红果/番茄 11）与 1 条字节 QUIC（UDP 443）阻断；域名黑名单已由 `bytedance-ads.list` 承担，不重复注入 | 补齐 ini 语法无法表达的高级规则 |

### 4.1 脚本开关（`config.json`）

```json
{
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
}
```

| 字段 | 默认 | 说明 |
|---|---|---|
| `geoipToMrs` | `true` | `GEOIP,CN` / `GEOIP,LAN` 改写为 mrs rule-provider |
| `smartGroups` | `true` | 自动选择与四地区 `url-test` 升级为 Concord `smart` |
| `dnsLeakProtect` | `true` | DNS 防泄漏、rule-set 策略、hosts 与 IPv6 关闭 |
| `groupIcons` | `true` | 按组名注入 FlClash 图标 |
| `byteDanceAds.*` | `true` | 字节系高级规则子开关（`enabled` 为总开关，`blockQuic` 阻断字节 UDP 443） |

修改后执行 `node build.mjs` 或推送触发 Actions 即会重建。

---

## 5. 稳定性、高速与防泄漏设计

| 目标 | 仅模板（方案 B） | 模板 + 脚本（方案 A） |
|---|---|---|
| 节点稳定 | `♻️ 自动选择` 限定港/日/新/美四地区 `url-test`；地区组默认延迟测速 | 同上并升级 `smart`（惰性测速、600s 间隔、30ms 容忍、最大失败 3 次、`empty-fallback: REJECT` 无节点拒绝而不泄漏直连） |
| 高速 | 私有/国内 IP 用 `.mrs` 规则集，加载快；AI/流媒体/直连域名分流明确；`geosite/cn.mrs` 等 mrs 体积小 | 同上；DNS 直连域名走国内 DoH、代理类域名按对应策略组出口，减少跨境 DNS 绕路与 CDN 失配 |
| DNS 防泄漏 | 模板约束 `FINAL`/AI/流媒体不直连；MiSub 默认输出加密 DoH（`respect-rules: true`、fake-ip、`ipv6: false`）与 domestic/foreign 策略；按第 6 节方案 B 在 FlClash 补齐 DNS 覆写与关闭 IPv6 | 脚本强制 `respect-rules: true`、`dns.ipv6: false`、顶层 `ipv6: false`，`nameserver` 只经代理组 DoH，直连域名与国内域名走国内 DoH，私网走 system，节点域名用国内 DoH 直连解析；客户端不留 DNS 覆写项 |
| 去广告 | 自建遥测/字节域名 + 广告 mrs + ACL4SSR BanAD/BanProgramAD；Google 白名单裁剪失效项 | 额外补抖音/红果/番茄 `URL-REGEX`、`AND`、`DOMAIN-KEYWORD` 与字节 QUIC 阻断 |

> 模板自身不包含 DNS 字段（ACL4SSR 标准 ini 无 DNS 段）；方案 B 的 DNS 防泄漏由转换器的 Safe DNS 输出 + FlClash 客户端 DNS 覆写共同保证。方案 A 则由脚本统一接管。

---

## 6. FlClash 客户端配置推荐

按 FlClash 0.9.x 设置页面逐项给出（页面名称与中文界面一致）：

### 6.1 常规（通用，两种方案相同）

| 设置项 | 推荐 | 说明 |
|---|---|---|
| 自启动 / 自动运行 / 退出时最小化 | 开（按需） | 打开即接管；退出最小化保持后台 |
| 静默启动 | 按喜好 | — |
| 校验 TLS 证书 | **开** | 订阅、规则集、图标均走 HTTPS |
| 端口 / 用户代理 | `7890` / 默认 | — |
| 局域网代理 / 外部控制器 / 认证 | 普通使用**关** | 减少暴露面；需要控制面板时再开 |
| 延迟测试超时 | 默认 `8000 ms` | 弱网可调大，不建议过小 |
| 流量统计 / 自动关闭连接 | 开 | 回收失效连接 |
| 始终查找进程 | 关 | 无 PROCESS-NAME 规则，减少开销 |
| `Hosts`（界面） | **无** | DoH 引导 hosts 由脚本写入配置；界面 Hosts 会覆盖/合并 |
| 追加系统 DNS | **关** | 防止追加 `system://` 绕过防泄漏策略 |
| 统一延迟 / TCP 并发 | **开** | 降低测速偏差、提升建连速度 |
| **内核 → IPv6** | **关闭 / 移除该覆写项** | 当前若为开启会强制顶层 `ipv6: true`，覆盖脚本并增大 AAAA/IPv6 泄漏面；两种方案都应关 |

### 6.2 网络（通用）

| 设置项 | 推荐 | 说明 |
|---|---|---|
| 系统代理 | 桌面端**开** | 网页/系统代理感知应用走内核 |
| PAC 模式 | **关** | 与系统代理/TUN 重复且兼容性差 |
| 排除域名 | 只保留系统/本地默认项 | **不要**加入境外域名、广告域名、推送域名或常用 App 域名；加入后流量绕过内核，分流/去广告/防泄漏失效 |
| UWP 回环解锁 | 仅 UWP 无法联网时开 | — |
| 虚拟网卡（TUN） | **开**（Windows 需以管理员运行） | 接管 UDP/53 与不走系统代理的 App；不开 TUN 会漏 DNS 与 QUIC |
| 出站网卡 | **清空**（自动） | 需要绑定特定物理网卡时再选 |
| 绕过私有路由地址 | **开** | 局域网/路由器直连不进入虚拟网卡；模板另有 `geoip/private.mrs` 兜底 |
| 禁用 TCP 保持活动 / 空闲 / 间隔 | 关 / 默认 15s / 30s | 保持长连接稳定 |

### 6.3 DNS：方案 A（模板 + 脚本）

**FlClash → DNS 页面保持「暂无覆写项」**（不添加任何 DNS 覆写项，也不要恢复旧截图里的 IPv6/遵守规则/Fake-IP/Nameserver 覆写）。原因：FlClash 在脚本之后应用客户端 DNS 覆写补丁，任何同名键都会覆盖脚本的防泄漏配置。

脚本会统一生成以下效果，无需在界面手动填写：

- `nameserver`：`https://1.1.1.1/dns-query#🌐 DNS 出口`、`https://8.8.8.8/dns-query#🌐 DNS 出口`
- `nameserver-policy`：`rule-set:cn`、`rule-set:direct_domains` → 国内 DoH；`rule-set:geosite_private` → `system`；AI/流媒体域名规则集 → 对应策略组代理 DoH
- `proxy-server-nameserver` / `direct-nameserver`：`https://223.5.5.5/dns-query#DIRECT`、`https://doh.pub/dns-query#DIRECT`
- `respect-rules: true`、`ipv6: false`、顶层 `ipv6: false`、`use-hosts: true`、`use-system-hosts: true`
- `fake-ip-filter`：`rule-set:geosite_private`、`rule-set:geosite_ntp`、`rule-set:cn` 及 `*.lan`/`*.local`/`localhost`/`*.arpa`
- `hosts`：`doh.pub`、`dns.google`、`services.googleapis.cn`

### 6.4 DNS：方案 B（仅模板，不使用脚本）

MiSub 的 Safe DNS 默认已生成加密 DoH、`fake-ip`、`respect-rules: true`、国内/国外 `geosite` 策略与 `ipv6: false`。为了不依赖转换器配置并在 FlClash 中明确保证防泄漏与国内直连高速，在 **DNS 页面** 添加以下覆写项（FlClash 0.9.x 均支持这些字段）：

| 覆写项 | 值 |
|---|---|
| `IPv6` | 关 |
| `遵守规则`（Respect Rules） | 开 |
| `Use Hosts` / `Use System Hosts` | 开 / 开 |
| `DNS 模式`（Enhanced Mode） | `fake-ip` |
| `Fake-IP Range` | `198.18.0.1/16` |
| `Fake-IP Filter Mode` | `blacklist` |
| `Fake-IP Filter` | `*.lan`、`*.local`、`localhost`、`*.arpa`、`*.msftconnecttest.com`、`*.msftncsi.com` |
| `Default Nameserver` | `223.5.5.5`、`119.29.29.29` |
| `Nameserver` | `https://1.1.1.1/dns-query#🌐 DNS 出口`、`https://8.8.8.8/dns-query#🌐 DNS 出口` |
| `Nameserver Policy`（每项填一个服务器） | `geosite:cn` → `https://223.5.5.5/dns-query#DIRECT`；`geosite:private` → `system`；`geosite:geolocation-!cn` → `https://1.1.1.1/dns-query#🌐 DNS 出口`；`+.cn` → `https://223.5.5.5/dns-query#DIRECT` |
| `Proxy Server Nameserver` | `https://223.5.5.5/dns-query#DIRECT`、`https://doh.pub/dns-query#DIRECT` |
| `Direct Nameserver` | `https://223.5.5.5/dns-query#DIRECT`、`https://doh.pub/dns-query#DIRECT` |
| `Direct Nameserver Follow Policy` | 开 |
| `Fallback` | 留空（避免国外域名先泄露给国内 DNS） |

> 说明：`🌐 DNS 出口` 由 MiSub 在不使用自定义 DNS 时自动注入；若你的转换器没有该组，请把 `#🌐 DNS 出口` 改为 `#🚀 节点选择`。如果 Concord 内核未加载 `GeoSite.dat`，`geosite:*` 条目不命中，剩余域名会走 `Nameserver` 的代理侧 DoH（不泄漏，仅国内域名解析稍慢）；`+.cn` 作为不依赖 geosite 的兜底。

### 6.5 MITM / 选项（URL-REGEX 去广告依赖）

| 设置项 | 推荐 | 说明 |
|---|---|---|
| 跳过服务器证书验证 | **关** | 保持证书校验 |
| 阻止 QUIC | **开** | 让流量回落 TCP/TLS，便于规则匹配、URL-REGEX 与 MITM 改写 |
| HTTP/2 | 关（默认） | 兼容需要时再开 |
| 本机未信任时也解密 | **关** | — |
| MITM 开关 + CA 证书 | 需要字节 `URL-REGEX` 路径拦截时开启并安装信任 CA | 仅域名拦截（遥测/广告规则集）不需要 MITM |

### 6.6 策略组使用

- `🚀 节点选择`：默认 `♻️ 自动选择`（方案 A 为 smart，方案 B 为 url-test）。
- `♻️ 自动选择` 与四地区组：方案 A 下为 `smart`，按真实流量评分并限定港/日/新/美；需要固定出口时选具体地区组或 `🚀 手动切换`。
- `🤖 AI服务`：默认美国节点，不含 DIRECT/香港；需要时切日本/新加坡。
- `📺 海外流媒体`：默认节点选择，不含 DIRECT。
- `🛡️ 遥测拦截` / `📺 字节去广告`：默认 `🛑 全球拦截`（开启）；临时放行某类时切 `DIRECT`。
- `🛑 全球拦截`：默认 `REJECT`；切 `DIRECT` 可临时放开全部拦截。
- `🐟 漏网之鱼`：兜底走 `🚀 节点选择`。
- Android 分应用代理：白名单模式需把目标 App 加入；拦截系统遥测需黑名单/全局接管。

---

## 7. 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- **定时**：`cron: 17 */12 * * *`（UTC 00:17 / 12:17，即北京时间 08:17 / 20:17），每 12 小时一次；支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、`sources/`、构建或测试脚本后 push 自动触发。
- **同步 13 个上游**：
  - `ACL4SSR_Online_Mini_MultiCountry.ini`
  - `GoogleCN.list`、`UnBan.list`、`ChinaDomain.list`、`SteamCN.list`
  - hagezi：`native.huawei`、`native.xiaomi`、`native.oppo-realme`、`native.vivo`、`native.samsung`、`native.tiktok.extended`（六个 `-onlydomains.txt`）
  - 上游覆写脚本 `AIsouler/MyClash/Script/concordScriptLite.js`（构建时只提取 smart/DNS/hosts 参数）
  - blocker-catalog SDK 目录 `lihenggui/blocker-catalog` 的 `v2-sdks.json.gz`（构建时解压并校验条目数）
- **容错**：每个源 raw 失败自动回退 `gh-proxy.org` 并重试；全部地址失败时沿用已有 `upstream/` 文件并告警，不中断本次构建。
- **构建与测试**：`node sync.mjs → node build.mjs → node test.mjs → node test-ini.mjs`；单步超时保护，job 总超时 20 分钟。
- **自动提交**：`git add -A upstream dist` 后只有存在变更才提交；能跟踪新增、修改和删除的构建产物，避免固定文件清单漏提交。
- **保活**：独立 `keepalive` job 使用 `if: always() && github.ref == 'refs/heads/main'`，即使 `sync` 失败也会执行；每次先同步远端，若 main 最近提交已满 30 天则提交 `state/heartbeat.json` 心跳，否则跳过。GitHub 在连续 60 天无仓库活动后会停用定时工作流，30 天心跳间隔保持其持续激活；心跳路径 `state/**` 不触发 push 构建，避免循环。
- **前提**：默认分支为 `main`、Actions 已启用、工作流在主分支；长期无法触发时先在 GitHub Actions 页面手动启用工作流。

---

## 8. 本地开发与测试

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs      # 同步 13 个上游源（raw 失败回退 gh-proxy）
node build.mjs     # 构建 dist/concordScriptLite.js、规则集与 2 个模板
node test.mjs      # 覆写脚本 + Concord schema 兼容性测试
node test-ini.mjs  # 模板结构、顺序、规则集与产物数量测试
```

测试覆盖：GEOIP→mrs 改写与 provider 复用、smart 参数（上游提取值）、图标、MATCH 归位、字节高级规则位置与不重复、DNS `rule-set:` 策略/fake-ip-filter/hosts/开关关闭、顶层与 DNS IPv6 关闭、无字节组/空配置安全、Concord schema 允许字段；模板 2 个变体、21 个 URL 规则集、14 个策略组、规则顺序与冲突、规则目标组存在性、遥测/字节/Google/直连 DNS 列表内容。

---

## 9. 目录结构

```text
.
├── .github/workflows/sync.yml                 # 12h 同步 + 构建 + 测试 + 提交 + 保活
├── config.json                                # 脚本功能开关
├── patch/enhance.js                           # 覆写脚本增强主体（转换后配置增强）
├── sources/
│   ├── bytedance-ads-extra.txt                # 字节广告补充域名
│   ├── cn-ai-direct.txt                       # 国产 AI 直连域名
│   ├── push-bypass.txt                        # 推送直连白名单
│   ├── telemetry-extra.txt                    # 手机品牌遥测/广告补充域名
│   ├── third-party-tracking.txt               # 第三方追踪/统计补充域名
│   └── blocker-sdk-endpoints.json             # blocker-catalog SDK 门控域名映射（正则 → 已核实上报域名）
├── upstream/                                  # 12 个自动同步的上游源
│   ├── ACL4SSR_Online_Mini_MultiCountry.ini
│   ├── GoogleCN.list / UnBan.list / ChinaDomain.list / SteamCN.list
│   ├── hagezi-*.txt（6 个）
│   ├── concordScriptLite.js                   # 上游覆写脚本（仅构建提取参数）
│   └── blocker-sdks.json.gz                   # blocker-catalog SDK 目录（构建时解压做门控）
├── dist/
│   ├── ACL4SSR_Online_Mini_MultiCountry.ini        # 全量广告过滤模板
│   ├── ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini # 轻量广告过滤模板
│   ├── concordScriptLite.js                        # 构建产物：FlClash 覆写脚本
│   └── rules/
│       ├── telemetry.list / bytedance-ads.list
│       ├── push-bypass.list / cn-ai-direct.list
│       ├── google-cn-direct.list / direct-domains.yaml
├── build.mjs / sync.mjs
├── test.mjs / test-ini.mjs
├── package.json
└── README.md
```

---

## 10. 兼容性与注意事项

### blocker-catalog SDK 门控域名机制

[Blocker](https://github.com/lihenggui/blocker) 的规则库 [blocker-catalog](https://github.com/lihenggui/blocker-catalog) 识别的是 Android 组件类名（需 Shizuku/Root 禁用组件），不能直接转为网络层域名规则；但其 SDK 清单是高质量的「SDK 存在性」上游。本仓库采用「**目录门控 + 域名映射**」合理利用：

1. `sync.mjs` 每 12h 下载 `v2-sdks.json.gz` 到 `upstream/`（gzip 魔数校验；GitHub 失败回退 gh-proxy；全部失败沿用旧文件）；
2. `build.mjs` 解压并按 `sources/blocker-sdk-endpoints.json` 中的正则逐条匹配 SDK id/名称，命中才把该 SDK 已核实的上报域名注入 `telemetry.list`（构建产物头部写明命中的 SDK 清单）；
3. 映射域名均为经 DNS 核实、专用于遥测/广告上报的主域（禁止推送/业务域名，避免误伤通知与功能）；
4. 目录新增 SDK 若命中现有映射即自动生效；未命中映射的 SDK 不注入任何域名（不猜测域名），可按构建提示补充映射。

已映射的 SDK 家族：友盟统计（`umeng.com`/`mmstat.com`）、腾讯 Bugly（`bugly.qq.com`）、腾讯 Beacon 与遥测（`beacon.qq.com`/`tpstelemetry`/`galileotelemetry`）、数澜设备指纹（`shuzilm.cn`）、诸葛 io（`zhugeio.com`）、AppLovin/InMobi/Liftoff-Vungle/Mintegral/Unity Ads/腾讯 Klevin 广告 SDK。纯追踪主机（AdMaster 等）直接在 `sources/third-party-tracking.txt` 静态维护，不依赖目录命中。

- **通用模板**：标准 ACL4SSR ini + mrs 规则集，兼容 MiSub/新版 Subconverter 与 Clash 系内核；不再写 `GEOIP,CN`/GEOSITE 规则，无需 mmdb 与 `GeoSite.dat` 规则匹配；模板自身不含 DNS 字段。
- **覆写脚本**：面向 FlClash 0.9.x + Concord 新内核，只使用 Concord `config-schema.json` 中的 t0/t1 策略组字段、规则类型与 DNS 字段；旧内核不支持 `smart` 时可在 `config.json` 将 `smartGroups` 设为 `false` 后重建，或只用模板。
- **FlClash 覆写顺序**：脚本之后还会执行客户端覆写补丁；方案 A 必须清空 DNS 覆写并关闭常规页内核 IPv6，否则会覆盖脚本配置。
- **MITM**：字节 `URL-REGEX` 与路径级去广告依赖开启 MITM 并安装信任 CA；仅域名规则拦截不需要。
- **Android**：VPN 白名单模式只代理已选 App，需加入目标 App；拦截系统遥测需黑名单/全局接管。
- **局限**：代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
- 本仓库未内置 Concord CLI；发布前建议在本地 `node test.mjs && node test-ini.mjs`，如有条件再用 `concord -t` 验证脚本叠加后的完整配置。
