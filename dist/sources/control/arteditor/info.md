文章编辑器组件，用于快速编写和预览排版规范的图文文章。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 `false`。

#### readonly

`boolean` | `string`

是否只读，默认 `false`。只读模式下可切换撰写/预览查看，禁止增删、排序、选图与样式修改。

#### preview

`boolean` | `string`

双向绑定，是否处于预览模式，默认 `false`。

#### pre

`string`

图片前缀地址；设置后相对图片路径按此地址解析。

#### modelValue

`IArteditorItem[]` | `string`

双向绑定，内容数据数组（也接受 JSON 字符串输入，挂载时自动规范化并回写数组）。每项为以下两种结构之一：

- 段落：`{ type: 'p', value: string, b?: boolean, i?: boolean }`
  - `b` / `i` 控制**整段**加粗或倾斜。
  - `value` 同时支持**行内简单 Markdown**：
    - `**文字**`：行内加粗
    - `*文字*`：行内倾斜
    - `***文字***`：行内加粗并倾斜
    - `[文字](url)`：当前页面打开的链接
    - `[文字](url "_blank")`：新页面打开的链接（预览时自动附加 `target="_blank" rel="noopener noreferrer"`）
  - 链接地址仅允许 `http://`、`https://`、`mailto:`、`tel:` 及相对路径（`/`、`./`、`../`、`#`），不安全协议在预览时退化为纯文本。
- 图片：`{ type: 'img', value: string, desc?: string }`

### 事件

#### imgselect

`(callback: (url: string) => void) => void`

点击图片区选择图片时触发；只读或禁用时不触发。调用 `callback(url)` 回填图片地址。

### 样式

顶部使用 ClickGo 原生 `toolbar` 控件，左侧提供行内加粗/倾斜/链接、整段加粗/倾斜及插入段落/图像命令，右侧提供撰写/预览切换。编辑与预览区域均消费主题全局 `--g-*` / `--face*` / `--cg` 变量，自动适配浅/深色及各套内置主题；预览模式采用居中限宽文章排版。

### 示例

```xml
<arteditor v-model="content" v-model:preview="preview" @imgselect="onSelect"></arteditor>
```
