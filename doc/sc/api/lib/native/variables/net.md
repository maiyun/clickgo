[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / net

# Variable: net

> `const` **net**: `object`

Defined in: [lib/native.ts:1000](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1000)

原生网络（绕过 CORS 的 HTTP、流式上传下载、WebSocket 与 TCP）

## Type Declaration

### httpDownload

> **httpDownload**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### httpRequest

> **httpRequest**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### httpUpload

> **httpUpload**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### tcpClose

> **tcpClose**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### tcpConnect

> **tcpConnect**: (`current`, `addr`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### addr

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### tcpListen

> **tcpListen**: (`current`, `addr`) => `Promise`\<\{ `handleId`: `string`; `localAddr`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### addr

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; `localAddr`: `string`; \} \| `null`\>

### tcpWrite

> **tcpWrite**: (`current`, `handleId`, `text`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### text

`string`

#### Returns

`Promise`\<`boolean`\>

### wsClose

> **wsClose**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### wsConnect

> **wsConnect**: (`current`, `url`, `headers`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### url

`string`

##### headers?

`Record`\<`string`, `string`\> = `{}`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### wsSend

> **wsSend**: (`current`, `handleId`, `payload`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### payload

###### dataBase64?

`string`

###### text?

`string`

#### Returns

`Promise`\<`boolean`\>
