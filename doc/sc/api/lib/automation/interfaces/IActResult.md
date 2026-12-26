[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActResult

# Interface: IActResult

Defined in: [lib/automation/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L155)

单次语义动作执行结果

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:159](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L159)

***

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/automation/types.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L161)

***

### confirmed?

> `optional` **confirmed?**: `boolean`

Defined in: [lib/automation/types.ts:164](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L164)

命中 ai-danger 且经用户亲自确认后为 true

***

### control

> **control**: `string`

Defined in: [lib/automation/types.ts:158](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L158)

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:162](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L162)

***

### name

> **name**: `string`

Defined in: [lib/automation/types.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L157)

***

### notices?

> `optional` **notices?**: [`IAutomationNotice`](IAutomationNotice.md)[]

Defined in: [lib/automation/types.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L166)

本步执行期间新产生的前端提示或后端报错弹窗文案

***

### ref

> **ref**: `string`

Defined in: [lib/automation/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L156)

***

### value?

> `optional` **value?**: `string` \| `string`[]

Defined in: [lib/automation/types.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L160)
