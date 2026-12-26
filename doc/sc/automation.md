# UI 自动化与语义标注

通过 `clickgo.automation` 与模板语义属性，为 ClickGo 应用提供面向 AI 智能体与外部 MCP 的可控 UI 感知、虚拟指针操作与窗体截屏能力。

## 语义标注属性

`clickgo.automation` 采用显式白名单机制：**仅扫描标注了 `ai-name`（或 `data-cg-ai-name`）的可见控件**，未标注控件不会出现在快照中，也无法被自动化操作。

| 属性 | 说明 |
|---|---|
| `ai-name` / `data-cg-ai-name` | 控件在当前视图中的稳定语义名称，供 `snapshot()` 导出与 `act()` 定位 |
| `ai-desc` / `data-cg-ai-desc` | 可选语义补充说明，帮助模型理解控件用途与约束 |
| `ai-danger` / `data-cg-ai-danger` | 高危操作标记；可无值或填自定义警示文案。命中后保持目标控件红色高亮，优先交由已注册的内联确认处理器（如 `<chat>` 底部确认卡片），未承接时回退系统高危确认框（`#cg-confirm`），经真实用户确认后才执行 |
| `data-cg-automation-ignore` | 标记在容器或其自身上，将该子树完全排除出快照与截屏 |

```xml
<text ai-name="Keyword Search" ai-desc="Filter records by keyword" v-model="keyword" />
<text ai-name="API Token" type="password" v-model="secret" />
<select ai-name="Region" :data="regions" v-model="region" />
<button ai-name="Purge Cache" ai-danger="This will purge all cached data." @click="purge">Purge</button>
```

- **密码框自动脱敏**：`type="password"` 的输入框在 `snapshot()` 中仅返回掩码（如 `***`），在 `capture()` 截屏中仅绘制圆点占位，不会泄露明文。
- **活动 Panel 自动穿透**：`snapshot()` 会自动遍历目标 Form 及其所有当前激活的嵌套 Panel，自动忽略隐藏或被缓存的历史 Panel，并为每个节点附带 `panelId`、`panelPath` 与确定性 `ref`（如 `e1`）。
- **导航树 `<nav>` 与 `<nav-item>`**：
  - 推荐直接在 `<nav ai-name="Main Nav">` 上标注一次即可覆盖整棵菜单树；叶子项总数 ≤ 100 时快照直接导出全部叶子项（`value` 为 `overName`，`label` 为 `分组 / 子项` 完整路径）；
  - 叶子项总数 > 100 时自动降级为**可见层级渐进模式**：仅导出顶层与已展开分组内的可见项，分组带 `(collapsed, N items)` / `(expanded)` 状态标注；
  - `act` 对 `<nav>` 只需传单值 `value`（自动匹配路由名、菜单标题或完整路径，无需额外传 `action` 或 `label`）：命中叶子项时若小屏抽屉收起或父分组折叠，会先自动打开抽屉并逐层移动虚拟指针点击展开父分组，再点击目标叶子项；命中分组项时点击切换展开/折叠；
  - 单独标注 `<nav-item ai-name="...">` 同样支持（折叠父分组内的隐藏子项不会暴露为顶层散落节点）。
- **弹出菜单与顶栏菜单（`<link #pop>` / `<button #pop>` / `<menu-item>` / `<menu>`）**：
  - 在触发控件 `<link ai-name="...">`、`<button ai-name="...">`、`<menu-item ai-name="...">` 或整条顶栏 `<menu ai-name="...">` 上标注后，`snapshot()` 会自动穿透 `<teleport to="system">` 读取 `#pop` 内的 `<menulist-item>` 树（含嵌套子菜单路径如 `File / Export / Export JSON`，自动过滤禁用项，高危项附带 `[danger]` 提示）；
  - `act()` 传入 `value`（匹配菜单项 `ai-name`、`label` 或完整路径）后，虚拟指针自动移动到对应触发控件点击展开浮层、逐层展开子菜单并指向目标 `<menulist-item>`；若目标菜单项或触发器标有 `ai-danger`，弹出层保持打开且目标菜单项红色高亮，经真人确认后才点击（取消或按 `Esc` 时自动收起浮层并中止）；不传 `value` 时按普通点击处理。
