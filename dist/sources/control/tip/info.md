文字提示组件，通常跟随在其他控件后使用。

### 参数

#### label

`string`

提示内容。

#### maxwidth

`number`

最大宽度，默认 400。

#### direction

`'top'` | `'right'` | `'bottom'` | `'left'`

提示显示方向，默认 `top`。

#### immediate

`boolean` | `string`

是否在鼠标移出后立刻隐藏，默认 false。开启后提示层会禁用鼠标事件，无法再将鼠标快速移入提示层。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

提示类型，默认 `default`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### class

`string`

自定义样式类名。

### 样式

提示框使用绝对定位，悬浮在触发元素附近。可通过 `direction` 指定显示在上、右、下、左四个方向，空间不足时会自动翻转到对侧方向。

支持多种类型（default/primary/info/warning/danger/cg）对应不同的背景色。朴素模式下显示为浅色背景深色文字。

提示框具有淡入淡出的显示/隐藏动画，并带有对应方向的箭头。开启 `immediate` 后会在移出触发元素时立刻隐藏，并禁用提示层的鼠标交互。

### 插槽

- 默认插槽：被包裹的触发控件；省略时作为手动模式，不自动绑定前一个兄弟元素。
- `content`：自定义提示内容（未设置 `label` 时生效），可放置任意 ClickGo 控件。

### 方法

#### show

`(target: HTMLElement | { left: number; top: number; width: number; height: number }) => void`

手动按目标元素或宿主视口坐标矩形显示提示框，适用于地图标记、画布图元等无法直接用 `<tip>` 包裹的场景。

#### hide

`(immediate?: boolean) => Promise<void>`

隐藏提示框；默认遵循 `immediate` 参数与移出缓冲，传入 `true` 时立即隐藏。

### 示例

```xml
<tip label="This is a tip">
    <button>Hover me</button>
</tip>

<tip label="Right tip" direction="right">
	<button>Hover me</button>
</tip>

<tip label="Immediate tip" immediate>
	<button>Hover me</button>
</tip>

<tip ref="markerTip">
	<template #content>
		<layout direction="v" gutter="5">
			<label>{{ hoveredTitle }}</label>
			<button size="s" @click="openDetail">Detail</button>
		</layout>
	</template>
</tip>
```