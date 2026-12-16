[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / createDraft

# Function: createDraft()

> **createDraft**\<`T`\>(`initial`, `options?`): [`IDraft`](../interfaces/IDraft.md)\<`T`\>

Defined in: [lib/tool/draft.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L51)

创建一份带快照对比和一键回退的草稿状态
直接挂在 ClickGo Form/Panel 属性上即可随窗体 clone 隔离并参与响应式追踪，
搭配 `<floatbar :show="form.isDirty()">` 可自动实现“改动浮出、改回自动收起”。

## Type Parameters

### T

`T`

## Parameters

### initial

`T`

初始数据（内部自动深拷贝，后续修改入参不影响快照）

### options?

[`IDraftOptions`](../interfaces/IDraftOptions.md)\<`T`\> = `{}`

可选配置（忽略键列表或自定义相等判定）

## Returns

[`IDraft`](../interfaces/IDraft.md)\<`T`\>

可直接绑定与操作的草稿对象
