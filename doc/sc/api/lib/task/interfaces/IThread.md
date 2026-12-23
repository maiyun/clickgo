[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / IThread

# Interface: IThread

Defined in: [lib/task.ts:2169](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2169)

## Properties

### end

> **end**: () => `Promise`\<`void`\>

Defined in: [lib/task.ts:2177](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2177)

结束线程

#### Returns

`Promise`\<`void`\>

***

### off

> **off**: (`name`, `handler`) => `void`

Defined in: [lib/task.ts:2173](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2173)

移除事件

#### Parameters

##### name

`"message"`

##### handler

(`e`) => `any`

#### Returns

`void`

***

### on

> **on**: (`name`, `handler`) => `void`

Defined in: [lib/task.ts:2171](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2171)

绑定事件

#### Parameters

##### name

`"message"`

##### handler

(`e`) => `any`

#### Returns

`void`

***

### send

> **send**: (`data`) => `void`

Defined in: [lib/task.ts:2175](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2175)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
