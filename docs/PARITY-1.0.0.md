# Hermes Agent v1.0.0 功能对齐清单

本表逐条对照 hermes-agent `v1.0.0`（`c53eb4ed`，2026-12-08）新增的 RPC、服务端请求与事件，
说明 **hermes-android 现在做到哪一步**，以及没做的为什么不做。凡是「已接线」都指向真实调用点；
凡是「不适用」都给出契约或架构层面的理由，避免下一个人重新调研一遍。

## RPC 方法（1.0.0 新增 23 个）

| 方法 | 手机端状态 | 落点 | 说明 |
|---|---|---|---|
| `groups.members.update` | 已接线 | `src/app/groups/[id].tsx` | 房间成员增删。`expected_revision` 取 `groups.state` 的 `room.revision`，并发改动会被后端拒绝而不是覆盖 |
| `groups.context` | 已接线 | `src/app/groups/[id].tsx` | 「房间简报」：purpose / notes / routing（auto / everyone / lead） |
| `groups.continue` | 未接 | — | 只在 `room.activity` 打满时可用，需要 `discussion_event_id`；手机没有任务回执/预算 UI，硬接只会给一个常灰的按钮 |
| `groups.discard` | 未接 | — | 需要 `member_id` + `task_id` + `execution_generation`，同样依赖任务回执 UI |
| `groups.attachment.upload` / `.download` | 未接 | — | `groups.send` 的 `payload` 是 `Record<string, unknown>`，附件 manifest 字段不在契约里；先自造格式等于给后端留坑 |
| `bot_delivery.list` | 未接 | — | Bot Chat 的「等待队友」条，手机没有 Bot Chat 页面 |
| `subagent.roster` | 未接 | — | 与现有 `agents.list` / `subagent.list` 信息重叠，且 roster 面向「按会话聚合的分支清单」 |
| `vault.update` | 已接线 | `src/app/vault.tsx` | 本地条目改名（label）；secret 局部更新留给后续，避免在手机上二次输入密码 |
| `connectors.accounts.rename` | 已接线 | `src/app/connectors.tsx` | 连接账号别名，点击行即改名 |
| `plugins.catalog.lookup` | 未接 | — | 只服务 `hermes://plugin/install?catalog=` 深链；插件目录列表仍走 `GET /api/dashboard/plugins/catalog`（1.0.0 仍在） |
| `machine.facts` | 已接线 | `src/app/system.tsx` | 机器 OS / 架构 / RAM / 加速卡，标注为「后端那台机器」 |
| `billing.keep_going_on_credits` | 已接线 | `src/app/billing.tsx` | 额度用尽后是否用充值余额继续；读侧取自 `billing.state.keep_going_on_credits` |
| `free_tier.claim_nudge` | 只读 | `src/app/billing.tsx` | 领取是一次性动作且只在桌面有后续界面，手机只显示「邀请已就绪」，不替用户消耗 |
| `image.render` | 不适用 | — | 终端内联图片协议（kitty 传输 / unicode 半格），React Native `<Image>` 无法消费；手机走 `image.generate` 的 data URL 与文件预览 |
| `client.activity` | 未接 | — | 需要先在 `client.capabilities` 声明 `client_activity`，且只影响桌面「是否在键盘前」，手机无可见收益 |
| `onboarding.*`（state / start / skip / set_run） | 不适用 | — | 手机没有引导向导，首次配置由 `src/app/connect.tsx` 承担；接进来会多一套平行流程 |
| `shared_metrics.desktop_connections` / `.desktop_long_frames` | 不适用 | — | 桌面连接切换与长帧直方图，属桌面遥测；手机没有对应数据，造出来的都是假数 |

## 新命名空间（canonical）

| 方法 | 手机端状态 | 落点 | 说明 |
|---|---|---|---|
| `inbox.list` / `inbox.read` | 已接线（不可用时自动隐藏） | `src/app/cron/index.tsx` | 1.0.0 把定时任务结果归档进 Inbox。后端不提供该命名空间时调用报「方法不存在」，区块不渲染，不编数据 |
| `client.hello` | 未接 | — | 折叠握手；旧的 `client.capabilities` + `session.events.since` 仍被 1.0.0 支持，换过去要重做重连状态机，收益只是少一次往返 |

## 服务端 → 客户端请求（新增 6 个）

| 请求 | 处理 | 说明 |
|---|---|---|
| `device.authorize` | 拒绝 | 回 `{denied: true}`；这是「在你的电脑上执行命令」的授权，手机不是那台电脑 |
| `device.exec` / `device.cancel` / `device.release` | 拒绝 | 4404 `not shown`，后端已声明 `declines_not_shown`，agent 立即失败而不是空等 |
| `theme.apply` / `theme.pick` | 拒绝 | 桌面皮肤预览，手机主题独立 |

## 事件（新增 6 个）

| 事件 | 处理 | 落点 |
|---|---|---|
| `tool.progress` | 已接线 | 工具卡片的百分比 / 进度条 / 文案 |
| `agent.print` | 已接线 | 转录里的系统提示（压缩、预算、子代理完成），去重 |
| `plugin.card` | 已接线 | 插件投递的卡片文本进转录 |
| `skills.changed` / `groups.changed` | 已接线 | 触发技能 / 房间列表刷新 |
| `onboarding.ended` | 不适用 | 没有引导流程 |

## 验证

```bash
node scripts/check-i18n.mjs      # zh: ok
npx tsc --noEmit                 # clean
npm test                         # vitest 126 passed
node scripts/verify-fixes.mjs    # 28 suites, 0 errors
```

新增纯逻辑 `src/lib/rooms.ts`（房间成员草稿、去重、删除）由 `tests/rooms.test.ts` 真实 import 覆盖。
