侧边滑出的抽屉组件，支持遮罩覆盖抽屉（`overlay`）与无遮罩右侧伴随分栏（`push`，窄容器自动退化为遮罩抽屉）两种形态。

### 参数

#### modelValue

`boolean` | `string`

双向绑定，是否显示，默认 false。

#### title

`string`

标题。

#### width

`number` | `string`

宽度，默认 `35%`。支持 `v-model:width` 同步拖拽后的像素宽度。

#### padding

`boolean` | `string`

主内容区是否保留默认内边距，默认 true；不影响标题和 footer 的内边距。设为 false 后，由插槽内容自行安排留白。嵌入 Flow 等滚动容器时，将所需留白放在滚动内容内部，为控件焦点描边和阴影保留空间。

#### mode

`'overlay'` | `'push'`

展示模式，默认 `'overlay'`（带遮罩的覆盖式抽屉）；设为 `'push'` 时作为无遮罩右侧伴随栏与主内容区并排展示，切换主区 Panel 不销毁内容，父容器宽度小于 `collapseWidth` 时自动退化为覆盖抽屉。

#### resizable

`boolean` | `string`

是否允许在 `push` 伴随模式下拖拽左侧分隔条调整宽度，默认 false。聚焦分隔条时支持左右方向键每次微调 `10px`。

#### minWidth

`number` | `string`

拖拽调整宽度的下限（像素），默认 `260`。

#### maxWidth

`number` | `string`

拖拽调整宽度的上限（像素），默认 `0`（自动不超过父容器宽度的 80%）。

#### collapseWidth

`number` | `string`

`push` 模式下父容器宽度小于该阈值（像素）时自动退化为 `overlay` 覆盖抽屉，默认 `760`。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

#### close

`boolean` | `string`

点击遮罩层是否关闭，默认 false。

### 插槽

#### default

主内容区。

#### title

可选，自定义头部标题栏左侧区域（如会话切换下拉按钮）；未提供时默认渲染 `title` 文本属性。

#### header-extra

可选，头部标题栏右侧、关闭按钮左侧的附加操作区（如新对话、全屏按钮）。

#### footer

可选，底部固定操作区。

### 事件

#### changed

`() => void`

状态改变后触发。

### 样式

`overlay` 模式使用固定覆盖定位与半透明遮罩从侧边滑出；`push` 模式作为 Flex 伴随列位于右侧，无遮罩且不阻挡主工作区交互，支持拖拽分隔条调整宽度并自动适配明暗主题与 RTL 方向。

### 示例

```xml
<drawer v-model="show" title="Drawer Title">Content</drawer>
```

无遮罩右侧伴随栏（可拖拽调宽，窄屏自动转覆盖抽屉）：

```xml
<drawer v-model:width="asideWidth" v-model="asideOpen" mode="push" title="Assistant" resizable :padding="false" direction="v">
    <template v-slot:header-extra>
        <button plain @click="reset()">New</button>
    </template>
    <chat style="flex: 1; min-height: 0"></chat>
</drawer>
```
