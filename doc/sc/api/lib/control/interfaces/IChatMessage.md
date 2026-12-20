[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatMessage

# Interface: IChatMessage

Defined in: [lib/control.ts:2027](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2027)

通用聊天消息项（覆盖人-人 IM、AI 对话与 AI 转人工混排）

## Properties

### actions?

> `optional` **actions?**: [`IChatSystemAction`](IChatSystemAction.md)[]

Defined in: [lib/control.ts:2072](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2072)

居中系统消息的行内动作

***

### attachments?

> `optional` **attachments?**: [`IChatAttachment`](IChatAttachment.md)[]

Defined in: [lib/control.ts:2049](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2049)

附带图片与文件附件列表

***

### collapsible?

> `optional` **collapsible?**: `boolean`

Defined in: [lib/control.ts:2051](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2051)

单条覆写是否允许超长自动折叠

***

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2037](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2037)

消息正文或 Markdown

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2076](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2076)

已格式化的成本文本

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2080](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2080)

透传给业务插槽或事件的自定义扩展数据

***

### error?

> `optional` **error?**: `object`

Defined in: [lib/control.ts:2062](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2062)

错误或审核拦截诊断详情

#### code?

> `optional` **code?**: `string`

#### label?

> `optional` **label?**: `string`

#### message

> **message**: `string`

#### model?

> `optional` **model?**: `string`

#### moderated?

> `optional` **moderated?**: `boolean`

#### requestId?

> `optional` **requestId?**: `string`

#### status?

> `optional` **status?**: `string` \| `number`

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2029](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2029)

稳定唯一消息 ID

***

### incomplete?

> `optional` **incomplete?**: `object`

Defined in: [lib/control.ts:2057](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2057)

上游非正常结束/截断提示标签

#### label

> **label**: `string`

#### type?

> `optional` **type?**: `"danger"` \| `"info"` \| `"warning"`

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2053](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2053)

附着思考过程文本

***

### requestId?

> `optional` **requestId?**: `string`

Defined in: [lib/control.ts:2078](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2078)

请求追踪 ID

***

### sender?

> `optional` **sender?**: [`IChatSender`](IChatSender.md)

Defined in: [lib/control.ts:2039](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2039)

发送方信息

***

### showAvatar?

> `optional` **showAvatar?**: `boolean`

Defined in: [lib/control.ts:2041](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2041)

单条覆写是否显示头像

***

### showName?

> `optional` **showName?**: `boolean`

Defined in: [lib/control.ts:2043](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2043)

单条覆写是否显示昵称

***

### side

> **side**: `"center"` \| `"self"` \| `"peer"`

Defined in: [lib/control.ts:2031](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2031)

排列侧：self 右侧本人、peer 左侧对方/AI、center 居中系统提示

***

### status?

> `optional` **status?**: `"sending"` \| `"sent"` \| `"failed"`

Defined in: [lib/control.ts:2047](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2047)

消息发送状态：sending 发送中、sent 已发送、failed 发送失败

***

### time?

> `optional` **time?**: `string` \| `number`

Defined in: [lib/control.ts:2045](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2045)

发送时间（Unix 秒时间戳或已格式化字符串）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2074](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2074)

Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2055](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2055)

关联工具调用列表

***

### type?

> `optional` **type?**: `"error"` \| `"system"` \| `"text"` \| `"markdown"` \| `"tool"` \| `"reasoning"` \| `"custom"`

Defined in: [lib/control.ts:2033](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2033)

内容类型：text 纯文本、markdown 富文本、system 系统消息、tool 工具调用块、reasoning 独立思考块、error 错误诊断、custom 业务自定义插槽

***

### variant?

> `optional` **variant?**: `"flat"` \| `"bubble"`

Defined in: [lib/control.ts:2035](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2035)

单条展示形态覆写：bubble 气泡、flat 无气泡宽幅
