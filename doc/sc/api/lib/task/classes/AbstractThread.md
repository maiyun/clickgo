[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / AbstractThread

# Abstract Class: AbstractThread

Defined in: [lib/task.ts:1942](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1942)

线程抽象类

## Constructors

### Constructor

> **new AbstractThread**(): `AbstractThread`

#### Returns

`AbstractThread`

## Properties

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/task.ts:1951](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1951)

系统会自动设置本项

## Accessors

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/task.ts:1945](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1945)

当前文件在包内的路径

##### Returns

`string`

## Methods

### close()

> **close**(): `void`

Defined in: [lib/task.ts:1980](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1980)

关闭线程

#### Returns

`void`

***

### main()

> `abstract` **main**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1954](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1954)

线程入口

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnded()

> **onEnded**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1963](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1963)

线程结束事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1969](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1969)

报错

#### Parameters

##### e

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMessage()

> **onMessage**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:1957](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1957)

线程接收事件

#### Parameters

##### e

`MessageEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### send()

> **send**(`data`): `void`

Defined in: [lib/task.ts:1975](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1975)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
