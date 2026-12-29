文本输入框组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### wrap

`boolean` | `string`

是否换行，默认 true。

#### maxlength

`number` | `string`

最大长度，0 为不限制，默认 0。

#### scroll

`boolean` | `string`

是否允许滚动，默认 true。

#### autoBottom

`boolean` | `string`

是否在内容追加或容器尺寸变化时自动保持在底部（仅 `type="multi"` 有效），默认 false。用户向上滚动脱离底部后停止自动贴底，滚动回底部或调用 `toBottom()` 后恢复贴底。

#### autoHeight

`boolean` | `string`

模板属性为 `auto-height`。是否随多行文本内容自适应高度（仅 `type="multi"` 有效），默认 `false`。

#### gesture

`string[]` | `string`

手势配置，默认 []。

#### type

`'text'` | `'multi'` | `'password'` | `'number'`

输入类型，默认 `text`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### require

`boolean` | `string`

是否必填，默认 false。

#### rule

`string` | `RegExp`

验证规则，默认空。

#### padding

`string`

内边距大小，可选 `0`, `xs`, `s`, `m`, `l`, `xl`，默认 `m`。

#### keyboard

`boolean` | `string`

是否启用虚拟键盘，默认 false。

#### modelValue

`string`

双向绑定，绑定值，默认空字符串。

#### placeholder

`string`

占位符，默认空字符串。

#### selectionStart

`number` | `string`

双向绑定，选区开始位置，默认 0。

#### selectionEnd

`number` | `string`

双向绑定，选区结束位置，默认 0。

#### scrollLeft

`number` | `string`

双向绑定，横向滚动位置，默认 0。

#### scrollTop

`number` | `string`

双向绑定，纵向滚动位置，默认 0。

#### max

`number` | `string` | `undefined`

最大值（仅 number 类型有效）。

#### min

`number` | `string` | `undefined`

最小值（仅 number 类型有效）。

#### step

`number` | `string`

number 类型下增减按钮、键盘上下键及拖拽调值的步长，必须大于 0，默认 `1`。

### 事件

#### focus

`(e: FocusEvent) => void`

获得焦点时触发。

#### blur

`(e: FocusEvent) => void`

失去焦点时触发。

#### enter

`() => void`

按下回车键时触发。

#### gesture

`(dir: string) => void`

触发手势时触发。

#### input

`() => void`

输入时触发。

#### clientwidth

`(val: number) => void`

内部可用宽度改变时触发。

#### clientheight

`(val: number) => void`

内部可用高度改变时触发。

#### scrollwidth

`(val: number) => void`

内部滚动宽度改变时触发。

#### scrollheight

`(val: number) => void`

内部滚动高度改变时触发。

#### beforechange

`(e: ITextBeforeChangeEvent) => void`

值改变前触发，可阻止。

#### changed

`() => void`

值改变后触发。

#### minmaxchange

`(e: ITextMinMaxChangeEvent) => void`

数值超出范围时触发。

#### paste-files

`(e: clickgo.control.IChatPasteFilesEvent) => void`

通过右键菜单“粘贴”从系统剪贴板读取到文件或图片时触发，携带 `{ files, source: 'paste' }`。

### 方法

#### focus

`(): void`

使输入框获得焦点。

#### getSelection

`(): { start: number; end: number; text: string }`

同步读取当前选区的起止下标与选中文本；`type="number"` 时返回 `{ start: 0, end: 0, text: '' }`。

#### setSelection

`(start: number, end?: number, focus?: boolean): void`

设置选区范围并自动钳制越界值；`end` 缺省时与 `start` 相同，`focus` 为 `true` 时同时聚焦输入框。`type="number"` 时忽略。

#### toBottom

`(smooth?: boolean): void`

滚动到底部（仅 `type="multi"` 有效）。`smooth` 为 `true` 时平滑滚动，默认 `false`（瞬时滚底）。开启 `autoBottom` 时会同时恢复自动贴底状态。

### 插槽

#### default

右键菜单内容。

#### before

输入框外部前置内容。

#### prepend

输入框内部前置内容。

#### append

输入框内部后置内容。

#### after

输入框外部后置内容。

### 样式

使用 flex 布局，支持单行和多行模式。单行模式下包含前置/后置插槽、输入框、数字控制按钮、虚拟键盘图标和密码切换图标。多行模式支持纵向和横向滚动条。

具有圆边框，支持朴素模式（无边框）。必填项在未输入时显示红色标记。支持通过 `padding` 参数自定义内边距。

获得焦点时边框高亮。数字模式下控制按钮有悬停和点击效果。支持手势操作和右键菜单。

### 示例

```xml
<text v-model="val" placeholder="Please input"></text>
<text v-model="opacity" type="number" min="0" max="1" step="0.05"></text>
```
