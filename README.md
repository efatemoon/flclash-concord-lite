# flclash-concord-lite

自动同步上游脚本与模板并生成优化产物的仓库，提供两个产物：

1. **精简增强版脚本**：基于 `AIsouler/MyClash` 的 `concordScriptLite.js`，注入可开关的抖音/红果/番茄广告与国产安卓遥测规则
2. **ACL4SSR 优化模板**：基于 `ACL4SSR/ACL4SSR` 的 `ACL4SSR_Online_Mini_MultiCountry.ini`，加入 5 个规则集并完成去重、冲突处理与 Concord 内核适配

每 12 小时自动同步上游并重新构建。

## 直接使用

**精简增强版脚本（FlClash 覆写脚本）：**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

**优化后的 ACL4SSR 模板（ACL4SSR_Online_Mini_MultiCountry.ini）：**

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/ACL4SSR_Online_Mini_MultiCountry.ini
```

镜像：在链接前加 `https://gh-proxy.org/`。

## 功能开关（仅作用于精简增强版脚本）

修改仓库根目录的 [`config.json`](config.json) 并提交，GitHub Actions 会自动重新构建；也可在 Actions 页面手动运行 `Sync upstream & build`。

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

## 精简增强版脚本说明

为兼容上游 12 小时自动更新，不修改上游正文，采用尾部包装 + 规则注入：

1. 顶部写入 `ENHANCEMENT_OPTIONS` 配置对象。
2. 仅将上游唯一的 `function main(config)` 重命名为 `function __upstreamMain(config)`，末尾新增 `function main(config)` 调用 `applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS)`。
3. 按开关向 `newConfig['rule-providers']` 追加 `hagezi_*` 纯域名规则集。
4. 在 `newConfig.rules` 中定位 `RULE-SET,geolocation-cn,直连`，将遥测与字节广告规则插到它之前；推送放行规则放最前。

## ACL4SSR 优化模板说明

上游模板：`https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini`

### 新增规则集（7 个，全部通过链接获取）

用户提供的 5 个持续更新规则集：

- `anti-ad.github.io/master/docs/mihomo.mrs`（广告拦截）
- `MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs`（AI 服务）
- `MetaCubeX/meta-rules-dat/meta/geo/geosite/category-entertainment.mrs`（海外流媒体）
- `MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs`（国内域名，原需求重复列了两次，模板已去重为 1 条）
- `MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs`（国内 IP，替代原 `GEOIP,CN`）

自动生成并通过本仓库链接引用的 2 个持续更新规则集：

- `dist/rules/huawei-telemetry.list`（华为/荣耀系统遥测与广告拦截，由 `hagezi native.huawei-onlydomains.txt` + `sources/huawei-telemetry-extra.txt` 每 12 小时合并去重生成）
- `dist/rules/bytedance-ads.list`（抖音/红果/番茄广告与追踪拦截，由 `hagezi native.tiktok.extended-onlydomains.txt` + `sources/bytedance-ads-extra.txt` 每 12 小时合并去重生成）

两个规则集链接：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/huawei-telemetry.list
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/rules/bytedance-ads.list
```

全部规则集 URL（含原模板 11 个 ACL4SSR `.list`）统一加 `https://gh-proxy.org/` 镜像前缀，避免 raw 拉取失败。

### 规则集重复与冲突检测结论

