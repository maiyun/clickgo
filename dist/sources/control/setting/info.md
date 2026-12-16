设置列表组件。

### 参数

#### title

`string`

可选分区标题，显示在设置列表框上方外部。

#### note

`string`

可选分区说明文本，显示在分区标题下方。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

可选语义样式，默认空字符串；`danger` 常用于设置页底部的危险区域。

### 插槽

- 默认插槽：放置一个或多个 `setting-item` 子组件。
- `title`：自定义分区标题区（如标题旁附加标签或提示图标）。
- `right`：分区头右侧操作区（如新增按钮或分区快捷操作）。

### 样式

垂直排列分区头（可选）和圆角边框列表框。列表框内的子项之间自动显示分隔线。

### 示例

```xml
<setting title="Observability" note="Logging and tracing options">
    <template #right>
        <button>Add destination</button>
    </template>
    <setting-item title="Workers Logs" note="Collect runtime logs">
        <switch v-model="logsEnabled"></switch>
    </setting-item>
</setting>
```
