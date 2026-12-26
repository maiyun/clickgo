[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActOptions

# Interface: IActOptions

Defined in: [lib/automation/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L107)

执行单个语义动作的选项

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L109)

动作类型；省略时按控件类型自动推断（button->click，text->input，select->select，switch/check->toggle，其余->read）

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:119](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L119)

下拉选择时是否先清空当前已选项

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:125](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L125)

指针移动动画时长（毫秒），0 表示瞬间完成，默认 420

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L117)

下拉选择或页签切换时按展示标签匹配

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L113)

控件语义名称（ai-name），与 ref 二选一

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:129](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L129)

高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截）

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L111)

快照分配的引用（如 "e1"），与 name 二选一

***

### scrollDirection?

> `optional` **scrollDirection?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L121)

滚动方向（action='scroll' 时生效，默认 'down'）

***

### scrollDistance?

> `optional` **scrollDistance?**: `number`

Defined in: [lib/automation/types.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L123)

滚动像素距离（action='scroll' 时生效，默认 240）

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:127](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L127)

是否启用虚拟指针与高亮视觉反馈，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L131)

取消信号

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L115)

输入文本、数值、下拉选值、多选值数组或开关目标布尔值
