[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / AbstractThread

# Abstract Class: AbstractThread

Defined in: [lib/task.ts:2002](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2002)

线程抽象类

## Constructors

### Constructor

> **new AbstractThread**(): `AbstractThread`

#### Returns

`AbstractThread`

## Properties

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/task.ts:2011](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2011)

系统会自动设置本项

## Accessors

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/task.ts:2005](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2005)

当前文件在包内的路径

##### Returns

`string`

## Methods

### close()

> **close**(): `void`

Defined in: [lib/task.ts:2040](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2040)

关闭线程

#### Returns

`void`

***

### main()

> `abstract` **main**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2014](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2014)

线程入口

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnded()

> **onEnded**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2023](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2023)

线程结束事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2029](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2029)

报错

#### Parameters

##### e

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMessage()

> **onMessage**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2017](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2017)

线程接收事件

#### Parameters

##### e

`MessageEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### send()

> **send**(`data`): `void`

Defined in: [lib/task.ts:2035](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2035)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
