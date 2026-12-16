底部居中浮动操作条组件。

### 参数

#### show

`boolean` | `string`

是否显示浮动条，默认 `false`；切换时平滑滑入或滑出，隐藏时不拦截指针事件且移出键盘焦点流。

#### text

`string`

左侧状态提示文案（如“未保存的更改”）。

#### position

`'sticky'` | `'absolute'` | `'fixed'`

定位模式，默认 `sticky`（适合直接置于 `flow` 底部）；`absolute` 适合作为 `flow` 同级节点放在相对定位容器中；`fixed` 固定于视口底部。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

左侧提示图标的语义色，默认 `info`。

### 插槽

- 默认插槽：右侧操作按钮区（如“放弃”和“保存”按钮）。
- `icon`：自定义左侧图标，不传时使用内置提示图标。
- `left`：自定义左侧状态文案区。

### 样式

底部居中悬浮胶囊条，自动消费主题弹层背景、模糊、边框与阴影变量。常用于设置页未保存更改的浮动保存条或列表页底部批量操作条。

### 示例

```xml
<floatbar :show="dirty" text="Unsaved changes">
    <button @click="discard">Discard</button>
    <button type="cg" @click="save">Save</button>
</floatbar>
```
