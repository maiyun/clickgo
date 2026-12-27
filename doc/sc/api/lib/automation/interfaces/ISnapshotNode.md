[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotNode

# Interface: ISnapshotNode

Defined in: [lib/automation/types.ts:47](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L47)

通用 DOM / Shadow DOM 快照中的单个可见可交互节点

## Properties

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/automation/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L67)

勾选/开关控件的布尔状态

***

### danger

> **danger**: `boolean`

Defined in: [lib/automation/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L81)

是否标记为高危操作（触发时强制弹出不可绕过的人工确认框）

***

### dangerMessage?

> `optional` **dangerMessage?**: `string`

Defined in: [lib/automation/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L83)

可选的高危确认提示文案

***

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/automation/types.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L57)

可选补充说明（aria-description / title）

***

### disabled

> **disabled**: `boolean`

Defined in: [lib/automation/types.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L77)

是否禁用

***

### expanded?

> `optional` **expanded?**: `boolean`

Defined in: [lib/automation/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L71)

折叠分组/下拉触发器的展开状态

***

### inPopup?

> `optional` **inPopup?**: `boolean`

Defined in: [lib/automation/types.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L85)

是否位于当前展开的系统浮层（下拉列表、右键菜单、子菜单等）内

***

### maxlength?

> `optional` **maxlength?**: `number`

Defined in: [lib/automation/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L75)

最大字符数（若声明）

***

### name

> **name**: `string`

Defined in: [lib/automation/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L53)

自动推导或显式覆盖的可读名称

***

### panelId?

> `optional` **panelId?**: `string`

Defined in: [lib/automation/types.ts:59](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L59)

若位于活动 Panel 内，记录所属 Panel ID

***

### panelPath?

> `optional` **panelPath?**: `string`

Defined in: [lib/automation/types.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L61)

若位于活动 Panel 内，记录所属 Panel 路径

***

### placeholder?

> `optional` **placeholder?**: `string`

Defined in: [lib/automation/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L65)

输入占位提示文案

***

### readonly

> **readonly**: `boolean`

Defined in: [lib/automation/types.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L79)

是否只读

***

### rect

> **rect**: [`IRect`](IRect.md)

Defined in: [lib/automation/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L87)

元素在视口中的边界框

***

### ref

> **ref**: `string`

Defined in: [lib/automation/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L49)

本轮快照分配的确定性引用（如 e1、e2）

***

### required?

> `optional` **required?**: `boolean`

Defined in: [lib/automation/types.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L73)

是否必填（require / required / 相邻 .must 标签）

***

### role

> **role**: `string`

Defined in: [lib/automation/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L51)

通用语义角色（button / link / textbox / password / combobox / option / checkbox / switch / radio / tab / menuitem / treeitem / slider / scrollbar / row / scrollarea / generic）

***

### selected?

> `optional` **selected?**: `boolean`

Defined in: [lib/automation/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L69)

选项/页签/列表行的选中状态

***

### tag?

> `optional` **tag?**: `string`

Defined in: [lib/automation/types.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L55)

可选 ClickGo 控件名或 HTML 标签名（辅助参考，不用于硬编码分支）

***

### value?

> `optional` **value?**: `string`

Defined in: [lib/automation/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L63)

元素当前值（password 自动脱敏为 "***"）
