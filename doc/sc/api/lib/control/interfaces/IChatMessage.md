[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatMessage

# Interface: IChatMessage

Defined in: [lib/control.ts:1991](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1991)

通用聊天消息项（覆盖人-人 IM、AI 对话与 AI 转人工混排）

## Properties

### actions?

> `optional` **actions?**: [`IChatSystemAction`](IChatSystemAction.md)[]

Defined in: [lib/control.ts:2036](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2036)

居中系统消息的行内动作

***

### attachments?

> `optional` **attachments?**: [`IChatAttachment`](IChatAttachment.md)[]

Defined in: [lib/control.ts:2013](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2013)

附带图片与文件附件列表

***

### collapsible?

> `optional` **collapsible?**: `boolean`

Defined in: [lib/control.ts:2015](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2015)

单条覆写是否允许超长自动折叠

***

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2001](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2001)

消息正文或 Markdown

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2040](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2040)

已格式化的成本文本

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2044](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2044)

透传给业务插槽或事件的自定义扩展数据

***

### error?

> `optional` **error?**: `object`

Defined in: [lib/control.ts:2026](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2026)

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

Defined in: [lib/control.ts:1993](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1993)

稳定唯一消息 ID

***

### incomplete?

> `optional` **incomplete?**: `object`

Defined in: [lib/control.ts:2021](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2021)

上游非正常结束/截断提示标签

#### label

> **label**: `string`

#### type?

> `optional` **type?**: `"danger"` \| `"info"` \| `"warning"`

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2017](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2017)

附着思考过程文本

***

### requestId?

> `optional` **requestId?**: `string`

Defined in: [lib/control.ts:2042](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2042)

请求追踪 ID

***

### sender?

> `optional` **sender?**: [`IChatSender`](IChatSender.md)

Defined in: [lib/control.ts:2003](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2003)

发送方信息

***

### showAvatar?

> `optional` **showAvatar?**: `boolean`

Defined in: [lib/control.ts:2005](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2005)

单条覆写是否显示头像

***

### showName?

> `optional` **showName?**: `boolean`

Defined in: [lib/control.ts:2007](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2007)

单条覆写是否显示昵称

***

### side

> **side**: `"center"` \| `"self"` \| `"peer"`

Defined in: [lib/control.ts:1995](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1995)

排列侧：self 右侧本人、peer 左侧对方/AI、center 居中系统提示

***

### status?

> `optional` **status?**: `"sending"` \| `"sent"` \| `"failed"`

Defined in: [lib/control.ts:2011](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2011)

消息发送状态：sending 发送中、sent 已发送、failed 发送失败

***

### time?

> `optional` **time?**: `string` \| `number`

Defined in: [lib/control.ts:2009](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2009)

发送时间（Unix 秒时间戳或已格式化字符串）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2038](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2038)

Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2019](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2019)

关联工具调用列表

***

### type?

> `optional` **type?**: `"error"` \| `"system"` \| `"text"` \| `"markdown"` \| `"tool"` \| `"reasoning"` \| `"custom"`

Defined in: [lib/control.ts:1997](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1997)

内容类型：text 纯文本、markdown 富文本、system 系统消息、tool 工具调用块、reasoning 独立思考块、error 错误诊断、custom 业务自定义插槽

***

### variant?

> `optional` **variant?**: `"flat"` \| `"bubble"`

Defined in: [lib/control.ts:1999](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1999)

单条展示形态覆写：bubble 气泡、flat 无气泡宽幅
