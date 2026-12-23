[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostProvider

# Interface: IHostProvider

Defined in: [lib/host/types.ts:295](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L295)

宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/

## Properties

### appdata?

> `optional` **appdata?**: [`IStorageFsDriver`](IStorageFsDriver.md) \| `null`

Defined in: [lib/host/types.ts:299](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L299)

***

### auth?

> `optional` **auth?**: [`IAuthDriver`](IAuthDriver.md) \| `null`

Defined in: [lib/host/types.ts:306](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L306)

***

### autostart?

> `optional` **autostart?**: [`IAutostartDriver`](IAutostartDriver.md) \| `null`

Defined in: [lib/host/types.ts:309](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L309)

***

### clipboard?

> `optional` **clipboard?**: [`IClipboardDriver`](IClipboardDriver.md)

Defined in: [lib/host/types.ts:303](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L303)

***

### db?

> `optional` **db?**: [`IDbDriver`](IDbDriver.md) \| `null`

Defined in: [lib/host/types.ts:302](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L302)

***

### fileDialog?

> `optional` **fileDialog?**: [`IFileDialogDriver`](IFileDialogDriver.md)

Defined in: [lib/host/types.ts:301](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L301)

***

### mode?

> `optional` **mode?**: [`THostMode`](../type-aliases/THostMode.md) \| `null`

Defined in: [lib/host/types.ts:296](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L296)

***

### notify?

> `optional` **notify?**: [`INotifyDriver`](INotifyDriver.md)

Defined in: [lib/host/types.ts:304](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L304)

***

### openUrl?

> `optional` **openUrl?**: (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:305](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L305)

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

Defined in: [lib/host/types.ts:311](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L311)

***

### reload?

> `optional` **reload?**: ((`ctx`) => `Promise`\<`boolean`\>) \| `null`

Defined in: [lib/host/types.ts:310](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L310)

***

### secret?

> `optional` **secret?**: [`ISecretDriver`](ISecretDriver.md) \| `null`

Defined in: [lib/host/types.ts:300](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L300)

***

### services?

> `optional` **services?**: `Record`\<`string`, [`THostServiceHandler`](../type-aliases/THostServiceHandler.md) \| `null`\>

Defined in: [lib/host/types.ts:307](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L307)

***

### storage?

> `optional` **storage?**: [`IStorageDriver`](IStorageDriver.md)

Defined in: [lib/host/types.ts:298](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L298)

***

### themePolicy?

> `optional` **themePolicy?**: [`TThemePolicy`](../type-aliases/TThemePolicy.md) \| `null`

Defined in: [lib/host/types.ts:297](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L297)

***

### tray?

> `optional` **tray?**: [`ITrayDriver`](ITrayDriver.md) \| `null`

Defined in: [lib/host/types.ts:312](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L312)

***

### update?

> `optional` **update?**: [`IUpdateDriver`](IUpdateDriver.md) \| `null`

Defined in: [lib/host/types.ts:308](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L308)

***

### window?

> `optional` **window?**: [`IWindowDriver`](IWindowDriver.md) \| `null`

Defined in: [lib/host/types.ts:313](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L313)
