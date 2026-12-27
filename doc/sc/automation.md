# UI 自动化与通用指针交互 (`clickgo.automation`)

`clickgo.automation` 是 ClickGo 内置的**通用 DOM / Shadow DOM 交互序列化与真实指针/键盘执行引擎**，同时服务于 AI 智能体（WebMCP / Native MCP / 应用内 AI 抽屉）与零 AI 的可视化演示/自动化测试脚本。

## 核心设计原则

1. **无需逐个控件适配，无需强制手写 `ai-name`**
   - `snapshot()` 自动遍历目标窗体、活动嵌套 Panel、顶层模态窗、Shadow DOM 以及当前打开的系统浮层（下拉列表、右键菜单、子菜单、日期面板等），发现所有可见可交互元素（包括原生 HTML、ClickGo 内置控件与业务自定义控件）。
   - 自动推导元素的可读名称（`ai-name` → `aria-label` → 关联/相邻 `<label>` → `placeholder` → `title` → 文本）、必填态（`required`）、禁用态、只读态、选中/展开态与当前值（`type="password"` 自动脱敏为 `"***"`），并输出紧凑的文本 `tree` 视图。
2. **通用底层原子原语（真实事件驱动）**
   - 所有操作收口为 9 个通用原语：`click`、`dblclick`、`rightclick`、`hover`、`type`、`press`、`drag`、`scroll`、`wait`。
   - 全部通过真实 `PointerEvent` / `MouseEvent` / `KeyboardEvent` / `WheelEvent` 派发（原生兼容 `@litert/pointer` 的 `tap`/`dbltap`/`menu`/`move`），并支持 `ref`、`name` 与视口坐标 `(x, y)` 三种寻址。
3. **不可绕过的 `ai-danger` 高危硬拦截**
   - 触发持久化写副作用或破坏性动作的按钮/菜单项/开关只需标注 `ai-danger`（可写具体警示文案）。
   - 无论通过 `ref`、`name` 还是 `(x, y)` 坐标命中（含命中其内部子元素），引擎均在派发事件前保持目标红色高亮并等待真人确认（可通过 `setDangerConfirmHandler` 路由至应用内 `<chat>` 底部确认卡，模态窗等场景返回 `null` 自动回退顶层系统确认框 `#cg-confirm`）。
4. **自动等待与反馈捕获**
   - 执行前/后自动等待窗体 `loading` 遮罩结束（及局部短暂 `disabled` 宽限），自动将本步期间新弹出的 `clickgo.form.alert` 与 `clickgo.form.dialog` 文案收录到返回值的 `notices` 字段中。
   - 不希望暴露给自动化的区域（如应用内 AI 抽屉、敏感预览区）标注 `data-cg-automation-ignore` 即可整棵子树排除。

## 常用 API

```ts
// 1. 采集通用交互快照（含紧凑文本 tree、节点列表 nodes、最近提示 notices 与业务命令 commands）
const snap = clickgo.automation.snapshot(this);

// 2. 托管运行可视化自动化会话（显示虚拟指针与顶部状态条，按 Esc 随时接管）
await clickgo.automation.run(this, async (session) => {
    await session.act([
        { 'name': 'Keyword Search', 'action': 'type', 'text': 'edge-gateway' },
        { 'name': 'Region Filter', 'action': 'click' },
        { 'name': 'Asia-Pacific (AS)', 'action': 'wait', 'timeout': 2000 },
        { 'name': 'Asia-Pacific (AS)', 'action': 'click' },
        { 'name': 'Throttle Limit', 'action': 'drag', 'dx': 70, 'dy': 0 },
        { 'name': 'Right-Click Target Row', 'action': 'rightclick' },
        { 'name': 'Inspect Row', 'action': 'click' },
        { 'name': 'Purge Cache (High-Risk)', 'action': 'click', 'reason': 'Clear stale cache' },
    ]);
}, { 'label': 'Universal UI Automation' });
```

## 与 `clickgo.command` / MCP 的自动挂接

窗体挂载后框架自动为该 `taskId` 暴露 5 个保留命令（业务代码禁止占用 `clickgo.ui.*` 前缀）：

- `clickgo.ui.start`：启动可视化指针会话
- `clickgo.ui.snapshot`：采集当前窗体、活动 Panel、Shadow DOM 与展开浮层的交互树快照
- `clickgo.ui.act`：单步或批量（`steps[]`，最多 20 步）执行通用指针/键盘/拖拽/滚动/等待指令
- `clickgo.ui.capture`：截取当前窗体 PNG 图像（密码框自动脱敏）
- `clickgo.ui.stop`：立即结束会话并隐藏虚拟指针
