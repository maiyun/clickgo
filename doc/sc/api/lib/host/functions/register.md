[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / register

# Function: register()

> **register**(`current`, `provider`): `boolean`

Defined in: [lib/host.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L108)

由宿主 Boot 注册或覆写宿主驱动（供 MAIYUN.RUN 等 WebOS 或定制网页壳接管能力）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### provider

[`IHostProvider`](../interfaces/IHostProvider.md)

要覆写的宿主驱动集合，未提供的域保留框架默认实现

## Returns

`boolean`

是否注册成功
