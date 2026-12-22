[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITaskRunOptions

# Interface: ITaskRunOptions

Defined in: [lib/task.ts:2224](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2224)

## Properties

### after?

> `optional` **after?**: `string`

Defined in: [lib/task.ts:2237](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2237)

如果是网络加载 cga，则网址后面会附带，如 ?123

***

### data?

> `optional` **data?**: `Record`\<`string`, `any`\>

Defined in: [lib/task.ts:2239](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2239)

给 task 传值

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/task.ts:2225](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2225)

***

### initProgress?

> `optional` **initProgress?**: (`loaded`, `total`, `type`, `msg`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2227](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2227)

初始化进度回调

#### Parameters

##### loaded

`number`

##### total

`number`

##### type

[`EIPTYPE`](../enumerations/EIPTYPE.md)

##### msg

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### notify?

> `optional` **notify?**: `boolean`

Defined in: [lib/task.ts:2233](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2233)

显示 notify 窗口

***

### openFiles?

> `optional` **openFiles?**: `string`[]

Defined in: [lib/task.ts:2241](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2241)

启动后自动通过 onOpenFiles 投递的完整 ClickGo 标准路径列表（需 sysId 或 root 权限）

***

### openFilesAccess?

> `optional` **openFilesAccess?**: `"r"` \| `"w"`

Defined in: [lib/task.ts:2245](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2245)

自动授予目标任务的单文件权限，默认 w（可编辑保存），只读场景传 r

***

### openFilesSource?

> `optional` **openFilesSource?**: [`TOpenFilesSource`](../../host/type-aliases/TOpenFilesSource.md)

Defined in: [lib/task.ts:2243](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2243)

openFiles 请求来源，默认 host

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/task.ts:2247](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2247)

执行文件的基路径，一般在传入 APP 包时使用，以 .cga 结尾

***

### permissions?

> `optional` **permissions?**: `string`[]

Defined in: [lib/task.ts:2235](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2235)

直接赋予此任务相应权限，有 "root" 权限的应用才能设置

***

### perProgress?

> `optional` **perProgress?**: (`per`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2231](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2231)

返回总加载进度百分比（0 - 1）

#### Parameters

##### per

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### progress?

> `optional` **progress?**: (`loaded`, `total`, `type`, `path`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2229](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2229)

加载进度回调（根据 type 分为不同阶段）

#### Parameters

##### loaded

`number`

##### total

`number`

##### type

`"control"` \| `"app"`

##### path

`string`

#### Returns

`void` \| `Promise`\<`void`\>
