菜单列表项组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### alt

`string`

快捷键，以 `+` 分隔各键名，如 `Ctrl+Alt+T`、`Ctrl+Shift+S`。支持的修饰键：`Ctrl`、`Alt`、`Shift`、`Meta`，在 macOS 上会自动替换为对应符号（`⌘` `⌥` `⇧`）。若只传单个键名（如 `T`），则自动前置 `Ctrl`/`⌘`。快捷键仅在菜单项所属窗体获得焦点时生效，触发效果与点击菜单项一致。

#### altOnly

`boolean` | `string`

是否仅显示 `alt` 的快捷键提示，默认 false。模板中写作 `alt-only`。
开启后不注册、不拦截快捷键，鼠标点击和 check/radio 行为保持正常。
支持动态切换。适合快捷键已由编辑器或浏览器处理的菜单项。

#### altPopup

`boolean` | `string`

是否仅在最近的所属浮层打开时响应 `alt`，默认 false。模板中写作 `alt-popup`。未打开或没有所属浮层时，菜单项不拦截按键。

#### type

`string`

菜单项类型，可选 `check`、`radio`。

#### label

`string`

radio 类型时的标签值。

#### modelValue

`string` | `boolean`

双向绑定，当前选中值。

### 插槽

#### default

菜单项主内容（图标与文本）。

#### right

可选，菜单项右侧常态展示区域（如相对时间 `36d`、数量徽标）；未提供时仍显示 `alt` 快捷键。若同时提供了 `hover` 插槽，悬停时两者自动原地互换而不引起菜单宽度抖动。

#### hover

可选，鼠标悬停、键盘聚焦或内部弹出子菜单时在右侧显示的操作区（如改名、归档、删除或 `...` 子菜单按钮）；容器自动阻断点击冒泡，避免误触发外层菜单项选中或提前收起父菜单。触屏无悬停设备下保持可见。

#### pop

可选，子菜单浮层内容（通常传入 `<menulist>`）。

### 事件

#### check

`(value: string | boolean) => void`

点击 check/radio 类型菜单项时触发。

### 样式

作为 menulist 的子组件，显示单个菜单项。使用 flex 布局，包含图标、文本和快捷键提示。

悬停时高亮显示背景色。check 类型显示勾选图标，radio 类型显示圆点图标。

可包含子菜单，悬停时在右侧展开。禁用时呈现灰色。

### 示例

```xml
<menulist-item label="Open" alt="Ctrl+O" @click="onOpen"></menulist-item>
```

```xml
<menulist-item alt="X" alt-only @click="onCut">剪切</menulist-item>
```
