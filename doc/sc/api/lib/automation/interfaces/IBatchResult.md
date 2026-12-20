[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IBatchResult

# Interface: IBatchResult

Defined in: [lib/automation/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L156)

批量顺序执行结果（遇错、取消或 Esc 接管即停，保留已完成步骤与中断位置）

## Properties

### completed

> **completed**: `number`

Defined in: [lib/automation/types.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L160)

已成功完成的步数

***

### done

> **done**: `boolean`

Defined in: [lib/automation/types.ts:162](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L162)

是否全部执行完成

***

### results

> **results**: [`IActResult`](IActResult.md)[]

Defined in: [lib/automation/types.ts:164](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L164)

已完成步骤的逐条执行结果

***

### stoppedAt?

> `optional` **stoppedAt?**: `object`

Defined in: [lib/automation/types.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L166)

提前停止时的步骤索引、错误码与说明（done=false 时存在）

#### code

> **code**: `string`

#### index

> **index**: `number`

#### message

> **message**: `string`

***

### total

> **total**: `number`

Defined in: [lib/automation/types.ts:158](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L158)

指令总条数
