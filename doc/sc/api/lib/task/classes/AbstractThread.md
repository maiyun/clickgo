[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / AbstractThread

# Abstract Class: AbstractThread

Defined in: [lib/task.ts:1887](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1887)

线程抽象类

## Constructors

### Constructor

> **new AbstractThread**(): `AbstractThread`

#### Returns

`AbstractThread`

## Properties

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/task.ts:1896](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1896)

系统会自动设置本项

## Accessors

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/task.ts:1890](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1890)

当前文件在包内的路径

##### Returns

`string`

## Methods

### close()

> **close**(): `void`

Defined in: [lib/task.ts:1925](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1925)

关闭线程

#### Returns

`void`

***

### main()

> `abstract` **main**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1899](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1899)

线程入口

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnded()

> **onEnded**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1908](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1908)

线程结束事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1914](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1914)

报错

#### Parameters

##### e

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMessage()

> **onMessage**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1902](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1902)

线程接收事件

#### Parameters

##### e

`MessageEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### send()

> **send**(`data`): `void`

Defined in: [lib/task.ts:1920](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1920)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
