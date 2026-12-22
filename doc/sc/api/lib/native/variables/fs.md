[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / fs

# Variable: fs

> `const` **fs**: `object`

Defined in: [lib/native.ts:924](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L924)

本地文件系统、哈希与防抖监听

## Type Declaration

### copyFile

> **copyFile**: (`current`, `from`, `to`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### from

`string`

##### to

`string`

#### Returns

`Promise`\<`boolean`\>

### hash

> **hash**: (`current`, `path`, `algorithm`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### algorithm?

`"blake3"` \| `"sha256"`

#### Returns

`Promise`\<`string` \| `null`\>

### listDir

> **listDir**: (`current`, `path`) => `Promise`\<`Record`\<`string`, `any`\>[] \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Record`\<`string`, `any`\>[] \| `null`\>

### mkdir

> **mkdir**: (`current`, `path`, `recursive`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### recursive?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### readBase64

> **readBase64**: (`current`, `path`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`string` \| `null`\>

### readBytes

> **readBytes**: (`current`, `path`) => `Promise`\<`Uint8Array`\<`ArrayBufferLike`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Uint8Array`\<`ArrayBufferLike`\> \| `null`\>

### readChunk

> **readChunk**: (`current`, `path`, `offset`, `length`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### offset

`number`

##### length

`number`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### readText

> **readText**: (`current`, `path`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`string` \| `null`\>

### remove

> **remove**: (`current`, `path`, `recursive`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### recursive?

`boolean` = `false`

#### Returns

`Promise`\<`boolean`\>

### rename

> **rename**: (`current`, `from`, `to`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### from

`string`

##### to

`string`

#### Returns

`Promise`\<`boolean`\>

### stat

> **stat**: (`current`, `path`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### unwatch

> **unwatch**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### watch

> **watch**: (`current`, `opts`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

###### debounceMs?

`number`

###### ignore?

`string`[]

###### path

`string`

###### recursive?

`boolean`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### writeBase64

> **writeBase64**: (`current`, `path`, `dataBase64`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### dataBase64

`string`

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### writeBytes

> **writeBytes**: (`current`, `path`, `data`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### data

`ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\>

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### writeText

> **writeText**: (`current`, `path`, `content`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### content

`string`

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>
