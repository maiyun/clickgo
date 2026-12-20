[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotNode

# Interface: ISnapshotNode

Defined in: lib/automation/types.ts:39

语义快照中的单个可见控件节点

## Properties

### checked?

> `optional` **checked?**: `boolean`

Defined in: lib/automation/types.ts:55

勾选/开关控件的布尔状态

***

### control

> **control**: `string`

Defined in: lib/automation/types.ts:43

ClickGo 控件名（如 button、text、select、switch、check、tab、label、table）

***

### danger

> **danger**: `boolean`

Defined in: lib/automation/types.ts:65

是否标记为高危操作（触发时强制弹出不可绕过的人工确认框）

***

### dangerMessage?

> `optional` **dangerMessage?**: `string`

Defined in: lib/automation/types.ts:67

可选的高危确认提示文案

***

### desc?

> `optional` **desc?**: `string`

Defined in: lib/automation/types.ts:47

可选补充说明（ai-desc / data-cg-ai-desc）

***

### disabled

> **disabled**: `boolean`

Defined in: lib/automation/types.ts:61

是否禁用

***

### label?

> `optional` **label?**: `string`

Defined in: lib/automation/types.ts:57

按钮、标签、已选项的可读文案

***

### name

> **name**: `string`

Defined in: lib/automation/types.ts:45

业务声明的语义名称（ai-name / data-cg-ai-name）

***

### options?

> `optional` **options?**: [`IOptionSummary`](IOptionSummary.md)[]

Defined in: lib/automation/types.ts:59

Select / Tab 等可用选项列表（最多截断至前 50 项）

***

### panelId?

> `optional` **panelId?**: `string`

Defined in: lib/automation/types.ts:49

若位于活动 Panel 内，记录所属 Panel ID

***

### panelPath?

> `optional` **panelPath?**: `string`

Defined in: lib/automation/types.ts:51

若位于活动 Panel 内，记录所属 Panel 路径

***

### readonly

> **readonly**: `boolean`

Defined in: lib/automation/types.ts:63

是否只读（含 ai-readonly 或控件自身 readonly）

***

### rect

> **rect**: [`IRect`](IRect.md)

Defined in: lib/automation/types.ts:69

控件在视口中的边界框

***

### ref

> **ref**: `string`

Defined in: lib/automation/types.ts:41

本轮快照分配的确定性引用（如 e1、e2）

***

### value?

> `optional` **value?**: `string` \| `string`[]

Defined in: lib/automation/types.ts:53

控件当前值（password 自动脱敏为 "***"）
