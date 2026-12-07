[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / lang

# Variable: lang

> `const` **lang**: `object`

Defined in: [lib/tool.ts:750](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L750)

语言相关

## Type Declaration

### codes

> **codes**: `string`[]

语言代号

### getCodeByAccept

> **getCodeByAccept**: (`accept?`) => `string`

按 map 顺序匹配浏览器语言字符串，返回首个命中的语言码

#### Parameters

##### accept?

`string`

常用字符串，如 zh-cn，或包含 zh-cn 的字符串，默认取浏览器的语言

#### Returns

`string`

### getDirection

> **getDirection**: (`locale`) => `"ltr"` \| `"rtl"`

获取语言书写方向

#### Parameters

##### locale

`string`

ClickGo 语言代号或浏览器语言字符串

#### Returns

`"ltr"` \| `"rtl"`

### getTag

> **getTag**: (`locale`) => `string`

获取标准 HTML lang 标签

#### Parameters

##### locale

`string`

ClickGo 语言代号或浏览器语言字符串

#### Returns

`string`

### map

> **map**: `Record`\<`string`, `string`\>

浏览器常用映射为本语言

### names

> **names**: `string`[]

语言名称

### tags

> **tags**: `Record`\<`string`, `string`\>

语言代号对应的标准 HTML lang 标签
