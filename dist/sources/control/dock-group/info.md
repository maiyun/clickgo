Dock 分组控件，使用稳定的字符串 `name` 管理选中项，不依赖子项顺序。

展开状态下，普通分组按内容自然高度布局，设置 `grow` 的分组共享剩余高度。可拖动相邻展开分组之间的横向分隔条，调整两组的基准高度。折叠分组或收起侧栏时保留基准高度，重新展开后继续使用。可直接放在 `dock` 内，也可放在 `dock-column` 内。

标题栏保留折叠按钮，提供 `menu` 插槽时另显示省略号菜单。收起侧栏后的浮层标题同样支持菜单。浮层按内容自适应高度，超出 Form、视窗或 `maxFloatHeight` 限制时在内容区滚动。

标题栏保持单行，空间不足时标签文字省略，悬停通过 Tip 显示完整名称。标签过多时可横向滚动或使用滚轮浏览，不显示浏览器原生滚动条；折叠与菜单按钮保留在滚动区域外。

### 参数

#### modelValue

`string`

双向绑定，当前选中的 `dock-item` name。

#### collapsed

`boolean` | `string`

双向绑定，当前分组是否折叠，默认 `false`。

#### collapsible

`boolean` | `string`

是否显示分组折叠按钮，默认 `true`。

#### grow

`boolean` | `string`

展开模式下是否填充所在 Dock 或 DockColumn 的剩余高度，默认 `false`。多个参与伸缩的分组在各自基准高度上均分余量。分隔条调整后，Form 变高时 `grow` 分组继续填充新增空间。

#### height

`number` | `string`

双向绑定，分组包含标题、内容和边框的基准高度，单位像素，默认 `0`。调用方设置正数时，该高度优先于 `grow`。将高度改为 `0` 可恢复自动布局。拖拽实时预览，完成后发出 `update:height`，键盘调整立即发出该事件。`v-model:height` 回写分隔条产生的值时保留原有伸缩模式。按 Escape、指针取消或卸载时，恢复本次拖拽前的布局，且不发出高度事件。窗口空间不足时，分组可以压缩并在内容区滚动，保存的基准高度仍可用于恢复布局。

#### minHeight

`number` | `string`

拖拽时的总高度下限，默认 `60`，至少保留标题栏。若当前高度已低于下限，拖动不会强制放大分组。初始 `height` 不受此参数强制修正。

#### resizable

`boolean` | `string`

是否允许拖拽调整分组高度，默认 `true`；同时控制分隔条的键盘调整。相邻两组均展开且允许调整时显示分隔条。向下拖动先使用列底部的空余高度，下一组保持原高；余量用尽后再缩小下一组。向上拖动将减少的高度交给下一组。没有余量时两组总高度不变，后续分组保留各自高度。聚焦分隔条后，上下方向键每次调整 `10px`，同时按 Shift 调整 `1px`。

#### maxFloatHeight

`number` | `string`

收起侧栏后的浮层内容容器高度上限，默认 `0`，表示使用 Form 与视窗内的可用高度；正数为像素上限。

### 插槽

#### menu

标题栏省略号弹出的原生菜单内容，可放 `menulist`。作用域参数 `name` 为当前选中的 `dock-item` 名称；切换标签或展开模式时关闭菜单。未提供此插槽时隐藏菜单按钮。

```xml
<dock-group v-model="selected" v-model:height="panelHeight">
    <dock-item name="layers" label="Layers"></dock-item>
    <template v-slot:menu="{name}">
        <menulist>
            <menulist-item @click="resetPanel(name)">Reset panel</menulist-item>
        </menulist>
    </template>
</dock-group>
```

### 方法

#### toggleCollapsed

`() => void`

切换分组折叠状态。

### 示例

```xml
<dock-group v-model="selected" v-model:collapsed="collapsed" grow>
    <dock-item name="brush" label="Brush"></dock-item>
    <dock-item name="layers" label="Layers"></dock-item>
</dock-group>
```
