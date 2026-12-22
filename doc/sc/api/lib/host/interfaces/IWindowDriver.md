[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IWindowDriver

# Interface: IWindowDriver

Defined in: lib/host/types.ts:175

宿主窗口代理驱动（如 Native 无边框实体首窗）

## Methods

### close()

> **close**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:186

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### isManaged()

> **isManaged**(`findex`): `boolean`

Defined in: lib/host/types.ts:177

判断指定序号的窗体是否由外部宿主窗口代理

#### Parameters

##### findex

`number`

#### Returns

`boolean`

***

### isMax()?

> `optional` **isMax**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:188

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### max()

> **max**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:179

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### maximizable()

> **maximizable**(`current`, `val`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:184

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### val

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### min()

> **min**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:178

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### minSize()

> **minSize**(`current`, `width`, `height`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:183

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

#### Returns

`Promise`\<`boolean`\>

***

### on()

> **on**(`current`, `event`, `handler`, `formId?`): `void`

Defined in: lib/host/types.ts:189

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### event

`"close-request"` \| `"maximize"` \| `"unmaximize"`

##### handler

() => `void`

##### formId?

`string`

#### Returns

`void`

***

### restore()

> **restore**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:181

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### setTitle()?

> `optional` **setTitle**(`current`, `title`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:187

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### title

`string`

#### Returns

`Promise`\<`boolean`\>

***

### size()

> **size**(`current`, `width`, `height`, `center?`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:182

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

##### center?

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### startDragging()

> **startDragging**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:185

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### unmaximize()

> **unmaximize**(`current`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:180

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>
