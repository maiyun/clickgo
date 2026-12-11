文件选择组件。

### 参数

#### accept

`string[]` | `string`

接受的文件扩展名或 MIME 类型。设置扩展名（如 `['jpg', 'png']`）时，除用于系统选择框筛选外，还会自动校验所选文件扩展名（不区分大小写）。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### dir

`boolean` | `string`

是否选择目录，默认 false。

#### maxFileSize

`number` | `string`

单个文件最大字节数，默认 `0`（不限制）。

#### maxTotalSize

`number` | `string`

本次选中全部文件的总大小上限（字节），默认 `0`（不限制）。

#### maxCount

`number` | `string`

单次最多可选文件数量，默认 `0`（不限制）。

#### allowEmpty

`boolean` | `string`

是否允许选择 0 字节空文件，默认 `false`。

#### alert

`boolean` | `string`

校验不通过时是否自动弹出框架内置多语种 `warning` 提示，默认 `true`。

### 事件

#### change

`(files: File[]) => void`

文件选择且全部校验通过后触发。

#### reject

`(event: IFileRejectEvent) => void`

文件校验不通过时触发，携带 `code`（`'ext' | 'empty' | 'file_size' | 'total_size' | 'count'`）、`files`、`limit` 与 `message`。

### 示例

```xml
<file
    ref="file"
    :accept="['png', 'jpg', 'jpeg', 'webp', 'svg']"
    :max-file-size="2097152"
    :max-count="1"
    @change="onFileChange"
></file>
```