- **表单与列表交互控件**：原生覆盖 `text`（含密码脱敏）、`number`（自动触发范围校验）、`slider`（自动按步长对齐）、`select`（展开下拉列表并平滑滚动定位选项后点击、含多选/远程搜索）、`levelselect`（逐层展开、滚动点选或按 `/` 路径与清空）、`date`（支持日期/时间串、时间戳与清空）、`daterange`（7 项内置快捷区间自动展开面板点击快捷按钮，同时支持起止日期范围与清空）、`page`（支持页码、`next`/`prev`/`first`/`last` 与 `count:<N>`）、`colorist`、`mdeditor`、`switch`、`check`、`radio`、`tab`（指针精准指向目标页签头）、`accordion-item`、`button`、`link`、`table`（只读摘要）。

## 自动暴露为命令（WebMCP / Native MCP）

应用挂载任意带 `ai-name` / `data-cg-ai-name` 的语义控件后，框架自动为该 `taskId` 在 `clickgo.command` 下注册 5 个保留命令，无需业务重复注册，WebMCP、Native MCP 与 `window.clickgo.command` 自动复用同一出口：

| 保留命令 | 作用 |
|---|---|
| `clickgo.ui.start` | 显式启动可视化自动化会话（显示虚拟指针与顶部状态条，支持空闲超时自动收起） |
| `clickgo.ui.snapshot` | 只读采集当前 Form 及活动 Panel 的语义控件树与已公开业务命令名 |
| `clickgo.ui.act` | 执行单步动作或顺序 `steps[]` 批量动作（支持 `click`/`input`/`select`/`toggle`/`read`/`scroll`/`wait`，单次最多 20 步） |
| `clickgo.ui.capture` | 截取当前窗体 PNG 图像（自动脱敏密码框），通过 `clickgo.command` 原生文件导出通道交付 |
| `clickgo.ui.stop` | 立即结束自动化会话并收起虚拟指针与状态条 |

- `clickgo.ui.*` 为框架保留前缀，业务调用 `clickgo.command.register()` 注册该前缀命令会返回 `false`。
- 窗体或任务销毁时，框架自动回收快照缓存、中止并隐藏活跃指针会话，并随命令范围清理保留命令。

## 编程与脚本调用

应用内引导演示、自动化测试或内置 AI 抽屉可直接调用 `clickgo.automation`：

```ts
import * as clickgo from 'clickgo';

await clickgo.automation.run(this, async (session) => {
    const snap = session.snapshot();
    if (!snap.ok) {
        return;
    }

    // --- 一次性顺序下发多步操作：支持 wait 等待新 Panel 渲染，遇错/取消/Esc 即停 ---
    const batch = await session.act([
        { 'name': 'Keyword Search', 'action': 'input', 'value': 'edge-gateway' },
        { 'name': 'Region', 'value': 'as' },
        { 'name': 'Open Settings Panel', 'action': 'click' },
        { 'name': 'Panel Endpoint', 'action': 'wait', 'timeout': 3000 },
        { 'name': 'Panel Endpoint', 'action': 'input', 'value': 'https://as.internal/v2' },
        { 'name': 'Purge Cache', 'action': 'click', 'reason': 'Clear stale cache' },
    ]);

    if (batch.ok && !batch.data.done) {
        // --- batch.data.results 保留已完成步骤，stoppedAt 标明中断索引与原因 ---
    }
}, { 'label': 'Guided Automation' });
```

- `run(target, runner, options)` 自动启动可视化指针会话并在 `finally` 中收起；若需跨多轮异步交互保持会话，可使用 `start()` + `stop()`。
- 单步 `act(target, step)` 返回 `{ ok, data: IActResult }`（含执行后重新采集的 `value`/`checked`/`label`/`confirmed`）；批量 `act(target, steps[])` 返回 `{ ok, data: IBatchResult }`（含 `total`、`completed`、`done`、`results` 与可选 `stoppedAt`）。
- 用户在会话期间按 `Esc` 或点击顶部“停止”按钮会立即触发 `AbortSignal` 接管中断，所有在途动作、等待与高危确认框同步取消。
- 若应用内嵌了 `<chat>` 对话面板，可通过 `clickgo.automation.setDangerConfirmHandler(handler, this)` 将 `ai-danger` 确认路由到 `<chat>` 底部内联交互卡片（保持目标控件红色高亮与虚拟指针可见，不遮挡主界面）；处理器返回 `null` / `undefined` 时自动回退框架默认确认框，任务销毁时自动清理。
- 全部类型与签名见 [automation API](api/lib/automation/index.md)；零 AI 脚本演示见 Demo → **Library automation**。
