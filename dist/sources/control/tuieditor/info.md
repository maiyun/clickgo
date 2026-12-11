TUI 编辑器组件（Markdown 编辑器）。

工具栏使用控件初始化时的任务语言，语言包按需加载；不支持的语言或加载失败时回退英文。
同一页面的不同任务共用已成功加载的语言包。
切换任务语言后，已有编辑器的工具栏保持初始化语言，新建编辑器使用当前语言。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### modelValue

`string`

双向绑定，Markdown 内容。

#### visual

`boolean` | `string`

是否可视化模式，默认 false。

#### theme

`'dark'` | `'light'`

主题，默认 `light`。

#### toolbar

`string[][]`

可选，自定义工具栏分组及按钮顺序（仅初始化时生效）。未传时使用默认完整工具栏：`[['heading', 'bold', 'italic', 'strike'], ['hr', 'quote'], ['ul', 'ol', 'task', 'indent', 'outdent'], ['table', 'image', 'link'], ['code', 'codeblock'], ['scrollSync']]`。其中 `'image'` 由 ClickGo 自定义插图按钮承接，不含 `'image'` 时不渲染插图按钮。

### 事件

#### imgselect

`(callback: (url: string, opt?: { alt?: string; width?: number; height?: number; align?: string }) => void) => void`

选择图片时触发，参数为回调函数。

#### imgupload

`(event: ITuieditorImguploadEvent) => void`

上传图片时触发，包含 `file` 和 `callback`。

#### init

`(instance: any) => void`

编辑器初始化完成时触发。

#### html

`(html: string) => void`

HTML 内容变化时触发。

### 样式

使用 flex 布局，编辑器填满容器空间。顶部显示工具栏。

支持编辑区和预览区并排显示或切换显示。工具栏包含 Markdown 格式化按钮。

### 示例

```xml
<tuieditor v-model="markdown" @init="onInit"></tuieditor>
```
