[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IBatchStep

# Interface: IBatchStep

Defined in: [lib/automation/types.ts:170](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L170)

批量顺序执行的单条指令（支持普通控件动作或 wait 等待目标出现）

## Extends

- `Omit`\<[`IActOptions`](IActOptions.md), `"action"`\>

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md) \| `"wait"`

Defined in: [lib/automation/types.ts:172](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L172)

动作类型；传 'wait' 时等待指定 name 的控件在视图中出现

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L139)

下拉选择时是否先清空当前已选项

#### Inherited from

[`IActOptions`](IActOptions.md).[`clear`](IActOptions.md#clear)

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L145)

指针移动动画时长（毫秒），0 表示瞬间完成，默认 420

#### Inherited from

[`IActOptions`](IActOptions.md).[`duration`](IActOptions.md#duration)

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L137)

下拉选择或页签切换时按展示标签匹配

#### Inherited from

[`IActOptions`](IActOptions.md).[`label`](IActOptions.md#label)

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L133)

控件语义名称（ai-name），与 ref 二选一

#### Inherited from

[`IActOptions`](IActOptions.md).[`name`](IActOptions.md#name)

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:149](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L149)

高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截）

#### Inherited from

[`IActOptions`](IActOptions.md).[`reason`](IActOptions.md#reason)

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L131)

快照分配的引用（如 "e1"），与 name 二选一

#### Inherited from

[`IActOptions`](IActOptions.md).[`ref`](IActOptions.md#ref)

***

### scrollDirection?

> `optional` **scrollDirection?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L141)

滚动方向（action='scroll' 时生效，默认 'down'）

#### Inherited from

[`IActOptions`](IActOptions.md).[`scrollDirection`](IActOptions.md#scrolldirection)

***

### scrollDistance?

> `optional` **scrollDistance?**: `number`

Defined in: [lib/automation/types.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L143)

滚动像素距离（action='scroll' 时生效，默认 240）

#### Inherited from

[`IActOptions`](IActOptions.md).[`scrollDistance`](IActOptions.md#scrolldistance)

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L147)

是否启用虚拟指针与高亮视觉反馈，默认 true

#### Inherited from

[`IActOptions`](IActOptions.md).[`showPointer`](IActOptions.md#showpointer)

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L151)

取消信号

#### Inherited from

[`IActOptions`](IActOptions.md).[`signal`](IActOptions.md#signal)

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/automation/types.ts:174](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L174)

action='wait' 时的等待超时毫秒数，默认 5000

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L135)

输入文本、数值、下拉选值、多选值数组或开关目标布尔值

#### Inherited from

[`IActOptions`](IActOptions.md).[`value`](IActOptions.md#value)
