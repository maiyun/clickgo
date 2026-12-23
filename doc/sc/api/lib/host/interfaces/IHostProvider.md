[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostProvider

# Interface: IHostProvider

Defined in: [lib/host/types.ts:199](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L199)

宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/

## Properties

### appdata?

> `optional` **appdata?**: [`IStorageFsDriver`](IStorageFsDriver.md) \| `null`

Defined in: [lib/host/types.ts:203](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L203)

***

### clipboard?

> `optional` **clipboard?**: [`IClipboardDriver`](IClipboardDriver.md)

Defined in: [lib/host/types.ts:207](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L207)

***

### db?

> `optional` **db?**: [`IDbDriver`](IDbDriver.md) \| `null`

Defined in: [lib/host/types.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L206)

***

### fileDialog?

> `optional` **fileDialog?**: [`IFileDialogDriver`](IFileDialogDriver.md)

Defined in: [lib/host/types.ts:205](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L205)

***

### mode?

> `optional` **mode?**: [`THostMode`](../type-aliases/THostMode.md) \| `null`

Defined in: [lib/host/types.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L200)

***

### notify?

> `optional` **notify?**: [`INotifyDriver`](INotifyDriver.md)

Defined in: [lib/host/types.ts:208](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L208)

***

### openUrl?

> `optional` **openUrl?**: (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:209](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L209)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### url

`string`

#### Returns

`Promise`\<`boolean`\>

***

### permission?

> `optional` **permission?**: [`IPermissionDriver`](IPermissionDriver.md)

Defined in: [lib/host/types.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L210)

***

### secret?

> `optional` **secret?**: [`ISecretDriver`](ISecretDriver.md) \| `null`

Defined in: [lib/host/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L204)

***

### storage?

> `optional` **storage?**: [`IStorageDriver`](IStorageDriver.md)

Defined in: [lib/host/types.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L202)

***

### themePolicy?

> `optional` **themePolicy?**: [`TThemePolicy`](../type-aliases/TThemePolicy.md) \| `null`

Defined in: [lib/host/types.ts:201](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L201)

***

### tray?

> `optional` **tray?**: [`ITrayDriver`](ITrayDriver.md) \| `null`

Defined in: [lib/host/types.ts:211](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L211)

***

### window?

> `optional` **window?**: [`IWindowDriver`](IWindowDriver.md) \| `null`

Defined in: [lib/host/types.ts:212](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L212)
