滚动锚点目录组件。

### 参数

#### modelValue

`string`

当前激活的分区标识，支持 `v-model`。

#### items

`IAnchorItem[]`

目录项列表，每项包含 `id`（对应目标区块的 `data-anchor` 或 `id`）、`label`（展示文案）、可选 `danger`（危险色高亮）和 `disabled`。

#### container

`string | HTMLElement | null`

关联滚动容器的选择器或 DOM 元素；留空时自动查找最近的滚动祖先或当前窗体/面板内的 `flow` 容器。

#### offset

`number | string`

点击定位及滚动高亮判定时的顶部偏移量（像素），默认 `16`。

#### label

`string`

导航区域的无障碍名称。

### 事件

#### change

当前高亮分区变化时触发，携带 `{ id }`。

#### select

用户点击目录项时触发，携带 `{ id }`。

### 样式

垂直排列分区锚点，左侧带细参考线，当前所在分区以主题色（或 `danger` 危险色）高亮并加粗。常作为长设置页或长表单的右侧吸顶目录使用。

### 示例

```xml
<anchor v-model="activeSection" :items="sections" :offset="16"></anchor>
```
