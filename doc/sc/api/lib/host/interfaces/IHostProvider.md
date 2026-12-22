[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostProvider

# Interface: IHostProvider

Defined in: lib/host/types.ts:198

宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/

## Properties

### clipboard?

> `optional` **clipboard?**: [`IClipboardDriver`](IClipboardDriver.md)

Defined in: lib/host/types.ts:205

***

### db?

> `optional` **db?**: [`IDbDriver`](IDbDriver.md) \| `null`

Defined in: lib/host/types.ts:204

***

### fileDialog?

> `optional` **fileDialog?**: [`IFileDialogDriver`](IFileDialogDriver.md)

Defined in: lib/host/types.ts:203

***

### mode?

> `optional` **mode?**: [`THostMode`](../type-aliases/THostMode.md) \| `null`

Defined in: lib/host/types.ts:199

***

### notify?

> `optional` **notify?**: [`INotifyDriver`](INotifyDriver.md)

Defined in: lib/host/types.ts:206

***

### openUrl?

> `optional` **openUrl?**: (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:207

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

Defined in: lib/host/types.ts:208

***

### secret?

> `optional` **secret?**: [`ISecretDriver`](ISecretDriver.md) \| `null`

Defined in: lib/host/types.ts:202

***

### storage?

> `optional` **storage?**: [`IStorageDriver`](IStorageDriver.md)

Defined in: lib/host/types.ts:201

***

### themePolicy?

> `optional` **themePolicy?**: [`TThemePolicy`](../type-aliases/TThemePolicy.md) \| `null`

Defined in: lib/host/types.ts:200

***

### tray?

> `optional` **tray?**: [`ITrayDriver`](ITrayDriver.md) \| `null`

Defined in: lib/host/types.ts:209

***

### window?

> `optional` **window?**: [`IWindowDriver`](IWindowDriver.md) \| `null`

Defined in: lib/host/types.ts:210