- `anti-AD`（107,233 域名）覆盖 `BanAD` 556/566（98.2%）、`BanProgramAD` 879/990（88.8%）；`BanProgramAD` 另含 19 条 IP 广告规则，保留两者作为补充。
- `UnBan` 放行列表有 12 个域名会被 `anti-AD`/`BanAD`/`BanProgramAD` 拦截（如 `tracking.miui.com`、`vd.l.qq.com`、`msg.umeng.com`、`app.adjust.com`、`dizhensubao.getui.com` 等），因此 **UnBan 必须排在最前**。
- `anti-AD` 与 `geosite/cn` 重叠 1,208 个域名，`BanAD`/`BanProgramAD` 与 `geosite/cn` 分别重叠 89/732 个域名，因此 **广告拦截必须在 cn.mrs 直连之前**。
- `category-ai-!cn`（255 域名）与 `ProxyLite` 重叠 35 exact + 26 covered，与 `ChinaDomain` 重叠 1（`qwen.ai`），与 `geosite/cn` 重叠 7 个国内 AI 域名（`kimi.ai`、`moonshot.ai`、`minimax.io`、`qwen.ai`、`qwenlm.ai` 等），因此 **AI 规则必须在 ProxyLite/ChinaDomain 之前**，统一走独立 `🤖 AI服务` 组。
- `category-entertainment`（2,194 域名）与 `ProxyMedia` 重叠 141，与 `ProxyLite` 重叠 38+244，与 `ChinaDomain` 重叠 22+31，与 `Ruleset/SteamCN` 重叠 14+1，与 `UnBan` 重叠 2，因此 **SteamCN 必须在 entertainment 之前**、**UnBan 在最前**、entertainment 与 ProxyMedia 统一走 `📺 海外流媒体` 组且放在国内直连前。
- `geosite/cn`（108,628 域名）覆盖 `ChinaDomain` 494+419 个（保留 `ChinaDomain` 补充约 72 个独有域名），与 `ProxyLite` 有 2 exact + 217 覆盖 + 3 列表覆盖，因此 **cn.mrs 放在 ProxyLite 之后、与 ChinaDomain 同位置**，保持代理优先、国内直连兜底。
- `geoip/cn`（3,670 合并 IP 段）覆盖 `ChinaCompanyIp` 75 个完整 + 20 个部分 / 208 个 CIDR，保留 `ChinaCompanyIp` 补充 113 个未覆盖的国内云厂商 IP；原 `GEOIP,CN` 与 `geoip/cn.mrs` 重复且 Concord 的 GEOIP 仅读 mmdb，已注释掉 `GEOIP,CN` 由 `geoip/cn.mrs` 替代。
- `GEOIP,LAN` 在 Concord 下不支持（mmdb 无 LAN 代码），保持注释；私有 IP 已由 `LocalAreaNetwork.list` 覆盖。
- `anti-AD` 已覆盖部分字节与华为域名，但缺少 `pangle.io`、`i18n-pglstatp.com`、`log.snssdk.com`、`novelapp.ixigua.com`、`byteorge.com`、`ad.hicloud.com` 等；专项规则集补齐这些域名，并放在 `anti-AD` 之后、`BanAD`/`BanProgramAD` 之前。`hagezi-huawei` 147 条中有 143 条位于 `geosite/cn` 内，因此华为/荣耀遥测规则集必须排在 `cn.mrs` 之前；两者与 `UnBan` 无冲突，`UnBan` 仍最前。

### 最终规则顺序

```text
LocalAreaNetwork(直连) -> UnBan(放行) -> anti-AD -> huawei-telemetry -> bytedance-ads -> BanAD/BanProgramAD(拦截)
-> GoogleCN/SteamCN(直连) -> category-ai-!cn(AI服务) -> category-entertainment(海外流媒体)
-> Telegram(节点选择) -> ProxyMedia(海外流媒体) -> ProxyLite(节点选择)
-> ChinaDomain -> cn.mrs -> ChinaCompanyIp -> geoip/cn.mrs(直连)
-> FINAL(漏网之鱼)
```

### 策略组设计（原 10 组 + 新增 2 组）

- 保留原模板 10 组：`🚀 节点选择`、`🚀 手动切换`、`♻️ 自动选择`、`🎯 全球直连`、`🛑 全球拦截`、`🐟 漏网之鱼`、`🇭🇰 香港节点`、`🇯🇵 日本节点`、`🇸🇬 狮城节点`、`🇺🇲 美国节点`。
- 新增 `🤖 AI服务`（select，默认 `🇺🇲 美国节点`，可选日本/新加坡/节点选择/手动切换，不含 DIRECT 与香港，避免 AI 地区检测与直连泄露）。
- 新增 `📺 海外流媒体`（select，默认 `🚀 节点选择`，可选新加坡/日本/美国/香港/手动切换，不含 DIRECT）；`ProxyMedia` 也指向该组，默认行为与原模板一致且可单独切换。
- `FINAL` 指向 `🐟 漏网之鱼`（默认 `🚀 节点选择`），未匹配流量不会直连漏出。

### 防泄露建议

模板本身已保证：广告拦截在国内直连前、代理规则在国内域名/IP 直连前、UnBan 放行优先、AI/流媒体不放直连、FINAL 走漏网之鱼。客户端仍需配合使用 `fake-ip`、国内直连 DNS（如 223.5.5.5/119.29.29.29）与国外代理 DNS（如 DoH 走代理组），避免 DNS 泄漏。

