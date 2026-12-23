[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITask

# Interface: ITask

Defined in: [lib/task.ts:2181](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2181)

运行中的任务对象

## Properties

### app

> **app**: [`IApp`](../../core/interfaces/IApp.md)

Defined in: [lib/task.ts:2187](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2187)

***

### appId?

> `readonly` `optional` **appId?**: `string`

Defined in: [lib/task.ts:2186](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2186)

启动时确定的固定 App ID，与运行实例 ID 和加载路径无关

***

### class

> **class**: [`AbstractApp`](../../core/classes/AbstractApp.md)

Defined in: [lib/task.ts:2188](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2188)

***

### controls

> **controls**: `Record`\<`string`, \{ `access`: `Record`\<`string`, `any`\>; `computed`: `Record`\<`string`, `any`\>; `config`: [`IControlConfig`](../../control/interfaces/IControlConfig.md); `data`: `Record`\<`string`, `any`\>; `emits`: `Record`\<`string`, `any`\>; `files`: `Record`\<`string`, `Blob` \| `string`\>; `layout`: `string`; `methods`: `Record`\<`string`, `any`\>; `props`: `Record`\<`string`, `any`\>; \}\>

Defined in: [lib/task.ts:2202](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2202)

已解析的控件处理后的对象，任务启动时解析，窗体创建时部分复用

***

### current

> **current**: `string`

Defined in: [lib/task.ts:2197](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2197)

当前 app 运行路径，末尾不含 /

***

### customTheme

> **customTheme**: `boolean`

Defined in: [lib/task.ts:2189](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2189)

***

### ending?

> `optional` **ending?**: `boolean`

Defined in: [lib/task.ts:2183](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2183)

已开始退出；框架释放异步资源期间拒绝新命令

***

### forms

> **forms**: `Record`\<`string`, [`IForm`](../../form/interfaces/IForm.md)\>

Defined in: [lib/task.ts:2200](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2200)

窗体对象列表

***

### id

> **id**: `string`

Defined in: [lib/task.ts:2184](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2184)

***

### locale

> **locale**: `object`

Defined in: [lib/task.ts:2190](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2190)

#### data

> **data**: `Record`\<`string`, `Record`\<`string`, `string`\>\>

#### lang

> **lang**: `string`

***

### path

> **path**: `string`

Defined in: [lib/task.ts:2195](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2195)

当前 app 自己的完整路径，如 /x/xx.cga，或 /x/x，末尾不含 /

***

### threads

> **threads**: `Record`\<`string`, [`IThread`](IThread.md)\>

Defined in: [lib/task.ts:2219](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2219)

文件名 -> thread 控制对象

***

### timers

> **timers**: `Record`\<`string`, `string`\>

Defined in: [lib/task.ts:2217](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2217)

任务中的 timer 列表
