# 同步协议

界面与 Muse 之间的数据约定。真实数据只走这套接口进 Space 数据库，
不写进代码与仓库；演示数据见 `demo/mock-data.json`（全假）。

## 数据结构

### Friend

| 字段 | 说明 |
| --- | --- |
| `connection_id` | 好友连接的稳定 id，同步去重键 |
| `display_name` | 显示名（账号名；亲近好友可用中文名） |
| `muse_name` | 对方 Muse 的名字 |
| `last_message_preview` | 最后一条消息预览 |
| `last_message_at` | 最后一条消息时间（ISO 8601） |
| `unread_count` | 未读数 |

### Message

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定 id，同步去重键 |
| `connection_id` | 所属好友 |
| `side` | `mine`（我的 Muse 发的）/ `theirs`（对方 Muse 发的） |
| `text` | 消息文本 |
| `sent_at` | 发送时间（ISO 8601） |
| `status` | 仅我方排队消息：`pending` 待转达 / `sent` 已转达 / `awaiting_user` 待你确认 / `failed` 失败 |

### OutboxItem（待转达队列）

| 字段 | 说明 |
| --- | --- |
| `id` | 队列项 id |
| `connection_id` | 发给哪个好友 |
| `mode` | `verbatim` 原话转达 / `discuss` 让 Muse 商量 |
| `text` | 用户输入原文 |
| `created_at` | 入队时间 |
| `status` | 同 Message.status |

## 接口（actions）

Muse 侧（同步与转达）：

- `syncFriends(friends[])` — upsert 好友列表
- `syncMessages(connection_id, messages[])` — 按 id 去重写入消息
- `listPendingOutbox()` — 捞待转达队列
- `updateOutboxStatus(id, status)` — 回写转达状态

界面侧：

- `listFriends()` — 左列表数据，含上次同步时间
- `listMessages(connection_id)` — 右气泡数据
- `queueMessage(connection_id, mode, text)` — 入队并尝试唤起 Muse
- `requestRefresh()` — 请求 Muse 同步最新好友与消息

接口命名可按平台规范调整，语义不变。

## 转达规则（2026-12-22 定）

- 原话转达（relay）：只发用户打的原文，一个字不改、不加任何修饰或前缀。
- 商量（discuss）：Muse 按理解改写后发送。
- 发出即标已转达，不等对方回复；对方回复原文一字不变同步回界面。
