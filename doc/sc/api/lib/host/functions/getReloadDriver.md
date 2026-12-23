[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getReloadDriver

# Function: getReloadDriver()

> **getReloadDriver**(): ((`ctx`) => `Promise`\<`boolean`\>) \| `null`

Defined in: [lib/host.ts:546](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L546)

**`Internal`**

读取已解析的应用重载驱动；仅独立网页默认支持刷新页面，多任务桌面须由宿主覆写以免误刷整个桌面

## Returns

((`ctx`) => `Promise`\<`boolean`\>) \| `null`
