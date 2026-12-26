[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IBatchResult

# Interface: IBatchResult

Defined in: [lib/automation/types.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L178)

批量顺序执行结果（遇错、取消或 Esc 接管即停，保留已完成步骤与中断位置）

## Properties

### completed

> **completed**: `number`

Defined in: [lib/automation/types.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L182)

已成功完成的步数

***

### done

> **done**: `boolean`

Defined in: [lib/automation/types.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L184)

是否全部执行完成

***

### results

> **results**: [`IActResult`](IActResult.md)[]

Defined in: [lib/automation/types.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L186)

已完成步骤的逐条执行结果

***

### stoppedAt?

> `optional` **stoppedAt?**: `object`

Defined in: [lib/automation/types.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L188)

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

Defined in: [lib/automation/types.ts:180](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L180)

指令总条数
