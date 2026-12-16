设置列表项组件。

### 参数

#### layout

`'row'` | `'column'`

项级排布方式，默认 `row`。`row` 为左标题右控件（窄宽自动折行），`column` 为上标题下通栏内容区。

#### direction

`'h'` | `'v'`

`row` 模式下右侧控件区的排列方向，默认 `h`。

#### gutter

`number` | `string`

控件区子元素间距（像素）。

#### alignH

`string` | `undefined`

`row` 模式下右侧控件区水平对齐方式。

#### alignV

`string` | `undefined`

`row` 模式下右侧控件区垂直对齐方式，默认 `center`。

#### title

`string`

设置项标题。

#### note

`string`

设置项描述文本。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

可选语义样式，默认空字符串。

### 插槽

- 默认插槽：主控件内容区；`row` 模式位于右侧，`column` 模式位于标题下方并撑满宽度。
- `title`：自定义标题内容（如附加 `tag` 或带 `tip` 的提示图标）。
- `right`：`column` 模式下标题行右侧辅助操作区（如上传、重置按钮）。
- `body`：位于项底部的浅底子区，常用于在 `row` 模式开关下方展示关联子选项。

### 样式

作为 `setting` 的子组件展示单个设置项。`row` 模式下文本输入控件未指定宽度时使用默认编辑宽度，`column` 模式下主内容区自然撑满可用宽度。

### 示例

```xml
<setting-item title="Workers Logs" note="Collect runtime logs">
    <switch v-model="logsEnabled"></switch>
    <template v-if="logsEnabled" #body>
        <layout gutter="12" wrap>
            <check v-model="includeInvocation">Invocation logs</check>
            <check v-model="persistDashboard">Persist to dashboard</check>
        </layout>
    </template>
</setting-item>

<setting-item title="About Page" note="Markdown content" layout="column">
    <template #right>
        <button>Reset</button>
    </template>
    <mdeditor v-model="about"></mdeditor>
</setting-item>
```
