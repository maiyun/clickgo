[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / hasRenderableSlotNodes

# Function: hasRenderableSlotNodes()

> **hasRenderableSlotNodes**(`nodes`): `boolean`

Defined in: [lib/control.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L92)

递归判断插槽 VNode 列表是否包含可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本

## Parameters

### nodes

`unknown`[]

插槽返回的 VNode 列表

## Returns

`boolean`

是否存在至少一个可见节点
