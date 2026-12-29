# flclash-concord-lite

自动同步上游 `concordScriptLite.js`（精简版）并注入增强规则的 FlClash 覆写脚本仓库。

- 上游脚本：`https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js`
- 每 12 小时自动拉取上游并重新构建
- 默认开启：抖音 / 红果 / 番茄广告过滤 + 华为/荣耀系统遥测过滤
- 支持按开关启用：各品牌安卓遥测、第三方追踪、字节系 QUIC 阻断、推送放行

## 直接使用

在 FlClash 的覆写脚本中填写：

```text
https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

如果 raw 访问较慢，可改用镜像：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/efatemoon/flclash-concord-lite/main/dist/concordScriptLite.js
```

## 功能开关

修改仓库根目录的 [`config.json`](config.json) 并提交，GitHub Actions 会自动重新构建 `dist/concordScriptLite.js`；也可在 Actions 页面手动运行 `Sync upstream & build`。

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

> 生成的 `dist/concordScriptLite.js` 顶部也包含 `const ENHANCEMENT_OPTIONS = ...;`，可在本地副本直接修改后使用。
> 所有注入规则目标均指向原脚本的 `AdBlock` 策略组，在 FlClash 中把 `AdBlock` 组切为 `PASS` 可一键临时关闭拦截。

## 接入方案与位置说明

为兼容上游 12 小时自动更新，本仓库**不修改上游正文**，采用尾部包装 + 规则注入：

1. **脚本顶部**：写入 `ENHANCEMENT_OPTIONS` 配置对象。
2. **上游主体**：保留原精简版脚本，仅将 `function main(config)` 重命名为 `function __upstreamMain(config)`，末尾新增 `function main(config)` 调用 `applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS)`。
3. **Rule Providers 注入**：按开关向 `newConfig['rule-providers']` 追加 `hagezi_*` 纯域名规则集（`format: 'text'`、`behavior: 'domain'`，来源 `fastly.jsdelivr.net/gh/hagezi/dns-blocklists@main/wildcard/native.*-onlydomains.txt`）。
4. **规则注入位置**：在 `newConfig.rules` 中定位 `RULE-SET,geolocation-cn,直连`，把推送放行、遥测规则集、字节系广告域名/关键词/URL-REGEX/QUIC 规则插到它**之前**。原因：上游会把国内域名优先 `geolocation-cn -> 直连`，若插在后面会被直连抢先命中导致拦截失效。

如果上游未来改变 `function main(config)` 签名，构建会直接报错而不会发布错误脚本。

## 自动同步与保活

工作流：[`.github/workflows/sync.yml`](.github/workflows/sync.yml)

- 每 12 小时运行一次（cron `17 */12 * * *`，UTC 00:17 / 12:17）
- 支持 `workflow_dispatch` 手动触发；修改 `config.json`、`patch/`、构建脚本后 push 也会触发重建
- 上游有变化时自动更新 `upstream/concordScriptLite.js`、重建 `dist/concordScriptLite.js` 并提交
- **保活机制**：GitHub 会在仓库连续 60 天无提交活动后自动停用定时任务；工作流在无上游变化且距上次提交满 30 天时自动提交 `state/heartbeat.json` 心跳，避免定时任务被停用

## 本地运行

需要 Node.js 20+，零第三方依赖：

```bash
node sync.mjs   # 拉取上游脚本（GitHub raw 失败时回退 gh-proxy）
node build.mjs  # 生成 dist/concordScriptLite.js
node test.mjs   # 校验默认开关、全关开关、品牌切换与规则插入位置
```

## 目录结构

```text
.
├── .github/workflows/sync.yml  # 12 小时同步 + 构建 + 测试 + 保活
├── config.json                 # 功能开关配置
├── patch/enhance.js            # 尾部包装注入逻辑
├── upstream/concordScriptLite.js # 上游精简版脚本（自动同步）
├── dist/concordScriptLite.js   # 最终脚本（FlClash 使用此文件）
├── build.mjs                   # 构建脚本
├── sync.mjs                    # 上游拉取脚本
├── test.mjs                    # 自检脚本
└── package.json
```

## 使用注意事项

- FlClash 需开启 **MITM** 并安装信任 CA 证书，`URL-REGEX` 与模块改写才能解密 HTTPS 生效。
- Android VPN 若为白名单模式，需把目标 App 加入白名单；要过滤系统遥测需改为黑名单/全局接管模式，白名单模式下系统服务流量不走 VPN。
- 若 `bypassDomain` 里包含 `*zhihu.com`、`*zhimg.com`、`*jd.com`、`*360buyimg.com`，对应 App 流量会绕过代理，相关去广告不生效。
- 仅靠 FlClash 代理层可拦截广告联盟、素材、上报、独立广告接口与章末广告；App 主接口正文中混排的原生信息流/开屏广告无法 100% 去除。
- `hagezi_huawei` 已包含华为与荣耀（`hihonor`）原生追踪器域名，不含推送/支付/账号主域；如出现误伤，可临时把 `AdBlock` 组切为 `PASS` 或在 `config.json` 关闭对应开关。
