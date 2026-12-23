[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IUpdateState

# Interface: IUpdateState

Defined in: [lib/host/types.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L269)

跨宿主软件更新状态，不含敏感更新源凭据与内部路径

## Properties

### currentVersion

> **currentVersion**: `string`

Defined in: [lib/host/types.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L272)

***

### errorCode?

> `optional` **errorCode?**: `"check-failed"` \| `"download-failed"` \| `"not-ready"` \| `"install-failed"`

Defined in: [lib/host/types.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L276)

***

### progress?

> `optional` **progress?**: [`IUpdateProgress`](IUpdateProgress.md)

Defined in: [lib/host/types.ts:274](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L274)

***

### reason?

> `optional` **reason?**: `"not-enabled"` \| `"development"` \| `"portable"`

Defined in: [lib/host/types.ts:275](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L275)

***

### status

> **status**: `"error"` \| `"idle"` \| `"checking"` \| `"available"` \| `"up-to-date"` \| `"disabled"` \| `"downloading"` \| `"downloaded"` \| `"restarting"`

Defined in: [lib/host/types.ts:270](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L270)

***

### version?

> `optional` **version?**: `string`

Defined in: [lib/host/types.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L273)