## 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- 每 12 小时运行一次（cron `17 */12 * * *`，UTC 00:17 / 12:17）
- 同步 4 个上游：`concordScriptLite.js`、`ACL4SSR_Online_Mini_MultiCountry.ini`、`hagezi native.huawei-onlydomains.txt`、`hagezi native.tiktok.extended-onlydomains.txt`
- 构建时自动合并去重生成 `dist/rules/huawei-telemetry.list` 与 `dist/rules/bytedance-ads.list`，模板通过本仓库 raw 链接引用，上游更新后自动生效
- 支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、`sources/`、构建或测试脚本后 push 也会触发重建
- **保活机制**：GitHub 会在仓库连续 60 天无提交活动后自动停用定时任务；工作流在无上游变化且距上次提交满 30 天时自动提交 `state/heartbeat.json` 心跳，避免定时任务被停用

## 本地运行

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs    # 拉取上游脚本与 ACL4SSR 模板（raw 失败时回退 gh-proxy）
node build.mjs   # 生成 dist/concordScriptLite.js 和 dist/ACL4SSR_Online_Mini_MultiCountry.ini
node test.mjs    # 校验精简增强版脚本
node test-ini.mjs # 校验优化后的 ACL4SSR 模板
```

## 目录结构

```text
.
├── .github/workflows/sync.yml            # 12 小时同步 + 构建 + 测试 + 保活
├── config.json                           # 精简增强版功能开关
├── patch/enhance.js                      # 精简增强版注入逻辑
├── sources/huawei-telemetry-extra.txt    # 华为/荣耀遥测补充域名源
├── sources/bytedance-ads-extra.txt       # 抖音/红果/番茄广告补充域名源
├── upstream/concordScriptLite.js         # 上游精简版脚本（自动同步）
├── upstream/ACL4SSR_Online_Mini_MultiCountry.ini # 上游 ACL4SSR 模板（自动同步）
├── upstream/hagezi-huawei-onlydomains.txt # 上游华为/荣耀追踪器列表（自动同步）
├── upstream/hagezi-tiktok-extended-onlydomains.txt # 上游字节追踪器列表（自动同步）
├── dist/concordScriptLite.js             # 精简增强版最终脚本
├── dist/ACL4SSR_Online_Mini_MultiCountry.ini # 优化后的 ACL4SSR 模板
├── dist/rules/huawei-telemetry.list      # 自动生成的华为/荣耀遥测规则集
├── dist/rules/bytedance-ads.list         # 自动生成的抖音/红果/番茄广告规则集
├── build.mjs                             # 构建脚本
├── sync.mjs                              # 上游拉取脚本
├── test.mjs                              # 精简增强版自检
├── test-ini.mjs                          # 优化模板自检
└── package.json
```

## Concord 内核兼容性

- 精简增强版与 ACL4SSR 模板生成结果均通过 Concord `v0.1.1` 的 `concord -t` 与 `concord -t --android` 校验（0 warning、0 error）。
- Concord 支持 `mrs`（`domain`/`ipcidr`）、`text`（`domain`/`classical`）、`AND`/`OR`/`NOT`、`NETWORK`、`DST-PORT`、`URL-REGEX`、`no-resolve`、`dns.fallback` 的 `#策略组` 后缀、`fallback-filter`、`fake-ip-filter`、`sniffer`、`smart` 组与 `empty-fallback`。
- 模板已处理 Concord 差异：`GEOIP,LAN` 保持注释、`GEOIP,CN` 由 `geoip/cn.mrs` 替代、规则集统一走 gh-proxy 镜像；`URL-REGEX` 规则需开启 MITM。
- `concord -t` 只校验配置加载，不实际下载远程规则集；运行时需保证 `gh-proxy.org` 可访问。

## 使用注意事项

- FlClash 需开启 **MITM** 并安装信任 CA 证书，`URL-REGEX` 与模块改写才能解密 HTTPS 生效。
- Android VPN 若为白名单模式，需把目标 App 加入白名单；要过滤系统遥测需改为黑名单/全局接管模式。
- 若 `bypassDomain` 里包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com`，对应 App 流量会绕过代理，相关去广告不生效。
- 仅靠代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
