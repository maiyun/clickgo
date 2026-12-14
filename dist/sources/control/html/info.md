HTML 内容组件，用于渲染 HTML 字符串。

### 参数

#### html

`string`

HTML 内容字符串。

#### css

`string`

CSS 样式字符串。

#### selectable

`boolean` | `string`

是否启用文本可选中模式，默认 false。启用后允许划选内容、按 `Ctrl+A` / `⌘+A` 在当前控件内全选，并在支持剪贴板的安全上下文中提供桌面右键菜单（复制、复制纯文本、全选）。

### 插槽

#### default

可选，在 `selectable` 开启时自定义右键菜单内容，未传入时使用内置的复制、复制纯文本与全选菜单。

### 样式

使用 block 布局，内部渲染解析后的 HTML 内容。支持基础的 HTML 标签和样式。

内容会进行安全处理，防止 XSS 攻击。链接默认在新窗口打开。

### 示例

```xml
<html :html="htmlString" :css="cssString" selectable></html>
```
