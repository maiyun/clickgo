[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostProvider

# Interface: IHostProvider

Defined in: [lib/host/types.ts:257](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L257)

宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/

## Properties

### appdata?

> `optional` **appdata?**: [`IStorageFsDriver`](IStorageFsDriver.md) \| `null`

Defined in: [lib/host/types.ts:261](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L261)

***

### auth?

> `optional` **auth?**: [`IAuthDriver`](IAuthDriver.md) \| `null`

Defined in: [lib/host/types.ts:268](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L268)

***

### clipboard?

> `optional` **clipboard?**: [`IClipboardDriver`](IClipboardDriver.md)

Defined in: [lib/host/types.ts:265](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L265)

***

### db?

> `optional` **db?**: [`IDbDriver`](IDbDriver.md) \| `null`

Defined in: [lib/host/types.ts:264](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L264)

***

### fileDialog?

> `optional` **fileDialog?**: [`IFileDialogDriver`](IFileDialogDriver.md)

Defined in: [lib/host/types.ts:263](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L263)

***

### mode?

> `optional` **mode?**: [`THostMode`](../type-aliases/THostMode.md) \| `null`

Defined in: [lib/host/types.ts:258](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L258)

***

### notify?

> `optional` **notify?**: [`INotifyDriver`](INotifyDriver.md)

Defined in: [lib/host/types.ts:266](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L266)

***

### openUrl?

> `optional` **openUrl?**: (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:267](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L267)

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

Defined in: [lib/host/types.ts:270](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L270)

***

### secret?

> `optional` **secret?**: [`ISecretDriver`](ISecretDriver.md) \| `null`

Defined in: [lib/host/types.ts:262](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L262)

***

### services?

> `optional` **services?**: `Record`\<`string`, [`THostServiceHandler`](../type-aliases/THostServiceHandler.md) \| `null`\>

Defined in: [lib/host/types.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L269)

***

### storage?

> `optional` **storage?**: [`IStorageDriver`](IStorageDriver.md)

Defined in: [lib/host/types.ts:260](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L260)

***

### themePolicy?

> `optional` **themePolicy?**: [`TThemePolicy`](../type-aliases/TThemePolicy.md) \| `null`

Defined in: [lib/host/types.ts:259](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L259)

***

### tray?

> `optional` **tray?**: [`ITrayDriver`](ITrayDriver.md) \| `null`

Defined in: [lib/host/types.ts:271](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L271)

***

### window?

> `optional` **window?**: [`IWindowDriver`](IWindowDriver.md) \| `null`

Defined in: [lib/host/types.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L272)
