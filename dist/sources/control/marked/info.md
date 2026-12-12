Markdown 渲染组件。

### 参数

#### modelValue

`string`

Markdown 内容字符串。

#### css

`string`

自定义 CSS 样式字符串，会叠加在默认 Markdown 排版样式之后。

### 事件

#### init

`() => void`

初始化完成时触发。

#### html

`(html: string) => void`

Markdown 解析为 HTML 后触发。

### 样式

使用 block 布局，内置基于 ClickGo 主题变量的 Markdown 排版样式，自动适配明暗主题与 RTL 方向。支持标题、列表、任务列表、引用、代码块、表格与自适应图片。

链接默认在新窗口打开并过滤危险协议。

### 示例

```xml
<marked :modelValue="markdownText" @init="onInit"></marked>
```
