Markdown 编辑器组件，基于 ClickGo 原生工具栏、Monaco 源码编辑区与 Marked 预览区构建。

支持编辑、分屏与预览三种显示模式，分屏模式下支持双向滚动同步；样式、明暗主题与多语言跟随 ClickGo 运行时。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### modelValue

`string`

双向绑定，Markdown 内容。

#### mode

`'edit'` | `'split'` | `'preview'`

显示模式，默认 `split`，支持 `v-model:mode` 双向绑定。

#### theme

`'auto'` | `'light'` | `'dark'`

编辑器主题，默认 `auto`（自动跟随当前 ClickGo 主题的明暗背景）。

#### toolbar

`string[][]`

可选，自定义工具栏分组及按钮顺序。未传时使用默认工具栏：`[['heading', 'bold', 'italic', 'strike'], ['quote', 'hr'], ['ul', 'ol', 'task'], ['code', 'codeblock'], ['link', 'image', 'table']]`。

#### scrollSync

`boolean` | `string`

分屏模式下是否启用编辑区与预览区的双向滚动同步，默认 true。

#### css

`string`

可选，透传给预览区 `marked` 的自定义 CSS 样式。

#### selectable

`boolean` | `string`

可选，透传给预览区 `marked`，控制预览内容是否支持选中与右键复制菜单，默认 false。

### 事件

#### imgselect

`(callback: (url: string, opt?: IMdeditorImageOptions) => void) => void`

点击工具栏图片按钮时触发，调用回调插入图片。

#### imgupload

`(event: IMdeditorImguploadEvent) => void`

粘贴或拖拽图片文件到编辑区时触发，包含 `file` 和插入回调 `callback`。

#### init

`(info: { monaco: any; instance: any }) => void`

Monaco 编辑区初始化完成时触发。

#### html

`(html: string) => void`

预览区 Markdown 解析为 HTML 后触发。

### 样式

使用纵向 flex 布局，顶部为原生工具栏与模式切换按钮组，主体为自适应编辑与预览区。

### 示例

```xml
<mdeditor v-model="markdown" v-model:mode="mode" @imgselect="onImgSelect" @imgupload="onImgUpload"></mdeditor>
```
