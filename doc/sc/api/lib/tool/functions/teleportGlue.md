[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / teleportGlue

# Function: teleportGlue()

> **teleportGlue**(`layout`, `formId?`): `string`

Defined in: [lib/tool.ts:216](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L216)

对 layout 的 teleport 做转义处理为 vue 识别的内容

## Parameters

### layout

`string`

要处理的窗体或控件的 layout

### formId?

`string`

指定静态 formId；留空时生成读取当前实例 formId 的动态绑定

## Returns

`string`
