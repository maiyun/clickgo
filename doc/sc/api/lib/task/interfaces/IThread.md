[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / IThread

# Interface: IThread

Defined in: [lib/task.ts:2156](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2156)

## Properties

### end

> **end**: () => `Promise`\<`void`\>

Defined in: [lib/task.ts:2164](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2164)

结束线程

#### Returns

`Promise`\<`void`\>

***

### off

> **off**: (`name`, `handler`) => `void`

Defined in: [lib/task.ts:2160](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2160)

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

Defined in: [lib/task.ts:2158](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2158)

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

Defined in: [lib/task.ts:2162](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2162)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`
