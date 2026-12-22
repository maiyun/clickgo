[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ITrayDriver

# Interface: ITrayDriver

Defined in: [lib/host/types.ts:170](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L170)

外部托盘同步驱动

## Methods

### sync()

> **sync**(`ctx`, `trays`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L171)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### trays

`Record`\<`string`, [`ITrayInfo`](../../task/interfaces/ITrayInfo.md)\>

#### Returns

`Promise`\<`boolean`\>
