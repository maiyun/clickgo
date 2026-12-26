[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotNode

# Interface: ISnapshotNode

Defined in: [lib/automation/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L49)

语义快照中的单个可见控件节点

## Properties

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/automation/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L65)

勾选/开关控件的布尔状态

***

### control

> **control**: `string`

Defined in: [lib/automation/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L53)

ClickGo 控件名（如 button、text、select、switch、check、tab、label、table）

***

### danger

> **danger**: `boolean`

Defined in: [lib/automation/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L83)

是否标记为高危操作（触发时强制弹出不可绕过的人工确认框）

***

### dangerMessage?

> `optional` **dangerMessage?**: `string`

Defined in: [lib/automation/types.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L85)

可选的高危确认提示文案

***

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/automation/types.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L57)

可选补充说明（ai-desc / data-cg-ai-desc）

***

### disabled

> **disabled**: `boolean`

Defined in: [lib/automation/types.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L79)

是否禁用

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L67)

按钮、标签、已选项的可读文案

***

### maxlength?

> `optional` **maxlength?**: `number`

Defined in: [lib/automation/types.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L73)

文本/编辑器最大字符数（若声明）

***

### multi?

> `optional` **multi?**: `boolean`

Defined in: [lib/automation/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L75)

下拉控件是否多选

***

### name

> **name**: `string`

Defined in: [lib/automation/types.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L55)

业务声明的语义名称（ai-name / data-cg-ai-name）

***

### options?

> `optional` **options?**: [`IOptionSummary`](IOptionSummary.md)[]

Defined in: [lib/automation/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L69)

Select / Tab 等可用选项列表（最多截断至前 50 项）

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

### readonly

> **readonly**: `boolean`

Defined in: [lib/automation/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L81)

是否只读（含 ai-readonly 或控件自身 readonly）

***

### rect

> **rect**: [`IRect`](IRect.md)

Defined in: [lib/automation/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L87)

控件在视口中的边界框

***

### ref

> **ref**: `string`

Defined in: [lib/automation/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L51)

本轮快照分配的确定性引用（如 e1、e2）

***

### remote?

> `optional` **remote?**: `boolean`

Defined in: [lib/automation/types.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L77)

下拉控件是否远程搜索（需输入关键词检索）

***

### required?

> `optional` **required?**: `boolean`

Defined in: [lib/automation/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L71)

是否必填（取自 require/required 属性或相邻 .must 标签）

***

### value?

> `optional` **value?**: `string` \| `string`[]

Defined in: [lib/automation/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L63)

控件当前值（password 自动脱敏为 "***"）
