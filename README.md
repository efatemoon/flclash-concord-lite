# flclash-concord-lite

面向 FlClash + Concord 内核的两层订阅方案：

- **通用 ini 模板层**（4 个变体）：基于上游 ACL4SSR 模板做规则补充、冲突排序与镜像化，保持标准 ACL4SSR 语义，任何支持 mrs 规则集的订阅转换器/Clash 系内核都能直接使用。
- **FlClash + Concord 内核特化脚本层**（`dist/concordScriptLite.js`）：在订阅转换器生成配置后执行，只做模板做不到的内核特化优化——GEOIP→mrs、smart 智能策略组、DNS 防泄漏加固、FlClash 策略组图标、规则归位、字节系高级拦截语法。

每 12 小时自动同步上游并重新构建脚本、规则集与 4 个模板变体。

## 快速开始

1. FlClash → 订阅 → 添加，填入下方任一 ini 模板链接（自部署 MiSub / 其他转换器均可转换，推荐镜像链接）。
2. FlClash → 覆写 → 导入脚本链接：`dist/concordScriptLite.js`，启用。
3. 按 [FlClash 客户端配置指南](#flclash-客户端配置指南与模板脚本最适配) 设置网络/DNS/常规（重点：开启虚拟网卡 TUN，不要叠加 FlClash 的 DNS 覆写项）。
4. 如需 URL-REGEX 去广告改写，开启 MITM 并安装信任 CA 证书。
5. 选不对变体可随时换链接重订，规则集随订阅自动更新。

## 架构与职责边界

| 层 | 产物 | 负责什么 | 不负责什么 |
|---|---|---|---|
| 通用 ini 模板 | `dist/ACL4SSR_Online_Mini_MultiCountry*.ini`（4 变体） | 规则集清单、规则先后顺序、冲突消解、去广告强度与品牌专项、策略组结构与自动选择范围 | 内核专属类型/语法、DNS 段、客户端显示字段 |
| FlClash + Concord 覆写脚本 | `dist/concordScriptLite.js`（由 `patch/enhance.js` + `config.json` 构建） | GEOIP→mrs、smart 组升级、empty-fallback 防泄漏、DNS 防泄漏加固、策略组图标、MATCH 归位、URL-REGEX/AND/QUIC 高级规则 | 不重写模板已有的规则/策略组，不重复注入模板规则集里已有的域名黑名单 |
| FlClash 客户端设置 | 客户端「常规 / 网络 / DNS」 | 系统代理/TUN、避免与脚本 DNS 互相覆盖、MITM/CA、分应用代理 | — |

> 脚本是**增强层**而不是重写层：转换器输出的规则与策略组结构保持原样，脚本只定点改写/补充；单独用通用 ini 也能完整分流，只是缺少 Concord 专属优化。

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

> anti-AD 官方目前只有一份 `mihomo.mrs` 全量产物，没有官方 lite 版。「轻量」变体改用 [AdRules](https://github.com/Cats-Team/AdRules) 的 `adrules-mihomo.mrs` 替代 anti-AD，保留 mrs 拦截能力同时降低误伤。

## FlClash + Concord 覆写脚本

```text
原始：https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
镜像：https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

脚本在 FlClash 覆写机制中运行：FlClash 把订阅经转换器生成的配置对象传给 `main(config)`，脚本返回增强后的配置。它针对 Concord 内核与 FlClash 客户端做以下特化优化：

1. **GEOIP → mrs 适配**：Concord 的 `GEOIP` 只读 mmdb。脚本把 `GEOIP,CN,<组>` 改写为 `RULE-SET,geoip_cn,<组>`、`GEOIP,LAN,<组>` 改写为 `RULE-SET,geoip_private,<组>`，并按需注入 MetaCubeX `geoip/cn.mrs` / `geoip/private.mrs` 规则集（行为 ipcidr、格式 mrs）；若配置里已有同 URL 的 provider 会复用，不重复注入。
2. **smart 智能策略组**：把通用 ini 的 `♻️ 自动选择` 与四地区组（`🇭🇰 香港节点`/`🇯🇵 日本节点`/`🇸🇬 狮城节点`/`🇺🇲 美国节点`）从 `url-test` 升级为 Concord `smart` 类型，`tolerance: 30`，并加 `empty-fallback: REJECT`（无可用节点时拒绝而不是回落直连泄漏）。其它 url-test 组（如 `🌐 DNS 出口`、自定义组）保持原样。
3. **DNS 防泄漏加固（rule-set 方式，不依赖 geosite: 前缀）**：在转换器已生成的 `dns` 段上合并，而不是整段替换：
   - 默认 `nameserver` 走 `https://1.1.1.1/dns-query#策略组` 与 `https://8.8.8.8/dns-query#策略组`（优先 `🌐 DNS 出口` 组，否则按 `🚀 节点选择` 等回退），未命中任何策略的未知域名也不泄漏；
   - `nameserver-policy` 统一使用 `rule-set:<provider>` 键（复用配置里已有的 `geosite/cn.mrs` provider；如不存在自动补 `geosite_cn`），同时注入 `geosite_private`（`geosite/private.mrs`）与 `geosite_ntp`（`geosite/category-ntp.mrs`）两个 domain provider：国内域名 `rule-set:cn` 走 `https://223.5.5.5/dns-query#DIRECT` + `https://doh.pub/dns-query#DIRECT`，私网域名 `rule-set:geosite_private` 走 `system`；
   - 注入 `direct_domains`（`dist/rules/direct-domains.yaml`，由 google-cn-direct + cn-ai-direct + push-bypass + 上游 UnBan/ChinaDomain/SteamCN 合并的 `+.domain` 列表）并写入 `nameserver-policy`：直连 Google CN/国产 AI/推送/国内域名/Steam CN 用国内 DoH 解析，避免拿到境外 IP 导致直连慢/超时；
   - 代理组对应的 domain 规则集（如 `category-ai-!cn`→`🤖 AI服务`、`category-entertainment`→`📺 海外流媒体`）自动写入 `nameserver-policy` 并带对应 `#策略组` 出口，保证 DNS 解析地区与节点出口一致；
   - `fake-ip-filter` 把转换器写入的 `geosite:private` / `geosite:category-ntp` / `geosite:cn` 改写为对应 `rule-set:<provider>` 并补齐基础项，不再残留 `geosite:` 前缀；
   - `proxy-server-nameserver` / `direct-nameserver` 升为国内 DoH 直连，`direct-nameserver-follow-policy: true`，强制 `respect-rules: true`、`enable: true`、`dns.ipv6: false`（关闭 AAAA 解析防泄漏）；
   - `hosts` 补充 DoH 引导地址：`doh.pub`、`dns.google`，以及 `services.googleapis.cn` → `services.googleapis.com`（修复部分 Google Play 下载等待问题），已有同名 hosts 条目不被覆盖。
4. **FlClash 策略组图标**：`icon:` 不是标准 ACL4SSR ini 语法，部分转换器会丢弃或误解析，所以图标不写在通用 ini 里；脚本按组名写入 `proxy-groups[].icon` 字段，URL 走 `gh-proxy.org` 镜像的 [lishiyaa0/FlClash-icons](https://github.com/lishiyaa0/FlClash-icons)（mihomo/color/dark 套件），仅影响 FlClash 面板显示，不影响分流。
5. **规则归位**：把 `MATCH` / `FINAL` 移到规则列表末尾。部分转换器会把自身规则追加在模板 `FINAL` 之后，导致这些规则永远匹配不到；归位后兜底规则永远只在最后匹配。
6. **字节系高级拦截（模板规则集表达不了的部分）**：域名黑名单已由带品牌变体的 `bytedance-ads.list` 规则集承担，脚本只补 `URL-REGEX`（13 条抖音/红果/番茄广告路径规则）、`DOMAIN-KEYWORD`、逻辑 `AND` 规则与字节系 QUIC（UDP 443）阻断；仅在配置存在 `📺 字节去广告` 组（带品牌变体）时注入，目标组跟随该组，NoBrand 变体不会额外注入。

### 脚本功能开关（`config.json`）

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
| `geoipToMrs` | `true` | `GEOIP,CN` / `GEOIP,LAN` 改写为 mrs 规则集并注入 provider |
| `smartGroups` | `true` | `♻️ 自动选择` 与四地区 url-test 组升级为 smart + empty-fallback |
| `dnsLeakProtect` | `true` | DNS 防泄漏加固（rule-set DoH 分流、直连域名列表、按策略组出口解析、加密 `proxy-server-nameserver`、IPv6 解析关闭、hosts 引导） |
| `groupIcons` | `true` | 按组名注入 FlClash 策略组图标 |
| `byteDanceAds.enabled` | `true` | 字节系高级规则总开关 |
| `byteDanceAds.douyin` | `true` | 抖音 URL-REGEX 规则 |
| `byteDanceAds.hongguo` | `true` | 红果短剧 URL-REGEX 规则 |
| `byteDanceAds.fanqie` | `true` | 番茄小说 URL-REGEX 规则 |
| `byteDanceAds.blockQuic` | `true` | 字节系 UDP 443（QUIC）阻断，使流量回落 TCP/TLS 便于 URL-REGEX 生效 |

修改后提交或手动运行 GitHub Actions `Sync upstream & build` 即会重建；本地 `node build.mjs` 可立即重建。

> 以前的 `androidTelemetry`、`bypassPush` 脚本开关已移除：华为/荣耀遥测与字节域名规则由品牌变体 ini 规则集承担；推送放行域名已移入通用 `dist/rules/push-bypass.list`，所有变体都在 `UnBan` 之后生效。脚本不再重复模板已经实现的规则层功能。

### 专项规则集直链（模板自动引用，无需单独订阅）

- 华为/荣耀系统遥测与广告：`dist/rules/huawei-telemetry.list`，由 `hagezi native.huawei-onlydomains.txt` + [`sources/huawei-telemetry-extra.txt`](sources/huawei-telemetry-extra.txt) 合并去重
- 抖音/红果/番茄广告与追踪：`dist/rules/bytedance-ads.list`，由 `hagezi native.tiktok.extended-onlydomains.txt` + [`sources/bytedance-ads-extra.txt`](sources/bytedance-ads-extra.txt) 合并去重
- 推送通知直连白名单：`dist/rules/push-bypass.list`，由 [`sources/push-bypass.txt`](sources/push-bypass.txt)（小米/华为/荣耀推送域名）生成
- 国产 AI 服务直连：`dist/rules/cn-ai-direct.list`，保护 moonshot.cn、dashscope.aliyuncs.com、coze.cn、trae.com.cn、bigmodel.cn 等国内 AI 站不被误走代理
- Google 国内直连白名单：`dist/rules/google-cn-direct.list`，从上游 `GoogleCN.list` 每 12h 自动同步后仅剔除 5 个实测失效域名（24 条），其余随上游更新

```text
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/push-bypass.list
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/cn-ai-direct.list
```

> 带品牌专项的变体自动引用 `huawei-telemetry.list` 与 `bytedance-ads.list`；所有变体引用 `push-bypass.list`、`cn-ai-direct.list`、`google-cn-direct.list`；NoBrand 变体不引用品牌专项。

## ini 模板的通用优化点

所有变体均含以下针对上游 ACL4SSR 模板的强化，与内核/转换引擎无关，任何支持 mrs 规则集的转换器与 Clash 系内核都能直接使用：

1. **规则集镜像**：全部规则集 URL 统一加 `https://gh-proxy.org/` 镜像前缀，国内拉取稳定。
2. **品牌专项独立组**：带品牌变体中华为/荣耀遥测、字节广告分别指向 `🛡️ 遥测拦截`、`📺 字节去广告` 组（默认 `🛑 全球拦截`），可在面板中单独切换为 `DIRECT` 放行。
3. **自动选择限定地区**：`♻️ 自动选择` 从上游全局 `url-test` 改为港/日/新/美四地区节点合集内 `url-test`，避免全局测速串区与跨区漂移；类型保持通用 `url-test`，`smart` 升级由脚本层负责。
4. **AI 与流媒体独立分流**：新增 `🤖 AI服务` 组（默认 `🇺🇲 美国节点`，不含 DIRECT 与香港）与 `📺 海外流媒体` 组（默认 `🚀 节点选择`，不含 DIRECT）；原 `ProxyMedia.list` 从 `🚀 节点选择` 改归 `📺 海外流媒体`。
5. **Google 直连白名单（上游同步 + 小步实测裁剪）**：以 ACL4SSR 上游 `GoogleCN.list` 为基础，每 12h 自动同步；只剔除 2026-12-30 本机逐条实测确认失效的 5 个域名，其余全部跟随上游更新（含证书 `crl/ocsp.pki.goog`、下载 `dl.google.com`/`cache.pack.google.com`、Play 推送 `mtalk*` 5228 端口、`recaptcha.net`、`dl.l.google.com`、`tools.google.com`、`safebrowsing-cache.google.com` 等 24 条）；未在表内的 Google 域名全部走代理。剔除清单：`2mdn.net`、`googletagservices.com`、`settings.crashlytics.com`（DNS 无法解析，2mdn 还是广告联盟）、`toolbarqueries.google.com`、`tools.l.google.com`（443 连接超时）。
6. **保留原生规则语义**：`GEOIP,CN` 保持原生规则不做引擎替换；`GEOIP,LAN` 维持上游注释状态；不在 ini 写 `smart` 或 `icon:` 等非通用语法，确保模板可被任何转换器安全消费。
7. **规则补充与冲突排序**：见下方「ACL4SSR 优化模板说明」。

## FlClash 客户端配置指南（与模板/脚本最适配）

### 推荐模式 A：通用 ini + 覆写脚本（FlClash + Concord 默认用法）

导入与开关顺序：

1. **订阅**：添加订阅，填本仓库 4 个 ini 链接之一（建议镜像链接），通过自部署 MiSub 等转换器转换。
2. **覆写**：导入 `dist/concordScriptLite.js` 并启用。只启用这一个配置覆写脚本；不要同时启用旧版 AIsouler `concordScriptLite.js` 或其它会重写规则/策略组/DNS 的脚本，否则会覆盖模板结构与脚本注入。
3. **网络模式**：开启虚拟网卡（TUN）与系统代理（桌面端）；Android 端授予 VPN 权限并保持 VPN 接管。
4. **MITM**：去广告的 `URL-REGEX` 规则与改写功能依赖 MITM，按 FlClash 提示开启 MITM 并安装信任 CA 证书；仅域名拦截无需 MITM。
5. 刷新订阅/重载配置后，在策略组确认 `♻️ 自动选择` 等组已变为 smart（Concord 内核）。

#### 常规页设置建议

| 设置项 | 建议 | 原因 |
|---|---|---|
| 自启动 / 自动运行 | 按需；自动运行建议开 | 打开应用即启动内核，避免忘记开启代理 |
| 静默启动 / 退出时最小化 | 按喜好；退出时最小化推荐开 | 减少打扰，后台保持接管 |
| 用户代理 | 默认 | 不改 UA，避免订阅源异常 |
| 校验 TLS 证书 | **开** | 订阅、规则集、图标均走 HTTPS，关闭会增加中间人风险 |
| 入站端口 | 7890（默认） | 与订阅转换器输出一致；若与本机其它代理冲突再改 |
| 局域网代理 | 普通使用**关**；需要共享给其他设备时开 | 仅本机使用时关闭减少暴露面 |
| 外部控制器 / 认证 | 普通使用**关**；需要外部面板时再开并配置密钥 | 减少本机控制 API 暴露 |
| 内核 IPv6 | **关 / 移除该覆写项**（MiSub 输出 `ipv6: false`，脚本强制 `dns.ipv6: false`） | 减少 IPv6 流量面与 AAAA 解析泄漏风险；当前截图内核 IPv6 为开启，建议关闭 |
| 追加系统 DNS | **关** | 避免系统 DNS 绕过脚本写入的防泄漏策略 |
| 统一延迟 / TCP 并发 | **开** | 降低测速延迟误差、提升建连速度 |
| 始终查找进程 | **关**（无 PROCESS-NAME 规则时可关） | 减少进程匹配开销 |
| 自动关闭连接 | **开** | 及时回收无效连接 |
| 内核 Hosts | UI 保持「无」即可 | DoH 引导 hosts 由脚本写入配置 |
| MITM / 选项页 | 跳过服务器证书验证**关**、阻止 QUIC **开**、本机未信任时也解密**关**、HTTP/2 按兼容需要保持关 | 不跳过证书验证保障安全；阻止 QUIC 让流量回落 TCP/TLS 便于规则匹配与广告改写 |

#### 网络页设置建议

| 设置项 | 建议 | 原因 |
|---|---|---|
| 系统代理 | 桌面端**开** | 浏览器等系统代理感知应用走代理；与 TUN 配合覆盖两类程序 |
| PAC 模式 | **关** | 系统代理 + TUN 已覆盖，PAC 兼容性差 |
| 排除域名 | 保留系统/本地默认项即可 | **不要**排除境外域名、广告域名或推送域名，否则去广告与防泄漏失效 |
| UWP 回环解锁 | 仅 UWP 应用无法联网时开 | 解决 Windows UWP 回环限制 |
| 虚拟网卡（TUN） | **开**（管理员/VPN 权限；截图提示仅管理员模式生效） | 全局接管 UDP/53/DNS，脚本 DNS 防泄漏、fake-ip、QUIC 阻断、URL-REGEX 去广告与 Android 系统遥测拦截都依赖它；不开 TUN 时部分 App 绕过系统代理或走 UDP 会导致泄漏/拦截失效 |
| 出站网卡 | **留空**（自动选默认网卡） | 多网卡/需要绑定物理网卡时再手动选择 |
| 绕过私有路由地址 | **开**（TUN 下） | 保持局域网、路由器、内网直连不进入虚拟网卡；ini 的 `LocalAreaNetwork.list` 同时兜底私有 IP 直连 |
| 禁用 TCP 保持活动 | **关**（保持默认启用） | 长连接稳定性更好 |
| TCP 保持活动空闲时间 / 间隔 | 保持默认 15 秒 / 30 秒 | 一般无需调整 |

#### DNS 页设置建议（最容易冲突的地方）

页面底部提示「添加的项覆写 URL 和文件配置的 DNS」。本项目脚本已经对转换器生成的 `dns` 段做防泄漏加固，**客户端 DNS 覆写与脚本二选一，不要叠加**：

| 设置项 | 推荐模式 A（ini + 脚本） | 仅通用 ini 模式 B（不用脚本） |
|---|---|---|
| DNS 覆写项（Nameserver / Proxy Server Nameserver / 遵守规则 / Fake-IP 过滤 / DNS 模式 / Default Nameserver / Fallback / Direct Nameserver 等） | **不要添加/启用**；截图里已有的 IPv6(开)、遵守规则、Fake-IP 过滤/模式、Nameserver 2项、Proxy Server Nameserver 1项请删除或关闭 | 见下方「模式 B 手动 DNS 覆写」 |
| IPv6 | 推荐**关**（与转换输出 `ipv6: false` 一致） | 推荐**关** |
| Fake-IP 过滤 / 模式 | 由转换器/脚本管理，无需覆写 | Fake-IP 模式 blacklist；过滤至少保留私网/local/ntp |
| Nameserver / Proxy Server Nameserver | 由脚本统一写入，无需手动填 | 见模式 B |

- **为什么不要叠加 DNS 覆写**：FlClash 先合并界面的覆写项，再执行脚本；脚本会重写 DNS 关键字段，但界面仍显示旧的覆写项、未重叠的字段也可能混用，容易误判“哪层在生效”。同时截图里当前 IPv6 开关为开启、Nameserver/Proxy Server Nameserver 已存在，都会与脚本设置重叠。推荐使用脚本时删除/关闭这些 DNS 覆写项，统一由脚本接管（本脚本已强制 `respect-rules: true`、`dns.ipv6: false` 并写好 DoH 分流与 fake-ip-filter）。
- **模式 B 手动 DNS 覆写（仅在不用脚本时）**：
  - IPv6：关；遵守规则：开
  - Default Nameserver：`223.5.5.5`, `119.29.29.29`
  - Nameserver（国内直连）：`https://223.5.5.5/dns-query#DIRECT`, `https://doh.pub/dns-query#DIRECT`
  - Fallback（境外走代理）：`https://1.1.1.1/dns-query#🚀 节点选择`, `https://8.8.8.8/dns-query#🚀 节点选择`
  - Proxy Server Nameserver：`https://223.5.5.5/dns-query#DIRECT`, `https://doh.pub/dns-query#DIRECT`
  - Direct Nameserver：同 Nameserver 国内直连

#### 截图现状对照（按你当前 FlClash 设置逐项给出动作）

| 页面 | 截图当前状态 | 建议动作 |
|---|---|---|
| 网络 | 系统代理开、PAC 关、排除域名 26 项、虚拟网卡开、出站网卡清空、绕过私有路由地址开、TCP keepalive 默认 | 已符合推荐；确认以管理员模式运行使 TUN 生效，并检查 26 项排除域名不含境外/广告/推送域名 |
| DNS | 暂无覆写项（已清空） | 已符合推荐；由 `concordScriptLite.js` + MiSub 输出 DNS 统一生效，不要重新添加覆写项 |
| 常规 | 自启动开、自动运行开、退出最小化开、校验 TLS 证书开、端口 7890、局域网代理关、外部控制器关、认证关；内核 IPv6 开、追加系统DNS关、统一延迟开、TCP并发开、MITM 跳过证书验证关、阻止 QUIC 开 | 剩下一项建议：**关闭内核 IPv6 覆写项**（或设为关，让 `ipv6: false` 生效）；其余已符合 |

#### 策略组与分流选择建议

- `🚀 节点选择`：默认 `♻️ 自动选择`。脚本仅把 `♻️ 自动选择` 与四地区组升级为 Concord `smart`（按真实流量/延迟评分，且范围限定港日新美，避免跨区漂移）；需要固定出口时选具体地区组或 `🚀 手动切换`。
- `🤖 AI服务`：默认 `🇺🇲 美国节点`，不含 DIRECT 与香港；防区域漂移/AI 风控，可按需切日本/新加坡。
- `📺 海外流媒体`：默认 `🚀 节点选择`，不含 DIRECT；可切新加坡/日本等。
- `🛡️ 遥测拦截` / `📺 字节去广告`（仅带品牌变体）：默认指向 `🛑 全球拦截`；临时放行某类拦截切 `DIRECT`。
- `🛑 全球拦截`：默认 `REJECT`，切 `DIRECT` 可临时全局放开拦截。
- `🐟 漏网之鱼`：兜底走 `🚀 节点选择`（代理优先，防泄漏）。
- 分应用代理（Android）：白名单模式仅代理已选 App，需把目标 App 加入列表；拦截系统遥测须使用黑名单/全局接管模式。
- 若 `排除域名` 包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com` 等，对应 App 流量绕过内核，相关去广告不生效。

### 模式 B：仅通用 ini（mihomo / 其它客户端 / 暂不叠加脚本）

- 只导入 ini 模板 + 转换器输出即可完整分流；`♻️ 自动选择` 与四地区组保持 `url-test`（通用内核语义），无 smart 升级、无脚本 DNS 加固、无自动图标注入。
- DNS 若转换器未生成防泄漏策略，按上方「模式 B 手动 DNS 覆写」在客户端补齐；`GEOIP,CN` 在支持 mmdb 的 mihomo 内核可直接工作。
- 若使用 FlClash + Concord 且想获得 smart/图标/DNS 加固，请回到模式 A 启用覆写脚本。

## 去广告强度说明

- **全量**：anti-AD mrs（约 5 万域名）+ ACL4SSR 自带 `BanAD`/`BanProgramAD`，拦截面最大，覆盖大部分统计/日志/广告域名，但存在少量误伤可能（放行域名已由 `UnBan` 前置解决）。
- **轻量**：AdRules `adrules-mihomo.mrs`（约 1.4 万域名，移动端优化、低误伤）+ ACL4SSR 自带 `BanAD`/`BanProgramAD`，适合手机日常使用。
- 带品牌变体额外加入华为/荣耀遥测与字节系广告/追踪域名；字节 App 的 URL-REGEX / AND / QUIC 高级规则由脚本补齐（模式 A）。

> 模板内所有规则集链接已统一加 `https://gh-proxy.org/` 镜像前缀，避免 raw 拉取失败。

## 当前使用的规则清单与处理方式

模板引用的全部规则集及其同步、去向、脚本处理情况（以带品牌默认变体为例）：

| 规则/规则集 | 来源 | 同步/更新方式 | 去向策略组 | 脚本是否处理 |
|---|---|---|---|---|
| `LocalAreaNetwork.list` | ACL4SSR | 内核/转换器直拉上游 URL（每次刷新按 provider interval，通常 24h） | 🎯 全球直连 | 否 |
| `UnBan.list` | ACL4SSR | 同上 | 🎯 全球直连 | 否 |
| `dist/rules/push-bypass.list` | 本仓库 `sources/push-bypass.txt` | 本仓库 12h 构建更新 | 🎯 全球直连 | 否（已从脚本移出，不重复） |
| `dist/rules/cn-ai-direct.list` | 本仓库 `sources/cn-ai-direct.txt` | 本仓库 12h 构建更新 | 🎯 全球直连 | 否 |
| `anti-ad.github.io/.../mihomo.mrs`（全量）或 `AdRules/adrules-mihomo.mrs`（轻量） | anti-AD / AdRules | 上游直拉 | 🛑 全球拦截 | 否 |
| `dist/rules/huawei-telemetry.list` | hagezi + 本仓库补充 | 上游 hagezi 12h 同步后合并构建 | 🛡️ 遥测拦截（无品牌为 🛑 全球拦截） | 否 |
| `dist/rules/bytedance-ads.list` | hagezi + 本仓库补充 | 上游 hagezi 12h 同步后合并构建 | 📺 字节去广告（无品牌不引用） | 否；脚本只额外补 `URL-REGEX`/`DOMAIN-KEYWORD`/`AND`/QUIC 高级规则 |
| `BanAD.list` / `BanProgramAD.list` | ACL4SSR | 上游直拉 | 🛑 全球拦截 | 否 |
| `dist/rules/google-cn-direct.list` | ACL4SSR `GoogleCN.list` 同步裁剪 | 上游 `GoogleCN.list` 12h 同步，构建时剔除 5 条实测失效 | 🎯 全球直连 | 否 |
| `SteamCN.list` | ACL4SSR | 上游直拉 | 🎯 全球直连 | 否 |
| `geosite/category-ai-!cn.mrs` | MetaCubeX | 上游直拉 | 🤖 AI服务 | 否 |
| `geosite/category-entertainment.mrs` | MetaCubeX | 上游直拉 | 📺 海外流媒体 | 否 |
| `Telegram.list` / `ProxyLite.list` | ACL4SSR | 上游直拉 | 🚀 节点选择 | 否 |
| `ProxyMedia.list` | ACL4SSR | 上游直拉 | 📺 海外流媒体 | 否 |
| `ChinaDomain.list` / `ChinaCompanyIp.list` | ACL4SSR | 上游直拉 | 🎯 全球直连 | 否 |
| `geosite/cn.mrs` | MetaCubeX | 上游直拉 | 🎯 全球直连 | 否 |
| `GEOIP,CN` | 内核 mmdb | 内核自带 | 🎯 全球直连 | **是**：改写为 `RULE-SET,geoip_cn`（`geoip/cn.mrs`）；若配置有 `GEOIP,LAN` 则改为 `geoip_private`（`geoip/private.mrs`） |
| `dist/rules/direct-domains.yaml` | 本仓库构建（google-cn-direct + cn-ai-direct + push-bypass + 上游 UnBan/ChinaDomain/SteamCN 合并） | 本仓库与上游 12h 同步构建更新 | 不用于 ini 分流；仅脚本注入 `direct_domains` domain provider | **是**：直连域名的 DNS 解析指向国内 DoH |
| `FINAL` → `MATCH` | 模板 | 转换器生成 | 🐟 漏网之鱼 | **是**：归位到规则列表末尾，保证转换器追加在后的规则不失效 |
| `♻️ 自动选择` + 四地区 `url-test` 组 | 模板 | 转换器生成 | 自动/地区选路 | **是**：升级为 Concord `smart` + `tolerance: 30` + `empty-fallback: REJECT` |
| `dns` 段 | 转换器（MiSub 等）生成 | 转换时生成 | — | **是**：改用 `rule-set:<provider>` 表达 DoH 分流，注入 `geosite_private`/`geosite_ntp`/`direct_domains` provider，AI/流媒体 DNS 走对应策略组，改写 fake-ip-filter，关闭 ipv6 解析并补 hosts 引导 |
| `📺 字节去广告` 组高级规则 | 本仓库脚本 | 转换后注入 | 📺 字节去广告 | **是**：13 条 `URL-REGEX` + 3 条 `DOMAIN-KEYWORD` + 4 条 `AND` + 1 条 QUIC 阻断 |
| `proxy-groups[].icon` | 本仓库脚本 + FlClash-icons | 转换后注入，走 gh-proxy 镜像 | — | **是**：按组名写入，不在通用 ini 中 |

**实时同步边界说明**：

- **上游直引的规则集**（ACL4SSR `.list`、MetaCubeX `.mrs`、anti-AD/AdRules `.mrs`）：模板只写 URL，转换器/内核按 provider `interval: 86400` 直接拉取上游，上游更新后客户端刷新（通常 ≤ 24h）即生效。
- **本仓库自托管的规则集**（`google-cn-direct`、`cn-ai-direct`、`huawei-telemetry`、`bytedance-ads`、`push-bypass`）：由 GitHub Actions 每 12h 拉取上游源（`GoogleCN.list`、hagezi 两份）→ 构建 → 推 `dist/`；客户端再按其 provider 间隔刷新，端到端通常 ≤ 12h + 24h。
- **纯脚本处理**（GEOIP 改写、smart、DNS、图标、MATCH 归位、字节高级规则）：每次 FlClash 加载/重载配置时执行，无需等待同步。

## ACL4SSR 优化模板说明

上游模板：`https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini`

构建脚本读取上游原模板，保留上游 11 条规则集结构（`GoogleCN.list` 由 Sync 同步裁剪后的 `google-cn-direct.list` 替代）、10 个策略组、`enable_rule_generator=true`、`overwrite_original_rules=true` 与 `FINAL`，在其上做通用规则补充和冲突排序；不写入任何内核专属字段。

### 新增/替换的规则集

MetaCubeX 规则集前缀：`https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/`

| 规则集 | 去向策略组 | 说明 |
|---|---|---|
| `dist/rules/push-bypass.list` | 🎯 全球直连 | 本仓库生成，小米/华为/荣耀推送域名直连，避免被拦截误伤 |
| `dist/rules/cn-ai-direct.list` | 🎯 全球直连 | 本仓库生成，国产 AI 服务直连兜底 |
| `anti-ad.github.io/master/docs/mihomo.mrs`（全量） / `AdRules/adrules-mihomo.mrs`（轻量） | 🛑 全球拦截 | 通用广告拦截 |
| `dist/rules/huawei-telemetry.list` | 🛡️ 遥测拦截（无品牌变体为 🛑 全球拦截） | 本仓库生成，华为/荣耀系统遥测与广告 |
| `dist/rules/bytedance-ads.list` | 📺 字节去广告（无品牌变体不引用） | 本仓库生成，抖音/红果/番茄广告与追踪 |
| `dist/rules/google-cn-direct.list` | 🎯 全球直连 | 由上游 `GoogleCN.list` 12h 同步后剔除 5 条实测失效域名（24 条）替代 |
| `geosite/category-ai-!cn.mrs` | 🤖 AI服务 | 海外 AI 服务 |
| `geosite/category-entertainment.mrs` | 📺 海外流媒体 | 海外流媒体 |
| `geosite/cn.mrs` | 🎯 全球直连 | 国内域名 |

### 相对原模板的调整

- 全部规则集 URL 统一加 `https://gh-proxy.org/` 镜像前缀。
- 保留上游原生 `GEOIP,CN` 行为，`GEOIP,LAN` 维持上游注释状态；Concord 的 GEOIP 适配交给覆写脚本，模板不预设引擎差异。
- 新增 `🤖 AI服务` 策略组（默认 `🇺🇲 美国节点`，不含 DIRECT 与香港）与 `📺 海外流媒体` 策略组（默认 `🚀 节点选择`，不含 DIRECT）。
- 原 `ProxyMedia.list` 归属从 `🚀 节点选择` 改为 `📺 海外流媒体`（仍为代理分流）。
- `♻️ 自动选择` 从全局 url-test 改为港/日/新/美四地区节点合集内 url-test，避免全局测速串区与跨区漂移。
- 带品牌变体新增 `🛡️ 遥测拦截`、`📺 字节去广告` 两个独立 `select` 组，可单独切 DIRECT。

### 最终规则顺序

```text
LocalAreaNetwork(直连) -> UnBan(放行) -> push-bypass(推送直连) -> cn-ai-direct(国产 AI 直连)
-> 广告 mrs（全量=anti-AD / 轻量=AdRules） -> huawei-telemetry -> bytedance-ads -> BanAD -> BanProgramAD(拦截)
-> google-cn-direct -> SteamCN(直连)
-> category-ai-!cn(AI服务) -> category-entertainment(海外流媒体)
-> Telegram(节点选择) -> ProxyMedia(海外流媒体) -> ProxyLite(节点选择)
-> ChinaDomain -> cn.mrs -> ChinaCompanyIp -> GEOIP,CN(直连)
-> FINAL(漏网之鱼)
```

> NoBrand 变体不含 `huawei-telemetry` 与 `bytedance-ads` 两段，其余顺序完全一致。

### 冲突与重叠处理依据

| 冲突点 | 处理方式 |
|---|---|
| `UnBan` / 推送白名单与广告规则 | 放行域名/推送域名会被 `anti-AD`/`BanAD`/`BanProgramAD` 拦截或误伤 → 放最前；与 `huawei-telemetry`/`bytedance-ads` 无冲突 |
| `anti-AD`/`AdRules` 与 `BanAD`/`BanProgramAD` | `anti-AD` 覆盖 `BanAD` 98.2%、`BanProgramAD` 95.5%；`BanAD`/`BanProgramAD` 另补 keyword/DOMAIN/IP-CIDR 规则 → 保留两者作补充，排在其后；轻量变体用 AdRules 替代 anti-AD |
| 华为/荣耀遥测与 `cn.mrs` | `hagezi` 华为列表 147 条中 143 条位于 `cn.mrs` 内 → 遥测规则排在 `cn.mrs`/`ProxyLite` 之前 |
| 字节广告与 `anti-AD` | `anti-AD` 仅覆盖 52 条，缺少 `pangle.io`、`i18n-pglstatp.com`、`novelapp.ixigua.com`、`byteorge.com` 等 → 专项规则排在 `anti-AD` 后、`BanAD` 前 |
| `category-ai-!cn` 与代理/国内规则 | 与 `ProxyLite` 双向重叠 38/61，与 `cn.mrs` 重叠 7 个国际站域名（`kimi.ai`、`minimax.io`、`qwen.ai` 等）→ AI 规则排最前，走独立 `🤖 AI服务` 组；其中同时被 `cn.mrs` 收录的上游争议域名按 AI 代理优先 |
| `category-entertainment` 与直连/代理规则 | 与 `SteamCN` 重叠 15 条（`SteamCN` 排前直连，含 `steamchina.com`）、与 `UnBan` 重叠 2 条、与 `cn.mrs` 重叠 37 条、与 `ProxyMedia` 重叠 148 条 → `UnBan`、`SteamCN` 排其前，流媒体统一走 `📺 海外流媒体` 组 |
| `cn.mrs` 与 `ProxyLite`/`ChinaDomain` | `ProxyLite` 与 `cn.mrs` 重叠 219 条（代理优先），`ChinaDomain` 与 `cn.mrs` 同去向直连且仍补 85 个独有域名 → `cn.mrs` 排在 `ProxyLite` 后，与 `ChinaDomain` 同位置 |
| `GEOIP,CN` 与 `ChinaCompanyIp` | 上游原生行为：IP 段直连在域名规则之后兜底；保留 `ChinaCompanyIp` 补 113 个国内云厂商 IP 段 |

### 规则集冲突量化结论（基于实际数据）

下载各源明文域名做了两两重叠统计（anti-AD 114857 域名、BanAD 566 后缀、BanProgramAD 985 后缀、ChinaDomain 591 后缀、ProxyLite 360 后缀）：

| 重叠对 | 数量 | 处理方式 |
|---|---|---|
| anti-AD∩BanAD / ∩BanProgramAD | 556 / 937 | 同为拦截去向，重叠无害；BanAD/BanProgramAD 额外提供 23 条 keyword 规则，保留补盲 |
| anti-AD∩ChinaDomain（直连冲突） | 13 | 全部为国内统计/CDN 域名，anti-AD 拦它们是有意为之（遥测类）；UnBan 前置救回需要的，其余按拦截处理 |
| anti-AD∩ProxyLite（代理冲突） | 11 | 均为境外广告/统计域名，拦截优先于代理是正确行为 |
| anti-AD∩UnBan | 0（后缀级） | UnBan 31 域名全部有效 |
| 拦截集∩ChinaDomain | 2（xdrig/baidustatic） | 广告 CDN 域名双源拦截，属预期行为 |
| ChinaDomain∩ProxyLite | 0 | 直连/代理无冲突 |
| 华为∩字节 / 华为∩ChinaDomain / 字节∩ChinaDomain / 字节∩ProxyLite | 0 | 自建专项与上游零冲突 |

排序保证：UnBan/push(2-3) → 广告拦截(4-8) → 直连补充(9-10) → 代理类(11-15) → 国内直连(16-19) → FINAL。任何跨类重叠都由「先命中先生效」顺序决定唯一去向，不存在误分流。

### 模板结构自检

- URL 规则集：无品牌 17 条、带品牌 19 条，全部唯一且走 gh-proxy 镜像。
- 策略组：无品牌 12 个、带品牌 14 个，名称唯一、无循环引用，规则集目标组均有定义，`FINAL` 在最后。
- 通用性约束：ini 中不含 `smart` 组、不含 `icon:` 非标准参数、保留原生 `GEOIP,CN`；由 `test-ini.mjs` 断言。
- 脚本约束：由 `test.mjs` 断言 GEOIP→mrs 改写与 provider 复用、smart 升级范围、empty-fallback、图标 URL、DNS 防泄漏、MATCH 归位、字节高级规则不重复域名黑名单、无品牌变体不注入、开关关闭时不改动配置、入参不污染。
- 集成验证：已在本地用 MiSub 源码（`renderIniTemplate` 产物）跑过转换 + 脚本，确认规则引用无损、provider 正常注入、组类型/图标/DNS 结果符合预期。

### 防泄漏体系（三层）

1. **通用 ini 层**：广告拦截在直连前、代理规则在国内域名/IP 直连前、`UnBan`/推送白名单放行优先、AI/流媒体不放直连、`FINAL` 走 `🐟 漏网之鱼`、`♻️ 自动选择` 限定港日新美四地区内（避免流量漂移到非预期地区导致出口 IP 与 DNS 解析地区不一致）。
2. **脚本层（模式 A，FlClash + Concord）**：`GEOIP,CN/LAN` 改为 mrs 规则集消除 mmdb 依赖；`smart` 组加 `empty-fallback: REJECT` 防止无可用节点时回落直连；DNS 国外 DoH 走代理组出口、国内 DoH 直连、节点域名解析 DoH 直连、强制 `respect-rules`；`MATCH` 归位防转换器追加规则失效。
3. **FlClash 客户端配合（模式 A）**：开启虚拟网卡 TUN（UDP/DNS 全局劫持）与管理员模式、DNS 覆写项不叠加并保持为空、内核 IPv6 关闭（脚本已强制 `dns.ipv6: false`）、按需开启 MITM+CA 让 URL-REGEX 去广告生效。

## 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- 每 12 小时运行一次（cron `17 */12 * * *`，UTC 00:17 / 12:17）
- 同步 7 个上游：`ACL4SSR_Online_Mini_MultiCountry.ini`、`GoogleCN.list`、`UnBan.list`、`ChinaDomain.list`、`SteamCN.list`、`hagezi native.huawei-onlydomains.txt`、`hagezi native.tiktok.extended-onlydomains.txt`（raw 失败时自动回退 `gh-proxy.org`；全部地址失败时沿用已有 `upstream/` 文件并告警，保证后续构建不中断）；脚本不再依赖上游脚本，完全由本仓库 `patch/enhance.js` + `config.json` 构建
- 构建时一次性生成 `dist/rules/*.list`、4 个模板变体与 `dist/concordScriptLite.js`
- 提交阶段检测 `dist/` 与 `upstream/` 变化，任一产物变化即提交推送
- 支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、`sources/`、构建或测试脚本后 push 也会触发重建
- 两个 job 分别设 `timeout-minutes: 20 / 10`，避免单次运行卡死；cron 为 `17 */12 * * *`（UTC），每次先同步→构建→测试→提交（仅 main）
- **保活**：GitHub 连续 60 天无提交会停用定时任务；独立 `keepalive` job 在 `sync` 失败时也执行（`always()`），只要 main 距上次 commit 满 30 天就自动提交 `state/heartbeat.json` 心跳，使仓库活跃间隔始终小于 60 天；有正常自动同步提交时则跳过，避免无意义提交
- **触发前提**：仓库默认分支必须为 `main`、GitHub Actions 已启用且工作流文件在主分支；若长时间无法触发（如仓库禁用 Actions），需先在 GitHub 手动启用后再依赖 schedule + keepalive

## 本地运行

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs     # 拉取 4 个上游源
node build.mjs    # 生成脚本、规则集与 4 个模板
node test.mjs     # 校验覆写脚本（内核特化优化层）
node test-ini.mjs # 校验通用 ini 模板与自建规则集
```

## 目录结构

```text
.
├── .github/workflows/sync.yml                 # 12 小时同步 + 构建 + 测试 + 保活
├── config.json                                # 脚本层功能开关（GEOIP/smart/DNS/图标/字节高级规则）
├── patch/enhance.js                           # FlClash+Concord 覆写脚本主体（转换后配置增强）
├── sources/cn-ai-direct.txt                   # 国产 AI 直连补充域名源
├── sources/huawei-telemetry-extra.txt         # 华为/荣耀遥测补充域名源
├── sources/bytedance-ads-extra.txt            # 抖音/红果/番茄广告补充域名源
├── sources/push-bypass.txt                    # 推送通知直连白名单域名源
├── upstream/ACL4SSR_Online_Mini_MultiCountry.ini # 上游 ACL4SSR 模板（自动同步）
├── upstream/GoogleCN.list                     # 上游 GoogleCN 直连列表（自动同步，构建时裁剪 5 条失效域名）
├── upstream/UnBan.list                        # 上游 UnBan 放行列表（自动同步，提取域名到 direct-domains DNS 列表）
├── upstream/ChinaDomain.list                  # 上游 ChinaDomain 列表（自动同步，提取域名到 direct-domains DNS 列表）
├── upstream/SteamCN.list                      # 上游 SteamCN 列表（自动同步，提取域名到 direct-domains DNS 列表）
├── upstream/hagezi-huawei-onlydomains.txt     # 上游华为/荣耀追踪器列表（自动同步）
├── upstream/hagezi-tiktok-extended-onlydomains.txt # 上游字节追踪器列表（自动同步）
├── dist/concordScriptLite.js                  # 构建产物：FlClash 覆写脚本
├── dist/ACL4SSR_Online_Mini_MultiCountry.ini             # 全量去广告 + 品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd.ini      # AdRules 轻量去广告 + 品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_NoBrand.ini     # 全量去广告，无品牌专项
├── dist/ACL4SSR_Online_Mini_MultiCountry_LiteAd_NoBrand.ini # AdRules 轻量去广告，无品牌专项
├── dist/rules/cn-ai-direct.list               # 国产 AI 直连规则集
├── dist/rules/huawei-telemetry.list           # 华为/荣耀遥测规则集
├── dist/rules/bytedance-ads.list              # 抖音/红果/番茄广告规则集
├── dist/rules/push-bypass.list                # 推送通知直连白名单
├── dist/rules/google-cn-direct.list           # Google 直连白名单（上游同步 + 5 条实测失效剔除）
├── dist/rules/direct-domains.yaml             # 直连域名 DNS 列表（脚本 provider，yaml payload +.domain 语法）
├── build.mjs                                  # 构建脚本
├── sync.mjs                                   # 上游拉取脚本
├── test.mjs                                   # 覆写脚本自检
├── test-ini.mjs                               # 通用模板自检
└── package.json
```

## 兼容性与注意事项

- **通用 ini** 设计为内核无关的 ACL4SSR 语义（原生 `GEOIP,CN`、无 `smart`/`icon:` 非标准字段），支持 mrs 规则集的转换器（如 MiSub/Subconverter 新版）与 Clash 系内核可直接消费；`GEOIP,CN` 依赖内核自带 mmdb 数据。
- **覆写脚本** 专为 FlClash + Concord 内核设计：使用 `smart` 组、`empty-fallback`、`#策略组` DNS 后缀、mrs ipcidr provider、AND/OR/NOT、NETWORK、DST-PORT、URL-REGEX；普通 mihomo 内核若不支持 `smart`，请只使用通用 ini（模式 B），或在 `config.json` 把 `smartGroups` 设为 `false` 重建脚本。
- 脚本依赖转换器输出中保留 `🌐 DNS 出口` 或 `🚀 节点选择` 等代理组名来挂载 DoH 出口；若你的转换器改成其它组名，脚本会回退到 `♻️ 自动选择` 或首个含非直连成员的组，再不行则不带 `#组` 后缀并依靠 `respect-rules`。
- FlClash 需开启 **MITM** 并安装信任 CA 证书，`URL-REGEX` 与模块改写才能解密 HTTPS 生效；仅域名规则拦截不需要 MITM。
- Android VPN 若为白名单模式（仅代理已选应用），需把目标 App 加入列表；过滤系统遥测需使用黑名单/全局接管模式。
- 若 `排除域名` 包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com`，对应 App 流量会绕过内核，相关去广告不生效。
- 代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
- 本仓库改动后建议在本地运行 `node test.mjs && node test-ini.mjs`；有 Concord CLI 时可再用 `concord -t` 验证脚本叠加后的完整配置。
