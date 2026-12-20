[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatToolCall

# Interface: IChatToolCall

Defined in: [lib/control.ts:1995](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1995)

聊天工具调用配对项（合并提交参数与返回结果）

## Properties

### builtin?

> `optional` **builtin?**: `boolean`

Defined in: [lib/control.ts:2011](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2011)

是否为无单独返回结果的内置工具

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2017](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2017)

已格式化的成本文本（如 $0.0003）

***

### display?

> `optional` **display?**: `string`

Defined in: [lib/control.ts:2001](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2001)

面向终端用户的简洁展示名（compact 模式优先）

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1997](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1997)

唯一调用 ID（如 call_id）

***

### input?

> `optional` **input?**: `string`

Defined in: [lib/control.ts:2007](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2007)

提交参数原文或 JSON 字符串

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1999](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1999)

工具名称

***

### output?

> `optional` **output?**: `string`

Defined in: [lib/control.ts:2009](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2009)

返回结果原文或 JSON 字符串

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2013](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2013)

可选附着于该工具步前的思考过程

***

### status?

> `optional` **status?**: `"error"` \| `"waiting"` \| `"done"` \| `"running"` \| `"incomplete"` \| `"builtin"`

Defined in: [lib/control.ts:2005](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2005)

状态：running 执行中、waiting 等待回传、done 已完成、error 调用失败、incomplete 未返回、builtin 内置工具

***

### summary?

> `optional` **summary?**: `string`

Defined in: [lib/control.ts:2003](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2003)

标题栏一行参数摘要（如 locator/list (dc=cn)）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2015](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2015)

该工具步的 Token 统计
