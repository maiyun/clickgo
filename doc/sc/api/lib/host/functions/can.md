[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / can

# Function: can()

> **can**(`capability`, `current?`): `boolean`

Defined in: [lib/host.ts:181](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L181)

查询当前宿主是否具备某项能力，替代业务侧零散的 isNative() 判断

## Parameters

### capability

[`THostCapability`](../type-aliases/THostCapability.md)

能力标识

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选任务或窗体；查询 'update' 时传入可精确判断当前应用是否声明了独立网页更新源

## Returns

`boolean`

当前宿主是否支持该能力
