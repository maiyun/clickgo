Markdown 渲染组件。

### 参数

#### modelValue

`string`

Markdown 内容字符串。

#### css

`string`

自定义 CSS 样式字符串，会叠加在默认 Markdown 排版样式之后。

#### selectable

`boolean` | `string`

是否启用文本可选中模式，默认 false，透传给底层 `html` 控件。启用后允许划选内容、按 `Ctrl+A` / `⌘+A` 在当前控件内全选，并在支持剪贴板的安全上下文中提供桌面右键菜单（复制、复制纯文本、全选）。

### 插槽

#### default

可选，在 `selectable` 开启时透传给底层 `html` 控件，用于自定义右键菜单内容。

### 事件

#### init

`() => void`

初始化完成时触发。

#### html

`(html: string) => void`

Markdown 解析为 HTML 后触发。

### 样式

使用 block 布局，内置基于 ClickGo 主题变量的 Markdown 排版样式，自动适配明暗主题与 RTL 方向。支持标题、列表、任务列表、引用、代码块、表格与自适应图片。

链接统一使用主题色并过滤危险协议；外部链接未声明 `target` 时默认在新窗口打开（`target="_blank"`）并在末尾附带新窗口打开图标，`#` 开头的页内锚点及显式指定 `target="_self"` 等本页跳转时不添加 `target="_blank"` 与新窗口图标。

### 示例

```xml
<marked :modelValue="markdownText" selectable @init="onInit"></marked>
```
