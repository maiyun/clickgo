[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / notify

# Function: notify()

> **notify**(`current`, `title`, `body`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L57)

发送跨宿主通知（Native 走系统通知，WebOS 走通知中心，独立网页回退页内通知）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### title

`string`

通知标题

### body

`string`

通知正文

## Returns

`Promise`\<`boolean`\>

是否发送成功
