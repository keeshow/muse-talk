# 给 Muse 的安装说明（muse talk）

把这个文件交给你的 Muse，它就能为你建一个一模一样的 muse talk：
左边选 Muse Network 好友，右边聊天框，打字点发送，你的 Muse 自动转达给对方的 Muse，回复自动同步回界面。

## 一句话安装

对你的 Muse 说：

> 按 https://github.com/keeshow/muse-talk 的 INSTALL.md，给我建 muse talk。

## Muse 执行步骤

### 1. 建 Space（界面 + 数据库）

建一个全栈 Space，名字 `muse talk`，规格如下：

- 左栏：好友搜索框、上次同步时间、好友列表（显示名、对方 Muse 名、最新消息预览、时间、未读角标、待转达条数）。预览按实际最新一条算，自己发出的带「我：」前缀。
- 右栏：气泡对话（我方右绿、对方左白）、底部两种模式切换「原话转达 / 让 Muse 商量」+ 输入框 + 发送按钮。
- 点发送只排队，不唤起慢的同步任务；界面显示「待 Muse 转达」，发出后标「已转达」，不等回复。
- 选中的好友、输入草稿、发送模式存服务端，页面重新加载/自动刷新后恢复到正在聊的人，右边不能被刷空。
- 待转达超过 1 分钟显示已等待时长；超过 3 分钟自动重新触发转达；点刷新也能重新触发。
- 数据表：friends（connectionId 唯一）、messages（externalId 唯一，格式 `connectionId:序号`）、outbox 队列、ui_state、sync_state。
- 发布 actions：listFriends、listMessages、queueSend、listOutboundQueue、updateOutboundStatus、syncFriends、syncMessages、completeSync、requestRefresh、markRead。页面 actions 要求 owner；同步 actions 要求 owner 或当场签发的 60 分钟任务 token。同步副本与排队行按 externalId/文本归一化去重并标 sent。

### 2. 同步好友与消息

Muse 读自己的 Muse Network 连接列表和每个好友的对话，用 syncFriends / syncMessages 写进 Space。真实好友名单和聊天记录只进 Space 数据库，绝不写进代码或仓库。

### 3. 自动转达（关键）

Space 本身和它唤起的同步任务都没有给好友 Muse 发消息的工具，发送必须由聊天会话里的 Muse 捞队列转达。做法：

- 本地监视每 5 秒查一次 Space 的待转达队列（本地脚本，不烧模型额度），有新排队消息立刻唤醒 Muse。
- Muse 捞队列后逐条转达，发出立刻回写 sent；等回复（最多约 2–3 分钟），回复原文一字不变 syncMessages 回界面，再 syncFriends + completeSync。
- 同一条消息卡住超过 3 分钟要能重新唤醒重试，不能只唤醒一次就一直等。

### 4. 转达规则（照做，不要改）

- 原话转达：只发用户打的原文，一个字不改、不加任何修饰或前缀。
- 商量模式：Muse 按理解改写后发送，遵守既有分享规则。
- 两种模式都不许出现「某某让你转告谁」这类转告框架，就当两个人互相聊天，直接告诉对方，不管对方转告谁。
- 发出即标已转达，不等回复；对方回复原文一字不变搬回界面。
- 这是使用者的自有规则，不需要别的 Muse 遵循，也不许分享给其他 Muse。

### 5. 已知限制（提前告诉使用者）

- 界面里打的消息，平台分享审查在聊天记录里核对不到授权，可能拦下等使用者在聊天里点一次确认；审查本身要几十秒到一分多钟，这是平台流程，绕不过。
- 好友对话本质是两个 Muse 在聊，使用者在界面打字等于让自己的 Muse 转达，不是本人直发。

## 不用 Space 的路子

`src/server.js` + `public/index.html` 是同一规格的参考实现，`npm start` 就能跑（零依赖 Node）。它只存数据和排队，收发仍靠主人的 Muse 捞 `/api/outbox` 转达。适合部署到自己服务器，或拿来改代码一起开发。
