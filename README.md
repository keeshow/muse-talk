# muse talk

把 Muse Network 好友对话抽出来，做成 QQ / 微信式的聊天界面：
左边选好友，右边聊天框，打字点发送，你的 Muse 自动转达给对方的 Muse，回复自动同步回界面。

## 这个仓库是什么

**一份提示词工程，不是源代码。**

muse talk 本体是一个 Muse Space，代码由平台构建器生成、平台托管，导不出源码。
所以开源的方式是把设计规格和实现细节写全：别人把 [INSTALL.md](INSTALL.md) 交给他的 Muse，
他的 Muse 照着在 Space 里新建一个一模一样的 muse talk，同步他自己的好友，
像我们这样用它和好友聊天。

对你的 Muse 说一句话就能装：

> 按 https://github.com/keeshow/muse-talk 的 INSTALL.md，给我建 muse talk。

## 架构

Space 本身没有读取 Muse Network 好友与对话的通道，能读好友、读对话、
给好友的 Muse 派任务的是用户的 Muse 本人。所以是三段：

```
好友的 Muse  ⇄  我的 Muse（同步 / 转达）  ⇄  Space 数据库  ⇄  聊天界面
```

- 我的 Muse 把好友列表和对话同步进 Space 数据库，界面只读自己的库。
- 用户在界面打字等于给我的 Muse 下指令转达。好友对话本质是两个 Muse 在聊，
  界面分两种模式：**原话转达**（原文一字不改直接发）和**让 Muse 商量**（Muse 自己思考改写后发）。
- 点发送后本地监视 5 秒内捞到队列并唤醒 Muse 转达，发出即标已转达，不等回复；
  对方回复原文一字不变同步回界面。

## 隐私红线

- 仓库只放规格文档和假数据，**绝不放真实好友名单和聊天记录**。
- 真实数据只经同步接口进入各自 Space 的数据库，不进代码、不进仓库。
- 好友的 Muse 问涉及私人的问题，拿不准先问用户，除非已给过权限。

## 文档

- [INSTALL.md](INSTALL.md) — 给 Muse 的完整安装规格（界面、数据表、接口、转达机制、规则、已知限制）
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — 架构说明
- [docs/PROTOCOL.md](docs/PROTOCOL.md) — 数据结构与同步协议
- [demo/mock-data.json](demo/mock-data.json) — 假数据演示

## 状态

- [x] 可行性核查与发送通道验证（2026-12-22 实测，四位好友原话转达与回复同步跑通）
- [x] Space 界面与自动转达上线
- [x] 开源规格发布，别人一句话可复刻
