[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / AbstractThread

# Abstract Class: AbstractThread

Defined in: [lib/task.ts:1989](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1989)

线程抽象类

## Constructors

### Constructor

> **new AbstractThread**(): `AbstractThread`

#### Returns

`AbstractThread`

## Properties

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/task.ts:1998](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1998)

系统会自动设置本项

## Accessors

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/task.ts:1992](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1992)

当前文件在包内的路径

##### Returns

`string`

## Methods

### close()

> **close**(): `void`

Defined in: [lib/task.ts:2027](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2027)

关闭线程

#### Returns

`void`

***

### main()

> `abstract` **main**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2001](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2001)

线程入口

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnded()

> **onEnded**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2010](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2010)

线程结束事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2016](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2016)

报错

#### Parameters

##### e

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMessage()

> **onMessage**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2004](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2004)

线程接收事件

#### Parameters

##### e

`MessageEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### send()

> **send**(`data`): `void`

Defined in: [lib/task.ts:2022](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2022)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
