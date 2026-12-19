[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatToolCall

# Interface: IChatToolCall

Defined in: [lib/control.ts:1959](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1959)

聊天工具调用配对项（合并提交参数与返回结果）

## Properties

### builtin?

> `optional` **builtin?**: `boolean`

Defined in: [lib/control.ts:1975](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1975)

是否为无单独返回结果的内置工具

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:1981](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1981)

已格式化的成本文本（如 $0.0003）

***

### display?

> `optional` **display?**: `string`

Defined in: [lib/control.ts:1965](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1965)

面向终端用户的简洁展示名（compact 模式优先）

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1961](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1961)

唯一调用 ID（如 call_id）

***

### input?

> `optional` **input?**: `string`

Defined in: [lib/control.ts:1971](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1971)

提交参数原文或 JSON 字符串

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1963](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1963)

工具名称

***

### output?

> `optional` **output?**: `string`

Defined in: [lib/control.ts:1973](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1973)

返回结果原文或 JSON 字符串

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:1977](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1977)

可选附着于该工具步前的思考过程

***

### status?

> `optional` **status?**: `"error"` \| `"waiting"` \| `"done"` \| `"running"` \| `"incomplete"` \| `"builtin"`

Defined in: [lib/control.ts:1969](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1969)

状态：running 执行中、waiting 等待回传、done 已完成、error 调用失败、incomplete 未返回、builtin 内置工具

***

### summary?

> `optional` **summary?**: `string`

Defined in: [lib/control.ts:1967](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1967)

标题栏一行参数摘要（如 locator/list (dc=cn)）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:1979](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1979)

该工具步的 Token 统计
