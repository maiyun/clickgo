[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TDangerConfirmHandler

# Type Alias: TDangerConfirmHandler

> **TDangerConfirmHandler** = (`req`) => `boolean` \| `null` \| `undefined` \| `Promise`\<`boolean` \| `null` \| `undefined`\>

Defined in: [lib/automation/types.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L233)

高危控件确认处理器：返回 true 放行、false 拒绝；返回 null/undefined 时回退框架默认确认框

## Parameters

### req

[`IDangerConfirmRequest`](../interfaces/IDangerConfirmRequest.md)

## Returns

`boolean` \| `null` \| `undefined` \| `Promise`\<`boolean` \| `null` \| `undefined`\>
