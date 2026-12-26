
quick-start.md
---

# 快速开始

## 安装

首先设置 ClickGo 模块的加载路径，然后使用 script 模块加载。

**index.html**

```html
<script type="importmap">
{
    "imports": {
        "clickgo": "https://cdn.jsdelivr.net/npm/clickgo@x.x.x/dist/index.js"
    }
}
</script>
<script type="module" src="index.js"></script>
```

也可以携带参数和全局变量。

```html
<script>
clickgo = {
    'config': {
        'cdn': 'https://cdn.jsdelivr.net',
    },
    'global': {},
};
</script>
```

**index.js**

```ts
import * as clickgo from 'clickgo';
class Boot extends clickgo.AbstractBoot {
    public async main(): Promise<void> {
        // --- 运行应用，例如运行一个 cga 文件 ---
        await clickgo.task.run(this._sysId, 'xxx.cga');
    }
}
clickgo.launcher(new Boot());
```

## Native 持久存储

App 使用 `native.storage` 或 `native.secret` 前，在 `config.json` 中设置固定 `id`，例如 `"id": "net.example.notepad"`。ID 应唯一，移动目录、改名或升级时保持不变；同一 ID 的多个实例共用存储，不同 ID 分开。

调用方式仍为 `clickgo.native.storage.set(this, 'preferences', value)`，无需 root。缺少或非法 ID 时读写返回 `false`；`secret.isAvailable(this)` 查询系统能力，不要求 ID。完整用法见 Demo 的 **Library native**。

## 代码提示

安装 ClickGo 模块后，即可获得代码提示。

```sh
$ npm i clickgo --save-dev
$ npm i jszip --save-dev
$ npm i vue --save-dev
```

## 注意

ClickGo 会自动加载 Vue、jszip 库，所以**请勿**在 HTML 中手动引用这些库的 JS 和 CSS 文件。

global-style.md
---

# 全局样式

## 变量

ClickGo 使用 CSS 变量来控制全局样式和主题。这些变量通常定义在 `#cg-wrap` 下。

### 基础颜色

- `--cg`: 主题色
- `--cg-hover`: 主题色悬停状态
- `--cg-active`: 主题色激活状态
- `--cg-focus`: 主题色焦点状态
- `--cg-disabled`: 主题色禁用状态
- `--cg-bg`: 主题色浅色背景

### 状态颜色

- `--success`: 成功颜色
- `--info`: 信息颜色
- `--warning`: 警告颜色
- `--danger`: 危险颜色
- 各状态颜色均有对应的 `-hover`、`-active`、`-focus`、`-disabled` 和 `-bg` 变体。

### 控件通用颜色

- `--g-color`: 默认文字颜色
- `--g-background`: 默认背景颜色
- `--g-border-color`: 默认边框颜色
- `--g-plain-color`: 朴素/轻量文字颜色
- `--g-plain-background`: 朴素/轻量背景颜色
- `--g-plain-border-color`: 朴素/轻量边框颜色

### 布局与间距

- `--g-padding`: 标准内边距
- `--g-padding-s`: 小内边距
- `--g-padding-xs`: 超小内边距
- `--g-padding-l`: 大内边距
- `--g-padding-xl`: 超大内边距
- `--g-margin`: 标准外边距

### 圆角

- `--g-radius`: 标准圆角
- `--g-radius-l`: 较大圆角
- `--g-radius-xl`: 超大圆角

### 字号

- `--g-size`: 标准字号
- `--g-size-xs`: 超小字号
- `--g-size-m`: 中等字号
- `--g-size-l`: 较大字号
- `--g-size-xl`: 大字号
- `--g-size-xxl`: 超大字号

### 控件尺寸

- `--g-control`: 标准控件尺寸（如 check、radio 的宽度）
- `--g-control-m`: 中等控件尺寸
- `--g-control-l`: 较大控件尺寸

### 其他

- `--g-family`: 字体族
- `--g-line`: 行高
- `--g-cubic`: 全局贝塞尔缓动函数
- `--g-transition`: 全局过渡动画
- `--g-pure`: 纯底色（通常为白色或极浅色）
- `--face`: 表面颜色
- `--g-shadow`: 阴影

## 属性选择器

- `[data-cg-disabled]`: 禁用状态，会自动设置 `cursor: not-allowed;`。

host.md
---

# 多宿主抽象与自定义宿主接入（Host Provider）

同一份 `.cga` 应用可无缝运行于三种宿主形态，业务代码只需调用统一的 ClickGo 标准 API，无需按宿主写分支：

- **`standalone`（独立网页）**：未挂载系统任务栏（`systemTask`）且非 Native 时自动推导，默认浏览器驱动（`localStorage`、OPFS `/appdata/`、`/mounted/webfile/`、按需懒加载 SQLite WASM `clickgo.db`、浏览器剪贴板、页内通知、新标签外链），`themePolicy` 为 `global`。
- **`native`（ClickGo Native 桌面壳）**：检测到宿主注入的桥接环境时自动装配，无缝衔接本机 JSON 存储、系统密钥链、本机 `/storage/` 磁盘与 `/appdata/` 沙盒目录、原生文件框、内置 SQLite、系统剪贴板/通知/托盘与无边框首窗代理；单应用默认 `themePolicy: 'global'`，若同时挂载了 `systemTask` 自动升级为 `task-only`。
- **`desktop`（挂载系统任务栏的多任务桌面 / WebOS，如 MAIYUN.RUN）**：只要运行了系统任务栏（`clickgo.task.setSystem`），无需额外声明即自动推导为 `mode: 'desktop'`、`themePolicy: 'task-only'` 且 `host.can('tray') === true`；完整 WebOS 宿主的 `AbstractBoot` 还可调用 `clickgo.host.register(this._sysId, provider)` 按域覆写云端驱动，并可显式锁定 `mode`/`themePolicy`（传 `null` 恢复动态推导）。

## 统一路径契约

ClickGo 全程只有一套标准虚拟路径，业务代码不得手拼 `/storage` 前缀或写平台盘符兜底：

| 根路径 | 语义与权限 |
|---|---|
| `/clickgo/` | 框架系统只读资源 |
| `/package/` | 当前 `.cga` 包内只读资源 |
| `/current/` | 当前应用运行目录软链 |
| `/storage/` | **真实本机磁盘**（仅 Native 可用，`host.can('fs.storage')` 为 `true`；纯网页与网页版 WebOS 下不可用，不允许外部宿主覆写） |
| `/appdata/` | **应用专属持久化目录**（按 `config.id` 隔离，无需用户授权弹窗，适合二进制缓存、图片、项目历史等；独立网页直通 OPFS、Native 走本地沙盒 `<appDataDir>/appdata/<appId>/`、WebOS 可经 `host.register(..., { appdata })` 覆写到云端） |
| `/mounted/<name>/` | **所有云端网盘、应用商店只读资源与第三方存储挂载点**（通过 `clickgo.fs.mount(sysId, name, handler)` 注册；`sysId` 挂载支持 `'protected': true` 防非系统卸载与 `'publicRead': true` 免权限只读；独立网页文件框自动使用受保护的 `/mounted/webfile/`） |

## 跨宿主统一 API 对照

| 能力域 | 业务统一入口 | 能力探测 | 说明 |
|---|---|---|---|
| 应用级 KV 存储 | `clickgo.storage.get/set/remove/keys/list` | `host.can('storage')` | 全异步，按 `config.id` 隔离（缺省回退任务路径） |
| 应用私有目录 | `clickgo.fs.*('/appdata/...')` | `host.can('fs.appdata')` | 按 `config.id` 隔离、免弹窗；Web 走 OPFS（无降级），Native 走本机沙盒，WebOS 可覆写 |
| 加密密钥 | `clickgo.secret.isAvailable/get/set/remove` | `host.can('secret')` | 强依赖 `config.id`，宿主不支持时不回退明文 |
| 文件选择/保存框 | `clickgo.fs.openDialog` / `saveDialog` | `host.can('dialog.open' \| 'dialog.save')` | 返回完整标准 VFS 路径并自动授予调用任务单文件读写权限 |
| 外部打开文件 | `onOpenFiles(paths, info)` | — | `Boot` / `AbstractApp` / `AbstractForm` 统一接收完整标准 VFS 路径 |
| 数据库 | `clickgo.db.openApp/openFile/execute/query/close` | `host.can('db')` | Native 为内置 SQLite；独立网页默认在首次 `openApp` 时按需懒加载 `@sqlite.org/sqlite-wasm`（OPFS `opfs-sahpool` VFS，零主包开销、无需 COOP/COEP）；WebOS 可接云端库 |
| 系统交互 | `clickgo.system.clipboard` / `notify` / `openUrl` / `reload` | `host.can('clipboard' \| 'notify' \| 'openUrl')` | 自动路由至原生、浏览器或 WebOS 自定义实现；`reload` 在独立网页刷新页面、在 WebOS 仅由宿主重启单应用 |
| 应用更新 | `clickgo.system.update.{prompt, check, download, install, getState, onState}` | `host.can('update', this)` | Native 自动桥接 Rust 更新器（整包 + `.cga` 热更）；独立网页默认内置读取 `config.json` 中 `update` 指向的标准 `latest.json` 并刷新页面（零额外代码，也可经 `host.createWebUpdateDriver` 覆写调试地址）；业务直接调 `system.update.prompt(this, { automatic, beforeInstall, onStatus })` 即可复用框架内置 16 语种更新交互弹窗；WebOS 经 `host.register({ update })` 接管并复用 `clickgo.tool.parseUpdateFeed` / `isNewerVersion` |
| 自启设置 | `clickgo.system.autostart.get/set` | `host.can('autostart')` | Native 为系统开机自启，WebOS 可接管为登录桌面后自动启动，独立网页默认不可用 |
| 宿主统一身份 | `clickgo.host.auth.getProvider/getSession/request` | `host.can('auth')` | WebOS 接管平台账号体系，按可信 `appId` 颁发一次性授权码/应用票据，并通过 `onAuthChanged` 广播登录/切号/登出 |
| 宿主扩展服务 | `clickgo.host.hasService/listServices/invokeService` | `host.hasService(ns)` | WebOS 按命名空间扩展平台特有服务（如支付、配额），事件经 `onHostServiceEvent` 投递 |
| 托盘 | `clickgo.task.createTray/updateTray/removeTray` | `host.can('tray')` | 存在外部托盘驱动或已挂载系统任务栏（`systemTask`）时为 `true`；任务栏卸载/替换期间应用已注册托盘保持保留 |
| 强宿主专属能力 | `clickgo.native.*` | `host.can('mcp' \| 'net.raw')` | 仅在能力为 `true` 时展示对应入口 |

## WebOS / 自定义桌面宿主接入指南

宿主的 `AbstractBoot.main()` 在启动任何应用前，按需挂载云盘并注册宿主驱动（仅系统级 `this._sysId` 允许调用，普通应用调用将被拒绝）：

```ts
import * as clickgo from 'clickgo';

class WebOsBoot extends clickgo.AbstractBoot {

    public async main(): Promise<void> {
        const sysId = this._sysId;

        // 1. 挂载用户云盘（可读写）与商店只读应用源（均设 protected 防非 sysId 卸载）
        clickgo.fs.mount(sysId, 'cloud', { ...cloudMountHandler, 'protected': true });
        clickgo.fs.mount(sysId, 'store', { ...storeReadOnlyHandler, 'protected': true });

        // 2. 注册宿主驱动（仅覆写需要接管的域，其余保留默认）
        clickgo.host.register(sysId, {
            // 挂载 systemTask 后会自动推导为 desktop / task-only；
            // WebOS 显式传入 mode:'desktop'（或 themePolicy:'task-only'）可在任务栏崩溃重启间隙仍锁住主题隔离
            'mode': 'desktop',
            'storage': cloudKvDriver,
            'appdata': cloudAppDataDriver,
            'secret': cloudVaultDriver,
            'fileDialog': {
                open: async (ctx, options) => openWebOsFilePicker(ctx, options),
                save: async (ctx, options) => openWebOsSavePicker(ctx, options),
            },
            'db': cloudDbDriver,
            'auth': {
                'provider': 'byterun',
                getSession: async (ctx) => getCurrentUserSession(ctx),
                requestAuth: async (ctx, options) => issueAppScopedAuthGrant(ctx, options),
            },
            'services': {
                'maiyun.pay': async (ctx, action, payload) => handlePayService(ctx, action, payload),
            },
            'update': webOsUpdateDriver,
            'autostart': webOsAutostartDriver,
            reload: async (ctx) => restartSingleAppTask(ctx),
            'notify': webOsNotificationCenterDriver,
            'permission': webOsPermissionModalDriver,
            // 不覆盖 window => 所有 Form 自动走多窗口桌面管理（最小化到任务栏、吸附、安全区）
        });

        // 3. 设置桌面全局主题与系统亮暗态
        await clickgo.theme.setGlobal('/clickgo/theme/modern-dark', sysId);
        clickgo.host.setColorScheme(sysId, 'dark');
    }

}
```

### 宿主统一身份、扩展服务与账号切换重置

- **业务侧接入统一身份**：业务应用先通过 `clickgo.host.can('auth') && clickgo.host.auth.getProvider() === '<期望标识>'` 判断当前宿主是否使用匹配账号体系；匹配时用 `host.auth.getSession(this)` 查询非敏感状态，用 `host.auth.request(this, { interactive: true })` 请宿主弹出登录窗或按可信 `ctx.appId` 静默换取一次性授权码 `code` 再交由业务自有后端鉴权（独立网页或非匹配宿主则走业务自身登录流程；自有独立账号体系的应用无需调用 `host.auth`）。
- **账号登录、切换与退出登录**：
  - 宿主在用户登录/切换账号/退出时，可直接调用 `await clickgo.fs.unmount('cloud', this._sysId)` **静默卸载**旧云盘（传 `sysId` 自动跳过确认弹窗），再按新用户身份 `clickgo.fs.mount(this._sysId, 'cloud', newHandler)` 重新挂载；
  - `storage`、`appdata`、`secret`、`db` 等驱动可直接再次调用 `clickgo.host.register(this._sysId, { ... })` 热替换，或在驱动内部动态读取当前用户态；
  - 完成后调用 `await clickgo.host.auth.notifyChanged(this._sysId, newSession)` 向所有运行中的 `App` / `Form` 广播 `onAuthChanged(session)`，让应用同步刷新或清理旧账号界面状态。
- **平台扩展服务**：宿主可在 `host.register(sysId, { 'services': { '<ns>': handler } })` 注册自定义服务（传 `null` 注销），并通过 `clickgo.host.emitServiceEvent(sysId, ns, event, data, targetTaskId?)` 触发应用侧 `onHostServiceEvent(service, event, data)`。

### 双击文件启动应用与向运行中应用投递文件

- **启动新任务并打开文件**：直接通过 `clickgo.task.run` 的 `openFiles` 选项传入标准 VFS 路径，框架会在 `main()` 前自动授予单文件读写权限（只读可设 `openFilesAccess: 'r'`），并在 `main()` 完成后投递 `onOpenFiles`：
  ```ts
  await clickgo.task.run(this._sysId, '/mounted/apps/notepad.cga', {
      'openFiles': ['/mounted/cloud/Docs/readme.txt'],
  });
  ```
- **向已运行任务投递文件**：调用 `clickgo.host.dispatchOpenFiles(this._sysId, paths, { 'requestId': id, 'source': 'host' }, targetTaskId)`（默认授予单文件 `'w'` 权限，只读场景传第五参数 `'r'`）。

### 主题隔离与系统亮暗联动

- **应用侧统一入口 `clickgo.theme.applyMode(this, mode, { light, dark })`**：
  - `mode` 为 `'system' | 'light' | 'dark'`，`light`/`dark` 为主题路径/对象或 `null`（默认无主题包基础皮肤）。
  - 在独占宿主（`themePolicy: 'global'`）下：`'system'` 按 `dom.is.dark` 加载 `light` 或 `dark` 并应用全局；传 `null` 则 `clearGlobal`。
  - 在 WebOS 多应用宿主（`themePolicy: 'task-only'`）下：`'system'` **无条件执行 `theme.clear(this)`**，直接继承 WebOS 当前主题（无论 WebOS 使用任何主题包还是默认无主题包基础皮肤）；仅当用户显式选 `'light'` / `'dark'` 时才在本任务内替换加载应用自带主题（清除旧样式防叠加，不污染桌面与其他应用）。
- **`themePolicy: 'task-only'`**（`desktop` 模式默认）：
  - 只有 `sysId` 调用 `theme.setGlobal` / `theme.setMain` 会修改整个桌面；
  - 普通应用调用 `theme.setGlobal(theme, this)` 自动转为仅替换本任务自定义主题，调用 `theme.setMain(color, hue, this)` 仅作用于本任务容器。
- **`host.setColorScheme(sysId, scheme)`**：
  - 对运行在 WebOS 内的应用而言，WebOS 本身就是其“系统”。WebOS 切换主题时调用 `host.setColorScheme(sysId, 'light' | 'dark' | 'system')` 更新 `clickgo.dom.is.dark`：
    - `'light'` / `'dark'`：立即驱动所有监听 `dom.is.dark` 的应用同步变色，不再被操作系统亮暗覆盖；
    - `'system'`：恢复跟随浏览器/操作系统的 `prefers-color-scheme`。

### 系统任务栏（`systemTask`）动态挂载、替换与卸载

- **动态挂载**：运行中后挂载系统任务栏（`task.setSystem`）会立即让 `host.can('tray')` 变为 `true`，未显式覆写时 `mode` / `themePolicy` 自动切换为 `desktop` / `task-only`；新任务栏挂载后调用 `task.getTrayList(this)` 即可承接之前已注册的全部应用托盘。
- **动态替换**：新任务栏直接调用 `task.setSystem` 即可原子接管（不经过空窗态），旧任务栏自动失去尺寸监听、托盘权限与事件投递，且旧任务栏后续结束不会清除新任务栏状态。
- **关闭 / 卸载与重启**：任务栏窗体开始关闭或 `task.end` 结束时即刻解除 `systemTask`（早于 `taskEnded` 事件），最小化窗口自动移交兜底栏、应用已注册托盘保留待新任务栏接管、`host.can('tray')` 实时回到 `false`；若切回 `global` 策略，此前在 `task-only` 下设置过自定主题/主色的任务再调用 `setGlobal` / `clearGlobal` / `setMain` 会自动清理旧任务级覆盖，避免高优先级样式残留。WebOS 若希望任务栏崩溃重启的短间隙内禁止后台应用修改全局主题，在 `Boot` 启动时显式注册 `themePolicy: 'task-only'` 或 `mode: 'desktop'` 即可。

commands.md
---

# 通用命令

通过 `clickgo.command` 注册业务动作，按钮、菜单、快捷键、浏览器代理和 Native MCP 共用同一执行函数。

## 声明与执行

Form/Panel 在 `onMounted` 中注册；应用级命令用 AbstractApp 或 taskId 注册。名称在同一 App 内唯一，多文档命令用名称或参数明确目标。Form 关闭、Panel 卸载或 App 退出时自动移除所属命令，并取消在途调用。

```ts
import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public count = 0;

    /** --- 注册业务命令 --- */
    public onMounted(): void {
        const registered = clickgo.command.register<{ 'amount': number; }>(this, {
            'name': 'counter.add',
            'title': 'Add to counter',
            'description': 'Increase the counter by amount and return its updated value.',
            'inputSchema': {
                'type': 'object',
                'properties': { 'amount': { 'type': 'integer', 'minimum': 1, 'maximum': 10 } },
                'required': ['amount'],
                'additionalProperties': false,
            },
            'exposed': true,
            'execute': (args) => {
                this.count += args['amount'];
                return clickgo.command.success({ 'count': this.count });
            },
        });
        if (!registered) {
            // --- 名称重复、实例已销毁或 schema 不受支持时注册失败 ---
            return;
        }
    }

    /** --- 按钮、菜单及快捷键共用此入口 --- */
    public add(): Promise<clickgo.command.TResult> {
        return clickgo.command.execute(this, 'counter.add', { 'amount': 1 });
    }

}
```

按钮绑定 `@click="add"`，菜单绑定同一方法；快捷键沿用 `menulist-item.alt`。命令标题和说明遵循应用语言机制。名称为 1–128 个 ASCII 字母、数字、下划线、点或连字符，description 不可为空；`register()` 返回是否成功。

| 声明项 | 行为 |
|---|---|
| `exposed` | 默认 false；true 允许代理发现和执行，业务鉴权仍由执行函数负责 |
| `enabled` | 每次执行检查；回调返回 true、false 或不可用原因。窗口隐藏或模态状态不会自动禁用命令 |
| `permissions` | 检查已取得的 ClickGo 权限，不弹授权窗口 |
| `concurrent` | 默认拒绝同一命令并发；设 true 才允许，不同命令的共享资源互斥由业务负责 |
| `outputSchema` | 可选，校验成功返回的数据 |
| `annotations` | 描述只读、破坏性、幂等等行为；仅供客户端参考，不代替确认或授权 |

`list(this)` 返回命令元数据及 enabled、disabledReason、running 快照；需要时重新读取。临时命令可用 `unregister(this, name)` 或 `clear(this)` 移除。全部声明项见 [IDefinition](api/lib/command/interfaces/IDefinition.md)。

## 参数与结果

- `inputSchema` 根类型必须为 object；空参数用 `{ 'type': 'object', 'additionalProperties': false }`。`outputSchema` 可指定受支持的 JSON 类型。
- 支持 JSON Schema 2020-12 的子集，字段见 [ISchema](api/lib/command/interfaces/ISchema.md)。不支持 format、远程引用、数组形式的 type 等未列出的规则；用 anyOf 表达多种类型。`$ref` 仅支持当前 schema 内的 JSON Pointer，递归必须推进到子数据。
- 不转换类型、不补默认值、不删除额外字段。输入、输出和 schema 必须为普通 JSON 数据，拒绝 undefined、非有限数字、稀疏数组、类实例、getter 和循环数据；嵌套深度最多 64。字符串长度按 Unicode 码点计算，pattern 使用 Unicode 模式。
- 执行回调返回 `success(data)` 或 `failure(code, message)`，无数据时传 null。结果为 `{ ok: true, data }` 或 `{ ok: false, error: { code, message } }`。
- 框架错误码：not-found、invalid-input、invalid-output、unavailable、permission-denied、cancelled、execution-failed。业务错误码保留；异常不会向代理公开堆栈或内部路径。

`execute(this, name, args, { 'signal': signal })` 支持取消；执行回调通过第二个参数 `context.signal` 配合停止。取消不回滚已发生的修改，忽略 signal 的业务仍可继续，执行占用在回调实际结束后释放。context 包含 taskId、formId、panelId 和 source；source 的 user/agent 仅用于记录，不能作为授权凭据。

## 原生导出文件

应用将内置导出器生成的 Blob 交给 `context.createFile(blob, { fileName, mimeType? })`，再用 `success(data, [file])` 明确交付。框架不重新绘制文件，也不读取本机路径。示例使用文本，实际应用传入自己的 JPG、PDF 等成品 Blob：

```ts
clickgo.command.register(this, {
    'name': 'document.export', 'description': 'Export the current document as text.',
    'inputSchema': { 'type': 'object', 'additionalProperties': false },
    'exposed': true,
    'execute': (_args, context) => {
        const blob = new Blob(['Example text\n'], { 'type': 'text/plain' });
        const file = context.createFile(blob, { 'fileName': 'example.txt' });
        return file === false ? clickgo.command.failure('export-failed', 'Could not retain the file')
            : clickgo.command.success({ 'format': 'txt' }, [file]);
    },
});
```

- 成功结果的 `files` 位于 `data` 外，不参与 `outputSchema` 校验。元数据包含文件名、MIME、原始字节数、有效期、URI、`readCommand` 和 `readChunkSize`；框架使用自己的快照，拒绝伪造、重复或跨 App 句柄。
- 文件保留 10 分钟，随所属 Panel、Form 或 App 销毁/`clear()` 释放。只允许执行中的 context 创建文件；失败、取消、无效输出或未放入结果的文件自动释放。私有命令的文件不会向代理公开。
- 每个 App 最多保留 8 份、合计 128 MiB，单文件最多 64 MiB；参数、容量或计时器不可用时 `createFile()` 返回 false，不自动淘汰尚未取走的文件。
- 应用可用 `releaseFile(this, fileId)` 主动释放旧缓存；Form/Panel 只能管理自身范围，App 可管理整个 App。释放不删除磁盘文件，客户端之后无法再读取该句柄。Demo 在新文件准备好后释放同 Form 的上一次导出，避免连续导出占满缓存。
- App 首次通过公开命令交付文件后，框架为该 App 自动注册保留命令名 `clickgo.file.read`；它不是 `clickgo.file` 库，也不会为每个 App 启动 MCP 服务。应用不能注册同名命令。JS 和 WebMCP 按元数据调用它，传 `fileId`、`offset`（默认 0）、`length`（默认 49152，最多 393216）读取；每段返回 `file`、`offset`、`nextOffset`、`encoding: base64`、`data`。逐段解码再拼接字节，直到 nextOffset 为 null，避免将二进制输出到对话。
- 文件按 `taskId + fileId` 隔离；`fileId` 使用 UUID，但不承担跨 App 授权。应用内 `command.execute(this, 'clickgo.file.read', args)` 从 this 取得 taskId；网页公开入口和外部 MCP 调用须提供目标 taskId。
- Native 的 HTTP/stdio MCP 将同一结果转换为标准 `resource_link`；客户端使用 `resources/read` 获取原文件。URI 为 `clickgo-file:///task/{taskId}/{fileId}`，不是可公网访问的下载地址；不支持资源读取的客户端仍可调用公开的分段命令。缺少浏览器下载事件不代表生成失败。

在 Demo 的 **MCP demo** 中打开 **Command palette**，选择 **Export counter as text** 并执行，可查看导出文件句柄。

## 浏览器代理与 WebMCP

框架自动发布 `window['clickgo']['command']`，不需要业务另建桥接文件，也不依赖 WebMCP。代理按以下顺序调用：

```js
const api = window['clickgo']['command'];
const apps = api.listTasks();
// --- 按用户目标选择 App，多项匹配时先澄清 ---
const matches = apps.filter(item => item.name === 'Your app');
if (matches.length === 1) {
    const app = matches[0];
    const commands = api.list(app.id);
    const command = commands.find(item => item.name === 'counter.add');
    if (command?.enabled) {
        const result = await api.execute(app.id, command.name, { 'amount': 2 });
        // --- 按 result.ok 处理成功或失败 ---
    }
}
```

`listTasks()` 返回 App 的 id、name；`list(taskId)` 仅返回公开命令，含 description、inputSchema 和当前状态。taskId 是运行中的 App 实例 ID，重启后重新获取；不同 App 可有同名命令。参数按 inputSchema 构造，禁用时查看 disabledReason，不自动重试修改操作。网页 execute 使用代理入口，不能执行未公开命令。

框架内的适配器用 `executeAgent(taskId, name, args)`；普通界面用 `execute(this, name, args)`，可调用内部命令。只有模块需要长期绑定一个 App 时才使用 `createBridge(this)`，获得该 App 的公开 list()/execute() 接口。

WebMCP 可用时框架自动发布公开命令，无需连接按钮。通过 `await getAgentInfo(this)` 取得快照，检查 null/false 后读取 webMcp：

| 字段或事件 | 含义 |
|---|---|
| `status` | 页面级 unsupported/ready，与 App 数量及工具注册是否成功无关 |
| `registrationStatus` | 工具发布诊断：idle/registering/ready/failed；浏览器不支持时为 null |
| `publishedTaskIds` | 已完成工具发布的 App ID |
| `onWebMcpStatusChanged(status)` | Boot、App、Form 接收同一页面级状态，无 taskId、无需 root |

界面先读一次快照，再通过事件更新，无需轮询。事件不回放历史，App 命令变化或发布失败不触发该事件。

公开命令注册或移除时框架自动同步，通常无需调用 `connectWebMcp(this)`。仅在发布失败需重试、主动撤销后需恢复，或浏览器稍后才提供 WebMCP 接口时调用；同一浏览器接口下保留已发布工具，只补齐缺失项，不重置 App 的命令或业务状态。发布失败返回 false。

`disconnectWebMcp(this)` 撤销当前 App 工具，不改变页面状态，之后注册公开命令仍会自动发布。WebMCP 不支持或发布失败时，网页 JS 入口仍可使用。

## 自动生成 AI 接入说明

业务 Form 可直接打开框架内置的 AI 接入说明。可选的 `instructions` 是交给智能体的业务操作指引，将追加到通用说明中。

```ts
await clickgo.command.showAgentGuide(this, {
    'instructions': 'Read the current document before editing it.',
});
```

窗口按当前环境展示接入方式和应用已公开的命令数，支持预览、复制完整说明，也可打开仅显示公开命令的命令面板。自定义界面可直接获取说明文本：

```ts
const guide = await clickgo.command.getAgentGuide(this);
if (guide === null || guide === false) {
    return;
}
this.agentGuide = guide;
```

说明包含当前可用入口；Native 环境还提供 stdio 配置、CLI 帮助入口及启动要求，不写死临时 ID 或命令清单。`getAgentInfo(this)` 返回结构化快照；目标 App 退出返回 null，无权限导出凭据返回 false。这两个方法不启用 MCP、不启动 GUI、不执行业务命令；软件迁移或重装后重新生成说明。

网页入口也提供 `await api.getAgentGuide()` 和 `await api.getAgentInfo()`。默认及网页公开入口都不导出 HTTP 凭据；App 显式传 `{ 'includeMcpCredentials': true }` 才可导出，且必须有 root 权限。带凭据的说明只供用户授权的连接使用，不写日志或公开发布，重启后重新生成。

页面上的说明只是发现提示；直接调用 JS 仍要求代理具备页面 JavaScript 执行能力。只支持点击和输入的代理使用正常界面。可选调试入口 `await clickgo.command.showPalette(this)` 展示命令、JSON 参数和结果；传 `{ 'exposedOnly': true }` 时仅展示公开命令并按代理执行。面板中的“生成测试参数”按所选命令的输入规则填入可编辑的 JSON；点击“执行”才会调用命令。

## Native MCP 接入边界

Native 宿主（ClickGo Native v4，Rust + Tauri v2）在 `manifest.json` 的 `mcp` 字段启用本地 MCP 服务并托管权限收口，App 只需注册公开命令即可，无需自行实现 MCP 路由：

| 入口 | 接入方式 |
|---|---|
| HTTP MCP | 使用宿主本机回环 Streamable HTTP URL 与 `Authorization: Bearer <token>` |
| stdio MCP | AI 客户端启动软件自身可执行文件，args 为 `["--mcp"]` |
| CLI | 软件自身可执行文件加 `--cli --help`，按帮助发现和执行命令 |

MCP 调用顺序为 `clickgo_list_apps` → `clickgo_list_commands` → `clickgo_execute_command`（或宿主注册的自定义 Rust MCP 工具）。把所选 App 的 id 原样作为 taskId，读取命令 schema 和 enabled 状态后再执行。多个 App 时明确目标，有歧义先询问；重启后重新发现 ID。

App 读取本机 HTTP MCP 连接信息用 `await clickgo.native.getMcpInfo(this)`，需 `root` 权限且受宿主 `manifest.json` 权限天花板约束；未启用为 `null`，权限拒绝为 `false`。云端 AI 不能直接访问用户电脑的本机回环服务，需要本地客户端接入。

完整宿主与客户端配置见 [ClickGo Native 文档](https://github.com/maiyun/clickgo-native/blob/master/doc/README.sc.md)。Demo → MCP demo 展示代理对计数器的读取、修改和文件导出。

automation.md
---

# UI 自动化与语义标注

通过 `clickgo.automation` 与模板语义属性，为 ClickGo 应用提供面向 AI 智能体与外部 MCP 的可控 UI 感知、虚拟指针操作与窗体截屏能力。

## 语义标注属性

`clickgo.automation` 采用显式白名单机制：**仅扫描标注了 `ai-name`（或 `data-cg-ai-name`）的可见控件**，未标注控件不会出现在快照中，也无法被自动化操作。

| 属性 | 说明 |
|---|---|
| `ai-name` / `data-cg-ai-name` | 控件在当前视图中的稳定语义名称，供 `snapshot()` 导出与 `act()` 定位 |
| `ai-desc` / `data-cg-ai-desc` | 可选语义补充说明，帮助模型理解控件用途与约束 |
| `ai-danger` / `data-cg-ai-danger` | 高危操作标记；可无值或填自定义警示文案。命中后保持目标控件红色高亮，优先交由已注册的内联确认处理器（如 `<chat>` 底部确认卡片），未承接时回退系统高危确认框（`#cg-confirm`），经真实用户确认后才执行 |
| `data-cg-automation-ignore` | 标记在容器或其自身上，将该子树完全排除出快照与截屏 |

```xml
<text ai-name="Keyword Search" ai-desc="Filter records by keyword" v-model="keyword" />
<text ai-name="API Token" type="password" v-model="secret" />
<select ai-name="Region" :data="regions" v-model="region" />
<button ai-name="Purge Cache" ai-danger="This will purge all cached data." @click="purge">Purge</button>
```

- **密码框自动脱敏**：`type="password"` 的输入框在 `snapshot()` 中仅返回掩码（如 `***`），在 `capture()` 截屏中仅绘制圆点占位，不会泄露明文。
- **活动 Panel 自动穿透**：`snapshot()` 会自动遍历目标 Form 及其所有当前激活的嵌套 Panel，自动忽略隐藏或被缓存的历史 Panel，并为每个节点附带 `panelId`、`panelPath` 与确定性 `ref`（如 `e1`）。
- **导航树 `<nav>` 与 `<nav-item>`**：
  - 推荐直接在 `<nav ai-name="Main Nav">` 上标注一次即可覆盖整棵菜单树；叶子项总数 ≤ 100 时快照直接导出全部叶子项（`value` 为 `overName`，`label` 为 `分组 / 子项` 完整路径）；
  - 叶子项总数 > 100 时自动降级为**可见层级渐进模式**：仅导出顶层与已展开分组内的可见项，分组带 `(collapsed, N items)` / `(expanded)` 状态标注；
  - `act` 对 `<nav>` 只需传单值 `value`（自动匹配路由名、菜单标题或完整路径，无需额外传 `action` 或 `label`）：命中叶子项时若小屏抽屉收起或父分组折叠，会先自动打开抽屉并逐层移动虚拟指针点击展开父分组，再点击目标叶子项；命中分组项时点击切换展开/折叠；
  - 单独标注 `<nav-item ai-name="...">` 同样支持（折叠父分组内的隐藏子项不会暴露为顶层散落节点）。
- **弹出菜单与顶栏菜单（`<link #pop>` / `<button #pop>` / `<menu-item>` / `<menu>`）**：
  - 在触发控件 `<link ai-name="...">`、`<button ai-name="...">`、`<menu-item ai-name="...">` 或整条顶栏 `<menu ai-name="...">` 上标注后，`snapshot()` 会自动穿透 `<teleport to="system">` 读取 `#pop` 内的 `<menulist-item>` 树（含嵌套子菜单路径如 `File / Export / Export JSON`，自动过滤禁用项，高危项附带 `[danger]` 提示）；
  - `act()` 传入 `value`（匹配菜单项 `ai-name`、`label` 或完整路径）后，虚拟指针自动移动到对应触发控件点击展开浮层、逐层展开子菜单并指向目标 `<menulist-item>`；若目标菜单项或触发器标有 `ai-danger`，弹出层保持打开且目标菜单项红色高亮，经真人确认后才点击（取消或按 `Esc` 时自动收起浮层并中止）；不传 `value` 时按普通点击处理。
- **表单与列表交互控件**：原生覆盖 `text`（含密码脱敏）、`number`（自动触发范围校验）、`slider`（自动按步长对齐）、`select`（展开下拉列表并平滑滚动定位选项后点击、含多选/远程搜索）、`levelselect`（逐层展开、滚动点选或按 `/` 路径与清空）、`date`（支持日期/时间串、时间戳与清空）、`daterange`（7 项内置快捷区间自动展开面板点击快捷按钮，同时支持起止日期范围与清空）、`page`（支持页码、`next`/`prev`/`first`/`last` 与 `count:<N>`）、`colorist`、`mdeditor`、`switch`、`check`、`radio`、`tab`（指针精准指向目标页签头）、`accordion-item`、`button`、`link`、`table`（只读摘要）。

## 自动暴露为命令（WebMCP / Native MCP）

应用挂载任意带 `ai-name` / `data-cg-ai-name` 的语义控件后，框架自动为该 `taskId` 在 `clickgo.command` 下注册 5 个保留命令，无需业务重复注册，WebMCP、Native MCP 与 `window.clickgo.command` 自动复用同一出口：

| 保留命令 | 作用 |
|---|---|
| `clickgo.ui.start` | 显式启动可视化自动化会话（显示虚拟指针与顶部状态条，支持空闲超时自动收起） |
| `clickgo.ui.snapshot` | 只读采集当前 Form 及活动 Panel 的语义控件树与已公开业务命令名 |
| `clickgo.ui.act` | 执行单步动作或顺序 `steps[]` 批量动作（支持 `click`/`input`/`select`/`toggle`/`read`/`scroll`/`wait`，单次最多 20 步） |
| `clickgo.ui.capture` | 截取当前窗体 PNG 图像（自动脱敏密码框），通过 `clickgo.command` 原生文件导出通道交付 |
| `clickgo.ui.stop` | 立即结束自动化会话并收起虚拟指针与状态条 |

- `clickgo.ui.*` 为框架保留前缀，业务调用 `clickgo.command.register()` 注册该前缀命令会返回 `false`。
- 窗体或任务销毁时，框架自动回收快照缓存、中止并隐藏活跃指针会话，并随命令范围清理保留命令。

## 编程与脚本调用

应用内引导演示、自动化测试或内置 AI 抽屉可直接调用 `clickgo.automation`：

```ts
import * as clickgo from 'clickgo';

await clickgo.automation.run(this, async (session) => {
    const snap = session.snapshot();
    if (!snap.ok) {
        return;
    }

    // --- 一次性顺序下发多步操作：支持 wait 等待新 Panel 渲染，遇错/取消/Esc 即停 ---
    const batch = await session.act([
        { 'name': 'Keyword Search', 'action': 'input', 'value': 'edge-gateway' },
        { 'name': 'Region', 'value': 'as' },
        { 'name': 'Open Settings Panel', 'action': 'click' },
        { 'name': 'Panel Endpoint', 'action': 'wait', 'timeout': 3000 },
        { 'name': 'Panel Endpoint', 'action': 'input', 'value': 'https://as.internal/v2' },
        { 'name': 'Purge Cache', 'action': 'click', 'reason': 'Clear stale cache' },
    ]);

    if (batch.ok && !batch.data.done) {
        // --- batch.data.results 保留已完成步骤，stoppedAt 标明中断索引与原因 ---
    }
}, { 'label': 'Guided Automation' });
```

- `run(target, runner, options)` 自动启动可视化指针会话并在 `finally` 中收起；若需跨多轮异步交互保持会话，可使用 `start()` + `stop()`。
- 单步 `act(target, step)` 返回 `{ ok, data: IActResult }`（含执行后重新采集的 `value`/`checked`/`label`/`confirmed`）；批量 `act(target, steps[])` 返回 `{ ok, data: IBatchResult }`（含 `total`、`completed`、`done`、`results` 与可选 `stoppedAt`）。
- 用户在会话期间按 `Esc` 或点击顶部“停止”按钮会立即触发 `AbortSignal` 接管中断，所有在途动作、等待与高危确认框同步取消。
- 若应用内嵌了 `<chat>` 对话面板，可通过 `clickgo.automation.setDangerConfirmHandler(handler, this)` 将 `ai-danger` 确认路由到 `<chat>` 底部内联交互卡片（保持目标控件红色高亮与虚拟指针可见，不遮挡主界面）；处理器返回 `null` / `undefined` 时自动回退框架默认确认框，任务销毁时自动清理。
- 全部类型与签名见 [automation API](api/lib/automation/index.md)；零 AI 脚本演示见 Demo → **Library automation**。


# 控件
---

## accordion
---

折叠面板，由直属 Accordion-item 组成；允许嵌套独立 Accordion。单独加载 `/clickgo/control/accordion`，包内包含两种控件。

### 参数

#### modelValue

`string[]`

展开项的 name，默认 `[]`，可使用 `v-model` 绑定。去重后单选模式使用第一项；未出现的 name 保留，供条件渲染使用。外部值或模式变化时整理并同步绑定值，不触发 beforechange 或 changed；未绑定时控件维护自己的展开状态。

#### multiple

`boolean` | `string`

允许多项展开，默认 false。切换到单选时保留当前第一项。

#### disabled

`boolean` | `string`

禁止用户操作所有子项，默认 false；外部绑定仍可更新。

#### level

`number` | `string`

标题的无障碍层级，默认 3，限制为 1 至 6。

### 事件

#### beforechange

`(event: clickgo.control.IAccordionBeforeChangeEvent) => void`

用户操作前触发可取消事件，调用 `preventDefault()` 取消。`event.detail` 为 `{ value: string[], name: string, expanded: boolean }`。

#### changed

`(event: clickgo.control.IAccordionChangedEvent) => void`

用户操作提交后触发，`event.detail` 与 beforechange 结构相同。外部参数变化不触发这两个事件。`update:modelValue` 用于同步绑定。

### 插槽与键盘

默认插槽放直属 Accordion-item，支持条件渲染和带 key 的重排。Tab 依次访问启用的标题和展开面板的可聚焦内容；Enter 或 Space 切换，方向键及 Home/End 在启用的直属标题间移动焦点。收起包含焦点的面板时焦点回到其标题。

```xml
<accordion v-model="open" :multiple="true">
    <accordion-item name="details" label="Details">Content</accordion-item>
</accordion>
```


## accordion-item
---

折叠面板项，须作为 Accordion 的直属子项。

### 参数

#### name

`string`

所属 Accordion 内唯一且非空的标识；空值不可操作。

#### label

`string`

标题文字，默认空字符串。

#### disabled

`boolean` | `string`

禁止用户操作当前项，默认 false；外部绑定仍可更新。

### 插槽

- `header`：替换标题文字，只放非交互内容，不嵌套按钮或链接。
- `default`：面板内容；展开和收起使用 200ms 的自然高度过渡，保留内容和状态。收起开始时立即禁止内容交互并从无障碍树移除；系统启用减少动态效果时直接切换。


## alayout
---

自适应布局容器组件（旧版）。

### 参数

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### gutter

`number` | `string`

row 之间的间距，默认 0。

#### itemGutter

`number` | `string`

cell 之间的间距，默认 0。

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

### 样式

使用 flex 布局，子元素按指定方向排列。支持自适应和固定宽度的子元素混合使用。

配合 alayout-row 和 alayout-cell 子组件使用。填满父容器空间。

### 示例

```xml
<alayout direction="h">
    <alayout-row>
        <alayout-cell :width="200">Sidebar</alayout-cell>
        <alayout-cell>Content</alayout-cell>
    </alayout-row>
</alayout>
```

## alayout2
---

自适应布局容器组件（新版，推荐）。

### 参数

#### gutter

`number` | `string`

cell 之间的间距，默认 0。

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

#### breakpoint

`number` | `string`

切换为纵向布局的容器宽度断点，默认 `600`。容器宽度大于等于断点时为横向布局，否则为纵向布局。

### 事件

#### direction

`(direction: 'h' | 'v') => void`

布局方向变化时触发。

### 样式

使用 flex 布局，支持嵌套的自适应布局。配合 alayout2-cell 子组件使用。

相比 alayout，alayout2 结构更简洁，直接包含 cell 子组件。根据宽度自动切换横竖布局。

### 示例

```xml
<alayout2 :gutter="10" :breakpoint="480" @direction="onDirection">
    <alayout2-cell>Sidebar</alayout2-cell>
    <alayout2-cell>Content</alayout2-cell>
</alayout2>
```


## alayout2-cell
---

自适应布局单元格组件（新版）。

### 参数

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### gutter

`number` | `string`

子元素间距。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

### 样式

作为 alayout2 的子组件，显示单元格内容。使用 flex 布局。

支持自定义内部布局方向和对齐方式。

### 示例

```xml
<alayout2-cell direction="v" :gutter="10">Content</alayout2-cell>
```

## alayout-cell
---

自适应布局单元格组件。

### 参数

#### span

`number` | `string`

占据列数，默认 1。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

### 样式

作为 alayout-row 的子组件，显示单元格内容。使用 flex 布局。

根据 span 设置占据的列数，支持对齐方式配置。内容区域支持通过 slot 自定义。

### 示例

```xml
<alayout-cell :span="2">Content</alayout-cell>
```

## alayout-row
---

自适应布局行组件。

### 样式

作为 alayout 的子组件，包含 alayout-cell 单元格。使用 flex 布局。

行间距由父组件 alayout 的 gutter 控制。子单元格水平排列。

### 示例

```xml
<alayout-row>
    <alayout-cell>Content</alayout-cell>
</alayout-row>
```

## alert
---

提示框组件，用于显示重要信息。

### 参数

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

提示框类型，默认 `default`。

#### size

`'xs'` | `'s'` | `'m'` | `'l'` | `'xl'`

提示框内边距与内容间距，默认 `m`。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

#### close

`boolean`

是否显示关闭按钮，默认 false。

#### title

`string`

标题文本。

### 事件

#### close

`() => void`

点击关闭按钮时触发。

### 样式

使用 flex 布局，包含图标、内容区域和可选的关闭按钮。提示框具有圆角边框和背景色。

支持多种类型（default/primary/info/warning/danger/cg）对应不同的配色方案。可显示标题和自定义内容。

关闭按钮悬停时高亮显示。内容区域支持自定义布局方向和对齐方式。

### 示例

```xml
<alert type="warning" title="Warning">This is a warning message.</alert>
<alert type="info" size="s">Compact message.</alert>
```


## anchor
---

滚动锚点目录组件。

### 参数

#### modelValue

`string`

当前激活的分区标识，支持 `v-model`。

#### items

`IAnchorItem[]`

目录项列表，每项包含 `id`（对应目标区块的 `data-anchor` 或 `id`）、`label`（展示文案）、可选 `danger`（危险色高亮）和 `disabled`。

#### container

`string | HTMLElement | null`

关联滚动容器的选择器或 DOM 元素；留空时自动查找最近的滚动祖先或当前窗体/面板内的 `flow` 容器。

#### offset

`number | string`

点击定位及滚动高亮判定时的顶部偏移量（像素），默认 `16`。

#### label

`string`

导航区域的无障碍名称。

### 事件

#### change

当前高亮分区变化时触发，携带 `{ id }`。

#### select

用户点击目录项时触发，携带 `{ id }`。

### 样式

垂直排列分区锚点，左侧带细参考线，当前所在分区以主题色（或 `danger` 危险色）高亮并加粗。常作为长设置页或长表单的右侧吸顶目录使用。

### 示例

```xml
<anchor v-model="activeSection" :items="sections" :offset="16"></anchor>
```


## arrow
---

箭头切换组件，可用于表示展开/收起等切换状态。

### 参数

#### map

`{ 'true'?: any; 'false'?: any; }`

值映射配置。

#### modelValue

`any`

双向绑定，当前状态值，默认 false。

### 事件

#### change

`(event: clickgo.control.ISwitchChangeEvent) => void`

状态改变时触发。

### 样式

使用 flex 布局，显示箭头图标。点击可切换展开/收起状态。

图标颜色继承父元素的文字颜色。支持键盘操作。

### 示例

```xml
<arrow v-model="expanded"></arrow>
```

## arteditor
---

文章编辑器组件，用于快速编写和预览排版规范的图文文章。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 `false`。

#### readonly

`boolean` | `string`

是否只读，默认 `false`。只读模式下可切换撰写/预览查看，禁止增删、排序、选图与样式修改。

#### preview

`boolean` | `string`

双向绑定，是否处于预览模式，默认 `false`。

#### pre

`string`

图片前缀地址；设置后相对图片路径按此地址解析。

#### modelValue

`IArteditorItem[]` | `string`

双向绑定，内容数据数组（也接受 JSON 字符串输入，挂载时自动规范化并回写数组）。每项为以下两种结构之一：

- 段落：`{ type: 'p', value: string, b?: boolean, i?: boolean }`
  - `b` / `i` 控制**整段**加粗或倾斜。
  - `value` 同时支持**行内简单 Markdown**：
    - `**文字**`：行内加粗
    - `*文字*`：行内倾斜
    - `***文字***`：行内加粗并倾斜
    - `[文字](url)`：当前页面打开的链接
    - `[文字](url "_blank")`：新页面打开的链接（预览时自动附加 `target="_blank" rel="noopener noreferrer"`）
  - 链接地址仅允许 `http://`、`https://`、`mailto:`、`tel:` 及相对路径（`/`、`./`、`../`、`#`），不安全协议在预览时退化为纯文本。
- 图片：`{ type: 'img', value: string, desc?: string }`

### 事件

#### imgselect

`(callback: (url: string) => void) => void`

点击图片区选择图片时触发；只读或禁用时不触发。调用 `callback(url)` 回填图片地址。

### 样式

顶部使用 ClickGo 原生 `toolbar` 控件，左侧提供行内加粗/倾斜/链接、整段加粗/倾斜及插入段落/图像命令，右侧提供撰写/预览切换。编辑与预览区域均消费主题全局 `--g-*` / `--face*` / `--cg` 变量，自动适配浅/深色及各套内置主题；预览模式采用居中限宽文章排版。

### 示例

```xml
<arteditor v-model="content" v-model:preview="preview" @imgselect="onSelect"></arteditor>
```


## bgroup
---

按钮组组件（按钮贴贴），用于将多个按钮组合显示。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### type

`'default'` | `'tool'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

按钮类型，默认 `default`。

#### size

`'m'` | `'l'` | `'xl'`

按钮尺寸，默认 `m`。

### 样式

使用 flex 布局，按钮按指定方向排列。相邻按钮共享边框，首尾按钮保留圆角。

水平排列时左右相邻，垂直排列时上下相邻。按钮间无间距。

### 示例

```xml
<bgroup>
    <button>Button 1</button>
    <button>Button 2</button>
    <button>Button 3</button>
</bgroup>
```

## box
---

图形绘制容器组件，用于绘制和操作 SVG 图形。

### 参数

#### modelValue

`Record<string, IDItem>`

图形数据对象，key 为图形 ID，value 为图形属性。

#### selected

`string[]` | `string`

双向绑定，当前选中的图形 ID 列表。

### 样式

使用 SVG 容器，支持绘制矩形、圆形、椭圆、线条、多边形等图形。选中的图形显示控制点。

支持框选多个图形，选中图形可拖动移动和调整大小。具有选区矩形指示框。

图形可设置移动和缩放权限。支持 Ctrl/Command 键多选。

### 示例

```xml
<box :modelValue="shapes" v-model:selected="selectedIds"></box>
```

## breadcrumb
---

面包屑导航，由直属 Breadcrumb-item 组成。按显示顺序自动将最后一项标记为当前位置；当前位置不触发选择，也不进入键盘 Tab 顺序。

单独加载 `/clickgo/control/breadcrumb`，包内包含 Breadcrumb 和 Breadcrumb-item。

### 参数

#### label

`string`

导航区域的无障碍名称，默认空字符串。应用可提供本地化文案。

#### separator

`string`

分隔文本，默认 `/`。分隔符不参与无障碍朗读。

#### disabled

`boolean` | `string`

是否禁用全部子项的操作，默认 false。

### 事件

#### select

`(event: clickgo.control.IBreadcrumbSelectEvent) => void`

点击或按 Enter、Space 激活可操作的历史层级时触发一次，`event.detail` 为 `{ name: string, index: number }`，index 从 0 开始。控件不修改应用路由、地址或窗体 Hash；应用通过事件执行导航。

### 插槽

- `default`：直属 Breadcrumb-item，支持 v-if、v-for 和带 key 的动态重排。通过插槽内容增删层级，不使用 CSS 隐藏项表示删除。

### 样式

路径始终单行显示。宽度不足时收起历史层级及分隔符，只显示当前位置；当前位置过长时用省略号。空间恢复后重新显示完整路径。RTL 下跟随阅读方向排列。`--breadcrumb-gap` 控制分隔符两侧间距，默认 `var(--g-padding)`。

### 示例

```xml
<breadcrumb label="Breadcrumbs" @select="onBreadcrumbSelect">
    <breadcrumb-item name="workspace" label="Workspace"></breadcrumb-item>
    <breadcrumb-item name="orders" label="Orders"></breadcrumb-item>
    <breadcrumb-item label="Order details"></breadcrumb-item>
</breadcrumb>
```


## breadcrumb-item
---

面包屑层级项，须作为 Breadcrumb 的直属子项。最后一项自动表示当前位置，使用 `aria-current="page"`，不可操作；其他项可通过点击或 Enter、Space 激活。

### 参数

#### name

`string`

层级标识，默认空字符串，事件中回退到 label。使用自定义内容时应提供 name。

#### label

`string`

显示文字，默认空字符串；可使用默认插槽替换。

#### icon

`string`

图标资源路径，默认空字符串，支持 SVG 和图片。图标为装饰内容，不重复朗读。

#### disabled

`boolean` | `string`

是否禁用当前项，默认 false。禁用项不触发 select，不进入键盘 Tab 顺序；Breadcrumb 的 disabled 同样生效。

### 事件

#### select

`(event: clickgo.control.IBreadcrumbSelectEvent) => void`

激活历史层级时触发一次，随后所属 Breadcrumb 触发相同的 select 事件。`event.detail` 为 `{ name: string, index: number }`，index 为当前显示顺序中的零起始索引。

### 插槽

- `default`：自定义显示内容，默认显示 label；可放图标、Label 等非交互内容，不嵌套按钮或链接。


## button
---

常用的操作按钮。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### plain

`boolean` | `string`

是否为朴素按钮，默认 false。

#### checked

`boolean` | `string`

是否选中状态，默认 false。

#### type

`'default'` | `'tool'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

按钮类型，默认 `default`。

`cg` 使用当前主色；`primary` 使用成功色。

#### pointer

`boolean` | `string`

是否启用指针效果，默认 false。

#### area

`'all'` | `'mark'` | `'split'`

点击区域模式，默认 `all`。

#### size

`'s'` | `'m'` | `'l'` | `'xl'`

尺寸，默认 `m`。

#### sizeh

`boolean` | `string`

是否使用水平尺寸模式，默认 false。

#### circle

`boolean` | `string`

是否为圆形模式，默认 false。开启后按钮呈现 1:1 的正圆形，适合仅包含图标的场景。

#### gutter

`number` | `string`

间距，默认 0。

### 方法

#### hidePop

`(): void`

关闭当前按钮展开的浮层（兼容 `all`、`split`、`mark` 三种 `area` 模式）。

### 插槽

#### pop

下拉菜单插槽。

### 样式

按钮采用 flex 布局，内容水平居中对齐。支持多种类型（default/tool/primary/info/warning/danger），每种类型有对应的颜色主题，包括背景色、边框色和文字色。

支持朴素模式（plain），此时按钮无背景色，仅显示边框和文字。选中状态（checked）会改变按钮的外观以表示激活。circle 模式下按钮呈现强制 1:1 比例的正圆形（border-radius: 50%），适合仅内含图标的场景。

按钮尺寸通过内边距区分，`sizeh` 加大水平内边距。`area` 控制点击区域，支持 all（全区域）、mark（标记）和 split（分割）模式。`gutter` 设置内部元素间距。

交互方面，按钮支持键盘导航（Enter 和空格键），有焦点轮廓、悬停高亮和按下激活效果。禁用状态下按钮变灰并不可点击。pointer 模式下鼠标悬停时显示指针光标效果。

### 示例

```xml
<button type="primary" @click="onClick">Primary Button</button>
<button type="danger" plain>Plain Danger</button>
```


## calendar
---

日历组件，用于多日期选择。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### disabledList

`string[]` | `string`

禁用日期列表，如 20200101。

#### modelValue

`string[]` | `string`

双向绑定，选中的日期字符串数组。

#### start

`string`

可选开始日期（如 20200101）。

#### end

`string`

可选结束日期（如 20250101）。

#### yearmonth

`string`

双向绑定，当前显示的年月（如 202301）。

#### select

`string`

双向绑定，当前选中的单个日期。

#### jump

`boolean` | `string`

设置值时是否自动跳转，默认 true。

#### clearbtn

`boolean` | `string`

是否显示清空按钮，默认 true。

#### backbtn

`boolean` | `string`

是否显示返回今天按钮，默认 true。

### 事件

#### changed

`() => void`

选中日期改变后触发。

#### yearmonthchanged

`() => void`

年月改变后触发。

#### selected

`(event: ICalendarSelectedEvent) => void`

选中日期时触发。

### 样式

使用 flex 布局，包含年月切换区域和日期网格。日期网格显示当月所有日期和相邻月份的日期。

选中日期高亮显示，今天日期有特殊标记。禁用日期呈现灰色不可选。

支持年月快速切换。具有平滑的月份切换动画。

### 示例

```xml
<calendar v-model="selectedDates" :start="'20200101'" :end="'20251231'"></calendar>
```

## captcha
---

验证码组件，支持腾讯云和 Cloudflare 验证。

### 参数

#### factory

`'tc'` | `'cf'`

验证码服务商，`tc` 为腾讯云，`cf` 为 Cloudflare，默认 `tc`。

#### akey

`string`

验证码应用 Key。为空时控件不初始化并显示未初始化提示，不会报错；挂载后再传入 Key 不会重新初始化。

### 事件

#### result

`(event: ICaptchaResultEvent) => void`

验证完成时触发，返回验证结果。

### 样式

使用 flex 布局，显示验证按钮。点击按钮弹出验证码弹窗。

按钮显示验证状态：待验证、验证中、验证成功、验证失败。不同状态有对应的图标和颜色。

验证中显示遮罩防止重复点击。支持多语言文字显示。

### 示例

```xml
<captcha factory="tc" akey="your-app-key" @result="onResult"></captcha>
```

## chat
---

通用聊天与 AI 对话组件，同一消息流兼容人-人聊天、纯 AI 对话与 AI 转人工无缝衔接；逐条可定制气泡/宽幅形态、头像、昵称、系统消息、超长折叠、多附件图片、思考过程、配对工具调用卡片与右键菜单。

### 参数

#### messages

`clickgo.control.IChatMessage[]`

消息列表，支持 `self`（右侧本人）、`peer`（左侧对方/AI）与 `center`（居中系统消息）混排；每条消息可独立覆写展示形态（`variant`、`showAvatar`、`showName`）。

#### modelValue

`string`

双向绑定，底部输入框文本内容，默认空串。

#### attachments

`clickgo.control.IChatAttachment[]`

双向绑定，输入区待发送附件/图片预览列表，默认空数组。

#### peerVariant

`'bubble'` | `'flat'`

对方/助手消息的默认展示形态，默认 `'bubble'`（气泡）；AI 后台排障或宽幅文档场景可设为 `'flat'`（无气泡宽幅），单条消息仍可通过 `variant` 覆写。

#### showAvatar

`boolean` | `string`

是否默认显示头像，默认 false；单条消息可通过 `showAvatar` 覆写。

#### showName

`boolean` | `string`

是否默认显示昵称与角色徽标，默认 false；单条消息可通过 `showName` 覆写。

#### showTime

`boolean` | `string`

是否显示消息时间，默认 true。

#### toolMode

`'full'` | `'compact'` | `'hidden'`

工具调用卡片展示模式，默认 `'full'`（完整配对提交参数与返回结果，长 JSON 自动启用原生 `eflow` 滚动）；面向终端用户可设为 `'compact'`（仅展示简洁状态与名称）或 `'hidden'`。

#### showReasoning

`boolean` | `string`

是否展示思考过程折叠块，默认 true；面向终端用户可设为 false。

#### showMeta

`boolean` | `string`

是否展示 Token、成本与 Request ID 元数据，默认 true；面向终端用户可设为 false。

#### collapseLines

`number` | `string`

本人消息超出多少视觉行时默认折叠并显示“展开全文”，默认 `8`；设为 `0` 关闭自动折叠。

#### collapseProcess

`boolean` | `string`

是否自动将同一回合正文前连续的思考（`reasoning`）与多步工具调用（`tool`）聚合为可折叠过程块，默认 `true`。进行中默认展开，正文输出或结束后自动收起为一行摘要，点击可展开查看明细；设为 `false` 恢复逐条平铺。

#### streamThrottle

`number` | `string`

流式消息（`message.streaming = true`）Markdown 渲染节流毫秒数，默认 `60`；设为 `0` 时每次变更立即刷新。

#### interaction

`clickgo.control.IChatInteraction` | `null`

底部内联交互卡片配置（紧贴输入框上方，不遮挡消息流与页面主区域），默认 `null`。支持 `kind: 'confirm'`（普通或高危确认，如 `ai-danger` 审批）与 `kind: 'form'`（单选 `radio`、多选 `checkbox`、单/多行文本输入及“其他”自定义输入）；多字段时默认按 `layout: 'step'` 分步呈现（上一题/下一题 + `1 / N` 指示），选项按可用宽度自适应多列等高排布，也可显式传 `layout: 'all'` 全部平铺展开。

#### loading

`boolean` | `string`

首屏加载状态，默认 false。

#### loadingMore

`boolean` | `string`

顶部加载更早历史消息状态，默认 false。

#### hasMore

`boolean` | `string`

是否存在更早历史消息可供顶部加载，默认 false。

#### pending

`boolean` | `string`

是否在消息流底部显示生成中/输入中动态提示，默认 false。

#### pendingTitle

`string`

底部生成中提示的标题（如 `AI`、`工具`、`客服`），默认空串。

#### pendingText

`string`

底部生成中提示文案，缺省时使用内置多语言默认文案。

#### sending

`boolean` | `string`

是否正在发送中，默认 false。

#### showCancel

`boolean` | `string`

是否将发送按钮切换为终止按钮（用于 AI 生成中主动中止），默认 false。

#### cancelling

`boolean` | `string`

是否正在终止中，默认 false。

#### disabled

`boolean` | `string`

是否禁用底部输入与发送，默认 false。

#### readonly

`boolean` | `string`

只读模式，隐藏底部输入区，默认 false。

#### placeholder

`string`

输入框占位提示，缺省时使用内置多语言默认文案。

#### emptyText

`string`

无消息时的空态提示，缺省时使用内置多语言默认文案。

#### hint

`string`

输入胶囊上方居中的辅助说明文案（如 AI 免责声明），默认空串不显示；也可通过 `#composer-hint` 插槽自定义。

#### attach

`boolean` | `string`

是否启用底部 `+` 选文件按钮以及全区域文件拖拽悬停遮罩，默认 `true`；纯文本对话可设为 `false`。

#### accept

`string`

传给内置文件选择器的 `accept` 过滤条件（如 `image/*,.pdf`），默认空串不限类型。

#### multiple

`boolean` | `string`

内置文件选择器是否允许多选，默认 `true`。

#### maxWidth

`number` | `string`

消息流与输入区内容居中最大宽度，默认 `820`（像素）；设为 `0` 时占满容器。

#### selectable

`boolean` | `string`

透传给内置 `marked` 控件，是否开启正文划选与右键复制，默认 true。

### 插槽

#### header

可选，聊天区顶部固定栏。

#### empty

可选，无消息时的自定义空态内容。

#### message

可选，作用域插槽（`{ message }`），用于渲染 `type: 'custom'` 的业务卡片（如订单卡片、表单卡片）。

#### message-menu

可选，作用域插槽（`{ message }`），传入 `<menulist>` 时在无局部划选的右键点击自动弹出消息级右键菜单。

#### composer-hint

可选，输入胶囊上方居中提示语区域（覆盖 `hint` 参数）。

#### composer-top

可选，底部输入胶囊上方工具条区域（如引用回复条、快捷提示词）。

#### composer-left

可选，输入胶囊左侧 `+` 按钮旁的扩展按钮区。

#### composer-actions

可选，输入胶囊右侧发送按钮前的动作区（如思考开关、语音输入、模型切换；兼容旧插槽名 `composer-tools`）。

### 事件

#### send

`(event: clickgo.control.IChatSendEvent) => void`

用户点击发送或按 Enter 时触发，携带 `{ text, attachments }`。

#### cancel

`() => void`

点击终止按钮时触发。

#### load-more

`() => void`

点击顶部“加载更早消息”时触发。

#### retry

`(event: clickgo.control.IChatMessageEvent) => void`

点击发送失败消息的“重试”时触发。

#### system-action

`(event: clickgo.control.IChatSystemActionEvent) => void`

点击居中系统消息内的行内操作（如撤回后的“重新编辑”）时触发。

#### attachment-click

`(event: clickgo.control.IChatAttachmentEvent) => void`

点击消息内的图片或文件附件时触发。

#### attachment-remove

`(event: clickgo.control.IChatAttachmentEvent) => void`

移除输入区待发送附件时触发。

#### message-contextmenu

`(event: clickgo.control.IChatContextMenuEvent) => void`

右键点击消息时触发，携带 `{ message, event, clientX, clientY, selectedText }`。

#### link-click

`(event: clickgo.control.IChatLinkClickEvent) => void`

点击消息正文内的链接时触发；调用 `event.preventDefault()` 可阻止默认跳转以改由应用内处理（如伴随栏中切换左侧 Panel）。

#### paste-files

`(event: clickgo.control.IChatPasteFilesEvent) => void`

用户向输入区粘贴、全区域拖入或通过内置 `+` 文件选择器选取文件/图片时触发，携带 `{ files, source }`（`source` 为 `'paste'` | `'drop'` | `'select'`）。

#### attach-click

`(event: clickgo.control.ICustomEvent) => void`

点击底部 `+` 按钮时触发；调用 `event.preventDefault()` 可阻止拉起默认系统文件选择器，改由业务侧弹出自定义菜单。

#### interaction-submit

`(event: clickgo.control.IChatInteractionSubmitEvent) => void`

用户确认或提交底部内联交互卡片时触发，携带 `{ interaction, confirmed, values }`。

#### interaction-cancel

`(event: clickgo.control.IChatInteractionCancelEvent) => void`

用户取消或拒绝底部内联交互卡片时触发，携带 `{ interaction }`。

### 方法

#### toBottom

`(smooth?: boolean) => void`

滚动消息流至底部，默认平滑滚动。

#### closeMenu

`() => void`

关闭当前打开的消息右键菜单。

### 样式

采用纯 ClickGo 主题变量与独立控件包 `chat.cgc`（通过 `config.controls` 声明依赖 `marked`），自动适配 16 语种、明暗主题与 RTL 方向。底部采用一体化圆角胶囊输入栏（左侧 `+` 选文件、中间自适应多行无边框输入、右侧动作插槽与圆形发送/终止图标按钮），并内置全区域文件拖拽悬停遮罩。消息流内置 `eflow` 智能贴底滚动，工具详情中的超长 JSON 自动切换固定高度原生 `eflow` 滚动，无浏览器原生滚动条。

### 示例

```xml
<chat
    v-model="input"
    v-model:attachments="pendingFiles"
    :messages="messages"
    peer-variant="flat"
    :pending="generating"
    :show-cancel="generating"
    @send="onSend"
    @cancel="onCancel"
    @link-click="onLinkClick"
></chat>
```


## check
---

复选框组件，用于在多个选项中进行多项选择。支持选中、未选中和不确定（Indeterminate）三种状态。

### 参数

#### disabled

`boolean` | `string`

是否禁用控件，默认 false。

#### name

`string`

控件名称，会在事件中进行返回，默认空字符串。

#### modelValue

`boolean` | `string`

双向绑定，控制选中状态，默认 false。

#### indeterminate

`boolean` | `string`

双向绑定，设置不确定状态，常用于全选/半选场景，默认 false。

### 事件

#### change

`(event: ICheckChangeEvent) => void`

值改变前触发，调用 `event.preventDefault()` 可阻止改变。

#### changed

`(event: ICheckChangedEvent) => void`

值改变后触发。

### 样式

使用 flex 布局，左侧为复选框图标，右侧为文本内容区域。复选框支持三种视觉状态：未选中（空心方框）、选中（带勾选图标）和不确定（带横杠）。

复选框具有圆角边框和阴影效果。选中和不确定状态下背景色会变为主题色。支持通过 slot 插入自定义内容。

支持键盘操作（空格/回车），具有焦点、悬停和激活等交互状态，禁用时呈现灰色并禁止交互。

### 示例

```xml
<check v-model="checked">选项</check>
```

## circle
---

圆形标记组件，用于显示图标、文字或状态。

### 参数

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

类型颜色，默认 `default`。

#### plain

`boolean` | `string`

是否使用与 Tag 相同的朴素模式，默认 false。语义色和主题色使用柔和底色、对应文字色及边框；最终外观由主题决定。

#### pulse

`boolean` | `string`

是否启用同色扩散光圈，默认 false。光圈随 `type` 的语义色或主题色变化，实心与朴素模式均支持；圆点、内容及布局尺寸不参与缩放。启用系统“减少动态效果”时显示静态光圈。

这是布尔开关；`string` 仅兼容 XML 属性传值，并非动画名称或多种效果的枚举。可用 `pulse` 开启，或用 `:pulse="online"` 绑定布尔状态。

光圈向组件外侧绘制，放在 Flow 等滚动容器内时需在滚动区域内部留出空间，避免被 overflow 裁切。

#### lit

`boolean` | `string`

是否处于亮灯状态，默认 true。设为 `false` 时进入熄灯态（降低不透明度并保留原色色相，确保熄灯时仍可清晰辨认颜色，同时暂停 `pulse` 扩散光圈）；适合通过切换该参数实现指示灯的常亮、熄灭、闪烁、长闪烁等效果。

这是布尔开关；可用 `lit="false"` 静态熄灯，或用 `:lit="isLit"` 动态绑定布尔状态。

#### sub

`boolean` | `string`

是否作为父容器右上角的悬浮角标，默认 false。父容器应建立定位上下文；该参数不表示淡色模式。

#### size

`'s'` | `'m'` | `'l'` | `'xl'`

尺寸，默认 `s`。

### 样式

使用 inline-flex 布局，内容居中显示。组件为圆形，支持多种尺寸和类型颜色，尺寸为固定直径，不会随插槽内容自动增大。

实心与朴素模式沿用 Tag 的语义色及主题色，基础样式不附加高光或阴影。内容区域可通过 slot 自定义，放置文字或图标时应选择足够的尺寸。

常用于显示状态指示、头像占位或图标包裹。

### 示例

```xml
<circle type="primary" size="xl">A</circle>
<circle type="cg" size="xl" plain>A</circle>
<circle type="primary" pulse></circle>
<circle type="cg" :pulse="online"></circle>
<circle type="primary" :lit="false"></circle>
<circle type="warning" :lit="blinking"></circle>
```


## colorist
---

颜色选择器组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### mode

`'hsl'` | `'rgb'` | `'hex'`

颜色模式，默认 `hsl`。

#### modelValue

`string`

双向绑定，当前颜色值。

### 事件

#### changed

`(event: IColoristChangedEvent) => void`

颜色改变后触发，包含 `value`、`hsl` 和 `rgb` 信息。

### 样式

使用 flex 布局，显示当前颜色预览块。点击弹出调色板面板。

面板包含色相选择、饱和度/亮度选择、透明度选择。支持十六进制和 RGBA 格式。

### 示例

```xml
<colorist v-model="color"></colorist>
```

## content
---

内容容器组件，用于统一管理内容布局。

### 参数

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

#### fill

`boolean` | `string`

是否填满父容器，默认 false。

### 方法

#### check

`(): boolean`

检查内部所有表单控件的必填项，返回是否通过。

### 样式

使用 flex 布局，支持水平和垂直两种排列方向。子元素按指定方向和间距排列。

支持设置对齐方式。fill 模式下占满父容器空间。

常用于表单布局，可统一管理内部表单控件的校验。

### 示例

```xml
<content direction="v" :gutter="10">
    <text v-model="name" require></text>
    <button @click="submit">Submit</button>
</content>
```

## cube
---

独立的立方体设备标识，可用于列表、概览卡片或 Objviewer 节点的 icon 插槽。固定占位内以三个 SVG 平面构成三维立方体，按统一视点投影；不监听内容尺寸，也不参与父空间的连接与布局。

鼠标悬停时立方体向上和向前抬升并轻微转动，顶面与侧面的边随透视共同变化；顶面插槽、扫光同步跟随，落地阴影留在原处并变得柔和。外层占位和连线端点保持不变。动效由 CSS 三维面结构管理，无计时器或动画回调依赖；减少动态效果时保持静止立体姿态并关闭扫光，仅保留色彩反馈。

### 参数

#### type

`'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg'`，默认 `cg`。使用框架语义色和用户主题色，三面明度随主题表面变化。

#### size

`'s' | 'm' | 'l' | 'xl'`，默认 `m`，固定占位分别为 `32 / 48 / 64 / 88px`。插槽不会撑大占位，请使用适当尺寸的 Icon 或简短文字。

### 插槽

默认插槽显示在顶面中央。Cube 本身不承担选择或动画事件；点击与状态由外层 Button、列表项或 Objviewer-item 负责。

### 示例

```xml
<cube type="info" size="m"><icon name="cpu" size="s"></icon></cube>
<objviewer-item node-id="server" variant="hub" label="Server" status="online">
    <template v-slot:icon><cube type="cg"><icon name="cpu" size="s"></icon></cube></template>
</objviewer-item>
```


## date
---

日期时间选择器。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### disabledList

`string[]` | `string`

禁用日期列表，date 模式使用 YYYYMMDD，month 模式使用 YYYYMM。

#### modelValue

`number` | `string` | `undefined`

双向绑定，时间戳毫秒值。

month 模式将值归一到所选时区的当月 1 日 00:00:00.000；外部传入日期也会归一并同步绑定值。固定 UTC 月初时传 `:tz="0"`，不依赖设备时区。

#### mode

`'date'` | `'month'`

选择粒度，默认 date。month 只显示年份和月份，不提供日格或时间选择，并忽略 date、time、hourminute 参数；zone 和 tz 仍按原有规则工作。

#### tz

`number` | `string`

双向绑定，时区偏移（小时）。

#### yearmonth

`string`

双向绑定，年月字符串（如 202301）。

#### hourminute

`string`

双向绑定，时分字符串。

#### start

`number` | `string`

可选开始时间，沿用 datepanel 的秒/毫秒约定；month 模式按所选时区的年月限制，包含边界所在月份。

#### end

`number` | `string`

可选结束时间，沿用 datepanel 的秒/毫秒约定；month 模式按所选时区的年月限制，包含边界所在月份。

#### date

`boolean` | `string`

是否显示日期，默认 true。

#### time

`boolean` | `string`

是否显示时间，默认 true。

#### zone

`boolean` | `string`

是否显示时区，默认 false。

#### close

`boolean` | `string`

是否显示清空按钮，默认 true。

### 事件

#### changed

`(event: IDateChangedEvent) => void`

值改变后触发，包含 `before` 和 `value`。month 模式选中月份或清空时触发，归一化外部赋值不视为用户选择。

#### yearmonthchanged

`() => void`

年月改变时触发。

### 样式

使用 flex 布局，包含日期显示框和下拉面板。点击显示框弹出日期选择面板。

日期面板包含年月切换、日期网格。时间选择支持时分秒滚动选择。可显示时区信息。

选中日期高亮显示，禁用日期呈现灰色不可选。面板具有阴影效果和淡入淡出动画。

### 示例

```xml
<date v-model="timestamp"></date>
<date mode="month" v-model="monthTimestamp" :tz="0"></date>
```


## datepanel
---

日期选择面板组件，用于内嵌日期时间选择。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### disabledList

`string[]` | `string`

禁用日期列表，date 模式使用 YYYYMMDD，month 模式使用 YYYYMM。

#### modelValue

`number` | `string` | `undefined`

双向绑定，时间戳值（毫秒）。

month 模式归一到所选时区的当月 1 日 00:00:00.000；外部传入日期也会归一并同步绑定值。

#### mode

`'date'` | `'month'`

选择粒度，默认 date。month 使用年份导航和十二个月份按钮，隐藏日格与时间选择，忽略 time、hourminute、range 和 cursor。月份按钮复用全部内置语种的月份名称。

#### start

`number` | `string`

可选开始时间（秒/毫秒）。month 模式按所选时区的年月限制，包含边界所在月份。

#### end

`number` | `string`

可选结束时间（秒/毫秒）。month 模式按所选时区的年月限制，包含边界所在月份。

#### tz

`number` | `string`

双向绑定，时区偏移（小时）。

#### yearmonth

`string`

双向绑定，当前显示的年月，如 200708。

#### hourminute

`string`

双向绑定，时分秒字符串。

#### cursor

`string`

双向绑定，range 模式下鼠标年月日位置字符串。

#### jump

`boolean` | `string`

设置值时是否自动跳转，默认 true。

#### time

`boolean` | `string`

是否显示时间选择，默认 true。

#### zone

`boolean` | `string`

是否显示时区选择，默认 false。

#### range

`boolean` | `string`

是否开启范围选择模式，默认 false。

#### clearbtn

`boolean` | `string`

是否显示清空按钮，默认 true。

#### backbtn

`boolean` | `string`

是否显示返回当前选中年月的按钮，默认 true。

#### todaybtn

`boolean` | `string`

是否显示今天按钮，默认 true。按 tz 对应的日期选择今天，遵循 start/end 和 disabledList；range 模式下设置起点。

### 事件

#### changed

`(event: IDatepanelChangedEvent) => void`

值改变后触发。

#### yearmonthchanged

`() => void`

年月改变后触发。

#### selected

`(event: IDatepanelSelectedEvent) => void`

选中日期时触发。month 模式的 date 固定为 1，month 仍从 0 开始，time 为所选时区的月初毫秒时间戳。

#### range

`(event: IDatepanelRangeEvent) => void`

范围选择完成时触发。

### 样式

使用 flex 布局，包含日期选择区和可选的时间选择区。日期网格显示当月日期。

时间选择使用滚轮选择器。可选显示时区选择器。范围模式下显示选择范围高亮。

选中日期高亮显示，禁用日期呈现灰色。具有平滑的切换动画。

### 示例

```xml
<datepanel v-model="timestamp" time></datepanel>
<datepanel mode="month" v-model="monthTimestamp" :tz="0"></datepanel>
```


## daterange
---

日期范围选择组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### modelValue

`Array<number | string>` | `string`

双向绑定，毫秒时间戳数组 [开始, 结束]。空数组表示未选择。外部同时设置 modelValue 和 tz 时以传入时间戳为准；单独切换 tz 保留所选墙上日期和时间。外部赋值直接同步，不裁剪范围。

#### tz

`number` | `string`

双向绑定，时区偏移（小时）。

#### start

`number` | `string`

可选开始时间限制（秒/毫秒），手动选择、快捷范围和面板内切换时区均裁到允许区间。

#### end

`number` | `string`

可选结束时间限制（秒/毫秒），完全无交集的快捷范围禁用。

#### time

`boolean` | `string`

是否显示时间选择，默认 true。开始和结束时间独立设置，窄屏同样可用；关闭时手动选择完整日期。

#### zone

`boolean` | `string`

是否显示时区选择，默认 false。

#### close

`boolean` | `string`

是否显示清除已选范围的按钮，默认 true。完成范围选择后面板自动关闭。

### 事件

#### changed

`() => void`

值改变后触发。

### 样式

使用 flex 布局，包含开始和结束两个日期选择框。点击选择框弹出日期范围选择面板。

宽屏显示两个月份，窄屏显示一个月。日历上方的快捷按钮自动换行，包含今天、近 3 天、近 7 天、本月、近 1 个月、近 3 个月和近 6 个月。

快捷范围按 tz 计算并包含今天，开始为 00:00:00，结束为今天 23:59:59（毫秒为 0，与日历精度一致）。本月从当月 1 日开始；近 N 个月先回退 N 个自然月，日号超出目标月时取月末，再从次日开始。例如 11 月 5 日的近 1 个月为 10 月 6 日至 11 月 5 日；3 月 31 日的近 1 个月为 3 月 1 日至 3 月 31 日。

点击快捷按钮一次提交两端并关闭面板，值有变化时触发一次 changed。手动选择允许在同一天完成范围，按独立设置的起止时间提交；结束早于开始或范围与边界无交集时不提交。未完成的选择在重新打开或清空时重置。取消时区选择后，再打开会恢复当前时区。

支持时间和时区选择。禁用日期呈现灰色不可选。

### 示例

```xml
<daterange v-model="range" v-model:tz="tz"></daterange>
```


## delete
---

移除按钮组件。通常用于包裹在其他组件外，当鼠标悬停时在右上角显示一个移除图标，点击图标可触发移除事件。

### 事件

#### close

`() => void`

点击移除图标时触发。

### 样式

使用 `relative` 定位包裹内容，移除图标使用 `absolute` 定位在右上角。

移除图标默认隐藏，当鼠标悬停在组件区域时显示。图标具有圆形背景、边框和阴影。

移除图标在悬停和激活状态下会切换为危险色背景，增强交互反馈。

### 示例

```xml
<delete @close="onClose">
    <button>Item</button>
</delete>
```

## desc
---

描述列表组件。

### 参数

#### border

`boolean` | `string`

是否显示内部边框，默认 true。

#### plain

`boolean` | `string`

是否显示轻量边框，默认 false。

#### stripe

`boolean` | `string`

是否显示斑马纹，默认 false。

#### collapse

`boolean` | `string`

是否折叠边框，默认 true。

#### size

`'s'` | `'m'` | `'l'` | `'xl'`

尺寸，默认 `m`。

#### outside

`boolean` | `string`

是否显示外围边框，默认 true。

#### rowlr

`boolean` | `string`

每行中每个 cell 是否显示左右边框，默认 false。

### 样式

使用表格布局，展示键值对形式的描述信息。包含 `desc-row`、`desc-head`、`desc-cell` 子组件。

通过组合子组件可实现水平或垂直的布局方式。通过 `border` 和 `outside` 分别控制内部边框和外围边框，`rowlr` 可单独控制左右边框。

标题列和内容列支持通过样式设置不同的宽度和对齐方式。

### 示例

```xml
<desc border collapse outside>
    <desc-row hover>
        <desc-head>Name</desc-head>
        <desc-cell>John</desc-cell>
    </desc-row>
</desc>
```

## desc-body
---

描述列表主体渲染组件。

### 样式

使用 `tbody` 标签进行渲染，主要用于描述列表的数据行包装。

### 示例

```xml
<desc>
    <desc-body>
        <desc-row>
            <desc-cell>Data 1</desc-cell>
            <desc-cell>Data 2</desc-cell>
        </desc-row>
    </desc-body>
</desc>
```

## desc-cell
---

描述列表单元格组件，用于显示描述内容。

### 参数

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

#### nopadding

`boolean` | `string`

是否移除内边距，默认 `false`。

#### colspan

`number` | `string`

单元格横向合并的列数，默认 `1`。

#### rowspan

`number` | `string`

单元格纵向合并的行数，默认 `1`。

### 样式

作为 `desc-row` 的子组件，显示描述内容。使用表格单元格布局。

样式由父组件 `desc` 的 `size`、`plain` 等参数控制。内容区域支持通过 slot 自定义。

### 示例

```xml
<desc-cell>Content</desc-cell>
```

## desc-head
---

描述列表标题组件，用于显示描述标题。

### 样式

作为 `desc-row` 的子组件，显示描述标题。使用表格单元格布局。

样式由父组件 `desc` 的 `size`、`plain` 等参数控制。内容区域支持通过 slot 自定义。

### 示例

```xml
<desc-head>Title</desc-head>
```

## desc-header
---

描述列表头部渲染组件。

### 样式

使用 `thead` 标签进行渲染，主要用于描述列表的标题行包装。

### 示例

```xml
<desc>
    <desc-header>
        <desc-row>
            <desc-head>Column 1</desc-head>
            <desc-head>Column 2</desc-head>
        </desc-row>
    </desc-header>
</desc>
```

## desc-row
---

描述列表行组件。

### 参数

#### stripe

`boolean` | `string`

是否显示条纹，默认 false。

#### hover

`boolean` | `string`

是否启用鼠标悬停 hover 效果，默认 false。

### 样式

作为 `desc` 的子组件，包含 `desc-head` 和 `desc-cell`。使用表格行布局，控制子单元格的排列。

行高自适应内容。启用 hover 后，鼠标移入时行内单元格背景会呈现悬停高亮效果。

### 示例

```xml
<desc-row hover>
    <desc-head>Name</desc-head>
    <desc-cell>Value</desc-cell>
</desc-row>
```

## desktop
---

固定区域的桌面图标控件。与 Iconview 的可滚动图标列表不同，Desktop 保存每个图标的独立位置，支持拖动摆放，并在区域缩小时修正越界位置。没有滚动条，也不响应滚轮滚动。

### 参数

#### data

`IDesktopItem[]`，默认 `[]`。每项必须有唯一、非空的字符串 `id` 和 `name`，可设 `icon`、`badge`（角标：内置 `'link'` 快捷方式小箭头或图片 URL / Data URL）、`badgePosition`（单项角标位置，覆盖控件默认 `badgePosition`）、`path`（通用文件拖拽载荷）、`type`（0 文件夹，1 文件）和 `locked`。缺少 ID 的项不显示，重复 ID 只使用第一项。ID 与名称、数组顺序无关；名称或顺序变化不会改变图标身份。`locked` 仅阻止用户拖动，区域调整时仍可重排。自定义业务字段可附加在原数据上，默认插槽和 `badge` 插槽均可取得该项。

#### modelValue

`string[]`，默认 `[]`。选中图标的 ID 数组，使用 `v-model` 双向绑定。删除图标或切换单选时自动清理选择；缩小区域不会删除溢出项的选择。Ctrl/Command+A 选择当前显示的图标。

#### positions

`TDesktopPositions`，默认 `{}`。使用 `v-model:positions` 双向绑定。结构为 `{ [id]: { x, y } }`，坐标单位为控件内边缘起算的物理像素，包括 `padding`。RTL 下已经保存的坐标不镜像；自动分配新位置时从右侧开始。没有指定位置的项自动分配空位。

这里保存的是用户期望的位置，不是因窗口缩小而临时调整的显示位置。控件不修改输入对象；新图标分配位置、主动设置位置、拖动或整理后输出新的独立快照，数据删除时移除其位置。窗口缩小时只调整显示布局，恢复空间后重新使用保存位置，不把临时位置回写给父组件；可以直接持久化本属性。

手动移动只更新参与拖动的图标；若主动占据了其他图标原先的保存位置，让位项重新寻找空位。其他因窗口缩小而临时移动的图标仍会恢复。应用主动修改的位置同样优先处理。`layout.detail.positions` 是当前显示布局，`layout.detail.preferredPositions` 是可持久化布局。

#### disabled

`boolean | string`，默认 `false`。禁用用户输入，包括打开图标、拖动、框选和菜单；属性和尺寸变化仍同步布局。

#### plain

`boolean | string`，默认 `false`。设为 `true` 隐去控件背景和外边框，适合放在桌面 Form 中。此模式或设置了 `background` 时，图标悬停、选中和目录拖入反馈使用浅色半透明底色，选中和键盘活动项带边框，保留壁纸细节。普通主题背景模式仍沿用主题反馈。主题可通过 `--g-desktop-background-hover`、`--g-desktop-background-selected`、`--g-desktop-background-active` 及对应的 `--g-desktop-border-color-hover/selected/active` 覆盖这些状态。

#### keepActive

`boolean | string`，默认 `false`，模板属性为 `keep-active`。保持正常文字颜色，不继承 Form 失焦时的灰色外观，适合置底桌面。只影响视觉，不改变 Form 焦点、键盘输入归属或控件的焦点提示；`disabled` 仍显示禁用颜色，自定义插槽内子控件自身的状态也不被覆盖。

#### background

`string`，默认 `''`。CSS `background` 简写，可设置颜色、渐变或 `url(...)` 图片，不叠加遮罩或滤镜。图片应由应用加载为可访问的 URL 或数据 URL；不会自动读取 `/package/` 路径。设置后覆盖控件的主题背景，`plain` 仍控制边框和默认背景。

#### backgroundSize

`string`，默认 `''`，模板属性为 `background-size`。遵循 CSS `background-size`：`cover` 保持比例填满并裁切，`contain` 保持比例完整显示，`100% 100%` 拉伸填满，`auto` 使用原始尺寸，也支持 `160px auto` 等自定义尺寸。空值保留 `background` 简写或样式中的尺寸设置；未设置时按 CSS 默认 `auto`。

#### backgroundRepeat

`string`，默认 `''`，模板属性为 `background-repeat`。支持 CSS 的 `no-repeat`、`repeat`、`repeat-x`、`repeat-y`、`space` 和 `round`。空值保留原有设置；未设置时按 CSS 默认 `repeat`。平铺通常搭配 `auto` 或自定义尺寸。

#### backgroundPosition

`string`，默认 `''`，模板属性为 `background-position`。支持 `center`、`left top`、`right bottom`、百分比和长度等 CSS 位置。空值保留原有设置；未设置时按 CSS 默认 `0% 0%`。尺寸、平铺、位置互相独立，非空参数覆盖 `background` 简写中的对应设置。

#### textShadow

`boolean | string`，默认 `false`，模板属性为 `text-shadow`。为默认图标名称启用浅色文字和深色多重阴影，提高复杂壁纸上的可读性，不改变壁纸或图标色值。失焦、悬停和选中仍保留名称阴影，禁用时使用主题禁用文字色。主题可通过 `--g-desktop-label-color` 和 `--g-desktop-label-shadow` 覆盖颜色与阴影；自定义默认插槽自行处理文字样式。壁纸由父 Form 提供时也可独立开启。

#### multi

`boolean | string`，默认 `true`。是否支持多选和成组拖动。

#### ctrl

`boolean | string`，默认 `true`。多选时按住 Ctrl/Command 切换选中项。设为 `false` 时普通点击也切换选中项。Shift 依数据顺序选中范围；框选支持 Ctrl/Command 反选和 Shift 添加。

#### selection

`boolean | string`，默认 `true`。是否允许在空白区拖动框选。

#### draggable

`boolean | string`，默认 `true`。是否允许用户拖动；不影响应用通过 `positions` 主动摆放。

#### autoArrange

`boolean | string`，默认 `false`，模板属性为 `auto-arrange`。开启后依数据顺序紧凑排列并停止桌面内部的手动摆放，但仍可拖到目录或其他控件，输入位置也由自动排列修正。关闭后保留当前排列。与网格吸附是独立选项。

#### snap

`boolean | string`，默认 `true`。吸附到不可见网格；关闭后保留合法的自由像素坐标。两种模式都避免最终位置重叠。

#### direction

`'column' | 'row'`，默认 `'column'`。空位按先纵向后横向或先横向后纵向分配，不重新排列已有合法位置；需要整体重新排列时调用 `arrange()`。

#### size

`number | string`，默认 `48`。图像尺寸；超过格子的内容区域时自动限制，长名称最多显示两行。

#### cellWidth

`number | string`，默认 `96`，最小 `24`。单个图标格子的宽度，包含图像、名称和内部留白。模板属性为 `cell-width`。

#### cellHeight

`number | string`，默认 `96`，最小 `40`。单个图标格子的高度。模板属性为 `cell-height`。较大的图像应同时增大格子尺寸。

#### gap

`number | string`，默认 `8`。格子之间的间距，最小 `0`。

#### padding

`number | string`，默认 `8`。区域边缘留白，最小 `0`。默认网格原点为 `(8, 8)`，相邻格子间距为 `cellWidth + gap` 和 `cellHeight + gap`。

#### badgePosition

`'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'`，默认 `'bottom-start'`，模板属性为 `badge-position`。图标角标的默认定位（逻辑方向，RTL 下自动镜像，默认位于左下角，符合常见系统的快捷方式角标习惯）；单项可通过 `item.badgePosition` 单独覆盖。内置 `'link'` 预设直接使用主题全局 `--g-color`、`--g-pure`、`--g-border-color`、`--g-radius` 与 `--g-shadow` 变量，并随 RTL 自动镜像。

### 事件

#### select

`(event: IDesktopSelectEvent) => void`。用户完成选择时触发，`event.detail.value` 为选中 ID 的独立数组。程序回写 `v-model` 不触发此事件。框选预览在松手时一次性同步选择，取消则恢复。

#### open

`(event: IDesktopOpenEvent) => void`。双击、Enter 或默认溢出菜单请求打开图标时触发，`event.detail.value` 为图标 ID 数组。控件只报告请求，实际打开行为由应用处理。

#### layout

`(event: IDesktopLayoutEvent) => void`。布局变化后触发，`detail` 包含显示位置 `positions`、保存位置 `preferredPositions`、`overflow` 和 `reason`。来源为 `data`、`positions`、`resize`、`options`、`arrange` 或 `drag`。拖动期间显示公共拖拽反馈，并在本桌面空白落点显示主题色位置预览；预览与最终摆放共用吸附、边界限制和碰撞处理，多选时预览整组落点。原图标和其他图标保持原位，预览不回写位置或触发布局事件；松手后才提交位置。移出桌面、进入目录或开启自动排列时不显示位置预览。取消、失焦、双指介入或卸载均清理反馈和会话。应用可以根据本事件保存最终位置。

#### overflow

`(event: IDesktopOverflowEvent) => void`。未放入区域的 ID 发生变化时触发，`event.detail.value` 为溢出 ID 数组；全部恢复显示时为 `[]`。

#### drop

`(event: IDesktopDropEvent) => void`。接收与 Iconview 相同的 `type: 'fs'` 通用拖拽数据，`detail` 包含：`self`（是否来自本实例）、`from`（源项目的 ID、索引、类型、路径及可选名称/图标）、`to`（目标目录项，桌面空白为 `null`）、`position`（落点在桌面内的坐标）及可选 `event`（指针事件，可读 Ctrl/Shift/Alt）。旧拖拽源可能不提供事件或 ID。

本实例拖到空白区属于摆放，触发 `layout`；拖到目录或从其他控件拖入时触发 `drop`。控件不擅自增删图标、复制文件或执行移动操作，由应用消费事件并更新数据。`draggable=false` 禁止拖出，仍可接收外部拖入；`disabled=true` 同时禁止发送和接收。

Desktop 和 Iconview 共用 `clickgo.modules.pointer.drag()`，它返回取消句柄，并复用 pointer 的 `setDragData/getDragData`、`data-drop`、`data-hover` 和 `dragenter/dragleave/drop` 协议，支持同一 ClickGo 页面内跨控件、Form 和 task 互通。取消、Esc、失焦、双指或卸载都不投递 `drop`，前景窗体遮挡时不会穿透投递到底层桌面。

### 插槽

**默认插槽**取得 `{ item, selected, position }`，可自定义图标和名称。内容仍在控件给定的格子内；交互子控件自行处理输入。

**badge** 为图标角标插槽，取得 `{ item, selected, position }`，定位在 `.icon` 的对应角落且不阻挡点击和拖拽。提供此插槽时优先渲染插槽内容，可插入自定义 DOM、`<cg-svg>` 或 `<cg-icon>`，无需重写整个图标和名称；未提供时按 `item.badge` 渲染内置 `'link'` 预设或自定义图片。

**pop** 为空白区菜单，取得 `{ position, selected, overflow }`。`position` 是右键或长按位置，`overflow` 为未放下的图标数据。

**itempop** 为图标菜单，取得 `{ item, selected }`。右键先选择未选中的目标，已选中的多选组保持选择。支持触屏长按及 ContextMenu/Shift+F10。菜单使用 ClickGo 系统弹层，保持 Form 隔离。 按 Esc 关闭本控件菜单并恢复桌面焦点，保留当前选择。

**overflow** 取得 `{ items }`，可替换默认 `+N` 入口。替换时应提供这些图标的可达入口。

### 布局边界

先保留所有合法且不碰撞的位置，再为越界或冲突项寻找最近空格，避免数据前部新增项抢占已有位置。区域增大时恢复保存位置，并重新显示溢出项。窗口尺寸引起的临时重排不会覆盖保存位置。

有限区域无法在固定图标尺寸下容纳无限图标。容量不足时为 `+N` 菜单预留一格，未显示项的数据、选择和已有位置都保留；区域小于一格时改用紧凑入口。不会通过重叠、滚动或无限缩小图标隐藏这个限制。自由摆放产生碎片空隙时也可能出现溢出。

方向键依图标的实际物理位置导航，Home/End 跳到首尾，Space 选择，Enter 打开。坐标不随文字方向变化；标签使用自动文字方向。

### 方法

**arrange(): void** 主动整理全部图标，一次性紧凑排列并输出位置。

**open(ids: string[]): void** 请求打开给定图标，适合自定义溢出入口；禁用时不响应。

### 示例

```xml
<desktop :data="icons" v-model="selected" v-model:positions="positions" style="flex: 1;" @open="onOpen">
    <template v-slot:pop>
        <menulist><menulist-item @click="arrange">整理图标</menulist-item></menulist>
    </template>
    <template v-slot:itempop="d">
        <menulist><menulist-item @click="open(d.selected)">打开</menulist-item></menulist>
    </template>
</desktop>
```

参数演示位于 `demo/form/control/desktop`，可开关示例壁纸和文字阴影，调整裁切、适应、拉伸、原始尺寸、平铺及九宫格位置。实战演示位于 `demo/form/solution/desktop`，Form 仅包含 Desktop 控件，使用 `bottomMost = true`，Form 声明 `viewport state-max padding="safe"`，由框架管理全视口最大化和内容安全区；图标随任务栏换边留空，壁纸连续延伸到任务栏下，业务无需维护尺寸或屏幕监听。启用 `keep-active` 保持桌面失焦时的正常颜色。位置持久化和壁纸均由 demo 应用处理，仅在 `layout.reason` 为 `drag` 或 `arrange` 时保存 `preferredPositions`，避免窗口调整和属性回写重复写入。右键可设置或移除内置示例壁纸，Form 的 `background` 承载图片，唯一内容控件仍为 Desktop。Form 同样提供 `background-size`、`background-repeat`、`background-position`，右键菜单可独立调整；Desktop 启用 `text-shadow`，壁纸不再叠加主题色遮罩。Cross-form drag 按钮可打开 Iconview；拖入桌面空白时创建示例图标，拖入目录时展示请求，不修改真实文件。控件没有文件系统或窗口管理职责。

“Reverse data (stable IDs)”只颠倒 data 的顺序，用来验证手动位置按 ID 保存；开启自动排列时，顺序变化才会驱动整体重排。

设计参考：[Apple 桌面整理](https://support.apple.com/en-ke/guide/mac-help/-mh35951/mac)、[Windows 桌面图标位置 API](https://devblogs.microsoft.com/oldnewthing/20130318-00/?p=4933)、[KDE Folder View](https://docs.kde.org/stable_kf6/en/plasma-desktop/plasma-desktop/folder-view.html)。


## dialog
---

模态对话框组件。

### 参数

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`string`

内容间距。

#### width

`number` | `string`

宽度。

#### height

`number` | `string`

高度。

#### padding

`boolean` | `string`

是否显示内边距，默认 true。

#### buttons

`string[]`

底部按钮列表，默认 `['OK']`。

### 事件

#### select

`(item: string) => void`

点击底部按钮时触发。

### 样式

使用 flex 布局，垂直排列内容区域和底部按钮区。

内容区域背景色为 `var(--g-plain-background)`，支持自定义布局方向和间距。

底部按钮区有上边框，水平排列，按钮间有间距。

### 示例

```xml
<dialog :buttons="['Yes', 'No']" @select="onSelect">Content</dialog>
```

## dock
---

桌面软件侧栏停靠容器。与 `dock-group`、`dock-item` 搭配使用；需要多列时，在 Dock 内并排放置 `dock-column`，每列拥有独立的宽度和展开偏好。单列旧用法保持兼容，业务状态由 Form/Panel 编排。

所属 Form 宽度小于 `600px` 时，Dock 自动收起。多列布局还会根据 Form、浏览器视窗和 `min-content-width` 提前收起空间不足的列，按插槽顺序优先收起前面的列；将重要的主列放在最后。尺寸恢复后自动恢复用户的展开偏好，不改写双向绑定值。所有列共享浮层调度，同一 Form 同时只显示一个 Dock 浮层。浮层的宽度和高度限制在所属 Form 与浏览器视窗的交集内。

顶部按钮与 Dock、DockColumn、Toolbox 共用原生 `sidebar-toggle`，采用相同的双箭头、底色、交互反馈和底部分隔线；Tip 随当前操作更新。

### 参数

#### expanded

`boolean` | `string`

双向绑定，是否展开，默认 `true`。

#### width

`number` | `string`

展开宽度，默认 `280`，兼容数字、数字字符串及 CSS 长度。拖动后保存为像素数，可通过 `v-model:width` 接收。

#### minWidth

`number` | `string`

拖拽调整宽度的下限，单位为像素，默认 `160`。空间不足时以可用空间为上限；不修改初始 `width`。

#### maxWidth

`number` | `string`

拖拽调整宽度的上限，单位为像素，默认 `0`，表示使用可用空间；不修改初始 `width`。

#### resizable

`boolean` | `string`

是否允许在展开模式下拖拽调整侧栏宽度，默认 `true`；同时控制分隔条的键盘调整。聚焦分隔条后，左右方向键每次调整 `10px`。拖拽时按 Escape 可取消，完成后通过 `update:width` 提交；可使用 `v-model:width` 保存，不绑定时控件也会保留调整结果。

#### position

`'left'` | `'right'`

侧栏所在位置，控制边框、折叠箭头和浮动面板的展开方向，默认 `right`。

#### minContentWidth

`number` | `string`

为其他工作区保留的宽度，默认 `320` 像素，用于单列拖拽上限及多列自动收起和拖拽上限；应包含工具箱、其他侧栏及工作区需要的宽度。单列旧用法的初始 `width` 不受此参数强制修正。

### 方法

#### toggle

`() => void`

切换展开状态。

#### closeFloat

`() => void`

关闭当前浮动面板。

### 示例

```xml
<dock v-model:expanded="expanded" position="left">
    <dock-group v-model="selected">
        <dock-item name="layers" label="Layers" lazy cache>
            <layer-list></layer-list>
        </dock-item>
    </dock-group>
</dock>
```

```xml
<dock position="right" min-content-width="360">
    <dock-column v-model:expanded="projectExpanded" width="220" label="Project">
        <dock-group v-model="projectTab" grow>
            <dock-item name="project" label="Project"></dock-item>
            <dock-item name="history" label="History"></dock-item>
        </dock-group>
    </dock-column>
    <dock-column v-model:expanded="settingsExpanded" width="300" label="Settings">
        <dock-group v-model="settingsTab" grow>
            <dock-item name="generate" label="Generate"></dock-item>
        </dock-group>
        <dock-group model-value="edit">
            <dock-item name="edit" label="Edit"></dock-item>
        </dock-group>
    </dock-column>
</dock>
```

同一个 Dock 中不要混用直接的 `dock-group` 与 `dock-column`。多列宽度由各列决定，根 Dock 的 `width`、`minWidth`、`maxWidth` 和 `resizable` 仅控制单列用法；多列时在各 `dock-column` 上设置。


## dock-column
---

Dock 的独立列容器，在同一 `dock` 内使用多个 `dock-column` 即可组成双列或多列侧栏。列内放置 `dock-group`，原有的分组切换、折叠、lazy/cache 和浮层访问保持一致。

顶部按钮与 Dock、DockColumn、Toolbox 共用原生 `sidebar-toggle`，采用相同的双箭头、底色、交互反馈和底部分隔线；Tip 随当前操作更新。

### 参数

#### expanded

`boolean` | `string`

双向绑定，用户希望当前列展开，默认 `true`。空间不足时只自动收起，不改变绑定值；恢复空间后重新展开。

#### width

`number` | `string`

展开时的像素宽度，默认 `280`，最小 `40`。收起宽度由主题决定。

#### minWidth

`number` | `string`

拖拽调整宽度的下限，单位为像素，默认 `160`。空间不足时以可用空间为上限；不修改初始 `width`。

#### maxWidth

`number` | `string`

拖拽调整宽度的上限，单位为像素，默认 `0`，表示使用可用空间；不修改初始 `width`。

#### resizable

`boolean` | `string`

是否允许在展开模式下拖拽调整列宽，默认 `true`；同时控制分隔条的键盘调整。聚焦分隔条后，左右方向键每次调整 `10px`。拖拽时按 Escape 可取消，完成后通过 `update:width` 提交；可使用 `v-model:width` 保存，不绑定时控件也会保留调整结果。

#### label

`string`

列名称，用于展开/收起提示和按钮的无障碍名称，默认空字符串。

### 方法

#### toggle

`() => void`

切换本列展开偏好。自动收起时使用分组图标访问浮层，不能强行挤占工作区。

### 示例

```xml
<dock position="right">
    <dock-column v-model:expanded="expanded" width="240" label="Project">
        <dock-group v-model="tab" grow>
            <dock-item name="layers" label="Layers"></dock-item>
        </dock-group>
    </dock-column>
</dock>
```


## dock-group
---

Dock 分组控件，使用稳定的字符串 `name` 管理选中项，不依赖子项顺序。

展开状态下，普通分组按内容自然高度布局，设置 `grow` 的分组共享剩余高度。可拖动相邻展开分组之间的横向分隔条，调整两组的基准高度。折叠分组或收起侧栏时保留基准高度，重新展开后继续使用。可直接放在 `dock` 内，也可放在 `dock-column` 内。

标题栏保留折叠按钮，提供 `menu` 插槽时另显示省略号菜单。收起侧栏后的浮层标题同样支持菜单。浮层按内容自适应高度，超出 Form、视窗或 `maxFloatHeight` 限制时在内容区滚动。

标题栏保持单行，空间不足时标签文字省略，悬停通过 Tip 显示完整名称。标签过多时可横向滚动或使用滚轮浏览，不显示浏览器原生滚动条；折叠与菜单按钮保留在滚动区域外。

### 参数

#### modelValue

`string`

双向绑定，当前选中的 `dock-item` name。

#### collapsed

`boolean` | `string`

双向绑定，当前分组是否折叠，默认 `false`。

#### collapsible

`boolean` | `string`

是否显示分组折叠按钮，默认 `true`。

#### grow

`boolean` | `string`

展开模式下是否填充所在 Dock 或 DockColumn 的剩余高度，默认 `false`。多个参与伸缩的分组在各自基准高度上均分余量。分隔条调整后，Form 变高时 `grow` 分组继续填充新增空间。

#### height

`number` | `string`

双向绑定，分组包含标题、内容和边框的基准高度，单位像素，默认 `0`。调用方设置正数时，该高度优先于 `grow`。将高度改为 `0` 可恢复自动布局。拖拽实时预览，完成后发出 `update:height`，键盘调整立即发出该事件。`v-model:height` 回写分隔条产生的值时保留原有伸缩模式。按 Escape、指针取消或卸载时，恢复本次拖拽前的布局，且不发出高度事件。窗口空间不足时，分组可以压缩并在内容区滚动，保存的基准高度仍可用于恢复布局。

#### minHeight

`number` | `string`

拖拽时的总高度下限，默认 `60`，至少保留标题栏。若当前高度已低于下限，拖动不会强制放大分组。初始 `height` 不受此参数强制修正。

#### resizable

`boolean` | `string`

是否允许拖拽调整分组高度，默认 `true`；同时控制分隔条的键盘调整。相邻两组均展开且允许调整时显示分隔条。向下拖动先使用列底部的空余高度，下一组保持原高；余量用尽后再缩小下一组。向上拖动将减少的高度交给下一组。没有余量时两组总高度不变，后续分组保留各自高度。聚焦分隔条后，上下方向键每次调整 `10px`，同时按 Shift 调整 `1px`。

#### maxFloatHeight

`number` | `string`

收起侧栏后的浮层内容容器高度上限，默认 `0`，表示使用 Form 与视窗内的可用高度；正数为像素上限。

### 插槽

#### menu

标题栏省略号弹出的原生菜单内容，可放 `menulist`。作用域参数 `name` 为当前选中的 `dock-item` 名称；切换标签或展开模式时关闭菜单。未提供此插槽时隐藏菜单按钮。

```xml
<dock-group v-model="selected" v-model:height="panelHeight">
    <dock-item name="layers" label="Layers"></dock-item>
    <template v-slot:menu="{name}">
        <menulist>
            <menulist-item @click="resetPanel(name)">Reset panel</menulist-item>
        </menulist>
    </template>
</dock-group>
```

### 方法

#### toggleCollapsed

`() => void`

切换分组折叠状态。

### 示例

```xml
<dock-group v-model="selected" v-model:collapsed="collapsed" grow>
    <dock-item name="brush" label="Brush"></dock-item>
    <dock-item name="layers" label="Layers"></dock-item>
</dock-group>
```


## dock-item
---

Dock 内容项。首次激活时才挂载 slot 内容，并可在切换后保留组件状态。

### 参数

#### name

`string`

必填，当前项的稳定标识。

#### label

`string`

显示名称。

#### icon

`string`

收起模式图标。

#### lazy

`boolean` | `string`

是否首次激活时才挂载，默认 `true`。

#### cache

`boolean` | `string`

激活后是否保留内容实例，默认 `true`。


## drawer
---

侧边滑出的抽屉组件，支持遮罩覆盖抽屉（`overlay`）与无遮罩右侧伴随分栏（`push`，窄容器自动退化为遮罩抽屉）两种形态。

### 参数

#### modelValue

`boolean` | `string`

双向绑定，是否显示，默认 false。

#### title

`string`

标题。

#### width

`number` | `string`

宽度，默认 `35%`。支持 `v-model:width` 同步拖拽后的像素宽度。

#### padding

`boolean` | `string`

主内容区是否保留默认内边距，默认 true；不影响标题和 footer 的内边距。设为 false 后，由插槽内容自行安排留白。嵌入 Flow 等滚动容器时，将所需留白放在滚动内容内部，为控件焦点描边和阴影保留空间。

#### mode

`'overlay'` | `'push'`

展示模式，默认 `'overlay'`（带遮罩的覆盖式抽屉）；设为 `'push'` 时作为无遮罩右侧伴随栏与主内容区并排展示，切换主区 Panel 不销毁内容，父容器宽度小于 `collapseWidth` 时自动退化为覆盖抽屉。

#### resizable

`boolean` | `string`

是否允许在 `push` 伴随模式下拖拽左侧分隔条调整宽度，默认 false。聚焦分隔条时支持左右方向键每次微调 `10px`。

#### minWidth

`number` | `string`

拖拽调整宽度的下限（像素），默认 `260`。

#### maxWidth

`number` | `string`

拖拽调整宽度的上限（像素），默认 `0`（自动不超过父容器宽度的 80%）。

#### collapseWidth

`number` | `string`

`push` 模式下父容器宽度小于该阈值（像素）时自动退化为 `overlay` 覆盖抽屉，默认 `760`。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

#### close

`boolean` | `string`

点击遮罩层是否关闭，默认 false。

### 插槽

#### default

主内容区。

#### title

可选，自定义头部标题栏左侧区域（如会话切换下拉按钮）；未提供时默认渲染 `title` 文本属性。

#### header-extra

可选，头部标题栏右侧、关闭按钮左侧的附加操作区（如新对话、全屏按钮）。

#### footer

可选，底部固定操作区。

### 事件

#### changed

`() => void`

状态改变后触发。

### 样式

`overlay` 模式使用固定覆盖定位与半透明遮罩从侧边滑出；`push` 模式作为 Flex 伴随列位于右侧，无遮罩且不阻挡主工作区交互，支持拖拽分隔条调整宽度并自动适配明暗主题与 RTL 方向。

### 示例

```xml
<drawer v-model="show" title="Drawer Title">Content</drawer>
```

无遮罩右侧伴随栏（可拖拽调宽，窄屏自动转覆盖抽屉）：

```xml
<drawer v-model:width="asideWidth" v-model="asideOpen" mode="push" title="Assistant" resizable :padding="false" direction="v">
    <template v-slot:header-extra>
        <button plain @click="reset()">New</button>
    </template>
    <chat style="flex: 1; min-height: 0"></chat>
</drawer>
```


## echarts
---

ECharts 图表组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### data

`Record<string, any>`

ECharts 配置选项。

#### theme

`'light'` | `'dark'`

主题，默认 `light`。

### 事件

#### init

`(chart: any) => void`

图表初始化完成时触发，返回 ECharts 实例。

### 样式

使用 flex 布局，图表填满容器空间。支持所有 ECharts 图表类型。

图表响应容器大小变化自动重绘。支持主题切换。

### 示例

```xml
<echarts :data="chartOption" theme="light" @init="onInit"></echarts>
```

## eflow
---

流程图组件。

### 参数

#### gutter

`number` | `string`

子元素间距，默认空。

#### direction

`'v'` | `'h'` | `''`

滚动方向限制。`v` 仅允许垂直滚动，内容宽度被约束在容器内不产生横向溢出；`h` 仅允许水平滚动，子元素以行方向排列，高度被约束在容器内不产生纵向溢出；默认空值时两个方向均可滚动。

#### state

`'idle'` | `'loading'` | `'complete'`

加载状态。`idle` 表示空闲可加载，`loading` 表示加载中会展示旋转动画，此时不触发 `load` 事件；`complete` 表示已加载完毕，显示完成图形（圆点加线条），也不再触发 `load` 事件。默认 `idle`。

#### autoBottom

`boolean` | `string`

是否在内容增长或容器尺寸变化时自动保持在底部（`direction="h"` 时不生效），默认 false。用户向上滚动脱离底部后停止自动贴底，滚动回底部或调用 `toBottom()` 后恢复贴底。

### 事件

#### load

`(): void`

触底加载事件。当内容滚动至距底部 50px 以内时触发，仅在 `state` 为 `idle` 时生效。内容未填满容器时挂载后也会自动触发。

### 方法

#### toBottom

`(smooth?: boolean): void`

滚动到底部（`direction="h"` 时不生效）。`smooth` 为 `true` 时平滑滚动，默认 `true`。开启 `autoBottom` 时会同时恢复自动贴底状态。

#### checkLoad

`(): void`

手动检查是否满足触底条件并触发 `load` 事件，一般无需直接调用。

### 样式

该控件采用 flex 布局，由顶部的画布区域和底部的横向滚动条区域组成。画布区域内部包含一个可平移的显示容器。

支持通过鼠标或触摸在非节点区域进行点击拖拽操作，从而实现画布的平移。当内容超出显示范围时，组件会自动显示自定义的 `cg-scroll` 滚动条，以保证在不同平台上具有一致的交互体验。

底部加载区域（`.load-footer`）在 `state` 为 `loading` 或 `complete` 时显示，居中展示加载或完成图形。图形颜色跟随主题变量 `--g-color`，以保证多主题的一致性和框架的跨语言通用性。

### 示例

```xml
<eflow direction="v" :gutter="10" :state="state" @load="onLoad">
    <div v-for="item in list" :key="item.id">{{ item.name }}</div>
</eflow>
```

```typescript
public async onLoad(): Promise<void> {
    this.state = 'loading';
    const res = await fetchPage(++this.page);
    this.list.push(...res.items);
    this.state = res.hasMore ? 'idle' : 'complete';
}
```

## empty
---

空状态占位组件，用于显示无数据时的提示。

### 参数

#### tip

`boolean` | `string`

是否显示提示文字，默认 false。

#### layer

`boolean` | `string`

是否显示为遮罩层模式，默认 true。

### 样式

使用 flex 布局，内容居中显示。显示空状态图标和可选的提示文字。

遮罩层模式下使用绝对定位覆盖父元素。非遮罩层模式下作为普通内容显示。

支持多语言提示文字，图标和文字颜色为辅助色。

### 示例

```xml
<empty :tip="true"></empty>
```

## fabric
---

封装了 fabric.js 画布，可以对画布上元素进行拖拽、旋转、缩放，并支持仿 PS 的图层选择模式。

### 参数

#### disabled

`boolean` | `string`

禁用画布交互。

#### autoLayer

`boolean` | `string`

自动图层选择模式，默认为 `true`。

- `true` 或 `'layer'`：点击画布对象时自动切换到该对象所在的叶子图层。
- `'group'`：点击画布对象时自动切换到该对象所属的最顶层文件夹（若对象不在任何文件夹中则退回到叶子图层本身）。功能类似 PS 中"自动选择"的"组"模式。
- `false`：关闭自动切换，只有通过 `layer` 属性手动指定的对象才能响应鼠标事件，其他对象完全穿透。

#### transform

`boolean` | `string`

是否显示控制点（自由变换句柄，即缩放/旋转手柄），默认为 `true`。关闭后激活对象仍可拖动，但不能通过控制点进行缩放和旋转。

#### layer

`string[]`

双向绑定当前激活图层列表，值为图层或文件夹的 `name` 数组。`autoLayer` 为 `true` 时由控件根据用户交互自动更新（仅含叶子图层 `name`，不含文件夹名）；`autoLayer` 为 `'group'` 时自动更新为最顶层文件夹的 `name`；`autoLayer` 为 `false` 时可通过此属性从外部手动指定激活图层，支持同时传入多个 `name` 以实现多图层联动操作（拖动、自由变换等会同时影响所有指定图层）。传入文件夹 `name` 时，控件会自动展开该文件夹内的所有子图层并将它们全部激活，适用于层面板中直接选中文件夹的场景。无选中时为空数组 `[]`。

#### selector

`boolean` | `string`

是否显示框选矩形（拖拽空白区域来多选对象的虚线选框），默认为 `true`。

#### mode

`''` | `'pan'` | `'zoom'` | `'marquee'`

画布交互模式，默认为 `''`（正常模式）。`'pan'` 为平移模式（类似 PS 按住空格键），开启后所有对象不响应事件，拖拽任意位置将平移整个画布 viewport。`'zoom'` 为拖拽缩放模式（类似 PS Z 键），开启后所有对象不响应事件，在画布任意位置按住鼠标并左右拖动即可缩放：向右拖动放大，向左拖动缩小，鼠标按下的点在缩放过程中保持位置不动（锁定点缩放）。`'marquee'` 为选区模式（类似 PS 选框工具），开启后所有对象不响应事件，在画布任意位置按住鼠标并拖动来绘制矩形选区虚线框，释放后根据 `marqueeCompose` 模式将新选区与已有选区进行组合。

#### marqueeCompose

`'replace'` | `'add'` | `'subtract'` | `'intersect'`

选区组合模式，默认为 `'replace'`，仅在 `mode` 为 `'marquee'` 时有效。

- `'replace'` — 新选区替换已有选区
- `'add'` — 新选区与已有选区合并
- `'subtract'` — 从已有选区中减去新选区覆盖的区域
- `'intersect'` — 仅保留已有选区与新选区的交集部分

在 `'replace'` 模式下，若鼠标在已有选区内按下则进入移动选区状态（拖拽可移动整个选区）；在选区外按下则创建新选区并替换旧选区。

#### zoomMin

`number` | `string`

画布最小缩放倍数，默认为 `0.01`（即 1%）。

#### zoomMax

`number` | `string`

画布最大缩放倍数，默认为 `100`（即 10000%）。

#### artboardWidth

`number` | `string`

画板宽度（像素），默认为 `0`（不启用画板）。与 `artboardHeight` 同时设置时生效：画布扩展为铺满整个控件，中间显示指定尺寸的白色画板，四周为灰色背景。此模式下控制点与拖拽响应在整个控件范围内有效，对象移到画板外时控制点依然可见。

#### artboardHeight

`number` | `string`

画板高度（像素），默认为 `0`（不启用画板）。

#### artboardBg

`string`

画板外背景色，支持任意 CSS 颜色字符串，默认为 `#7a7a7a`。空字符串表示透明，可以透过到 HTML 背景层。仅在启用画板模式（`artboardWidth` 和 `artboardHeight` 同时非 0）时有效。

#### artboardFill

`string`

画板内填充色，支持任意 CSS 颜色字符串，默认为 `#ffffff`（白色）。空字符串表示画板内容透明，可以透过到 HTML 背景层。仅在启用画板模式时有效。

#### cursor

`string`

悬停和拖动对象时的鼠标指针样式，默认为 `'default'`。支持任意 CSS cursor 值，如 `'move'`、`'pointer'`、`'crosshair'` 等。当 `transform` 开启时，控制点区域会始终显示 `move`，该参数控制的是非控制点区域的指针样式。

#### snap

`boolean` | `string`

吸附模式，默认为 `false`。开启后移动对象时自动检测与其他对象和画板的对齐关系，在接近时吸附到对齐位置，并显示青色辅助线（类似 Photoshop 智能参考线）。

吸附参考点包括：
- 其他可见对象的左边缘、右边缘、水平中心
- 其他可见对象的上边缘、下边缘、垂直中心
- 画板的左边缘、右边缘、水平中心（有画板时）
- 画板的上边缘、下边缘、垂直中心（有画板时）

移动对象自身的左、右、中心和上、下、中心都会参与吸附判定。拖拽结束后辅助线自动消失。

#### snapThreshold

`number` | `string`

吸附阈值，默认为 `5`（屏幕像素）。移动对象的参考点距离吸附线小于此值时触发吸附。该值为屏幕像素，会自动根据当前缩放倍数换算为 canvas 坐标。

### 事件

#### init

`(canvas: fabric.Canvas) => void`

加载成功并初始化 fabric.js Canvas 对象后触发，可通过此对象调用所有原生 API。

#### layerchange

`(event: { detail: { prev: string[]; next: string[] } }) => void`

激活图层变更时触发（仅 `autoLayer` 非 `false` 时）。`event.detail.prev` 为变更前的图层 name 数组，`event.detail.next` 为变更后的图层 name 数组，取消选中时为空数组。同时选中多个对象时，`event.detail.next` 包含所有选中对象的 name。`autoLayer` 为 `'group'` 时，`next` 中的 name 为最顶层文件夹的 name。

#### marqueechange

`() => void`

选区变更时触发，包括创建新选区、移动选区、组合选区、清除选区等所有导致选区矩形列表发生变化的操作。可在此事件中读取 `access.marquee` 获取最新的选区数据。

#### layerlistchange

`(event: { detail: { type: 'add' | 'remove' | 'rename' | 'visible' | 'locked' | 'move'; names: string[]; value?: string | boolean; } }) => void`

图层列表发生变化时触发，`event.detail` 精确描述本次变更的内容：

- `type` — 变更类型：
  - `'add'` — 新建图层或文件夹（调用 `addLayer`、`addFolder` 或首次 `canvas.add` 自动注册）
  - `'remove'` — 移除图层（调用 `removeLayer`）
  - `'rename'` — 重命名（调用 `renameLayer`），`value` 为新显示名称
  - `'visible'` — 可见性变更（调用 `setLayerVisible`），`value` 为新可见状态（`true` 表示可见）
  - `'locked'` — 锁定状态变更（调用 `setLayerLocked`），`value` 为新锁定状态
  - `'move'` — 图层移动（调用 `moveLayer`）
- `names` — 本次变更所涉及的图层/文件夹 name 列表
- `value` — 仅 `rename`、`visible`、`locked` 类型时携带，含义见上

可在此事件中读取 `layerList` 获取最新的完整图层树。

#### objectchanged

`(event: { detail: { name: string; left: number; top: number; scaleX: number; scaleY: number; angle: number; width: number; height: number; } }) => void`

对象完成变换（移动、缩放或旋转）后触发，即鼠标释放且 fabric 内部发出 `object:modified` 时。多选操作时，会为每个被修改的对象分别发射一次此事件。内部画板矩形不会触发此事件。

`event.detail` 包含：
- `name` — 被修改对象的 name
- `left`、`top` — 对象左上角在 canvas 内部坐标系中的位置
- `scaleX`、`scaleY` — 水平/垂直缩放比例
- `angle` — 旋转角度（单位：度）
- `width`、`height` — 对象自身尺寸（不含缩放）

### 属性

#### access.canvas

`fabric.Canvas | undefined`

fabric.js Canvas 对象，在 `init` 事件触发后可用。可通过此对象调用所有 fabric.js 原生 API，如添加/移除对象、获取图层列表、设置视图变换等。

#### artboard

`{ left: number; top: number; width: number; height: number; } | null`

当前画板在 canvas 中的位置与尺寸。启用画板模式时（`artboardWidth` 和 `artboardHeight` 同时非 0）此值为对象，包含：
- `left` — 画板左上角在 canvas 中的 x 坐标
- `top` — 画板左上角在 canvas 中的 y 坐标
- `width` — 画板宽度
- `height` — 画板高度

未启用画板模式时为 `null`。用户可通过控件引用读取此属性，并据此计算对象相对于画板的坐标（如 `objLeft - this.refs.fabric.artboard.left`）。

#### access.marquee

`Array<{ x: number; y: number; width: number; height: number; }>`

当前选区矩形列表（canvas 内部坐标系），无选区时为空数组。每个矩形包含：
- `x` — 矩形左上角在 canvas 中的 x 坐标
- `y` — 矩形左上角在 canvas 中的 y 坐标
- `width` — 矩形宽度
- `height` — 矩形高度

使用 `subtract` 或 `add` 组合模式时，列表中可能包含多个矩形。

#### layerList

```typescript
Array<{
  'type': 'layer' | 'folder';
  'name': string;              // 图层/文件夹唯一标识，对应 fabric 对象的 name 属性
  'title': string;             // 图层/文件夹显示名称
  'locked': boolean;           // 是否锁定（锁定后不可拖拽、缩放等）
  'hidden': boolean;           // 是否隐藏（隐藏后不可见且不可交互）
  'children'?: Array<...>;     // 子图层列表，仅当 type='folder' 时存在
}>
```

完整的图层树结构，支持多级嵌套文件夹。具有响应式。包含两类元素：
- 通过 `addLayer` 创建的空图层（未包含任何对象）
- 通过 `addFolder` 创建的文件夹容器
- 通过 `canvas.add(obj)` 加入对象时自动注册的图层

子图层会继承父文件夹的 `hidden` 和 `locked` 状态（即父文件夹隐藏时，其所有子图层也不可见；父文件夹锁定时，其所有子图层也不可交互）。

注意：手动删除某图层内所有对象不会自动移除该图层，需显式调用 `removeLayer` 才能销毁。

### 方法

#### zoomActual

恢复画布为实际像素（1:1，即缩放倍数为 1），同时将画板（或 canvas 原点）居中显示。

#### zoomFit

将画布缩放到恰好完整显示画板（有画板模式时）或 canvas（无画板时）的最大比例，同时居中显示。等同于「适应屏幕」。

#### zoomIn

以画布中心为锁定点放大，每次放大 1.25 倍。

#### zoomOut

以画布中心为锁定点缩小，每次缩小为原来的 1/1.25。

#### zoomTo

```typescript
zoomTo(zoom: number, screenX?: number, screenY?: number): void
```

将画布缩放到指定倍数，以 `(screenX, screenY)` 为锁定点（canvas 元素内的屏幕坐标），内部调用 fabric 原生 `zoomToPoint`。缩放结果受 `zoomMin` / `zoomMax` 限制。

**参数**：
- `zoom` — 目标缩放倍数
- `screenX` — 锁定点在 canvas 元素内的屏幕 x 坐标，默认 `0`
- `screenY` — 锁定点在 canvas 元素内的屏幕 y 坐标，默认 `0`

#### clearMarquee

清除所有选区并触发 `marqueechange` 事件。切换 `mode` 不会自动清除选区，需用户手动调用此方法。

#### getMarqueeRect

```typescript
getMarqueeRect(): { x: number; y: number; width: number; height: number; } | null
```

获取所有选区的外接矩形（canvas 内部坐标）。如果存在多个选区矩形（`add`/`subtract` 模式产生），返回包含所有矩形的最小外接矩形。无选区时返回 `null`。

#### getMarqueeObjects

```typescript
getMarqueeObjects(): fabric.FabricObject[]
```

获取与选区有交集的 fabric 对象列表（排除内部画板矩形）。通过对象的包围盒与选区矩形进行交集判断。

#### getMarqueePolygon

```typescript
getMarqueePolygon(): Array<Array<{ x: number; y: number; }>>
```

获取选区外轮廓的多边形顶点数组（canvas 内部坐标）。对于 `add`/`subtract`/`intersect` 模式产生的不规则选区，会将所有矩形合并后提取外轮廓，并以顶点序列的形式返回。当选区存在多个不相交的独立区域时，返回多个多边形。无选区时返回空数组。

每个多边形为一组有序顶点，按顺序连接即可还原封闭轮廓（末尾顶点与起始顶点隐式闭合）。

#### setMarqueeRect

```typescript
setMarqueeRect(x: number, y: number, width: number, height: number): void
```

以编程方式设置选区为单个矩形（canvas 内部坐标），替换现有选区并触发 `marqueechange` 事件。

**参数**：
- `x` — 矩形左上角 x
- `y` — 矩形左上角 y
- `width` — 矩形宽度
- `height` — 矩形高度

#### addLayer

```typescript
addLayer(name: string, title?: string): boolean
```

新建一个空图层。若 `name` 为空、使用控件内部保留名称或已在图层树中，则返回 `false`；否则将新图层添加到根列表末尾并触发 `layerlistchange` 事件，返回 `true`。

**参数**：
- `name` — 图层唯一标识，须与树中其他层级的名称不重复
- `title` — 图层显示名称，默认等于 `name`

#### removeLayer

```typescript
removeLayer(name: string): void
```

移除图层及其下属的所有 fabric 对象，并触发 `layerlistchange` 事件。删除文件夹时会递归删除所有子图层对象。若当前激活范围包含该文件夹或任一子图层，会同时从 `layer` prop 中移除并触发 `update:layer`。`name` 不存在时不做任何操作。

**参数**：
- `name` — 要移除的图层 name

#### renameLayer

```typescript
renameLayer(name: string, title: string): boolean
```

修改图层或文件夹的显示名称。若 `name` 不存在返回 `false`，否则更新 `title` 并触发 `layerlistchange` 事件，返回 `true`。

**参数**：
- `name` — 图层 name
- `title` — 新的显示名称

#### setLayerVisible

```typescript
setLayerVisible(name: string, visible: boolean): boolean
```

设置图层或文件夹的可见性。若 `name` 不存在返回 `false`，否则更新可见状态、触发 `layerApplyMode()` 和 `layerlistchange` 事件，返回 `true`。

隐藏图层会导致：
- 对应的 fabric 对象设置为 `visible: false`
- 对象不可交互（鼠标事件穿透）
- 文件夹隐藏时，其所有子图层也会隐藏

**参数**：
- `name` — 图层 name
- `visible` — 是否可见

#### setLayerLocked

```typescript
setLayerLocked(name: string, locked: boolean): boolean
```

设置图层或文件夹的锁定状态。若 `name` 不存在返回 `false`，否则更新锁定状态、触发 `layerApplyMode()` 和 `layerlistchange` 事件，返回 `true`。

锁定图层会导致：
- 对应的 fabric 对象不可拖拽、不可缩放、不可旋转
- 文件夹锁定时，其所有子图层也会被锁定

**参数**：
- `name` — 图层 name
- `locked` — 是否锁定

#### addFolder

```typescript
addFolder(name: string, title?: string): boolean
```

新建一个文件夹图层。若 `name` 为空、使用控件内部保留名称或已在图层树中，则返回 `false`；否则将新文件夹添加到根列表末尾并触发 `layerlistchange` 事件，返回 `true`。文件夹内可嵌套其他图层和文件夹。

**参数**：
- `name` — 文件夹唯一标识，须与树中其他层级的名称不重复
- `title` — 文件夹显示名称，默认等于 `name`

#### moveLayer

```typescript
moveLayer(names: string | string[], refName: string | null, position: 'before' | 'after' | 'inside'): boolean
```

跨级移动图层或文件夹到指定位置，支持批量移动（保持传入顺序）。若参数合法则移动并触发 `layerlistchange` 事件，返回 `true`；否则返回 `false` 不进行任何操作。

**使用场景**（类似 PS 拖拽）：
- 单个移动：`moveLayer('bg', 'icon', 'before')` — 将 'bg' 移到 'icon' 之前
- 多选移动：`moveLayer(['l1', 'l2'], 'folder', 'inside')` — 将两个图层都移入 'folder'
- 跨级移动：`moveLayer('item', null, 'after')` — 将 'item' 移到根列表末尾

**参数**：
- `names` — 要移动的图层/文件夹 name，单个字符串或数组，多选时保持传入顺序
- `refName` — 参考目标的 name；`null` 表示移动到根列表末尾
- `position` — 插入位置：
  - `'before'` — 插入到 refName 之前（同级）
  - `'after'` — 插入到 refName 之后（同级）
  - `'inside'` — 插入到 refName 文件夹内末尾（refName 必须是文件夹，否则返回 false）

**安全校验**：
- `refName` 不能在被移动项中（避免自身参考自身）
- 参考目标必须在移动前存在，`position='inside'` 时目标必须是文件夹
- 参考目标不能是被移动文件夹的子孙（避免循环嵌套）
- 不允许重复传入同一名称，也不允许同时移动父文件夹及其子项
- 所有校验均在修改图层树之前完成，失败时原结构保持不变

#### layerGetNames

```typescript
layerGetNames(): string[]
```

获取 `layerList` 中所有图层（非文件夹）的 name 扁平列表。会递归遍历整棵树并提取所有 `type='layer'` 的项的 name 值，按树的遍历顺序返回。

**返回值**：字符串数组，包含所有图层的 name

**示例**：
```typescript
// 若 layerList 为：[
//   { type: 'layer', name: 'bg', ... },
//   { type: 'folder', name: 'effects', children: [
//     { type: 'layer', name: 'glow', ... }
//   ]}
// ]
// 则返回 ['bg', 'glow']
const names = this.refs.fabric.layerGetNames();
```

#### snapApply

```typescript
snapApply(target: fabric.FabricObject, rawLeft?: number, rawTop?: number): void
```

对目标对象应用吸附调整（`snap` 开启时）。通常由控件内部在 `object:moving` 事件中自动调用，外部一般无需直接使用。但如果通过编程方式移动对象后希望应用吸附效果，可以手动调用此方法。

**参数**：
- `target` — 要调整的 fabric 对象或 ActiveSelection
- `rawLeft` — 原始 left 坐标（可选，用于保留亚像素累计值）
- `rawTop` — 原始 top 坐标（可选）

#### snapClearGuides

清除当前显示的所有吸附辅助线。通常在拖拽结束时由控件自动调用。

### 插槽

无

### 样式

采用相对定位布局。内部包含 canvas 绘图区域，其宽高会随外部容器自动调整。在引擎加载期间，画布会显示 loading 过渡状态；若引擎模块获取失败，则会显示错误提示信息。

## 示例

```xml
<!-- 默认：自动切换图层 + 显示控制点 -->
<fabric v-model:layer="activeLayer" @init="init" @layerchange="onLayerChange"></fabric>

<!-- 仿 PS 普通模式：自动切换图层，但不显示控制点（只能拖动） -->
<fabric :transform="false" v-model:layer="activeLayer" @init="init" @layerchange="onLayerChange"></fabric>

<!-- 手动指定图层（外部面板切换），显示控制点 -->
<fabric :auto-layer="false" :layer="activeLayer" @init="init"></fabric>

<!-- 关闭框选矩形 -->
<fabric :selector="false" @init="init"></fabric>

<!-- 启用画板模式：控件铺满容器，中间显示 800×600 的白色画板，四周灰色 -->
<fabric :artboard-width="800" :artboard-height="600" @init="init"></fabric>

<!-- 自定义画板模式颜色 -->
<fabric :artboard-width="800" :artboard-height="600" :artboard-bg="'#cccccc'" :artboard-fill="'#eeeeee'" @init="init"></fabric>

<!-- 透明画板：透过到背景 -->
<fabric :artboard-width="800" :artboard-height="600" :artboard-bg="''" :artboard-fill="''" @init="init"></fabric>

<!-- 开启吸附模式：移动时显示对齐辅助线 -->
<fabric :snap="true" @init="init"></fabric>

<!-- 开启平移模式（类似 PS 空格键） -->
<fabric mode="pan" @init="init"></fabric>

<!-- 开启拖拽缩放模式（类似 PS Z 键） -->
<fabric mode="zoom" @init="init"></fabric>

<!-- 开启选区模式（类似 PS 选框工具） -->
<fabric mode="marquee" @init="init" @marqueechange="onMarqueeChange"></fabric>

<!-- 选区叠加模式 -->
<fabric mode="marquee" marquee-compose="add" @init="init"></fabric>

<!-- 选区减去模式 -->
<fabric mode="marquee" marquee-compose="subtract" @init="init"></fabric>
```

**使用缩放功能**：
```typescript
// 实际像素（1:1），画板居中
this.refs.fabric.zoomActual();

// 适应屏幕，画板居中
this.refs.fabric.zoomFit();

// 放大一级（以画布中心为锁定点）
this.refs.fabric.zoomIn();

// 缩小一级（以画布中心为锁定点）
this.refs.fabric.zoomOut();

// 自定义缩放到 2 倍，以指定点为锁定点
this.refs.fabric.zoomTo(2, 400, 300);
```

**使用选区功能**：
```typescript
// 清除所有选区
this.refs.fabric.clearMarquee();

// 以编程方式设置选区
this.refs.fabric.setMarqueeRect(100, 100, 200, 150);

// 获取选区外接矩形
const rect = this.refs.fabric.getMarqueeRect();
if (rect) {
    console.log(`选区: (${rect.x}, ${rect.y}) ${rect.width}×${rect.height}`);
}

// 获取选区内的对象
const objs = this.refs.fabric.getMarqueeObjects();
console.log(`选区内有 ${objs.length} 个对象`);
```

**使用图层功能**：
```typescript
// 获取图层树结构
const layerList = this.refs.fabric.layerList;
console.log(`图层树:`, layerList);

// 获取所有图层名称的扁平列表
const allLayerNames = this.refs.fabric.layerGetNames();
console.log(`所有图层: ${allLayerNames.join(', ')}`);

// 新建空图层
if (this.refs.fabric.addLayer('background', '背景')) {
    console.log('背景图层创建成功');
} else {
    console.log('背景图层已存在');
}

// 新建文件夹
if (this.refs.fabric.addFolder('effects', '效果')) {
    console.log('效果文件夹创建成功');
}

// 移动图层（仿 PS 拖拽）
this.refs.fabric.moveLayer('bg', 'effects', 'inside');  // 将 'bg' 移入 'effects' 文件夹
this.refs.fabric.moveLayer(['l1', 'l2'], 'shadow', 'before');  // 多选移到 'shadow' 之前

// 重命名
if (this.refs.fabric.renameLayer('background', '画布背景')) {
    console.log('图层重命名成功');
}

// 设置可见性和锁定
this.refs.fabric.setLayerVisible('effects', false);  // 隐藏效果文件夹及其子图层
this.refs.fabric.setLayerLocked('bg', true);         // 锁定背景图层

// 移除图层及其所有对象
this.refs.fabric.removeLayer('background');

// 监听图层列表变化
onLayerListChange(): void {
    const layerList = (this.refs.fabric as any).layerList;
    this.updateLayerPanel(layerList);
}
```

**在 TypeScript 中使用画板和 canvas API**：
```typescript
public init(canvas: fabric.Canvas): void {
    // canvas 为 fabric.Canvas 对象
    // 可调用任何 fabric.js 原生 API
    canvas.add(new fabric.Circle({
        left: 100,
        top: 100,
        radius: 50,
        fill: '#ff0000'
    }));
    
    // 访问画板位置信息
    const artboard = this.refs.fabric.artboard;
    if (artboard) {
        console.log(`画板位置: (${artboard.left}, ${artboard.top})`);
        console.log(`画板尺寸: ${artboard.width} × ${artboard.height}`);
        
        // 计算对象相对于画板的坐标
        const allObjs = canvas.getObjects();
        allObjs.forEach(obj => {
            const relX = obj.left - artboard.left;
            const relY = obj.top - artboard.top;
            console.log(`对象在画板中的相对位置: (${relX}, ${relY})`);
        });
    }
}


## file
---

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


## floatbar
---

底部居中浮动操作条组件。

### 参数

#### show

`boolean` | `string`

是否显示浮动条，默认 `false`；切换时平滑滑入或滑出，隐藏时不拦截指针事件且移出键盘焦点流。

#### text

`string`

左侧状态提示文案（如“未保存的更改”）。

#### position

`'sticky'` | `'absolute'` | `'fixed'`

定位模式，默认 `sticky`（适合直接置于 `flow` 底部）；`absolute` 适合作为 `flow` 同级节点放在相对定位容器中；`fixed` 固定于视口底部。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

左侧提示图标的语义色，默认 `info`。

### 插槽

- 默认插槽：右侧操作按钮区（如“放弃”和“保存”按钮）。
- `icon`：自定义左侧图标，不传时使用内置提示图标。
- `left`：自定义左侧状态文案区。

### 样式

底部居中悬浮胶囊条，自动消费主题弹层背景、模糊、边框与阴影变量。常用于设置页未保存更改的浮动保存条或列表页底部批量操作条。

### 示例

```xml
<floatbar :show="dirty" text="Unsaved changes">
    <button @click="discard">Discard</button>
    <button type="cg" @click="save">Save</button>
</floatbar>
```


## flow
---

流式布局容器组件，支持滚动和选区。

### 参数

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### selection

`boolean` | `string`

是否开启框选，默认 false。

#### gesture

`string[]` | `string`

手势配置。

#### gutter

`number` | `string`

内容间距。

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

#### scrollLeft

`number` | `string`

双向绑定，横向滚动位置，默认 0。RTL 下从行内起点（右侧）开始计量。

#### scrollTop

`number` | `string`

双向绑定，纵向滚动位置，默认 0。

### 事件

#### gesture

`(dir: string) => void`

触发手势时触发。

#### beforeselect

`() => void`

框选开始前触发。

#### afterselect

`() => void`

框选结束后触发。

#### select

`(event: IFlowSelectEvent) => void`

框选中触发，包含 `area` 信息。

#### clientwidth

`(val: number) => void`

内部可用宽度改变时触发。

#### clientheight

`(val: number) => void`

内部可用高度改变时触发。

#### scrollwidth

`(val: number) => void`

内部滚动宽度改变时触发。

#### scrollheight

`(val: number) => void`

内部滚动高度改变时触发。

### 样式

使用 flex 布局，支持水平和垂直滚动。子元素按指定方向和间距排列。

框选模式下可拖动创建选区矩形，选中区域内的元素。支持手势操作触发自定义事件。

内容超出时自动显示滚动条。滚动位置可双向绑定。

### 示例

```xml
<flow direction="v" :gutter="10" :selection="true">
    <div v-for="item in items" :key="item.id">{{ item.name }}</div>
</flow>
```


## form
---

标准的窗体组件，支持拖拽、缩放、最大化、最小化等。

沉浸式 Native 的首个窗体不绘制外层圆角、边框和阴影，由系统负责实体窗口外形；不受主题和 `border` 参数影响。标题栏仍按 `border` 参数显示，窗体内其他控件的圆角和边框不受影响。网页、带系统标题栏的 Native 和后续窗体保持原有样式。

### 参数

#### icon

`string`

窗体图标。

#### title

`string`

窗体标题，默认 `title`。

#### min

`boolean` | `string`

是否允许最小化，默认 true。

#### max

`boolean` | `string`

是否允许最大化，默认 true。

#### close

`boolean` | `string`

是否允许关闭，默认 true。

#### resize

`boolean` | `string`

是否允许调整大小，默认 true。

#### sizeGrip

`'auto'` | `'show'` | `'hide'`，默认 `auto`，模板属性为 `size-grip`。

底角缩放握柄的显示策略。`auto` 由主题决定，Classic 默认显示，其他内置主题默认隐藏；`show` 显式显示，`hide` 隐藏。不可缩放、最大化、最小化或由 Native 管理缩放的首个沉浸式窗体始终不显示。

有 `footer` 插槽时，在其末端为握柄留位；没有 footer 时只在内容区底角叠加，不修改内容尺寸或 padding。RTL 时位于左下角，并从左下角缩放。握柄沿用窗体的最小尺寸约束、吸附和尺寸双向绑定。

#### move

`boolean` | `string`

是否允许移动，默认 true。

#### viewport

`boolean | string`，默认 `false`。以完整浏览器视口作为窗体布局边界，不扣除 ClickGo 任务栏；适用于最大化、拖动边界、缩放边界、吸附及初始居中。它不触发浏览器全屏、不改变窗体层级，也不自动最大化；配合 `state-max` 使用。最大化时切换此参数立即重新布局，视口和任务栏变化由框架统一刷新。还原保留最大化前的大小与位置。

未开启 `viewport` 时，所有窗体最大化均避开任务栏。`bottomMost` 只控制层级，置底窗体同样需要显式开启 `viewport` 才覆盖完整视口。内联 Form 不使用视口最大化，Native 实体窗体的最大化仍由系统处理。

#### loading

`boolean` | `string`

是否显示加载状态，默认 false。

#### minWidth

`number` | `string`

最小宽度，默认 200。沉浸式 Native 首个窗体会同步到实体窗口，后续修改也会同步。

#### minHeight

`number` | `string`

最小高度，默认 100。沉浸式 Native 首个窗体会同步到实体窗口，后续修改也会同步。

#### border

`'normal'` | `'thin'` | `'plain'` | `'none'`

边框样式，默认 `normal`。

#### background

`string`

CSS `background` 简写，默认 `''`，使用主题背景。可设置颜色、渐变或 `url(...)` 图片；图片应由应用加载为可访问的 URL 或数据 URL。不会自动读取 `/package/` 路径，也不叠加遮罩。

#### backgroundSize

`string`，默认 `''`，模板属性为 `background-size`。CSS 背景尺寸：`cover` 保持比例填满并裁切，`contain` 保持比例完整显示，`100% 100%` 拉伸，`auto` 原始尺寸，也支持长度和百分比。空值保留 `background` 简写或主题中的设置。

#### backgroundRepeat

`string`，默认 `''`，模板属性为 `background-repeat`。CSS 平铺方式：`no-repeat`、`repeat`、`repeat-x`、`repeat-y`、`space`、`round`。空值保留原有设置；未设置时按 CSS 默认 `repeat`。

#### backgroundPosition

`string`，默认 `''`，模板属性为 `background-position`。CSS 背景位置，如 `center`、`left top`、`right bottom`、百分比或长度。空值保留原有设置；未设置时按 CSS 默认 `0% 0%`。三个独立背景参数的非空值覆盖 `background` 简写中的对应设置，清空后恢复简写或主题设置。

#### padding

`string`

内边距，保留原有数字/CSS 长度格式。设为 `safe` 时，最大化 Form 的内容区自动避开 ClickGo 任务栏，而背景仍铺满窗体；随任务栏换边、出现、消失和视口缩放更新。普通最大化已扣除任务栏，不重复预留。还原或内联 Form 不应用安全留白。此预设不与自定义 padding 叠加。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### stateMin

`boolean` | `string`

双向绑定，最小化状态。

#### stateMax

`boolean` | `string`

双向绑定，最大化状态。

#### width

`number` | `string`

双向绑定，宽度，默认 300。

#### height

`number` | `string`

双向绑定，高度，默认 200。

#### left

`number` | `string`

双向绑定，左侧位置。

#### top

`number` | `string`

双向绑定，顶部位置。

### 事件

#### max

`() => void`

最大化时触发。

#### min

`() => void`

最小化时触发。

#### close

`() => void`

关闭时触发，参数为 `IFormCloseEvent`，可调用 `event.preventDefault()` 阻止默认关闭。沉浸式 Native 首个窗体的系统关闭（如 Alt+F4）也会触发，此时 `event.detail.event` 为 `null`。程序调用 `form.close()` 不触发此事件，确认完成后可用它关闭窗体。

#### size

`(size: { width: number; height: number }) => void`

窗体实际显示尺寸变化时触发，首次挂载也会触发。浏览器模式下非最大化窗体的实际显示尺寸不超过视窗；应用可据此自行切换 `move`、`resize`、`min`、`max` 等参数。

### 样式

使用 flex 布局，包含标题栏和内容区域。标题栏显示图标、标题文本和控制按钮（最小化/最大化/关闭）。

窗体具有圆角边框、阴影效果。支持多种边框样式（normal/thin/plain/none）。可通过四边和四角拖拽调整大小。

加载状态时内容区域显示遮罩和加载动画。最大化时填满可用空间，最小化时收缩到任务栏。

主题可通过 `--g-form-size-grip-size` 设置 `auto` 时的握柄尺寸（默认 `0px`），通过 `.form_size-grip::before` 定义图案。显式 `show` 使用 16px；握柄没有独立背景填充。

### 插槽

#### default

窗体主内容，使用 `padding` 和 `direction` 参数。

#### footer

固定在主内容下方的页脚，可放 Statusbar 或自定义布局。高度随插槽内容变化，不继承主内容的 padding；握柄显示时只在页脚末端留位。未提供此插槽时不创建页脚、不预留底部高度。

### 示例

```xml
<form title="My Form" :width="500" :height="400" :move="move" :resize="resize" :max="max" @size="onSize">Content</form>
```

```xml
<form title="Editor" direction="v">
    <text type="multi" style="flex: 1;"></text>
    <template v-slot:footer>
        <statusbar>
            <statusbar-item>Ready</statusbar-item>
            <template v-slot:right><statusbar-item>UTF-8</statusbar-item></template>
        </statusbar>
    </template>
</form>
```


桌面底层可声明完整视口最大化及内容安全区，无需应用维护 left/top/width/height 或监听屏幕变化：

```xml
<form border="none" viewport state-max padding="safe" :background="wallpaper">
    <desktop :data="icons" v-model:positions="positions" plain keep-active style="flex: 1;"></desktop>
</form>
```

`bottomMost` 仍由所属 Form 设置，负责层级。


## greatlist
---

高性能列表组件，通常作为 `list` 或 `table` 的底层实现，也可直接使用。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### must

`boolean` | `string`

是否必须选中一项，默认 true。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### ctrl

`boolean` | `string`

多选时是否需要按住 Ctrl 键，默认 true。

#### selection

`boolean` | `string`

是否开启框选，默认 false。

#### gesture

`string[]` | `string`

手势配置。

#### scroll

`'auto'` | `'hidden'` | `'visible'`

滚动条模式，默认 `auto`。

#### contentWidth

`'fill'` | `'max'`

内容宽度模式，默认 `fill`。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### mode

`'default'` | `'view'` | `'iview'`

显示模式，默认 `default`。

#### map

`object`

数据映射配置。

#### data

`any[]`

列表数据。

#### sizes

`Record<string, number | undefined>`

尺寸配置。

#### modelValue

`number[]`

双向绑定，选中项的索引数组。

#### scrollLeft

`number` | `string`

双向绑定，横向滚动位置。

#### scrollTop

`number` | `string`

双向绑定，纵向滚动位置。

### 事件

#### remove

`(event: IGreatlistRemoveEvent) => void`

移除项时触发，包含 `index` 和 `value`。

#### add

`(event: IGreatlistAddEvent) => void`

添加项时触发，包含 `index` 和 `value`。

#### change

`(event: IGreatlistChangeEvent) => void`

选中项改变时触发，包含 `value` 数组。

#### changed

`(event: IGreatlistChangedEvent) => void`

选中项改变后触发，包含 `value` 数组。

#### itemclicked

`(event: IGreatlistItemclickedEvent) => void`

点击项时触发，包含 `event`、`value` 和 `arrow`。

#### itemdblclicked

`(event: IGreatlistItemdblclickedEvent) => void`

双击项时触发，包含 `event`、`value` 和 `arrow`。

#### beforeselect

`() => void`

选择前触发。

#### select

`(event: IGreatlistSelectEvent) => void`

选择时触发，包含 `area` 信息。

#### afterselect

`() => void`

选择后触发。

#### clientwidth

`(val: number) => void`

可视宽度变化时触发。

#### client

`(val: number) => void`

可视高度变化时触发。

#### gesture

`(dir: string) => void`

手势操作时触发。

#### scrollheight

`(val: number) => void`

滚动高度变化时触发。

#### scrollwidth

`(val: number) => void`

滚动宽度变化时触发。

### 样式

使用 flex 布局，列表项垂直排列。支持虚拟滚动，仅渲染可视区域内的元素，优化大数据量性能。

每个列表项具有悬停高亮效果，选中项显示高亮背景。支持框选多个项。

支持多种显示模式，禁用时呈现灰色并禁止交互。

### 示例

```xml
<greatlist :data="items"></greatlist>
```

## greatselect
---

高级下拉选择器组件，支持更复杂的选择场景。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### area

`'all'` | `'text'` | `'arrow'`

点击区域，默认 `all`。

#### pop

`'greatlist'` | `'custom'`

弹出层类型，默认 `greatlist`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### padding

`string`

内边距，默认 `m`。

#### minWidth

`number`

弹出层最小宽度。

#### map

`object`

数据映射配置。

#### data

`any[]`

选项数据。

#### sizes

`Record<string, number | undefined>`

尺寸配置。

#### modelValue

`number[]`

双向绑定，选中项的索引数组。

### 事件

#### remove

`(event: IGreatlistRemoveEvent) => void`

移除选项时触发，包含 `index` 和 `value`。

#### add

`(event: IGreatlistAddEvent) => void`

添加选项时触发，包含 `index` 和 `value`。

#### change

`(event: IGreatlistChangeEvent) => void`

选中值改变时触发，包含 `value` 数组。

#### changed

`(event: IGreatlistChangedEvent) => void`

选中值改变后触发，包含 `value` 数组。

#### pop

`() => void`

弹出层显示时触发。

### 插槽

#### suffix

内容区与下拉箭头之间的尾部操作区，垂直居中且不参与内容区的 padding。交互元素自行处理禁用，并阻止指针、点击及按键事件冒泡到选择器。

### 样式

使用 flex 布局，支持复杂的选项展示。下拉面板可显示图标、描述等额外信息。

支持搜索过滤、多选标签显示。面板具有虚拟滚动优化大数据量。

### 示例

```xml
<greatselect :data="options" v-model="selected"></greatselect>
```

## grid
---

栅格布局容器，用于实现基于列的网格布局，支持响应式列数切换。

### 参数

#### direction

`'h'` | `'v'`

布局方向，`h` 为水平，`v` 为垂直，默认 `'h'`。此属性决定单元格内容的默认轴向及对齐规则。

#### gutter

`number` | `string`

单元格之间的间距（px），默认 `0`。

#### itemGutter

`number` | `string`

子单元格内部的默认间距（px），默认 `0`。若子单元格未指定 `gutter` 则使用此值。

#### alignH

`string` | `undefined`

全部子单元格的全局水平对齐方式，可被子单元格自身的 `alignH` 覆盖。

#### alignV

`string` | `undefined`

全部子单元格的全局垂直对齐方式，可被子单元格自身的 `alignV` 覆盖。

#### sizeM

`number` | `string`

中等宽度（>= 600px 且 < 1000px）时的列数，默认 `2`。

#### sizeL

`number` | `string`

大宽度（>= 1000px）时的列数，默认 `4`。

### 事件

无

### 方法

无

### 插槽

无

### 样式

容器采用 `display: grid` 布局，通过 `grid-template-columns` 属性动态控制网格列数。系统自动监听容器宽度，并在 600px 和 1000px 阈值处进行响应式断点切换。

单元格间距通过 CSS 的 `gap` 属性实现，其值直接绑定到 `gutter` 参数。无论布局处于何种响应式状态，单元格之间的间距都能保持精确的一致性。

该组件作为结构性容器，不包含任何装饰性样式。它支持多层嵌套，能够稳定承载复杂的 `grid-cell` 布局，是构建工业级管理面板和响应式门户的核心底座。

### 示例

```xml
<grid :gutter="10" :size-m="3" :size-l="6">
    <grid-cell>Cell 1</grid-cell>
    <grid-cell :span="2">Cell 2</grid-cell>
</grid>
```


## grid-cell
---

栅格布局子单元格，必须放在 `grid` 容器中使用，支持灵活的跨列配置。

### 参数

#### direction

`'h'` | `'v'` | `undefined`

单元格轴向布局方向。默认继承父级 `grid` 的 `direction` 设置。

#### gutter

`number` | `string`

单元格内部间距（px）。若设置，则覆盖父级 `grid` 的 `itemGutter` 参数。默认 `0`。

#### alignH

`string` | `undefined`

内容水平对齐方式。若设置，则覆盖父级全局对齐配置。

#### alignV

`string` | `undefined`

内容垂直对齐方式。若设置，则覆盖父级全局对齐配置。

#### span

`number` | `string`

基础跨列数。在 `m` 或 `l` 尺寸下，若未单独设置 `sizeM` 或 `sizeL`，则应用此值。默认 `0`。

#### sizeM

`number` | `string`

中等宽度下（600px - 1000px）的跨列数。设置为 `-1` 时强制跨 `1` 列。默认 `0`。

#### sizeL

`number` | `string`

大宽度下（>= 1000px）的跨列数。设置为 `-1` 时强制跨 `1` 列。默认 `0`。

### 事件

无

### 方法

无

### 插槽

无

### 样式

内部采用 flex 弹性布局，默认继承父容器的方向特性。通过 `align-items` 和 `justify-content` 属性，配合 `direction` 的状态，实现单元格内容的精准对齐与分布。

通过 CSS 的 `grid-column` 属性实现横跨多列功能。跨列逻辑会自动响应父容器的宽度状态：在小尺寸（s）模式下强制为单列堆叠，而在较高尺寸下则计算跨列偏移。

样式表现高度抽象，无背景、边框或强制的外边距。这使得单元格能够完美融合于各种设计风格中，开发者可以根据需要为其添加背景色或内阴影等视觉装饰。

### 示例

```xml
<grid-cell :span="2">Cell Content</grid-cell>
```


## group
---

分组容器组件，用于将内容分组显示。

### 参数

#### title

`string`

分组标题。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### hover

`boolean` | `string`

是否显示悬停效果，默认 false。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

#### padding

`boolean` | `string`

是否显示内边距，默认 true。

#### position

`'top'` | `'right'` | `'bottom'` | `'left'`

标题位置，默认 `top`。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

类型颜色，默认 `default`。

#### hue

`string` | `undefined`

自定义色相值。

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

### 样式

使用 flex 布局，包含标题区域和内容区域。分组具有圆角边框和背景色。

标题可显示在四个方向，具有对应的边框指示线。支持多种类型颜色和自定义色相。

hover 模式下悬停时显示阴影效果。朴素模式下无边框和背景。

### 插槽

- `default`：主内容。
- `title`：自定义标题内容；未设置 `title` 参数时使用。
- `right`：标题区域尾部操作；需要同时提供标题参数或标题插槽。
- `footer`：主内容之后的固定页脚。

### 示例

```xml
<group title="Basic Info">
    <content>...</content>
</group>
```


## hske
---

HSK 布局容器组件。

### 参数

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### gutter

`number` | `string`

子元素间距。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

### 样式

使用 flex 布局，支持水平和垂直两种排列方向。子元素按指定方向和间距排列。

根据宽度自动调整尺寸样式。

### 示例

```xml
<hske direction="v" :gutter="10">
    <div>Item 1</div>
    <div>Item 2</div>
</hske>
```

## html
---

HTML 内容组件，用于渲染 HTML 字符串。

### 参数

#### html

`string`

HTML 内容字符串。

#### css

`string`

CSS 样式字符串。

#### selectable

`boolean` | `string`

是否启用文本可选中模式，默认 false。启用后允许划选内容、按 `Ctrl+A` / `⌘+A` 在当前控件内全选，并在支持剪贴板的安全上下文中提供桌面右键菜单（复制、复制纯文本、全选）。

### 插槽

#### default

可选，在 `selectable` 开启时自定义右键菜单内容，未传入时使用内置的复制、复制纯文本与全选菜单。

### 样式

使用 block 布局，内部渲染解析后的 HTML 内容。支持基础的 HTML 标签和样式。

内容会进行安全处理，防止 XSS 攻击。链接默认在新窗口打开。

### 示例

```xml
<html :html="htmlString" :css="cssString" selectable></html>
```


## icon
---

显示系统内置图标。

### 参数

#### name

`string`

图标名称。

#### size

`string`

图标尺寸，默认 `s`。

### 样式

使用 inline-block 布局，图标居中显示。图标为 SVG 格式，支持多种尺寸。

图标颜色继承父元素的文字颜色，可通过 CSS 的 color 属性自定义颜色。

图标保持等比例缩放，显示清晰无锯齿。

### 示例

```xml
<icon name="close"></icon>
```

## iconview
---

图标视图组件，以网格形式显示图标列表。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### must

`boolean` | `string`

是否必须选中一项，默认 false。

#### multi

`boolean` | `string`

是否多选，默认 true。

#### ctrl

`boolean` | `string`

多选时是否需要按住 Ctrl 键，默认 true。

#### selection

`boolean` | `string`

是否开启框选，默认 true。

#### gesture

`string[]` | `string`

手势配置。

#### scroll

`'auto'` | `'hidden'` | `'visible'`

滚动条模式，默认 `auto`。

#### size

`number` | `string`

图标尺寸，默认 100。

#### name

`boolean` | `string`

是否显示名称，默认 true。

#### badgePosition

`'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'`

默认 `'bottom-start'`，模板属性为 `badge-position`。图标角标的默认定位（逻辑方向，RTL 下自动镜像），单项可通过 `item.badgePosition` 单独覆盖。

#### data

`IIconviewItem[]`

图标数据列表。每项支持 `id`、`type`（`0` 文件夹、`1` 文件）、`name`、`time`、`icon`、`path`、`badge`（内置 `'link'` 快捷方式小箭头，或图片路径 / URL / Data URL）及 `badgePosition`。

#### modelValue

`number[]`

双向绑定，选中项的索引数组。

### 事件

#### beforeselect

`() => void`

选择前触发。

#### select

`(event: IIconviewSelectEvent) => void`

选择时触发，包含 `area` 信息。

#### afterselect

`() => void`

选择后触发。

#### itemclicked

`(event: IIconviewItemclickedEvent) => void`

点击项时触发，包含 `event` 和 `value`。

#### open

`(event: IIconviewOpenEvent) => void`

双击打开项时触发，包含 `value` 数组。

#### drop

`(event: IIconviewDropEvent) => void`

拖放时触发，包含 `self`、`from` 和 `to`。拖入空白区时 `to` 为 `{ index: -1, type: -1, path: '' }`，拖入目录时保留目录的索引和路径；可选 `event` 为原始指针事件，旧拖拽源可能不提供。控件只报告请求，文件移动、复制及数据更新由应用处理。

与 Desktop 共用 `clickgo.modules.pointer.drag()`，仍兼容 pointer 的 `type: 'fs'` 数据协议，可跨控件、Form 和 task 拖拽；取消、Esc、失焦和卸载不触发 drop。禁用控件不接收拖入，已被前景窗体遮挡的控件不会收到误投。

#### client

`(val: number) => void`

可视高度变化时触发。

#### gesture

`(dir: string) => void`

手势操作时触发。

### 样式

图标以固定格宽和间距排列，格宽为 `size + 80` 像素。容器缩放时只调整每行个数，剩余空间留在行尾；不足一格时收窄以适应容器。每个图标显示图片和标题文字。

内置 `'link'` 角标直接使用主题全局 `--g-color`、`--g-pure`、`--g-border-color`、`--g-radius` 与 `--g-shadow` 变量，随图标尺寸按比例缩放并在 RTL 下自动镜像。

### 插槽

- **默认插槽**取得 `{ item }`，可整体替换单项的图标、名称和时间。
- **badge** 取得 `{ item, selected }`，定位在图标对应角落且不阻挡点击和拖拽。提供此插槽时优先渲染插槽内容（如自定义 DOM、`<cg-svg>`、`<cg-icon>`），未提供时按 `item.badge` 渲染内置 `'link'` 预设或自定义图片。
- **pop** 为空白区菜单，**itempop** 为图标菜单。

支持单选和多选模式，悬停和选中使用半透明背景。`plain` 模式与 Desktop 共用半透明状态颜色和边框，可叠在父层画面上；Iconview 本身不提供背景图片参数。

### 示例

```xml
<iconview :data="icons" v-model="selected"></iconview>
```


## img
---

图片展示组件，支持多种来源。

### 参数

#### src

`string`

图片地址，支持 HTTP/HTTPS、Data URL、包内路径等。

#### mode

`string`

图片显示模式（对应 background-size），默认 `default`。

#### direction

`'h'` | `'v'`

内容布局方向，默认 `h`。

#### gutter

`number` | `string`

内容间距。

#### alignH

`string` | `undefined`

内容水平对齐方式。

#### alignV

`string` | `undefined`

内容垂直对齐方式。

### 样式

使用相对定位容器，图片作为背景显示在绝对定位层。支持多种显示模式控制图片的缩放方式（contain/cover 等）。

内容区域使用 flex 布局，可通过 direction 控制水平或垂直排列，支持设置对齐方式和间距。

图片层默认居中显示，不重复平铺，支持通过 slot 在图片上层叠加自定义内容。

### 示例

```xml
<img src="https://example.com/image.png"></img>
```

## imgviewer
---

图片查看器，支持鼠标拖动、双指移动与缩放、围绕鼠标位置的滚轮缩放。新图片完整显示并居中。

### 参数

#### src

`string[]` | `string`，图片地址或地址列表，默认空数组。支持包内路径、HTTP(S)、Data URL、Blob URL。Blob URL 的创建和释放由调用方负责。

#### modelValue

`number` | `string`，当前图片索引，默认 `0`，保持原有绑定含义。

#### zoom

`number` | `string`，双向绑定缩放比例，默认 `1`，范围 `0.05` 至 `5`。`1` 表示原始尺寸。切换图片时自动适应视口。

### 事件

#### change

视图变化时触发，参数为 `clickgo.control.IPanzoomView`，包含 `zoom`、`x`、`y`。

### 方法

- `zoomFit()`：完整显示并居中，调整视口大小时继续适应。
- `zoomActual()`：以原始尺寸居中显示。

### 示例

```xml
<imgviewer ref="viewer" :src="images" v-model="index" v-model:zoom="zoom" style="flex: 1;"></imgviewer>
<slider v-model="zoom" min="0.05" max="5" step="0.01" label="缩放"></slider>
<button @click="refs.viewer.zoomFit()">适应</button>
```


## jodit
---

富文本编辑器组件（基于 Jodit）。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### placeholder

`string`

占位符。

#### modelValue

`string`

双向绑定，HTML 内容。

#### theme

`'dark'` | `'light'`

主题，默认 `light`。

### 事件

#### imgselect

`(callback: (url: string, alt?: string) => void) => void`

选择图片时触发，参数为回调函数。

#### init

`(instance: any) => void`

编辑器初始化完成时触发。

#### text

`(text: string) => void`

纯文本内容变化时触发。

### 样式

使用 flex 布局，编辑器填满容器空间。顶部显示工具栏，包含格式化按钮。

支持文字样式、段落、列表、表格、图片等。可视化编辑所见即所得。

### 示例

```xml
<jodit v-model="content" @init="onInit"></jodit>
```

## konva
---

Konva 库的模块加载控件。控件本身不渲染任何可见内容，仅负责异步加载 `konva` 库。加载成功后通过 `init` 事件将 Konva 核心对象传递给父级，由父级自行使用库的相关功能。加载失败时触发 `failed` 事件。

### 参数

### 事件

#### failed

`() => void`

加载 Konva 库失败时触发。

#### init

`(konva: any) => void`

库加载成功时触发，参数为 Konva 核心对象。

### 样式

控件本身渲染为一个空 `<div>`，不占据任何视觉空间。

### 示例

```xml
<konva @init="onInit" @failed="onFailed"></konva>
```

```ts
public onInit(konva: any): void {
    // --- Konva 库加载成功，可以开始使用 ---
    const stage = new konva.Stage({
        'container': this.refs.container,
        'width': 500,
        'height': 500,
    });
}

public onFailed(): void {
    // --- Konva 库加载失败处理 ---
}
```


## label
---

用于展示文本信息的标签组件。

### 参数

#### mode

`'default'` | `'tip'` | `'mtip'` | `'date'` | `'important'` | `'click'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

显示模式，默认 `default`。

#### content

`string`

文本内容。

#### size

`'xs'` | `'s'` | `'m'` | `'l'` | `'xl'`

尺寸，默认 `s`。

#### align

`'left'` | `'start'` | `'center'` | `'right'` | `'end'`

对齐方式，默认 `left`。

#### nowrap

`boolean` | `string`

是否不换行，默认 false。

#### copy

`boolean` | `string`

是否允许复制，默认 false。

#### thru

`boolean` | `string`

是否显示删除线，默认 false。

#### time

`boolean` | `string`

是否显示时间（仅在 date 模式下有效），默认 true。

#### date

`boolean` | `string`

是否显示日期（仅在 date 模式下有效），默认 true。

#### zone

`boolean` | `string`

是否显示时区，默认 false。

#### tz

`number` | `string` | `undefined`

时区偏移量。

### 样式

使用 flex 布局，文本可根据 align 参数设置对齐方式。标签支持多种显示模式（default/tip/date/primary 等）对应不同的颜色和样式。

支持多种尺寸（s/m/l/xl），可设置不换行（超出显示省略号）和删除线效果。date 模式下可格式化显示日期时间。

tip 模式显示为辅助文本色，click 模式具有可点击的交互效果，各类型模式有对应的主题色。

### 示例

```xml
<label mode="primary">Primary Label</label>
```


## layout
---

布局容器组件。

### 参数

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### gutter

`number` | `string`

子元素间距。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

#### wrap

`boolean` | `string`

是否换行，默认 false。

### 样式

使用 flex 布局，支持水平和垂直两种排列方向。子元素按指定方向和间距排列。

填满父容器空间。支持设置对齐方式。常用于页面整体布局。

### 示例

```xml
<layout direction="v">
    <div>Header</div>
    <div style="flex: 1">Content</div>
    <div>Footer</div>
</layout>
```

## levelselect
---

级联选择器组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### async

`boolean` | `string`

是否异步加载，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### map

`object`

数据映射配置。

#### padding

`string`

内边距。

#### minWidth

`number`

弹出层最小宽度。

#### modelValue

`string`

双向绑定，选中的值。

#### placeholder

`string`

占位符。

#### data

`any[]` | `Record<string, any>`

级联数据。

### 事件

#### label

`(labels: string[]) => void`

获取标签时触发。

#### load

`(value: string, callback: (children?: any[]) => void) => void`

异步加载时触发。

#### loaded

`() => void`

加载完成时触发。

#### level

`(event: ILevelselectLevelEvent) => void`

层级变化时触发，包含 `list`、`values` 和 `labels`。

### 样式

使用 flex 布局，显示当前选中路径。点击弹出级联选择面板。

面板多列显示，每列对应一个层级。选中项高亮显示，下级数据在右侧列展示。

### 示例

```xml
<levelselect :data="regions" v-model="selected"></levelselect>
```

## link
---

超链接组件。

### 参数

#### url

`string`

链接地址。

#### line

`boolean` | `string`

是否显示下划线，默认 false。

#### align

`'left'` | `'start'` | `'center'` | `'right'` | `'end'`

对齐方式，默认 `left`。

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### type

`'primary'` | `'info'` | `'warning'` | `'danger'` | `'plain'`

链接类型，默认 `info`。

### 样式

使用 flex 布局，文本可根据 align 参数设置对齐方式。链接具有不同的类型（primary/info/warning/danger/plain）对应不同的颜色。

支持显示下划线样式。链接文本支持自动换行，内容区域可通过 slot 自定义。

具有悬停变色效果，禁用时呈现灰色并禁止交互。

### 示例

```xml
<link url="https://example.com">Click me</link>
```

## list
---

列表组件，支持树形结构、多选、虚拟滚动等。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### must

`boolean` | `string`

是否必须选中一项，默认 true。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### ctrl

`boolean` | `string`

多选时是否需要按住 Ctrl 键，默认 true。

#### selection

`boolean` | `string`

是否开启框选，默认 false。

#### gesture

`string[]` | `string`

手势配置。

#### scroll

`'auto'` | `'hidden'` | `'visible'`

滚动条模式，默认 `auto`。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### tree

`boolean` | `string`

是否树形结构，默认 false。

#### treeDefault

`number` | `string`

树形默认状态，默认 0。

#### async

`boolean` | `string`

是否异步加载子级，默认 false。

#### icon

`boolean` | `string`

是否显示图标，默认 false。

#### iconDefault

`string`

默认图标。

#### check

`boolean` | `string`

是否开启复选框模式，默认 false。

#### map

`object`

数据映射配置。

#### mode

`'default'` | `'view'` | `'iview'`

显示模式，默认 `default`。

#### data

`any[]` | `Record<string, string>`

列表数据。

#### disabledList

`string[]` | `string`

禁用项列表。

#### unavailableList

`string[]` | `string`

不可用项列表。

#### modelValue

`string[]` | `string`

双向绑定，选中项的值。

### 事件

#### remove

`(event: IListRemoveEvent) => void`

移除项时触发，包含 `index` 和 `value`。

#### add

`(event: IListAddEvent) => void`

添加项时触发，包含 `index` 和 `value`。

#### change

`(event: IListChangeEvent) => void`

选中项改变时触发，包含 `value` 数组。

#### changed

`(event: IListChangedEvent) => void`

选中项改变后触发，包含 `value` 数组。

#### itemclicked

`(event: IListItemclickedEvent) => void`

点击项时触发，包含 `event`、`value` 和 `arrow`。

#### itemdblclicked

`(event: IListItemdblclickedEvent) => void`

双击项时触发，包含 `event`、`value` 和 `arrow`。

#### label

`(labels: string[]) => void`

获取标签时触发。

#### item

`(items: any[]) => void`

获取项数据时触发。

#### load

`(value: string, callback: (children?: any[]) => void) => void`

异步加载子级时触发。

### 样式

使用 flex 布局，列表项垂直排列。支持虚拟滚动优化大数据量渲染。列表具有圆角边框（非朴素模式）。

每个列表项具有悬停高亮效果，选中项显示高亮背景。树形模式下显示展开/折叠图标，可显示自定义图标。

支持复选框模式，项前显示复选框。禁用项和不可用项呈现灰色样式。

### 示例

```xml
<list :data="items" v-model="selected"></list>
```

## loading
---

加载中动画组件。

### 参数


### 样式

使用 flex 布局，动画居中显示。加载动画为旋转的方块样式，具有平滑的旋转动画效果。

支持三种尺寸（s/m/l），颜色继承父元素的文字颜色或使用主题色。

动画持续循环播放，直到组件被移除或隐藏。

### 示例

```xml
<loading></loading>
```

## map
---

地图组件，支持 Google Maps 和基于 MapLibre GL JS 的天地图。

天地图模式沿用现有区域判定：瓦片级别小于 11 时全球使用天地图，其他级别在区域外使用海外矢量数据。公开缩放值比 MapLibre 原生值大 1，栅格瓦片级别按公开缩放值四舍五入；纯天地图视口不会请求海外矢量瓦片，跨区域时只请求包含海外部分的矢量瓦片。版权信息始终展开，并按中心所在瓦片和级别显示。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### factory

`'tianditu'` | `'google'`

地图服务商，默认 `google`。

#### akey

`string`

地图 API Key。Google 和默认天地图瓦片使用此参数；配置 `tdurlcn` 后可为空。

#### mapId

`string`

Google 地图 ID。默认为空，使用 `DEMO_MAP_ID` 供开发测试；生产环境应配置自己的 Google Map ID。修改后重新加载 Google 地图。

#### css

`string`

自定义 CSS 样式。

#### tdurlcn

`string`

天地图服务商下，国内地图部分瓦片地址模板，默认天地图瓦片。

#### tdhostintl

`string`

海外 OpenFreeMap 兼容镜像的主机名及可选端口，默认 `tiles.openfreemap.org`。仅填写主机名，不能包含协议、路径或查询参数；地图通过 HTTPS 加载该主机的 Liberty 样式及其关联资源。无效值通过 `error` 事件报告。

默认主机与自定义镜像均在一行显示 © OpenMapTiles 和 © OpenStreetMap contributors。

#### lat

`number`

双向绑定，中心纬度，默认 31.223704。

#### lng

`number`

双向绑定，中心经度，默认 121.366077。

#### zoom

`number` | `string`

双向绑定，缩放级别，默认 10。

#### zoomControl

`boolean` | `string`

是否显示缩放控件，默认 false。

#### markers

`Record<string, IMarker>`

双向绑定，标记点集合。`title` 显示在图标上方。

每个标记可通过 `icon` 指定图片，通过 `width`、`height` 指定显示尺寸（单位像素，默认 36 × 36），通过 `anchor` 指定对齐方式（`'bottom'` 底部居中对准坐标，默认；`'center'` 中心对准坐标，适合圆点等无尖端图标）。Google Maps 和天地图都支持应用包路径（如 `/package/res/truck.svg` 或相对于当前窗体目录的路径）、HTTP/HTTPS、Data URL 和 Blob URL。省略、清空或加载失败时使用控件的默认图钉。修改 `icon`、`width`、`height` 时原位更新标记。

#### lines

`Record<string, ILine>`

双向绑定，折线集合。两种地图在未指定 `strokeColor` 时使用 `#3388ff`。编辑时至少保留两个节点。

#### polygons

`Record<string, IPolygon>`

双向绑定，多边形集合。两种地图在未指定 `strokeColor` 时使用 `#3388ff` 描边。编辑时至少保留三个节点。

#### overlays

`Record<string, IOverlay>`

自定义覆盖物集合。两种地图使用相同的默认字体和行高，可通过 `css` 覆盖。

修改底图地址、海外主机、版权或 CSS 参数会重新加载地图。

### 事件

#### init

`(map: { lib: any; map: any }) => void`

地图样式初始化完成时触发；瓦片仍可能在后台加载。`lib` 和 `map` 为所选地图引擎的原生对象；`tianditu` 使用 MapLibre GL JS。

#### error

`(error: unknown) => void`

地图引擎或海外底图加载失败时触发。海外底图失败不会阻止天地图使用；修改相关配置后重新加载。

#### mapClick

`(location: { lat: number; lng: number }) => void`

点击地图空白处时触发。

#### markerClick

`(key: string) => void`

点击标记点时触发。

#### markerEnter

`(key: string, rect: { left: number; top: number; width: number; height: number }) => void`

鼠标移入标记点时触发。`rect` 为标记在宿主视口中的位置与尺寸，可直接传给 `<tip>` 的 `show(rect)` 方法。

#### markerLeave

`(key: string) => void`

鼠标移出标记点，或标记开始拖拽、被移除以及地图视图变化时触发。

#### markerDrag

`(key: string) => void`

拖拽标记点时触发。

#### markerDragend

`(key: string) => void`

标记点拖拽结束时触发。

#### markerUpdate

`(key: string) => void`

标记点更新时触发。

#### overlayClick

`(key: string) => void`

点击自定义覆盖物时触发。

#### lineClick

`(key: string) => void`

点击折线时触发。

#### lineDrag

`(key: string) => void`

拖拽折线时触发。

#### lineDragend

`(key: string) => void`

折线拖拽结束时触发。

#### lineUpdate

`(key: string) => void`

折线更新时触发。

#### lineInsert

`(key: string, index: number) => void`

折线插入节点时触发。

#### lineRemove

`(key: string, index: number, location: { lat: number; lng: number }) => void`

折线移除节点时触发。

#### polygonClick

`(key: string) => void`

点击多边形时触发。

#### polygonDrag

`(key: string) => void`

拖拽多边形时触发。

#### polygonDragend

`(key: string) => void`

多边形拖拽结束时触发。

#### polygonUpdate

`(key: string) => void`

多边形更新时触发。

#### polygonInsert

`(key: string, index: number) => void`

多边形插入节点时触发。

#### polygonRemove

`(key: string, index: number, location: { lat: number; lng: number }) => void`

多边形移除节点时触发。

### 样式

使用 flex 布局，地图填满容器空间。支持缩放、拖动等交互操作。

可显示标记点、路线等图层。支持地图事件监听。

### 示例

```xml
<map factory="tianditu" akey="your-tianditu-key" :lat="39.90923" :lng="116.397428" :zoom="11"></map>
```


## marked
---

Markdown 渲染组件。

### 参数

#### modelValue

`string`

Markdown 内容字符串。

#### css

`string`

自定义 CSS 样式字符串，会叠加在默认 Markdown 排版样式之后。

#### selectable

`boolean` | `string`

是否启用文本可选中模式，默认 false，透传给底层 `html` 控件。启用后允许划选内容、按 `Ctrl+A` / `⌘+A` 在当前控件内全选，并在支持剪贴板的安全上下文中提供桌面右键菜单（复制、复制纯文本、全选）。

### 插槽

#### default

可选，在 `selectable` 开启时透传给底层 `html` 控件，用于自定义右键菜单内容。

### 事件

#### init

`() => void`

初始化完成时触发。

#### html

`(html: string) => void`

Markdown 解析为 HTML 后触发。

### 样式

使用 block 布局，内置基于 ClickGo 主题变量的 Markdown 排版样式，自动适配明暗主题与 RTL 方向。支持标题、列表、任务列表、引用、代码块、表格与自适应图片。

链接统一使用主题色并过滤危险协议；外部链接未声明 `target` 时默认在新窗口打开（`target="_blank"`）并在末尾附带新窗口打开图标，`#` 开头的页内锚点及显式指定 `target="_self"` 等本页跳转时不添加 `target="_blank"` 与新窗口图标。

### 示例

```xml
<marked :modelValue="markdownText" selectable @init="onInit"></marked>
```


## marquee
---

跑马灯组件，用于文字滚动展示。

### 参数

#### direction

`'left'` | `'right'` | `'top'` | `'bottom'`

滚动方向，默认 `left`。

#### speed

`number` | `string`

滚动速度，默认 1。

### 样式

使用相对定位容器，内容循环滚动显示。支持四个滚动方向。

悬停时可暂停滚动。滚动平滑无跳动。内容无缝循环。

### 示例

```xml
<marquee direction="left" :speed="50">Scrolling text...</marquee>
```

## mdeditor
---

Markdown 编辑器组件，基于 ClickGo 原生工具栏、Monaco 源码编辑区与 Marked 预览区构建。

支持编辑、分屏与预览三种显示模式，分屏模式下支持双向滚动同步；样式、明暗主题与多语言跟随 ClickGo 运行时。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### modelValue

`string`

双向绑定，Markdown 内容。

#### mode

`'edit'` | `'split'` | `'preview'`

显示模式，默认 `split`，支持 `v-model:mode` 双向绑定。

#### theme

`'auto'` | `'light'` | `'dark'`

编辑器主题，默认 `auto`（自动跟随当前 ClickGo 主题的明暗背景）。

#### toolbar

`string[][]`

可选，自定义工具栏分组及按钮顺序。未传时使用默认工具栏：`[['heading', 'bold', 'italic', 'strike'], ['quote', 'hr'], ['ul', 'ol', 'task'], ['code', 'codeblock'], ['link', 'image', 'table']]`。

#### scrollSync

`boolean` | `string`

分屏模式下是否启用编辑区与预览区的双向滚动同步，默认 true。

#### css

`string`

可选，透传给预览区 `marked` 的自定义 CSS 样式。

#### selectable

`boolean` | `string`

可选，透传给预览区 `marked`，控制预览内容是否支持选中与右键复制菜单，默认 false。

### 事件

#### imgselect

`(callback: (url: string, opt?: IMdeditorImageOptions) => void) => void`

点击工具栏图片按钮时触发，调用回调插入图片。

#### imgupload

`(event: IMdeditorImguploadEvent) => void`

粘贴或拖拽图片文件到编辑区时触发，包含 `file` 和插入回调 `callback`。

#### init

`(info: { monaco: any; instance: any }) => void`

Monaco 编辑区初始化完成时触发。

#### html

`(html: string) => void`

预览区 Markdown 解析为 HTML 后触发。

### 样式

使用纵向 flex 布局，顶部为原生工具栏与模式切换按钮组，主体为自适应编辑与预览区。

### 示例

```xml
<mdeditor v-model="markdown" v-model:mode="mode" @imgselect="onImgSelect" @imgupload="onImgUpload"></mdeditor>
```


## menu
---

菜单栏组件，用于顶部菜单。

### 样式

使用 flex 布局，菜单项水平排列。包含 menu-item 子组件。

菜单项具有悬停高亮效果。点击菜单项可展开下拉菜单。

常用于应用程序的顶部菜单栏。

### 示例

```xml
<menu>
    <menu-item label="File">
        <menulist>...</menulist>
    </menu-item>
</menu>
```

## menu-item
---

菜单项组件，用于菜单栏的单个菜单项。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### alt

`string`

快捷键提示文本。

### 样式

作为 menu 的子组件，显示菜单项文本。悬停时高亮显示背景色。

点击后展开关联的下拉菜单列表。选中状态下保持高亮。

### 示例

```xml
<menu-item label="File">
    <menulist>...</menulist>
</menu-item>
```

## menulist
---

菜单列表容器组件，用于包裹菜单项。

### 样式

使用 flex 布局，垂直排列菜单项。菜单列表具有圆角边框、背景色和阴影效果。

内部包含 menulist-item 和 menulist-split 子组件。菜单项具有悬停高亮效果。

支持嵌套子菜单，子菜单在行末方向展开显示。

弹出菜单超出视窗高度时，菜单内部可以滚动，隐藏浏览器原生滚动条。上下边缘的渐变与箭头提示剩余内容，可使用滚轮、触屏滑动或按住箭头滚动；到达对应边缘时隐藏提示。滚动父菜单时关闭其子菜单，避免子菜单与触发项位置错开。

### 弹层内容标记

菜单根节点使用通用的 `data-cg-pop-content` 标记。当它是 `[data-cg-pop]` 的直接子节点时，弹层采用纵向 Flex 布局，使内部内容可以在弹层的最大高度约束下收缩。其他需要自行处理溢出的弹层内容也可以使用此标记；内容节点需要设置 `min-height: 0` 和内联 `flex-shrink: 1`，并在内部提供滚动容器。

实际滚动容器使用 `data-cg-scroll`，允许 ClickGo 内的滚轮和触屏滚动事件。两种标记分别负责弹层布局和滚动事件。

### 示例

```xml
<menulist>
    <menulist-item>
        <template v-slot>File</template>
        <template v-slot:pop>
            <menulist>
                <menulist-item label="New"></menulist-item>
                <menulist-item label="Open"></menulist-item>
                <menulist-split></menulist-split>
                <menulist-item label="Exit"></menulist-item>
            </menulist>
        </template>
    </menulist-item>
    <menulist-item label="Edit"></menulist-item>
</menulist>
```

## menulist-item
---

菜单列表项组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### alt

`string`

快捷键，以 `+` 分隔各键名，如 `Ctrl+Alt+T`、`Ctrl+Shift+S`。支持的修饰键：`Ctrl`、`Alt`、`Shift`、`Meta`，在 macOS 上会自动替换为对应符号（`⌘` `⌥` `⇧`）。若只传单个键名（如 `T`），则自动前置 `Ctrl`/`⌘`。快捷键仅在菜单项所属窗体获得焦点时生效，触发效果与点击菜单项一致。

#### altOnly

`boolean` | `string`

是否仅显示 `alt` 的快捷键提示，默认 false。模板中写作 `alt-only`。
开启后不注册、不拦截快捷键，鼠标点击和 check/radio 行为保持正常。
支持动态切换。适合快捷键已由编辑器或浏览器处理的菜单项。

#### altPopup

`boolean` | `string`

是否仅在最近的所属浮层打开时响应 `alt`，默认 false。模板中写作 `alt-popup`。未打开或没有所属浮层时，菜单项不拦截按键。

#### type

`string`

菜单项类型，可选 `check`、`radio`。

#### label

`string`

radio 类型时的标签值。

#### modelValue

`string` | `boolean`

双向绑定，当前选中值。

### 插槽

#### default

菜单项主内容（图标与文本）。

#### right

可选，菜单项右侧常态展示区域（如相对时间 `36d`、数量徽标）；未提供时仍显示 `alt` 快捷键。若同时提供了 `hover` 插槽，悬停时两者自动原地互换而不引起菜单宽度抖动。

#### hover

可选，鼠标悬停、键盘聚焦或内部弹出子菜单时在右侧显示的操作区（如改名、归档、删除或 `...` 子菜单按钮）；容器自动阻断点击冒泡，避免误触发外层菜单项选中或提前收起父菜单。触屏无悬停设备下保持可见。

#### pop

可选，子菜单浮层内容（通常传入 `<menulist>`）。

### 事件

#### check

`(value: string | boolean) => void`

点击 check/radio 类型菜单项时触发。

### 样式

作为 menulist 的子组件，显示单个菜单项。使用 flex 布局，包含图标、文本和快捷键提示。

悬停时高亮显示背景色。check 类型显示勾选图标，radio 类型显示圆点图标。

可包含子菜单，悬停时在右侧展开。禁用时呈现灰色。

### 示例

```xml
<menulist-item label="Open" alt="Ctrl+O" @click="onOpen"></menulist-item>
```

```xml
<menulist-item alt="X" alt-only @click="onCut">剪切</menulist-item>
```


## menulist-split
---

菜单列表分隔线组件。

### 样式

作为 menulist 的子组件，显示水平分隔线。用于分隔不同功能组的菜单项。

分隔线具有左右边距，颜色为边框色。

### 示例

```xml
<menulist-split></menulist-split>
```

## monaco
---

Monaco 代码编辑器组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### modelValue

`string`

双向绑定。`files` 为空或未设置时为编辑器内容；`files` 非空时为当前文件的路径。
路径不存在时显示空编辑区，不保留上一个文件。

#### language

`string`

当前文件的代码语言，不区分大小写。为空时，多文件按扩展名推断，单文件使用纯文本。

#### theme

`string`

编辑器主题，如 `vs`、`vs-dark`、`hc-black`、`hc-light`。为空时使用 `vs`。

#### files

`Record<string, string>` | `undefined`

双向绑定，键为文件路径或 URI，值为文本内容，默认 `{}`。
非空时进入多文件模式，所有文件参与代码提示；清空后进入单文件模式。
声明文件（`.d.ts`、`.d.mts`、`.d.cts`）的新增、修改和删除会自动刷新类型诊断，无需修改当前代码。
编辑时发出新的文件对象。切换文件保留撤销历史、选区和滚动位置。

#### options

`Record<string, unknown>`

Monaco 编辑器选项，默认 `{}`，支持动态更新，如 `wordWrap`、`tabSize`、`minimap`。
`readonly`、`disabled` 优先于选项中的 `readOnly` 和 `domReadOnly`。
控件使用自定义右键菜单和自己的文本模型，`contextmenu`、初始化 `model` 由控件管理。
未设置字体选项时继承控件字体，默认关闭小地图并自动调整布局。

### 事件

#### jump

`(info: { resource: Monaco.Uri; options: { selection?: Monaco.IRange | Monaco.IPosition } }) => void`

跳转到其他文件时触发。`resource.path` 为目标路径，`options.selection` 为目标位置。
由应用切换当前文件并设置选区；控件不会自动切换文件。

#### init

`(info: { monaco: any; instance: any }) => void`

编辑器初始化完成时触发。

#### error

`(info: { stage: 'iframe' | 'loader' | 'module' | 'editor' | 'timeout' | 'clipboard'; error: unknown }) => void`

加载或剪贴板操作失败时触发。初始化失败结束加载状态并释放资源。

#### change

`(event: { detail: { path: string; value: string } }) => void`

编辑器内容改变时触发，包括用户编辑、撤销、重做。单文件模式的 `path` 为空字符串。
外部绑定内容同步不重复触发。

#### focus

`() => void`

编辑区获取焦点时触发。

#### blur

`() => void`

编辑区失去焦点时触发。

#### pasteimage

`(event: { detail: { file: File } }) => void`

编辑区粘贴图片文件时触发（禁用或只读时不触发）。

### 方法

#### execCmd(ac)

执行 `copy`、`cut`、`paste`。禁用时不执行，只读时只允许复制。
自定义剪切处理非空选区；编辑器内的快捷键由 Monaco 处理。

#### refreshModels()

根据当前绑定刷新文件和内容，一般由控件自动调用。

通过 `init` 或控件 `access.instance` 可调用 Monaco 编辑器公开 API，如格式化、查找、设置选区。

### 样式

使用 flex 布局，编辑器填满容器空间。支持语法高亮、自动补全、代码折叠。

支持多种编程语言、行号，可通过 `theme` 切换主题，通过 `options` 开启小地图。

### 示例

```xml
<monaco v-model="code" language="javascript" @init="onInit"></monaco>
```

```xml
<monaco v-model="path" v-model:files="files" :options="{wordWrap: 'on', minimap: {enabled: true}}" @change="onChange" @error="onError"></monaco>
```


## mpegts
---

流媒体播放器组件（基于 mpegts.js）。

### 参数

#### src

`string`

流媒体地址。

#### fsrc

`string`

全屏时的流媒体地址。

#### text

`string`

显示文本。

#### controls

`boolean` | `string`

是否显示控制条，默认 false。

#### volume

`number` | `string`

双向绑定，相对音量（0 - 100），默认 80，实际输出受全局 `sound.volume` 约束。

#### play

`boolean` | `string`

双向绑定，是否播放，默认 false。

#### reset

`number`

自动销毁重置时间（0 为不自动重置，毫秒）。

### 事件

#### canplay

`() => void`

可以播放时触发。

#### init

`() => void`

初始化完成时触发。

### 样式

使用 flex 布局，播放器填满容器空间。支持 FLV 和 MPEG-TS 格式的流媒体。

适用于直播和点播场景。低延迟播放。

### 示例

```xml
<mpegts :src="streamUrl" :controls="true" v-model:play="isPlaying"></mpegts>
```

## nav
---

侧边导航菜单组件。

### 参数

#### modelValue

`string`

双向绑定，当前选中的菜单项 Name。

#### default

`string`

默认选中的菜单项 Name。

#### hash

`boolean` | `string`

是否与 Form Hash 联动，默认 false。

#### show

`boolean` | `string` | `undefined`

双向绑定，是否显示（Pop 模式下）。

#### logo

`string`

Logo 图片地址。

### 事件

#### layer

`(mode: 'pop' | null) => void`

Layer 模式变化时触发。

#### qs

`(qs: Record<string, any>) => void`

Query String 参数变化时触发。

### 样式

使用 flex 布局，垂直排列导航项。导航具有固定宽度，可显示 Logo 图标。

菜单项具有悬停高亮效果，选中项显示高亮背景和左侧指示条。支持分组标题和图标显示。

Pop 模式下可折叠为图标栏，点击展开完整菜单。支持平滑的展开/收起动画。

### 插槽

- `default`：可滚动的菜单内容。
- `menu-header`：侧栏顶部的固定内容，随侧栏一起显示或收起。
- `menu-footer`：侧栏底部的固定内容，不跟随菜单列表滚动。
- `slogo`：Logo 图片旁的内容，与图片横向居中排列；仅在 `logo` 有有效图片时显示。
- `header`：右侧工作区顶部内容。
- `content`：右侧工作区主内容。

固定区域占用侧栏高度，中间菜单独立滚动。

### 示例

```xml
<nav v-model="activeName">
    <nav-item name="home">Home</nav-item>
</nav>
```


## nav-item
---

导航菜单项组件。

### 参数

#### label

`string`

显示文本。

#### name

`string`

菜单项唯一标识，通常为 Panel 名称。

#### icon

`string`

菜单项图标。

#### show

`boolean` | `string`

双向绑定，子菜单是否展开，默认 false。

### 事件

#### select

`() => void`

选中时触发。

### 样式

作为 nav 的子组件，显示单个导航项。使用 flex 布局，包含图标和文本。

选中时显示高亮背景和左侧指示条。悬停时显示背景色变化。

支持嵌套子菜单，点击展开/折叠。

### 插槽

- `default`：子菜单内容，影响展开/收起行为。
- `suffix`：菜单文字之后的附加内容，例如数量标签；不会被识别为子菜单。

### 示例

```xml
<nav-item label="Home" name="home" icon="home"></nav-item>
```


## nav-title
---

导航菜单标题组件。

### 样式

作为 nav 的子组件，显示分组标题文本。文字较小，颜色为辅助色。

用于对导航项进行分组说明。上下有适当间距。

### 示例

```xml
<nav-title>Settings</nav-title>
```

## novnc
---

noVNC 远程桌面组件。

### 参数

#### modelValue

`{ url: string; pwd?: string; view?: boolean }`

连接配置对象，包含 WebSocket 地址、密码和是否仅查看模式。

### 事件

#### init

`() => void`

初始化完成时触发。

#### connect

`(event: { width: number; height: number }) => void`

连接成功时触发。

#### disconnect

`() => void`

断开连接时触发。

#### password

`() => void`

需要密码时触发。

#### fail

`() => void`

安全验证失败时触发。

#### desktopresize

`(event: { width: number; height: number }) => void`

桌面尺寸变化时触发。

#### clipboard

`(text: string) => void`

剪贴板事件触发。

### 样式

使用 flex 布局，远程桌面填满容器空间。支持鼠标和键盘操作。

可调整画质和缩放比例。支持剪贴板同步。

### 示例

```xml
<novnc :modelValue="{ url: wsUrl, pwd: password, view: false }" @connect="onConnect"></novnc>
```

## number
---

数字输入框组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### require

`boolean` | `string`

是否必填，默认 false。

#### modelValue

`string`

双向绑定，输入值，默认空字符串。

#### placeholder

`string`

占位符，默认空字符串。

#### max

`number` | `string` | `undefined`

最大值。

#### min

`number` | `string` | `undefined`

最小值。

#### step

`number` | `string`

增减按钮及键盘上下键的步长，必须大于 0，默认 `1`。

### 事件

#### focus

`(e: FocusEvent) => void`

获得焦点时触发。

#### blur

`(e: FocusEvent) => void`

失去焦点时触发。

#### enter

`() => void`

按下回车键时触发。

#### beforechange

`(event: INumberBeforeChangeEvent) => void`

值改变前触发，包含 `value` 和 `change`，可调用 `preventDefault()` 阻止。

#### changed

`() => void`

值改变后触发。

#### minmaxchange

`(event: INumberMinMaxChangeEvent) => void`

数值超出范围时触发，包含 `before` 和 `value`，可调用 `preventDefault()` 阻止。

### 方法

#### focus

`(): void`

使输入框获得焦点。

### 样式

使用 flex 布局，包含输入框和增减按钮。输入框具有圆角边框。

支持朴素模式（无边框）。必填项在未输入时显示红色标记。增减按钮在输入框两侧或内部显示。

获得焦点时边框高亮，禁用时呈现灰色并禁止交互。支持右键菜单（复制/剪切/粘贴）。

### 示例

```xml
<number v-model="price" min="0" max="100" step="0.01"></number>
```


## objviewer
---

节点关系空间。以稳定 ID 声明节点、分区与连接，自动排版、分区网格、圆角直角折线与尺寸测量全部在控件内部完成；平移、滚轮、双指缩放和视口适应复用 Panzoom。不是 3D 场景或流程编辑器。

### 自动排版与走线

控件根据容器宽度和拓扑规模自动选择排版，无需外部手动指定布局模式或节点坐标：

- **宽容器**：采用子树宽度对齐的分层布局，父节点居中于自身子树上方并拉开不同分支的簇间距；同父下挂载大量分区或叶子导致单行过宽时，自动折成多行网格并沿外侧走廊无穿框走线。
- **窄容器（`< 600px`）**：自动切换紧凑纵排（分区内部单列）与左侧直角关系线。
- **连线**：统一采用带柔和圆角的直角正交折线（自动避开中心节点说明框），支持静态、流动虚线与移动圆点动画。

### 参数

#### groups

`clickgo.control.IObjviewerGroup[]`，默认 `[]`。以纯数据声明分区容器，每项含必填 `id` 及可选 `label`、`description`、`status`（`default / online / warning / offline`）、`statusLabel`、`columns`（`1–8`，缺省按节点数自动选列）、`collapsed`、`disabled`。

节点通过 `<objviewer-item group="分区ID">` 归属分区；控件底层绘制分区底板、中层绘制 SVG 连线、顶层绘制节点卡片，三层独立不遮挡。折叠分区隐藏内部节点并将指向其内部节点的连接自动汇聚到分区外缘。分区 ID 与节点 ID 共享选择、悬停、右键、聚焦与连线引用空间。

#### edges

`clickgo.control.IObjviewerEdge[]`，默认 `[]`。每条连接含 `source`、`target`（节点 ID 或分区 ID），可选 `label`、`status`（`default / online / warning / offline`）。端点不存在时暂不绘制，恢复节点后自动出现。状态与是否启用动画均由应用提供，不从端点猜测。

每条连接可独立设置动画：

- `animation`：`none / dash / dots`，默认 `none`；分别为静止连接、流动虚线、静止底线上的多个移动圆点。颜色跟随连接状态，选中关联节点或分区时使用主题色。
- `direction`：`forward / reverse / both`，默认 `forward`；分别沿 source → target、target → source、同时双向流动。仅改变动画，不交换节点关系或改变布局。
- `duration`：周期秒数，默认 `3`，限制为 `0.25–60`；dots 为圆点走完整条路径的时间，dash 为虚线纹理的一个动画周期。
- `dotCount`：dots 模式每个方向的圆点数，默认 `3`，取整并限制为 `1–8`。圆点均匀错开，双向时两组错开半个间隔。

路径随节点、分区、容器与尺寸变化更新；减少动态效果时隐藏移动圆点并停止虚线动画，保留静止连接。

#### root

`string`，默认空。优先根节点或分区 ID；未提供时优先无入边实体，再选择连接较多的实体。

#### gap

`number | string`，默认 `48`，自动布局的最小间隔，单位 CSS 像素，限制为 `24–400`。紧凑模式的纵向间隔固定为 24px。

#### bg

`'none' | 'dot' | 'grid'`，默认 `none`。

#### modelValue

`string`，当前选中节点或分区 ID，默认空，可用 v-model。轻点画布空白处（非拖拽平移）或按 `Escape` 可取消选中；移除选中目标时也会清空绑定，不触发 select。

#### toolbarTrigger

`'selected' | 'hover' | 'none'`，默认 `selected`。控制 `toolbar` 具名插槽何时浮出：`selected` 在选中目标上方/下方显示；`hover` 在指针移入节点或分区时延迟显示，移入工具条保持打开并在移出后延迟关闭（点击选中同样可触发）；`none` 关闭悬浮工具条。

#### focusDim

`boolean | string`，默认 `true`。存在选中节点或分区时，自动弱化非直接关联的节点、分区与连线，突出归属和链路。

#### controls

`boolean | string`，默认 `true`。控制右下角浮于画布之上的内置缩放/完整显示控制条是否显示；设为 `false` 隐藏后仍可通过手势及公开方法 `zoom()`、`fit()` 控制视口。

#### disabled

`boolean | string`，默认 `false`，禁用视图手势、工具栏、悬浮工具条与选择交互。

#### label

`string`，空间无障碍名称，由应用提供本地化文案。

### 事件

#### select

`clickgo.control.IObjviewerSelectEvent`：`detail: {nodeId, label, kind}`（`kind` 为 `'node' | 'group'`）。点击、Enter 或空格激活不同的可操作节点或分区时触发；重复选择不触发。控件不执行业务跳转。

#### hover

`clickgo.control.IObjviewerHoverEvent`：`detail: {nodeId, label, kind}`。指针进入节点或分区时触发，离开目标时 `nodeId` 与 `kind` 为空串。

#### contextmenu

`clickgo.control.IObjviewerContextMenuEvent`：`detail: {nodeId, label, kind, clientX, clientY, event}`。右键节点或分区标题栏时触发，便于应用挂载自定义菜单。

### 方法

- `fit()`：恢复完整显示，之后随视口缩放继续适应。
- `zoom(factor)`：围绕视口中心按相对比例缩放，如 `1.2`。用户缩放/平移后调整窗口保持当前比例和中心；内容边界变化重新适应。
- `focusNode(id, zoom?)`：将指定节点或分区居中定位到视口中心（折叠分区内的节点自动回退定位所属分区）；未传 `zoom` 时按目标尺寸自动选择清晰可读的比例。返回是否定位成功。
- `clearSelection()`：清空当前选中节点或分区并收起悬浮工具条。

### 插槽与尺寸

- 默认插槽仅放直属 `objviewer-item`，可用 `v-for`/`v-if`。节点 ID 必须非空且唯一；无效项隐藏，重复 ID 只使用第一项。
- `toolbar`：视口级作用域插槽，提供 `{id, kind, label, status, group}`。挂载于缩放视口之外，按钮始终保持 1:1 尺寸且自动跟随画布平移、缩放和边界避让。
- `empty`：无节点且无分区时自定义空态。

给容器明确高度或 flex 剩余空间；场景按真实节点尺寸、分区网格及 48px 留白计算，不用屏幕坐标反推，也无需 addLine、动画回调或延时 refresh。首次完整显示，大图可通过工具栏/手势放大或 `focusNode()` 定位查看。0 大小或隐藏视口恢复后自动适应；减少动态效果时连接与浮层静止。

### 示例

```xml
<objviewer
    :groups="[{id: 'region:ap', label: 'Asia Pacific', description: '2 nodes', status: 'online'}]"
    :edges="[{source: 'gateway', target: 'region:ap', status: 'online', animation: 'dots'}]"
    root="gateway"
    v-model="selected"
    style="height:420px;"
>
    <objviewer-item node-id="gateway" variant="hub" label="Gateway" status="online" icon="cpu"></objviewer-item>
    <objviewer-item node-id="api-1" group="region:ap" label="API Node 1" description="10.0.1.12" status="online"></objviewer-item>
    <objviewer-item node-id="db-1" group="region:ap" label="Primary DB" description="10.0.1.24" status="warning"></objviewer-item>
    <template v-slot:toolbar="{id, kind}">
        <button plain @click="refs.viewer.focusNode(id)">Focus {{kind}}</button>
    </template>
</objviewer>
```


## objviewer-item
---

Objviewer 的直属节点。节点自己显示内容和状态，父空间负责自动排版、分区包裹与连接；不再承担通用 Layout 的职责。

### 参数

#### nodeId

`string`，默认空，必填的稳定唯一 ID，用于连接和选择。不使用 ref 或 DOM 引用作为端点。

#### group

`string`，默认空，所属分区 ID（对应父 `objviewer` 的 `groups[].id`）。空值或未匹配任何已声明分区时作为顶层独立节点排布。

#### label

`string`，名称，默认空，空时显示 nodeId。

#### description

`string`，辅助说明，默认空，可显示地址、位置、数量等。

#### icon

`string`，框架图标名称，默认空。hub 未提供时显示 cpu。

#### status

`'default' | 'online' | 'warning' | 'offline'`，默认 `default`。状态通过圆点与本地化文字共同表达，不只依靠颜色；语义色跟随主题。

#### statusLabel

`string`，默认空，覆盖状态文字，应用可用于“维护中”等业务状态说明。

#### variant

`'card' | 'hub'`，默认 `card`。卡片为 184px 宽、自然高度；中心节点为 144px 宽，含 72px 圆形标识。名称/描述自动换行，自定义内容的尺寸变化自动通知空间。父空间自动切换紧凑模式时优先展示名称和状态，辅助说明及卡片图标收起；完整说明保留在无障碍描述，应用也可根据选中 ID 显示详情。

#### pulse

`boolean | string`，默认 true，仅 online 状态显示 Circle 的同色光圈；减少动态效果时静止。

#### disabled

`boolean | string`，默认 false，禁止鼠标和键盘选择，状态与内容仍可见。

### 插槽

`icon` 自定义标识，可放 Icon、Cube 或图片；默认插槽在说明下增加内容。节点内独立按钮/输入不触发节点选择。选择、悬停与右键事件由 Objviewer 统一发出。

### 示例

```xml
<objviewer-item node-id="worker" group="region:eu" label="Background worker" status="warning" description="Queue waiting">
    <tag type="warning" plain size="xs">12 jobs</tag>
</objviewer-item>
```


## otp
---

分段验证码输入框组件，适用于短信验证码、OTP 一次性口令和 PIN 码输入。支持逐格自动跳转、退格回退、方向键导航、粘贴或自动填充均摊，以及右键剪切/复制/粘贴菜单（可通过默认插槽覆盖）。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### require

`boolean` | `string`

是否必填，默认 false。全部格子未填满时显示必填提示并在 `content` 校验时返回失败。

#### length

`number` | `string`

格子数量，至少为 1，默认 6。

#### type

`'number'` | `'alphanumeric'` | `'text'`

允许输入的字符类型，默认 `number`。`number` 仅接受数字并启用数字键盘；`alphanumeric` 接受字母和数字；`text` 接受任意非空白字符。

#### mask

`boolean` | `string`

是否以密码掩码形式隐藏输入内容，默认 false。

#### separator

`number` | `string`

分组分隔步长，每隔指定位数显示一个 `-` 分隔符，0 为不分隔，默认 0。

#### size

`'s'` | `'m'` | `'l'`

格子尺寸，默认 `m`。

#### autofocus

`boolean` | `string`

挂载后是否自动聚焦到首个空格，默认 false。

#### placeholder

`string`

占位字符，单字符时应用到所有格子，多字符时按位置对应各格，默认空字符串。

#### modelValue

`string`

双向绑定，当前输入的完整验证码字符串，默认空字符串。

### 事件

#### focus

`(event: FocusEvent) => void`

焦点进入控件时触发（在内部格子间切换焦点不会重复触发）。

#### blur

`(event: FocusEvent) => void`

焦点离开整个控件时触发。

#### changed

`(value: string) => void`

输入内容发生变化时触发。

#### complete

`(value: string) => void`

全部格子填满且内容发生变化时触发，参数为完整验证码字符串，可用于自动进入下一步。

### 方法

#### focus

`(index?: number) => void`

使指定下标的格子获取焦点；省略下标时聚焦首个空格，全部填满时聚焦最后一格。

#### clear

`() => void`

清空所有格子并同步更新 `modelValue`。

### 示例

```xml
<otp v-model="code" length="6" separator="3" @complete="onComplete"></otp>
```


## page
---

分页组件。

### 参数

#### modelValue

`number` | `string`

双向绑定，当前页码，默认 1。

#### max

`number` | `string`

最大页数。

#### total

`number` | `string`

总条数。

#### count

`number` | `string`

每页条数，默认 10。

#### counts

`number[]` | `string`

每页条数选项列表。

#### control

`number` | `string`

显示的页码按钮数量，默认 2。

### 事件

#### change

`(event: IPageChangeEvent) => void`

页码改变时触发。

#### countchange

`(event: IPageCountchangeEvent) => void`

每页条数改变时触发。

#### countchanged

`(event: IPageCountchangedEvent) => void`

每页条数改变后触发。

### 样式

使用 flex 布局，包含页码按钮、上下页按钮和跳转输入框。当前页码高亮显示。

支持每页条数选择下拉框。页码过多时显示省略号和首尾页按钮。

按钮具有悬停和激活效果。显示总条数信息。

### 示例

```xml
<page v-model="currentPage" :total="100" :count="10"></page>
```

## palette
---

调色板组件，用于颜色选择。

### 参数

#### modelValue

`string`

双向绑定，当前颜色值。

#### mode

`'hsl'` | `'rgb'` | `'hex'`

颜色模式，默认 `hsl`。

#### ok

`boolean`

是否显示确定按钮，默认 false。

### 事件

#### changed

`(event: IPaletteChangedEvent) => void`

颜色改变后触发，包含 `value`、`hsl` 和 `rgb` 信息。

#### ok

`() => void`

点击确定按钮时触发。

### 样式

使用 flex 布局，垂直排列颜色选择区域和控制区域。显示色相条和饱和度/亮度选择区域。

支持直接输入十六进制颜色值。包含预设颜色选项。拖动选择器实时预览颜色变化。

### 示例

```xml
<palette v-model="color"></palette>
```

## panel
---

用于管理多个视图切换的面板组件。

### 参数

#### modelValue

`string`

当前显示的视图 Key。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### map

`Record<string, string | (new () => AbstractPanel)>` | `null`

视图映射表。

### 事件

#### go

`(event: IPanelGoEvent) => void`

跳转开始时触发，包含 `from` 和 `to`。

#### went

`(event: IPanelWentEvent) => void`

跳转完成后触发，包含 `result`、`from` 和 `to`。

### 样式

使用相对定位容器，内部视图使用绝对定位层叠显示。视图切换时具有滑动过渡动画。

非朴素模式下具有背景色。支持动态加载和缓存视图组件。

视图容器填满父元素空间，支持嵌套使用实现多级导航。

### 示例

```xml
<panel :map="map"></panel>
```

## panzoom
---

平移缩放视口。插槽可承载 Canvas、SVG、图片等内容，不转换为图片，不接管内容重绘。支持鼠标拖动、双指平移与缩放、滚轮缩放，无原生滚动条。

### 参数

#### contentWidth

`number` | `string`，内容原始宽度，默认 `0`。Canvas 应与其绘图坐标宽度一致。

#### contentHeight

`number` | `string`，内容原始高度，默认 `0`。

#### modelValue

`number` | `string`，双向绑定绝对缩放比例，默认 `1`。`1` 表示内容像素与 CSS 像素一一对应，可直接绑定 Slider。外部更改比例时围绕视口中心缩放。

#### x

`number` | `string`，双向绑定水平偏移，单位为视口 CSS 像素，默认 `0`。

#### y

`number` | `string`，双向绑定垂直偏移，默认 `0`。

#### zoomMin

`number` | `string`，最小缩放比例，默认 `0.05`，必须大于 `0`。

#### zoomMax

`number` | `string`，最大缩放比例，默认 `20`，不得小于 `zoomMin`。

#### autoFit

`boolean` | `string`，默认 `true`。首次显示和内容尺寸改变时完整显示并居中；手动操作后调整视口保持当前比例和中心。调用 `zoomFit()` 后恢复随视口适应。仅重绘内容不会重置视图。保存/恢复指定视图时设为 `false`。

#### disabled

`boolean` | `string`，是否禁用用户交互，默认 `false`。禁用或卸载时结束活动手势，取消未提交的编辑。

#### mode

`'pan'` | `'edit'`，默认 `pan`。`edit` 模式单指/鼠标操作通过编辑事件交给调用方；第二指加入立即取消尚未提交的编辑并转为平移缩放，直到所有手指离开才允许下一次编辑。滚轮仍可缩放。

### 事件

#### change

视图改变时触发，参数为 `clickgo.control.IPanzoomView`：`{ zoom, x, y }`。可与 `v-model`、`v-model:x`、`v-model:y` 同时使用。

#### editstart

内容内单指/鼠标按下时触发。参数为 `clickgo.control.IPanzoomEditEvent`：`{ x, y, inside, event }`，坐标已转换为原始内容坐标。此时只能开始临时编辑，不应写入不可撤销的历史。

#### editmove

编辑移动时触发，参数同 `editstart`。移出内容后 `inside` 为 `false`，由调用方决定是否绘制。

#### editend

单指/鼠标正常抬起时提交编辑，参数同 `editstart`。调用方可在这里写入历史。

#### editcancel

第二指加入、滚轮打断、指针取消、窗口失焦、模式切换、禁用或卸载时取消编辑。调用方应恢复 `editstart` 前的状态。参数坐标为最后一次编辑位置，`event` 在主动销毁时可能不存在。每次编辑只产生一次 `editend` 或 `editcancel`。

### 方法

- `zoomTo(zoom, x?, y?)`：围绕视口内指定坐标缩放，默认视口中心。
- `zoomFit()`：完整显示并居中，比例仍受上下限约束。
- `zoomActual()`：以 `1:1` 居中，比例仍受上下限约束。
- `toLocal(clientX, clientY)`：浏览器坐标转内容坐标，返回 `{ x, y, inside }`。

控件自身聚焦时，`+` / `-` 缩放，`0` 适应，`1` 原始尺寸。不要在插槽上重复绑定 Pointer 手势；编辑请使用上述事件，保证多指取消语义。

### 示例

```xml
<panzoom ref="viewer" v-model="zoom" content-width="640" content-height="480" style="flex: 1;">
    <canvas ref="canvas" width="640" height="480"></canvas>
</panzoom>
<slider v-model="zoom" min="0.05" max="20" step="0.01" label="缩放"></slider>
<button @click="refs.viewer.zoomFit()">适应</button>
```


## pdf
---

PDF 查看器组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### src

`string`

PDF 文件地址或 base64 数据。

#### page

`number` | `string`

当前页码，默认 1。

### 事件

#### loaded

`(pdf: any) => void`

PDF 加载完成时触发，返回 PDF 对象。

#### view

`(event: IPdfViewEvent) => void`

页面渲染时触发，包含页面尺寸信息（width/height/inwidth/inheight/pxwidth/pxheight）。

### 样式

使用 flex 布局，PDF 页面填满容器空间。底部显示翻页控制按钮和页码。

支持缩放、翻页操作。页面渲染清晰。加载时显示加载动画。

### 示例

```xml
<pdf :src="pdfUrl" v-model:page="currentPage"></pdf>
```

## progress
---

进度条组件，内置 WAI-ARIA `progressbar` 语义并自动对进度值做 `0–100` 边界钳位。

### 参数

#### modelValue

`number` | `string`

双向绑定，当前进度值（0-100，支持小数），默认 0。负数、空串或非数值自动按 `0` 渲染，大于 `100` 自动钳位为 `100`。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

进度条类型，默认 `default`。

### 样式

使用 flex 布局，包含背景轨道（`overflow: hidden`）和进度填充条。进度条具有圆角样式。

支持多种类型（default/primary/info/warning/danger/cg）对应不同的进度条颜色。进度填充条宽度根据规范化后的 `modelValue` 动态变化，并同步 `aria-valuemin`、`aria-valuemax`、`aria-valuenow`。

进度变化时具有平滑的过渡动画效果。

### 示例

```xml
<progress :modelValue="50" type="primary"></progress>
<progress :modelValue="33.5" type="cg"></progress>
```


## property
---

属性面板组件，用于显示和编辑对象属性。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### sort

`'kind'` | `'letter'`

双向绑定，排序方式，默认 `kind`。

#### type

`'property'` | `'event'`

双向绑定，显示类型，默认 `property`。

#### desc

`boolean` | `string`

是否显示描述，默认 true。

#### modelValue

`any[]`

双向绑定，属性数据列表。

### 样式

使用 flex 布局，垂直排列工具栏、内容区域和描述区域。每行显示属性名和对应的编辑控件。

支持按类别或字母排序。可切换显示属性或事件。不同类型的值使用不同的编辑控件。

### 示例

```xml
<property v-model="props" v-model:sort="sortBy" v-model:type="viewType"></property>
```

## qrcode
---

QR 码组件，用于生成二维码。

### 参数

#### text

`string`

二维码内容，默认为 MAIYUN 官网地址。

#### options

`object`

配置选项，支持 margin、scale、small、width、color.dark、color.light 等。

### 样式

使用 canvas 渲染二维码。二维码居中显示在容器内。

支持自定义颜色和尺寸。加载时显示加载动画。

### 示例

```xml
<qrcode text="https://example.com" :options="{ width: 200 }"></qrcode>
```

## radio
---

单选框组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### value

`string`

单选框的值。

#### modelValue

`string`

双向绑定，当前选中的值。

### 事件

#### change

`(event: IRadioChangeEvent) => void`

值改变时触发。

### 样式

使用 flex 布局，左侧为圆形单选框，右侧为文本内容区域。单选框支持选中和未选中两种视觉状态。

单选框为圆形边框，选中时内部显示实心圆点，颜色为主题色。支持通过 slot 插入自定义内容。

支持键盘操作，具有焦点、悬停和激活等交互状态，禁用时呈现灰色并禁止交互。

### 示例

```xml
<radio v-model="val" value="1">Option 1</radio>
<radio v-model="val" value="2">Option 2</radio>
```

## scroll
---

滚动条组件，用于自定义滚动条样式。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### float

`boolean` | `string`

是否浮动显示，默认 false。

#### direction

`'h'` | `'v'`

滚动方向，`h` 为水平，`v` 为垂直，默认 `v`。

#### length

`number` | `string` | `HTMLElement` | `AbstractControl`

内容总长度，默认 1000。若传入对象，则会自动根据 `direction` 监听其尺寸。

#### client

`number` | `string` | `HTMLElement` | `AbstractControl`

可视区域长度，默认 100。若传入对象，则会自动根据 `direction` 监听其尺寸。

#### offset

`number` | `string`

双向绑定，当前滚动位置，默认 0。水平 RTL 模式下从行内起点（右侧）开始计量。

### 事件

#### show

`() => void`

滚动条显示时触发。

#### roll

`() => void`

用户主动滚动时触发。

### 样式

使用 flex 布局，包含上/下（或左/右）控制按钮和滚动滑块。滑块大小根据 client/length 比例自动计算。

滚动条默认显示后自动隐藏，悬停或拖动时保持显示。浮动模式下悬浮在内容上方不占用空间。

滑块可拖动定位，点击轨道可快速跳转。具有平滑的显示/隐藏过渡动画。

### 示例

```xml
<scroll :length="1000" :client="100" v-model:offset="scrollTop"></scroll>
```


## select
---

下拉选择器组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### clearbtn

`boolean` | `string`

是否显示原生清除按钮，默认 false。开启后普通单选允许空选，不再自动选中首项；搜索、编辑和多选模式同样支持。清除后 `modelValue`、标签和候选高亮归空，输入及未完成的搜索失效，恢复 placeholder；禁用时不执行。

整次清除先触发可取消的 `change`，候选值为 `[]`；通过后同步 `update:modelValue`、`label` 并触发一次 `changed`。不逐项触发 `remove/removed`，只有待输入文本被清空而已选值未变化时不触发选择事件。

#### editable

`boolean` | `string`

是否可编辑，默认 false。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### search

`boolean` | `string`

是否可搜索，默认 false。

#### remote

`boolean` | `string`

是否远程搜索，默认 false。

远程列表不包含某个已选值时保留该值及已有标签；标签尚未加载时先显示值，后续 `data` 或远程搜索结果包含对应选项时自动补齐标签。

#### remoteDelay

`number` | `string`

远程搜索延迟，默认 500ms。

#### tree

`boolean` | `string`

是否树形结构，默认 false。

#### treeDefault

`number` | `string`

树形默认状态，默认 0。

#### async

`boolean` | `string`

是否异步加载子级，默认 false。

#### icon

`boolean` | `string`

是否显示图标，默认 false。

#### iconDefault

`string`

默认图标。

#### map

`{ 'label'?: string; 'value'?: string; 'children'?: string; }`

数据映射配置。

#### padding

`string`

内边距，默认 `m`。

#### leftlabel

`boolean` | `string`

是否显示左侧标签，默认 true。

#### minWidth

`number`

弹出层最小宽度。

#### modelValue

`Array<string | number>`

双向绑定，选中的值。

#### placeholder

`string`

占位文字，默认空字符串。不可编辑模式下，单选和多选均在没有选中值时显示；多选取消全部选项后恢复显示。已选项的标签为空时不显示占位文字。

可编辑模式沿用输入框行为，输入为空时显示，多选已有标签时也可继续提示输入。普通单选（未启用 `clearbtn`、`editable`、`search`、`multi`）有可选数据时自动选中首项，此时显示选项标签。

#### data

`any[]` | `Record<string, string>`

选项数据。

#### disabledList

`string[]` | `string`

禁用选项列表。

#### unavailableList

`string[]` | `string`

不可用选项列表。

### 事件

#### add

`(event: ISelectAddEvent) => void`

添加选项时触发，包含 `index` 和 `value`。

#### added

`(event: ISelectAddedEvent) => void`

选项添加完成后触发，包含 `value`。

#### remove

`(event: ISelectRemoveEvent) => void`

移除选项时触发，包含 `index` 和 `value`。

#### removed

`(event: ISelectRemovedEvent) => void`

选项移除完成后触发，包含 `value`。

#### change

`(event: ISelectChangeEvent) => void`

值改变时触发，包含 `value` 数组。

用户点击选项、回车确认或输入单选值前触发，可通过 `event.preventDefault()` 阻止本次变更。搜索框的方向键只移动候选项，回车才确认选择。

#### changed

`(event: ISelectChangedEvent) => void`

值改变后触发，包含 `value` 数组。

#### tagclick

`(event: ISelectTagclickEvent) => void`

点击标签时触发，包含 `index`、`value` 和 `label`。

#### itemclicked

`(event: ISelectItemclickedEvent) => void`

点击选项时触发，包含 `event`、`value` 和 `arrow`。

#### remote

`(event: ISelectRemoteEvent) => void`

远程搜索时触发。通过 `event.detail.value` 获取查询值，并调用一次 `event.detail.callback(data)` 返回结果；过期结果不会覆盖当前查询。

#### load

`(value: string, callback: (children?: any[]) => void) => void`

异步加载子级时触发。

#### label

`(labels: string[]) => void`

获取标签时触发。

### 样式

使用 flex 布局，包含显示区域和下拉箭头。选择器具有圆角边框，点击后弹出下拉列表。

支持搜索框、多选标签显示。下拉列表支持虚拟滚动和树形结构。可显示选项图标。

获得焦点时边框高亮，禁用时呈现灰色并禁止交互。弹出层具有阴影效果。

### 示例

```xml
<select :data="options" v-model="selected"></select>
```

### 方法

#### clear

`(): void`

清空全部选择和输入，事件与清除按钮相同。普通单选须开启 `clearbtn` 才允许空选；禁用或已卸载时不执行。


## setting
---

设置列表组件。

### 参数

#### title

`string`

可选分区标题，显示在设置列表框上方外部。

#### note

`string`

可选分区说明文本，显示在分区标题下方。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

可选语义样式，默认空字符串；`danger` 常用于设置页底部的危险区域。

### 插槽

- 默认插槽：放置一个或多个 `setting-item` 子组件。
- `title`：自定义分区标题区（如标题旁附加标签或提示图标）。
- `right`：分区头右侧操作区（如新增按钮或分区快捷操作）。

### 样式

垂直排列分区头（可选）和圆角边框列表框。列表框内的子项之间自动显示分隔线。

### 示例

```xml
<setting title="Observability" note="Logging and tracing options">
    <template #right>
        <button>Add destination</button>
    </template>
    <setting-item title="Workers Logs" note="Collect runtime logs">
        <switch v-model="logsEnabled"></switch>
    </setting-item>
</setting>
```


## setting-item
---

设置列表项组件。

### 参数

#### layout

`'row'` | `'column'`

项级排布方式，默认 `row`。`row` 为左标题右控件（窄宽自动折行），`column` 为上标题下通栏内容区。

#### direction

`'h'` | `'v'`

`row` 模式下右侧控件区的排列方向，默认 `h`。

#### gutter

`number` | `string`

控件区子元素间距（像素）。

#### alignH

`string` | `undefined`

`row` 模式下右侧控件区水平对齐方式。

#### alignV

`string` | `undefined`

`row` 模式下右侧控件区垂直对齐方式，默认 `center`。

#### title

`string`

设置项标题。

#### note

`string`

设置项描述文本。

#### type

`''` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

可选语义样式，默认空字符串。

### 插槽

- 默认插槽：主控件内容区；`row` 模式位于右侧，`column` 模式位于标题下方并撑满宽度。
- `title`：自定义标题内容（如附加 `tag` 或带 `tip` 的提示图标）。
- `right`：`column` 模式下标题行右侧辅助操作区（如上传、重置按钮）。
- `body`：位于项底部的浅底子区，常用于在 `row` 模式开关下方展示关联子选项。

### 样式

作为 `setting` 的子组件展示单个设置项。`row` 模式下文本输入控件未指定宽度时使用默认编辑宽度，`column` 模式下主内容区自然撑满可用宽度。

### 示例

```xml
<setting-item title="Workers Logs" note="Collect runtime logs">
    <switch v-model="logsEnabled"></switch>
    <template v-if="logsEnabled" #body>
        <layout gutter="12" wrap>
            <check v-model="includeInvocation">Invocation logs</check>
            <check v-model="persistDashboard">Persist to dashboard</check>
        </layout>
    </template>
</setting-item>

<setting-item title="About Page" note="Markdown content" layout="column">
    <template #right>
        <button>Reset</button>
    </template>
    <mdeditor v-model="about"></mdeditor>
</setting-item>
```


## sgroup
---

分组容器组件。

### 参数

#### direction

`'h'` | `'v'`

排列方向，默认 `h`。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'`

类型样式，默认 `default`。

#### gutter

`number` | `string`

子元素间距。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

### 样式

使用 flex 布局的简单分组容器，具有内边距、圆角和边框。`type` 改变边框的语义颜色。

仅有默认内容插槽，不管理选中状态。带标题、右侧操作和页脚的容器使用 group。

### 示例

```xml
<sgroup direction="v" gutter="8">
    <label mode="tip">Total revenue</label>
    <label size="xl">$128,430</label>
</sgroup>
```


## sidebar-toggle
---

侧栏顶部的轻量展开/收起按钮。Dock、DockColumn 和 Toolbox 共用此控件，统一双箭头、20px 高度、主题底色、悬停/按下反馈、键盘焦点和底部分隔线。

### 参数

#### expanded

`boolean` | `string`

双向绑定，当前是否展开，默认 `true`。

#### position

`'left'` | `'right'`

侧栏的逻辑侧边，默认 `right`。收起箭头指向外侧，展开箭头指向工作区；RTL 自动镜像。

#### label

`string`

侧栏名称，补充到操作提示中，默认空字符串。提示与无障碍名称随展开状态更新。

#### tipLabel

`string`

覆盖默认操作提示和无障碍名称，默认空字符串；可用于单列/双列等不同展开方式。

### 方法

#### toggle

`() => void`

发出 `update:expanded`，实际状态由宿主更新。

### 键盘

Enter/Space 请求切换一次展开状态；忽略持续按住时的重复事件，避免触发宿主的相同快捷键。Tab 保持正常焦点导航。

### 示例

```xml
<sidebar-toggle v-model:expanded="expanded" position="left" label="Project"></sidebar-toggle>
```


## slider
---

数值滑块控件。适用于缩放、音量、透明度等连续或离散数值调整，支持鼠标、触摸和键盘操作。

### 参数

#### direction

`'h'` | `'v'`

排列方向，`h` 为横向、`v` 为竖向（下小上大），默认 `h`。

#### disabled

`boolean` | `string`

是否禁用，默认 `false`。

#### label

`string`

无可见标签时提供给辅助技术的控件名称，默认空字符串。

#### max

`number` | `string`

最大值，默认 `100`。

#### min

`number` | `string`

最小值，默认 `0`。

#### modelValue

`number` | `string`

双向绑定的当前值，超出范围或不符合步长时自动修正。

#### showValue

`boolean` | `string`

是否显示当前值（横向在右侧，竖向在下方），默认 `false`。

#### size

`'s'` | `'m'` | `'l'`

滑块尺寸，默认 `m`。

#### step

`number` | `string`

步长，必须大于 0，默认 `1`。

### 事件

#### input

拖动或按键调整时持续触发，参数为当前数值。

#### change

一次操作完成时触发，参数为最终数值。

### 示例

```xml
<slider v-model="zoom" min="25" max="400" step="25" show-value label="Zoom"></slider>
<slider v-model="volume" direction="v" min="0" max="100" show-value label="Volume" style="height: 140px;"></slider>
```


## stab
---

轻量化选项卡控件，与 `stab-item` 搭配使用，仅提供选项切换功能，无面板内容区域和方向设置。支持 `default`、`plain`、`light`、`rect` 四种外观样式。

### 参数

#### modelValue

`number | string`

双向绑定，当前选中的标识。为数字时等同于索引（向后兼容），为字符串时对应 `stab-item` 的 `value` 属性，默认 `0`。

#### type

`string`

外观类型，可选 `default`（底线型）、`plain`（无底边框底线型）、`light`（胶囊型）、`rect`（矩形滑块型），默认 `'default'`。

### 事件

#### change

切换选项卡时触发。

参数：

`event: { go: boolean, preventDefault: Function, detail: { value: number | string } }`

其中 `detail.value` 为即将切换到的标识，`preventDefault()` 可阻止切换。

### 样式

**布局结构**：水平 flex 容器，居中对齐，子元素为 `stab-item` 控件。

**视觉特征**：`default` 模式底部带 `.5px` 边框，`light` 模式为无边框间隔胶囊布局，`rect` 模式为圆角灰色背景容器，内有白色滑块通过 `::before` 伪元素实现过渡动画。

**交互响应**：`rect` 模式切换时滑块平滑移动，尺寸与位置按当前选中 `stab-item` 的实际布局通过 CSS 自定义属性驱动。主题、容器或任意子项尺寸变化时自动更新，无需重新点击选项；布局更新不触发 `change` 或修改选中值。

### 示例

```html
<!-- 数字索引（向后兼容） -->
<stab v-model="tabIndex" type="default">
    <stab-item>Tab 1</stab-item>
    <stab-item>Tab 2</stab-item>
    <stab-item>Tab 3</stab-item>
</stab>

<!-- 字符串 key -->
<stab v-model="activeTab" type="default">
    <stab-item value="deploy">部署</stab-item>
    <stab-item value="hosts">Hosts 设置</stab-item>
    <stab-item value="project">子项目配置</stab-item>
    <stab-item value="package">Package 更新</stab-item>
</stab>
```


## stab-item
---

轻量化选项卡子项控件，与父级 `stab` 控件搭配使用。点击后通知父级更新选中索引，并在 `rect` 模式下自动上报自身宽度与位置以驱动滑块动画。

### 参数

#### disabled

`boolean` | `string`

是否禁用此项，禁用后不可点击选中，默认 false。

#### value

`number` | `string`

选项标识，支持字符串 key（如 `'deploy'`、`'hosts'` 等）。未设置时自动回退到 DOM 位置索引。

### 事件

无。

### 方法

无。

### 插槽

无（`default` 插槽用于放置选项卡标签文本或内容）。

### 样式

**布局结构**：块级 flex 元素，通过 `selected` 类标记当前选中状态，并从父级 `stab` 获取 `type` 类以切换对应外观。

**视觉特征**：`default`/`plain` 模式选中时显示主题色文字与底部 3px 指示线；`light` 模式选中时显示圆角灰色背景；`rect` 模式下元素叠在滑块之上，选中态保持默认文字色。

**交互响应**：点击时立即切换选中状态，`rect` 模式下同步触发 `resize` 上报位置给父级；所有状态变化均通过 `var(--g-transition)` 过渡动画。

### 示例

```html
<stab v-model="tabIndex">
    <stab-item>Tab 1</stab-item>
    <stab-item>Tab 2</stab-item>
    <stab-item>Tab 3</stab-item>
</stab>

<stab v-model="activeTab">
    <stab-item value="deploy">部署</stab-item>
    <stab-item value="hosts">Hosts 设置</stab-item>
    <stab-item value="package">Package 更新</stab-item>
</stab>
```


## statusbar
---

桌面软件状态栏容器。默认位于纵向布局末尾，左侧内容使用默认插槽，右侧内容使用 `right` 插槽。

### 参数

#### border

`boolean` | `string`

是否显示顶部分隔线，默认 `true`。

#### separator

`boolean` | `string`

是否显示各状态项之间的左右分隔线，默认 `true`。

#### plain

`boolean` | `string`

是否使用透明背景，默认 `false`。

#### scroll

`boolean` | `string`

内容超出时是否允许横向滚动，默认 `true`。鼠标滚轮和触摸拖动均可操作；存在未显示内容时，对应边缘会显示渐变提示。`right` 插槽中的状态项始终固定在状态栏右侧。

### 示例

```xml
<statusbar>
    <statusbar-item type="primary">Ready</statusbar-item>
    <statusbar-item>12 items</statusbar-item>
    <template v-slot:right>
        <statusbar-item>100%</statusbar-item>
    </template>
</statusbar>
```


## statusbar-item
---

状态栏内容项。用于承载文字、图标或其他轻量控件。

### 参数

#### grow

`boolean` | `string`

是否占用状态栏剩余空间，默认 `false`。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

语义颜色，默认 `default`。

#### clickable

`boolean` | `string`

整项可点击，默认 `false`；通过 `@click` 响应激活。启用后支持 Tab 聚焦、Enter 和 Space 激活；平时保持扁平，悬停、按下及键盘聚焦时显示反馈。不嵌套其他交互控件。

#### disabled

`boolean` | `string`

禁用可点击项，默认 `false`；禁用时不参与 Tab 导航、不触发 `click`。

### 事件

#### tap

`(event: MouseEvent | KeyboardEvent): void`

可点击项通过鼠标点击、Enter 按下或 Space 释放时触发，参数为原始事件。应用模板使用 `@click` 绑定，框架内部对应 `tap`；普通项或禁用项不触发。

### 示例

```xml
<statusbar-item type="info">Synchronizing</statusbar-item>
<statusbar-item clickable @click="chooseEncoding" tip="Change text encoding">UTF-8</statusbar-item>
```


## step
---

步骤条组件。

### 参数

#### data

`Array<{ icon?: string; label?: string; value?: string; desc?: string; }>`

步骤数据列表。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### modelValue

`string`

双向绑定，当前步骤值。传入 `#` 时表示全部完成状态。

### 事件

#### clicked

点击步骤节点时触发。

参数：`detail.index` `number`，被点击节点的索引；`detail.value` `string`，被点击节点的值；`detail.label` `string`，被点击节点的标签文字。

### 样式

使用 flex 布局，步骤项水平排列。每个步骤显示序号/图标、标题和可选的描述文字。已完成步骤显示对勾图标（自定义图标步骤除外）。

当前步骤和已完成步骤显示对应主题色，未开始步骤显示默认颜色。非朴素模式下步骤之间以连接线相连，连接线颜色随完成进度变化。

朴素模式下以箭头替代连接线，步骤横向平铺排列，不显示描述文字。

### 示例

```xml
<step :data="steps" v-model="currentStep" @click="onStepClick"></step>
```

## svg
---

SVG 图标组件，用于显示自定义 SVG 图标。

### 参数

#### viewBox

`string`

SVG viewBox 属性，默认 `0 0 24 24`。

#### fill

`string`

SVG 填充颜色。

#### stroke

`string`

SVG 描边颜色。

#### layout

`string`

直接插入 SVG 内部标签，有的话优先显示本图形。

#### src

`string`

SVG 内容或 URL 地址。

### 样式

使用 flex 布局，图标居中显示。支持内联 SVG 代码或外部 SVG 文件。

图标颜色可通过 CSS 的 fill 或 color 属性控制。图标大小自适应容器。

### 示例

```xml
<svg src="<svg>...</svg>"></svg>
```

## swiper
---

图片轮播组件。支持自动播放、循环切换、点击圆点导航及拖拽滑动，适用于首页 Banner、图集展示等场景。

### 参数

#### items

`string[]` | `Array<{ src: string; alt?: string }>`

幻灯片列表，可传入图片 URL 字符串数组，或包含 `src`/`alt` 属性的对象数组，默认 []。

#### autoplay

`boolean` | `string`

是否自动播放，默认 true。

#### interval

`number` | `string`

自动播放间隔时间（毫秒），默认 3000。

#### loop

`boolean` | `string`

是否循环播放，到达首/末张后回绕，默认 true。

#### modelValue

`number` | `string`

双向绑定，当前显示的幻灯片索引，默认 0。

#### fit

`string`

图片填充模式，对应 CSS `object-fit` 属性值，常见值包括 `cover`（默认）、`contain`、`fill`、`scale-down`。

### 事件

#### changed

`() => void`

幻灯片切换完成后触发。

### 方法

#### prev()

切换到上一张幻灯片。

#### next()

切换到下一张幻灯片。

#### go(index)

跳转到指定索引的幻灯片。

### 样式

组件使用 `overflow: hidden` 的 wrap 容器裁切内容。内部轨道（track）通过 CSS `transform: translateX` 平移展示当前幻灯片，切换时附带 `0.35s ease-in-out` 过渡动画；拖拽期间动画暂时关闭，手指松开后恢复，实现跟手效果。

每张幻灯片（slide）尺寸等于控件尺寸，图片使用 `object-fit: cover` 填满容器，保证不同比例的图片均能饱满展示。

底部圆点指示器以 `position: absolute` 浮于内容之上，当前激活项宽度拉宽形成胶囊形态，通过 CSS transition 平滑过渡。用户点击圆点或拖拽（超过控件宽度 30%）均可触发切换，并自动重置自动播放计时器。

### 示例

```xml
<swiper :items="items" v-model="current" :autoplay="true" :interval="3000" style="height: 300px;" />
```


## switch
---

开关选择器。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### size

`'s'` | `'m'` | `'l'`

尺寸，默认 `m`。

#### map

`{ 'true'?: any; 'false'?: any; }`

自定义 true/false 的值。

#### modelValue

`any`

双向绑定，开关状态值，默认 false。

### 事件

#### change

`(event: ISwitchChangeEvent) => void`

值切换前触发，可调用 `event.preventDefault()` 阻止本次切换。`event.detail.value` 是切换前的当前值；未阻止时，随后更新状态并触发 `update:modelValue`。需要根据新状态执行重绘等操作时，应监听双向绑定的值，不要在此事件中读取尚未更新的值。

### 样式

使用 flex 布局，开关为胶囊形状，内含圆形滑块。支持三种尺寸（s/m/l）。

关闭状态为灰色背景，开启状态为主题色背景。滑块在左右两端之间滑动切换，具有平滑的过渡动画。

具有焦点轮廓和悬停效果，禁用时呈现灰色并禁止交互。

### 示例

```xml
<switch v-model="val"></switch>
```


## tab
---

选项卡组件。

### 参数

#### tabPosition

`'top'` | `'right'` | `'bottom'` | `'left'`

选项卡位置，默认 `top`。

#### drag

`boolean` | `string`

是否可拖拽排序，默认 false。

#### close

`boolean` | `string`

是否显示关闭按钮，默认 false。

#### before

`boolean` | `string`

是否在选项卡内显示 before 插槽，默认 true。

#### prepend

`boolean` | `string`

是否在选项卡内显示 prepend 插槽，默认 true。

#### append

`boolean` | `string`

是否在选项卡内显示 append 插槽，默认 true。

#### after

`boolean` | `string`

是否在选项卡内显示 after 插槽，默认 true。

#### tabs

`Array<string | { label?: string; value?: string; drag?: boolean; close?: boolean; before?: boolean; prepend?: boolean; append?: boolean; after?: boolean; }>`

双向绑定，选项卡列表。

#### modelValue

`string`

双向绑定，当前选中的选项卡值。

### 事件

#### close

`(event: ITabCloseEvent) => void`

关闭选项卡时触发，可阻止。

#### change

`(event: ITabChangeEvent) => void`

切换选项卡前触发，可阻止。

#### changed

`(event: ITabChangedEvent) => void`

切换选项卡后触发。

### 样式

使用 flex 布局，包含选项卡头部和内容区域。选项卡头部支持四个方向（top/right/bottom/left）定位。

选中的选项卡高亮显示，具有底部/侧边指示条。支持拖拽排序和关闭按钮。内容超出时显示箭头按钮滚动。

选项卡切换时具有平滑的过渡动画。关闭按钮悬停时高亮显示。

### 示例

```xml
<tab v-model="activeTab" :tabs="['Tab1', 'Tab2', 'Tab3']">
    <div>Content</div>
</tab>
```

## table
---

表格组件，支持排序、列宽调整、固定列等。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### must

`boolean` | `string`

是否必须选中一项，默认 true。

#### multi

`boolean` | `string`

是否多选，默认 false。

#### ctrl

`boolean` | `string`

多选时是否需要按住 Ctrl 键，默认 true。

#### selection

`boolean` | `string`

是否开启框选，默认 false。

#### gesture

`string[]` | `string`

手势配置。

#### scroll

`'auto'` | `'hidden'` | `'visible'`

滚动条模式，默认 `auto`。

#### sort

`boolean` | `string`

是否允许排序，默认 false。

#### split

`boolean` | `string`

是否允许调整列宽，默认 false。

#### virtual

`boolean` | `string`

是否开启虚拟滚动，默认 false。

#### fixed

`'left'` | `'right'` | `'both'` | `undefined`

固定列模式。

#### data

`any[]`

表格数据。

#### sizes

`Record<string, number | undefined>`

列宽配置。

#### modelValue

`Array<string | number>`

双向绑定，选中行的值。

#### mode

`'default'` | `'view'` | `'iview'`

显示模式，默认 `default`。

#### map

`object`

数据映射配置。

### 样式

使用 flex 布局，垂直排列表头和内容区域。支持排序、列宽调整、固定列等。

表格具有圆角边框（非朴素模式）。支持虚拟滚动优化大数据量渲染。

表头固定在顶部。支持固定列在左右两侧。选中行高亮显示。

### 示例

```xml
<table :data="tableData">
    <table-item label="Name" prop="name"></table-item>
</table>
```

### 事件

#### sort

`(event: ITableSortEvent) => void`

排序改变时触发，包含 `index`、`label` 和 `sort`。

#### select

`(event: IGreatlistSelectEvent) => void`

选择改变时触发，包含 `area` 信息。

#### itemclicked

`(event: IGreatlistItemclickedEvent) => void`

点击行时触发，包含 `event`、`value` 和 `arrow`。

#### gesture

`(dir: string) => void`

手势操作时触发。

### 样式

使用 flex 布局，包含表头和表体两部分。表头固定在顶部，表体支持滚动。支持虚拟滚动优化大数据量渲染。

表格具有边框和斑马纹效果。列头支持点击排序（显示排序图标）和拖拽调整宽度。支持固定左侧或右侧列。

选中行高亮显示，支持单选和多选模式。禁用时整体呈现灰色并禁止交互。

### 示例

```xml
<table :data="rows" v-model="selected">
    <table-item label="Name" prop="name"></table-item>
</table>
```

## table-item
---

表格列配置组件。

### 参数

#### label

`string`

列标题。

#### width

`number` | `string`

列宽度。

#### minWidth

`number` | `string`

最小列宽。

#### sort

`boolean` | `string`

是否可排序，默认 false。

#### direction

`'h'` | `'v'`

内部布局方向，默认 `h`。

#### gutter

`number` | `string`

内部元素间距。

#### alignH

`string` | `undefined`

内部水平对齐方式。

#### alignV

`string` | `undefined`

内部垂直对齐方式。

### 插槽

#### default

自定义列内容，可访问 `scope.row` 获取行数据。

### 样式

作为 table 的子组件，定义表格列配置。列头显示标题文本，可显示排序图标。

支持固定在左侧或右侧。列宽可设置固定值或自适应。

### 示例

```xml
<table-item label="Name" :width="100">
    <template #default="{ row }">{{ row.name }}</template>
</table-item>
```

## tag
---

用于标记和选择的标签组件。

### 参数

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

标签类型，默认 `default`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### size

`'xs'` | `'s'` | `'m'` | `'l'` | `'xl'`

尺寸，默认 `s`。

#### sizeh

`boolean` | `string`

使用主题的横向内边距，仅适用于 `m`、`l` 和 `xl`，默认 false。

#### rsize

`'m'` | `'l'` | `'xl'`

圆角尺寸，默认 `l`。

#### close

`boolean`

是否显示关闭按钮，默认 false。

#### drag

`boolean`

是否可拖拽，默认 false。

#### inline

`boolean` | `string`

是否行内显示，默认 false。

### 事件

#### close

`() => void`

点击关闭按钮时触发。

#### drop

`(event: ITagDropEvent) => void`

拖拽放置时触发，包含 `before` 和 `after` 索引。

### 样式

使用 inline-flex 布局，内容居中显示。标签具有圆角边框，支持多种类型（default/primary/info/warning/danger/cg）对应不同的配色方案。

支持多种尺寸和圆角大小。朴素模式下显示为浅色背景深色文字。可显示关闭按钮（悬停时高亮）。

支持拖拽功能，拖拽时显示阴影效果。行内模式下不占满整行。

### 示例

```xml
<tag type="primary">Tag 1</tag>
<tag type="primary" size="xl" sizeh>Horizontal tag</tag>
```


## task
---

任务栏布局控件。应用项和托盘内容由调用方提供，控件不读取全局任务，也不执行其他应用的命令。

### 参数

#### position

`string`，默认 `bottom`。支持 bottom、top、left、right。

#### mode

`string`，默认 `bar`。`bar` 填满任务栏所在边；`dock` 使用自然尺寸、圆角和内边距。task-start 和 task-item 自动跟随该模式。

#### margin

`number | string`，默认 `8`。dock 的视窗外边距，用于限制最大尺寸。系统任务栏应绑定 `core.config['task.margin']`，让显示与框架定位一致。

#### showDate

`boolean | string`，默认 `true`。是否显示时钟。顶部和底部按当前语言并排显示月日和时间，左右只显示时间，悬停时向桌面内侧显示完整日期。日期和时间使用本地时区并随时间更新，时间数字始终从左到右显示。

### 插槽

默认插槽放 task-start、task-item；tray 插槽放 task-tray；pop 插槽提供任务栏背景右键菜单。启动入口的显示与状态由调用方控制。

### 样式

dock 的运行标记为短横线，焦点应用稍长；multi 表示同一应用有多个窗体。内容超出可用长度时应用区滚动，菜单 Teleport 到当前 Form 的 system 浮层。

### 示例

```xml
<task :position="position" :mode="mode" :margin="margin">
    <task-item v-for="app of apps" :opened="app.opened" :selected="app.selected" :multi="app.formCount > 1" @click="openApp(app)">
        <img :src="app.icon"></img>
    </task-item>
    <template v-slot:tray>
        <task-tray v-for="item of trays" :key="item.id" :icon="item.icon" :tip="item.tip" :menu="item.menu"
            @activate="activate(item.id)" @menu="activate(item.id, $event.detail.id)"></task-tray>
    </template>
</task>
```

替换系统 task app 的契约和应用侧注册示例见 `doc/task-tray.md`。


## task-item
---

任务栏项组件。

### 参数

#### selected

`boolean` | `string`

是否选中，默认 false。

#### opened

`boolean` | `string`

是否打开，默认 false。

#### multi

`boolean` | `string`

是否包含多个窗体，默认 false。

### 样式

作为 task 的子组件，显示单个任务项。包含窗体图标和标题文本。

悬停时显示背景色变化。当前焦点窗体的任务项高亮显示。

点击行为由调用方处理；控件不读取或恢复窗体。显示模式和位置跟随父 task。bar 和 dock 的运行标记都位于 position 指定的一侧。dock 模式使用短横线，焦点应用的横线稍长；多窗体时，短线和小点作为一组居中显示。

### 示例

```xml
<task-item :selected="true"></task-item>
```


## task-start
---

任务栏的启动入口。拥有独立主题样式，不继承普通 Button 的外观，不读取全局 Launcher 状态或自动打开菜单。

### 参数

#### icon

`string`，默认空。图标资源路径；bar 使用 16px，dock 使用 24px。可用 icon 插槽替换。

#### label

`string`，默认空。由应用传入本地化文字，也用作无障碍名称；即使隐藏文字仍应提供。

#### showLabel

`boolean | string`，默认 `auto`。auto 由主题决定；true 强制显示，false 强制隐藏。Classic 默认显示，其余内置主题默认隐藏。

#### opened

`boolean | string`，默认 false。菜单或 Launcher 打开期间的持续状态，由调用方同步；不随鼠标释放而重置。

#### disabled

`boolean | string`，默认 false。禁用指针、Enter 和 Space 激活，不进入键盘焦点顺序。

### 事件

#### tap

鼠标、触摸或键盘激活，参数为触发的 Event（指针激活沿用框架的 tap 事件，键盘激活为 KeyboardEvent）。Enter 按下激活，Space 释放激活；不自动改变 opened。模板可写 `@click` 或 `@tap`，ClickGo 将 `@click` 编译为 `@tap`，每次操作只投递一次。

### 插槽

icon 插槽替换默认图标，文字由 label 与 showLabel 控制。位置和 bar/dock 模式跟随上层 task。

### 样式

独立的 wrap、content、icon、label；opened、active、label-auto/show/hide、dock 和位置类可供主题使用。图标及内容移动不改变控件尺寸。通过 `--task-start-label-display` 控制 auto 文字显隐，`--task-start-color` 与 `--task-start-background-hover/active/opened` 定义颜色。

### 示例

```xml
<task>
    <task-start icon="/clickgo/icon.png" :label="l('start')" :opened="launcherShown" @click="toggleLauncher"></task-start>
    <task-item v-for="app of apps" :opened="app.opened"></task-item>
</task>
```

使用系统 Launcher 时，首次读取 `form.getLauncherShow()`，在 `onLauncherShowChanged(state)` 更新 launcherShown；使用自定义菜单时同步自己的菜单状态。无需 Launcher 或系统权限也可使用本控件。


## task-tray
---

托盘显示控件，随 `/clickgo/control/task` 加载。只负责显示和交互，不注册系统托盘、不直接访问其他应用。

### 参数

#### icon

`string`，默认空。图标 URL；系统托盘使用 `task.getTrayList()` 快照中的 icon。

#### tip

`string`，默认空。悬停提示。

#### menu

`task.ITrayMenuItem[]`，默认空。菜单项包含 id、label，可设置 disabled 或 separator。

### 事件

#### activate

左键点击图标，或聚焦后按 Enter/空格。右键与触摸长按只打开菜单；Shift+F10/菜单键也可打开。Esc 关闭菜单并恢复触发器焦点。

#### menu

菜单命令，`event.detail.id` 为菜单 ID。

### 插槽

默认插槽可替换图标；`contextmenu` 可替换自动生成的菜单。自定义菜单自行处理事件。

### 示例

```xml
<task>
    <template v-slot:tray>
        <task-tray v-for="item of trays" :key="item.id" :icon="item.icon" :tip="item.tip" :menu="item.menu"
            @activate="activate(item.id)" @menu="activate(item.id, $event.detail.id)"></task-tray>
    </template>
</task>
```

系统任务栏将操作通过 `task.activateTray(this, id, menuId?)` 转交所属 App/Form。完整契约见 `doc/task-tray.md`。


## text
---

文本输入框组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### wrap

`boolean` | `string`

是否换行，默认 true。

#### maxlength

`number` | `string`

最大长度，0 为不限制，默认 0。

#### scroll

`boolean` | `string`

是否允许滚动，默认 true。

#### autoBottom

`boolean` | `string`

是否在内容追加或容器尺寸变化时自动保持在底部（仅 `type="multi"` 有效），默认 false。用户向上滚动脱离底部后停止自动贴底，滚动回底部或调用 `toBottom()` 后恢复贴底。

#### autoHeight

`boolean` | `string`

模板属性为 `auto-height`。是否随多行文本内容自适应高度（仅 `type="multi"` 有效），默认 `false`。

#### gesture

`string[]` | `string`

手势配置，默认 []。

#### type

`'text'` | `'multi'` | `'password'` | `'number'`

输入类型，默认 `text`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### require

`boolean` | `string`

是否必填，默认 false。

#### rule

`string` | `RegExp`

验证规则，默认空。

#### padding

`string`

内边距大小，可选 `0`, `xs`, `s`, `m`, `l`, `xl`，默认 `m`。

#### keyboard

`boolean` | `string`

是否启用虚拟键盘，默认 false。

#### modelValue

`string`

双向绑定，绑定值，默认空字符串。

#### placeholder

`string`

占位符，默认空字符串。

#### selectionStart

`number` | `string`

双向绑定，选区开始位置，默认 0。

#### selectionEnd

`number` | `string`

双向绑定，选区结束位置，默认 0。

#### scrollLeft

`number` | `string`

双向绑定，横向滚动位置，默认 0。

#### scrollTop

`number` | `string`

双向绑定，纵向滚动位置，默认 0。

#### max

`number` | `string` | `undefined`

最大值（仅 number 类型有效）。

#### min

`number` | `string` | `undefined`

最小值（仅 number 类型有效）。

#### step

`number` | `string`

number 类型下增减按钮、键盘上下键及拖拽调值的步长，必须大于 0，默认 `1`。

### 事件

#### focus

`(e: FocusEvent) => void`

获得焦点时触发。

#### blur

`(e: FocusEvent) => void`

失去焦点时触发。

#### enter

`() => void`

按下回车键时触发。

#### gesture

`(dir: string) => void`

触发手势时触发。

#### input

`() => void`

输入时触发。

#### clientwidth

`(val: number) => void`

内部可用宽度改变时触发。

#### clientheight

`(val: number) => void`

内部可用高度改变时触发。

#### scrollwidth

`(val: number) => void`

内部滚动宽度改变时触发。

#### scrollheight

`(val: number) => void`

内部滚动高度改变时触发。

#### beforechange

`(e: ITextBeforeChangeEvent) => void`

值改变前触发，可阻止。

#### changed

`() => void`

值改变后触发。

#### minmaxchange

`(e: ITextMinMaxChangeEvent) => void`

数值超出范围时触发。

### 方法

#### focus

`(): void`

使输入框获得焦点。

#### getSelection

`(): { start: number; end: number; text: string }`

同步读取当前选区的起止下标与选中文本；`type="number"` 时返回 `{ start: 0, end: 0, text: '' }`。

#### setSelection

`(start: number, end?: number, focus?: boolean): void`

设置选区范围并自动钳制越界值；`end` 缺省时与 `start` 相同，`focus` 为 `true` 时同时聚焦输入框。`type="number"` 时忽略。

#### toBottom

`(smooth?: boolean): void`

滚动到底部（仅 `type="multi"` 有效）。`smooth` 为 `true` 时平滑滚动，默认 `false`（瞬时滚底）。开启 `autoBottom` 时会同时恢复自动贴底状态。

### 插槽

#### default

右键菜单内容。

#### before

输入框外部前置内容。

#### prepend

输入框内部前置内容。

#### append

输入框内部后置内容。

#### after

输入框外部后置内容。

### 样式

使用 flex 布局，支持单行和多行模式。单行模式下包含前置/后置插槽、输入框、数字控制按钮、虚拟键盘图标和密码切换图标。多行模式支持纵向和横向滚动条。

具有圆边框，支持朴素模式（无边框）。必填项在未输入时显示红色标记。支持通过 `padding` 参数自定义内边距。

获得焦点时边框高亮。数字模式下控制按钮有悬停和点击效果。支持手势操作和右键菜单。

### 示例

```xml
<text v-model="val" placeholder="Please input"></text>
<text v-model="opacity" type="number" min="0" max="1" step="0.05"></text>
```


## timeline
---

时间线组件。

### 参数

### 样式

使用 block 布局，时间线项垂直排列。左侧显示时间点和连接线，右侧显示内容。

时间点为圆形图标，连接线为竖直虚线。最后一项不显示连接线。

朴素模式下时间点更小更简洁。

### 示例

```xml
<timeline>
    <timeline-item>Event 1</timeline-item>
    <timeline-item>Event 2</timeline-item>
</timeline>
```

## timeline-item
---

时间线项组件。

### 参数

#### direction

`'h'` | `'v'`

布局方向，默认 `h`。

#### gutter

`number` | `string`

子元素间距。

#### alignH

`string` | `undefined`

水平对齐方式。

#### alignV

`string` | `undefined`

垂直对齐方式。

#### selected

`boolean` | `string`

是否选中状态，默认 false。

### 样式

作为 timeline 的子组件，显示单个时间点。左侧显示圆形时间点，右侧显示内容。

选中状态时显示高亮样式。时间点下方显示连接线（最后一项除外）。

内容区域支持通过 slot 自定义。

### 示例

```xml
<timeline-item :selected="true">Event content</timeline-item>
```

## tip
---

文字提示组件，通常跟随在其他控件后使用。

### 参数

#### label

`string`

提示内容。

#### maxwidth

`number`

最大宽度，默认 400。

#### direction

`'top'` | `'right'` | `'bottom'` | `'left'`

提示显示方向，默认 `top`。

#### immediate

`boolean` | `string`

是否在鼠标移出后立刻隐藏，默认 false。开启后提示层会禁用鼠标事件，无法再将鼠标快速移入提示层。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

提示类型，默认 `default`。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### class

`string`

自定义样式类名。

### 样式

提示框使用绝对定位，悬浮在触发元素附近。可通过 `direction` 指定显示在上、右、下、左四个方向，空间不足时会自动翻转到对侧方向。

支持多种类型（default/primary/info/warning/danger/cg）对应不同的背景色。朴素模式下显示为浅色背景深色文字。

提示框具有淡入淡出的显示/隐藏动画，并带有对应方向的箭头。开启 `immediate` 后会在移出触发元素时立刻隐藏，并禁用提示层的鼠标交互。

### 插槽

- 默认插槽：被包裹的触发控件；省略时作为手动模式，不自动绑定前一个兄弟元素。
- `content`：自定义提示内容（未设置 `label` 时生效），可放置任意 ClickGo 控件。

### 方法

#### show

`(target: HTMLElement | { left: number; top: number; width: number; height: number }) => void`

手动按目标元素或宿主视口坐标矩形显示提示框，适用于地图标记、画布图元等无法直接用 `<tip>` 包裹的场景。

#### hide

`(immediate?: boolean) => Promise<void>`

隐藏提示框；默认遵循 `immediate` 参数与移出缓冲，传入 `true` 时立即隐藏。

### 示例

```xml
<tip label="This is a tip">
    <button>Hover me</button>
</tip>

<tip label="Right tip" direction="right">
	<button>Hover me</button>
</tip>

<tip label="Immediate tip" immediate>
	<button>Hover me</button>
</tip>

<tip ref="markerTip">
	<template #content>
		<layout direction="v" gutter="5">
			<label>{{ hoveredTitle }}</label>
			<button size="s" @click="openDetail">Detail</button>
		</layout>
	</template>
</tip>
```

## title
---

标题组件，用于显示页面或区块标题。

### 参数

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'`

标题类型，默认 `default`。

#### arrow

`boolean` | `string` | `undefined`

双向绑定，是否显示箭头展开/收起状态。

### 样式

使用 flex 布局，左侧显示竖条装饰，右侧显示标题内容。

支持多种类型（default/primary/info/warning/danger）对应不同的竖条颜色。支持显示展开/收起箭头。

### 示例

```xml
<title type="primary">Main Title</title>
```

## toolbar
---

桌面软件命令工具栏。默认保持单行显示，空间不足时允许横向滚动；需要固定显示的命令或“更多”菜单可放入右侧插槽。

### 参数

#### border

`boolean` | `string`

是否显示工具栏底部分隔线，默认 `true`。

#### plain

`boolean` | `string`

是否使用透明背景，默认 `false`。

#### scroll

`boolean` | `string`

内容超出时是否允许横向滚动，默认 `true`。鼠标滚轮和触摸拖动均可操作；存在未显示内容时，对应边缘会显示渐变提示。

### 插槽

#### default

工具栏主要命令。

使用 `<toolbar-split></toolbar-split>` 分隔不同功能组，无需业务侧自定义分隔线样式。

#### right

始终固定在工具栏右侧的命令。可在这里放置带 `pop` 插槽的按钮，将低优先级命令保留为 ClickGo 菜单。

### 示例

```xml
<toolbar>
    <button type="tool">Open</button>
    <button type="tool">Save</button>
    <toolbar-split></toolbar-split>
    <button type="tool">Undo</button>
    <template v-slot:right>
        <button type="tool" area="mark">
            More
            <template v-slot:pop>
                <menulist>
                    <menulist-item @click="exportFile">Export</menulist-item>
                </menulist>
            </template>
        </button>
    </template>
</toolbar>
```


## toolbar-split
---

工具栏分隔线组件，用于分隔不同功能组的命令。

### 样式

作为 Toolbar 默认插槽或右侧插槽的子组件，显示居中的竖向分隔线。

线宽为 1px，高度使用主题的 `--g-size-m`，颜色使用 `--g-border-color`，自动适应亮暗主题。命令间距由 Toolbar 管理，组件不额外添加边距，也不参与点击和键盘焦点。

组件无参数、事件或插槽，提供 `separator` 角色和 `vertical` 方向供辅助技术识别。

### 示例

```xml
<toolbar>
    <button type="tool">Open</button>
    <button type="tool">Save</button>
    <toolbar-split></toolbar-split>
    <button type="tool">Undo</button>
    <button type="tool">Redo</button>
</toolbar>
```


## toolbox
---

桌面创作软件的纵向工具箱，负责统一工具间距、分组、滚动和单列/双列切换。工具仍使用原生 `button type="tool"`，选中状态与执行逻辑由应用管理；可用 `tip` 提供工具说明。

顶部按钮与 Dock、DockColumn、Toolbox 共用原生 `sidebar-toggle`，采用相同的双箭头、底色、交互反馈和底部分隔线；Tip 随当前操作更新。

### 参数

#### columns

`number` | `string`

双向绑定，工具列数，支持 `1` 和 `2`，默认 `1`。

#### collapsible

`boolean` | `string`

是否显示单列/双列切换箭头，默认 `true`。

#### position

`'left'` | `'right'`

工具箱的逻辑侧边，用于绘制靠工作区一侧的边框和确定切换箭头方向，默认 `left`。展开双列时箭头指向工作区，收回单列时指向外侧；RTL 会自动镜像。

#### label

`string`

工具栏的无障碍名称，默认空字符串。

### 方法

#### toggleColumns

`() => void`

切换单列或双列。

### 键盘

顶部切换按钮支持 Enter/Space 切换列数。工具按钮继续支持 Enter/Space 执行。焦点位于工具时，方向键按实际位置移动到可用工具，Home/End 跳转到首尾工具；跳过禁用或隐藏的按钮。

### 示例

```xml
<toolbox v-model:columns="columns" label="Tools">
    <toolbox-group>
        <tip label="Browse" direction="right" immediate>
            <button type="tool" :checked="tool === 'browse'" @click="tool = 'browse'"><icon name="eye"></icon></button>
        </tip>
    </toolbox-group>
    <toolbox-group>
        <tip label="Add" direction="right" immediate>
            <button type="tool" :checked="tool === 'add'" @click="tool = 'add'"><icon name="plus"></icon></button>
        </tip>
    </toolbox-group>
</toolbox>
```


## toolbox-group
---

工具箱内的工具分组，与 `toolbox` 配合使用。每组从新行开始，继承工具箱的单列/双列布局，并用原生主题分隔线区分工具用途。

没有独立参数；工具内容使用插槽，按钮状态由应用管理。

```xml
<toolbox columns="2" label="Tools">
    <toolbox-group>
        <button type="tool"><icon name="eye"></icon></button>
        <button type="tool"><icon name="plus"></icon></button>
    </toolbox-group>
</toolbox>
```


## uploader
---

图片上传组件。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### length

`number` | `string`

显示的图片数量限制，默认 6。

#### drag

`boolean` | `string`

是否可拖拽排序，默认 false。

#### pre

`string`

图片 URL 前缀。

#### multi

`boolean` | `string`

是否多选上传，默认 false。

#### progress

`number` | `undefined`

上传进度（0-100）。

#### modelValue

`Array<string | { title?: string; src: string; }>`

双向绑定，已上传的图片列表。

### 事件

#### select

`() => void`

点击上传按钮时触发。

#### remove

`(event: IUploaderRemoveEvent) => void`

删除图片时触发，可阻止。

#### changed

`() => void`

列表变化后触发。

### 样式

使用 flex 布局，图片以网格形式排列。每个图片显示缩略图，悬停显示删除按钮。

上传按钮显示加号图标，上传中显示进度条。支持拖拽排序图片顺序。

图片具有圆角边框，删除按钮悬停时高亮显示。

### 示例

```xml
<uploader v-model="images" @select="onSelect"></uploader>
```

## vflow
---

虚拟列表流组件，支持高性能渲染大量数据。

### 参数

#### direction

`'h'` | `'v'`

滚动方向，默认 `h`。

#### selection

`boolean` | `string`

是否开启框选，默认 false。

#### gesture

`string[]` | `string`

手势配置。

#### scrollLeft

`number` | `string`

双向绑定，横向滚动位置。RTL 下从行内起点（右侧）开始计量。

#### scrollTop

`number` | `string`

双向绑定，纵向滚动位置。

#### data

`any[]` | `number`

列表数据或数量。

#### sizes

`Record<string, number | undefined>`

尺寸配置。

#### stripe

`boolean` | `string`

是否显示条纹，默认 `false`。

### 事件

#### gesture

`(dir: string) => void`

手势操作时触发。

#### beforeselect

`() => void`

选择前触发。

#### select

`(event: IFlowSelectEvent) => void`

选择时触发，包含 `area` 信息。

#### afterselect

`() => void`

选择后触发。

#### clientwidth

`(val: number) => void`

可视宽度变化时触发。

#### clientheight

`(val: number) => void`

可视高度变化时触发。

#### scrollwidth

`(val: number) => void`

滚动宽度变化时触发。

#### scrollheight

`(val: number) => void`

滚动高度变化时触发。

### 样式

使用虚拟滚动技术，仅渲染可视区域内的元素。支持水平和垂直两种滚动方向。

支持框选功能，可配置手势操作。适用于大数据量的列表渲染。

### 示例

```xml
<vflow :data="items" direction="v"></vflow>
```


## video
---

视频播放器组件。

### 参数

#### src

`string`

视频地址。

#### controls

`boolean` | `string`

是否显示控制栏，默认 false。

#### loop

`boolean` | `string`

是否循环播放，默认 false。

#### muted

`boolean` | `string`

是否静音，默认 false。

#### volume

`number` | `string`

相对音量（0 - 100），默认 50，实际输出受全局 `sound.volume` 约束。

#### play

`boolean` | `string`

双向绑定，是否正在播放，默认 false。

#### current

`number` | `string`

双向绑定，当前播放位置（秒），默认 0。

### 事件

#### durationchange

`(duration: number) => void`

时长变化时触发。

#### canplay

`() => void`

可以播放时触发。

#### canplaythrough

`() => void`

可以完整播放时触发。

#### ended

`() => void`

播放结束时触发。

#### error

`() => void`

加载错误时触发。

#### loadeddata

`() => void`

数据加载完成时触发。

#### loadedmetadata

`() => void`

元数据加载完成时触发。

#### playing

`() => void`

开始播放时触发。

#### progress

`() => void`

加载进度变化时触发。

#### seeked

`() => void`

跳转完成时触发。

#### seeking

`() => void`

正在跳转时触发。

#### waiting

`() => void`

等待缓冲时触发。

#### emptied

`() => void`

媒体内容变为空时触发。

#### loadstart

`() => void`

开始加载数据时触发。

#### ratechange

`() => void`

播放速率变化时触发。

#### readystatechange

`() => void`

就绪状态变化时触发。

#### seeked

`() => void`

跳转完成时触发。

#### seeking

`() => void`

正在跳转时触发。

#### stalled

`() => void`

数据加载停滞时触发。

#### suspend

`() => void`

数据加载挂起时触发。

### 样式

使用 flex 布局，视频填满容器空间。底部显示播放控制栏。

控制栏包含播放/暂停、进度条、音量、全屏按钮。支持快捷键操作。

### 示例

```xml
<video :src="videoUrl" v-model:play="isPlaying" v-model:current="currentTime"></video>
```

## waterfall
---

这是一个用于实现虚拟滚动瀑布流布局的控件，支持高度不一的元素在多列显示中按照贪心算法填入最短列，从而形成典型的瀑布流体验。底层利用虚拟化机制（Virtualization），仅渲染在视口（及其上下缓冲区域）内可见的 `DOM` 节点，能够支持超大数据量的平滑滚动和渲染。

### 参数

#### data

`any[]`

瀑布流的数据源，默认 `[]`。

#### columns

`number` | `string`

瀑布流的列数，默认 2。

#### gap

`number` | `string`

列与列、行与行的间距（以像素为单位），默认 10。

#### sizes

`Record<string, number | undefined>`

高度映射对象，用于告诉组件每个数据项需要渲染的高度。键为数据项索引或唯一 `id`，值为该项对应的像素高度。当前虚拟化强依赖于预知高度。默认的键值为 `{}`。

### 事件

#### scroll

瀑布流内容发生滚动时触发。

- `e`: `Event`

### 方法

暂无供外部调用的公开方法。

### 插槽

#### default

每一项的具体展现内容，可访问当前遍历的当前行。

- `row`: 当前行数据对象
- `index`: 当前行对应的下标。

### 样式

该控件包裹在一个带有 `overflow-y` 设置为 `auto` 的滚动区域内。内部有一层相对于外层采取相对定位（`position: relative`）用来支撑所有列表项总高度的 `inner` 容器。

每一个子项则通过绝对定位并通过 `transform: translate(X, Y)` 去改变它们在 `inner` 中停留的具体坐标系。子项切换位置时默认带有轻微的位移过渡动画（`transition: transform 0.2s`），以防数据或尺寸重计算导致页面内容瞬间闪烁。

同时内部所有距离包括列宽、坐标计算等都会自动减去容器组件设置的 `padding` 大小。

### 示例

```xml
<waterfall :data="[{'id': 1}, {'id': 2}]" :columns="2" :gap="15" :sizes="{'1': 100, '2': 250}">
    <template v-slot="scope">
        <div style="background: red;">内容: {{ scope.row.id }} - 下标: {{ scope.index }}</div>
    </template>
</waterfall>
```

## web
---

网页嵌入组件（iframe）。

### 参数

#### src

`string`

网页地址。

### 样式

使用 iframe 元素，填满容器空间。无边框显示。

拖动或调整窗体大小时，会临时遮住网页以保持拖拽操作连续；结束后恢复网页交互。

### 示例

```xml
<web :src="pageUrl"></web>
```


## xterm
---

终端组件（基于 xterm.js）。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### theme

`string`

终端主题，默认 `black`。

### 事件

#### data

`(char: string) => void`

用户输入时触发。

#### resize

`(event: { cols: number; rows: number; width: number; height: number }) => void`

终端尺寸变化时触发。

#### init

`(term: any) => void`

终端初始化完成时触发，返回 xterm 实例。

### 样式

使用 flex 布局，终端填满容器空间。黑色背景白色文字的经典终端样式。

支持 ANSI 转义序列。可自定义颜色主题。支持选择复制。

### 示例

```xml
<xterm @data="onData" @init="onInit" ref="terminal"></xterm>
```
clickgo/classes/AbstractBoot.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / AbstractBoot

# Abstract Class: AbstractBoot

Defined in: [clickgo.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L182)

全局类

## Constructors

### Constructor

> **new AbstractBoot**(`opt?`): `AbstractBoot`

Defined in: [clickgo.ts:245](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L245)

#### Parameters

##### opt?

###### debug?

`boolean`

#### Returns

`AbstractBoot`

## Properties

### \_sysId

> `protected` **\_sysId**: `string` = `''`

Defined in: [clickgo.ts:231](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L231)

切勿传给 App

## Methods

### isDebug()

> **isDebug**(): `boolean`

Defined in: [clickgo.ts:241](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L241)

判断当前是否是 debug 模式

#### Returns

`boolean`

***

### main()

> `abstract` **main**(): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:254](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L254)

入口方法

#### Returns

`void` \| `Promise`\<`void`\>

***

### onActiveChanged()

> **onActiveChanged**(`active`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:267](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L267)

宿主活跃状态改变时广播；初始化不通知，内部切换 Form 不触发

#### Parameters

##### active

`boolean`

页面可见且拥有焦点时为 true；切换页签、窗口或焦点移出页面时为 false

#### Returns

`void` \| `Promise`\<`void`\>

无

***

### onAuthChanged()

> **onAuthChanged**(`session`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L210)

宿主登录态变更事件

#### Parameters

##### session

[`IAuthSession`](../../lib/host/interfaces/IAuthSession.md)

最新宿主非敏感会话信息

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onConfigChanged()

> **onConfigChanged**\<`T`, `TK`\>(`n`, `v`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:279](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L279)

系统配置变更事件

#### Type Parameters

##### T

`T` *extends* [`IConfig`](../../lib/core/interfaces/IConfig.md)

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

#### Parameters

##### n

`TK`

##### v

`T`\[`TK`\]

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`taskId`, `formId`, `error`, `info`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:257](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L257)

全局错误事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### error

`Error`

##### info

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormBlurred()

> **onFormBlurred**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:335](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L335)

窗体丢失焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormCreated()

> **onFormCreated**(`taskId`, `formId`, `title`, `icon`, `showInSystemTask`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:285](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L285)

窗体创建事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

##### showInSystemTask

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFlash()

> **onFormFlash**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:341](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L341)

窗体闪烁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFocused()

> **onFormFocused**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:329](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L329)

窗体获得焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormHashChange()

> **onFormHashChange**(`taskId`, `formId`, `value`, `data`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:353](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L353)

窗体的 formHash 改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`string`

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormIconChanged()

> **onFormIconChanged**(`taskId`, `formId`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:305](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L305)

窗体图标改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormRemoved()

> **onFormRemoved**(`taskId`, `formId`, `title`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:293](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L293)

窗体销毁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowChanged()

> **onFormShowChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:323](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L323)

窗体显示状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowInSystemTaskChange()

> **onFormShowInSystemTaskChange**(`taskId`, `formId`, `value`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:347](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L347)

窗体是否显示在任务栏属性改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMaxChanged()

> **onFormStateMaxChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:317](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L317)

窗体最大化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMinChanged()

> **onFormStateMinChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:311](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L311)

窗体最小化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormTitleChanged()

> **onFormTitleChanged**(`taskId`, `formId`, `title`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:299](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L299)

窗体标题改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHashChanged()

> **onHashChanged**(`hash`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:432](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L432)

location hash 改变事件

#### Parameters

##### hash

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHostServiceEvent()

> **onHostServiceEvent**(`service`, `event`, `data?`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:222](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L222)

宿主自定义扩展服务事件

#### Parameters

##### service

`string`

服务命名空间

##### event

`string`

事件名

##### data?

`any`

附加事件数据

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onKeydown()

> **onKeydown**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:438](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L438)

键盘按下事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onKeyup()

> **onKeyup**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L444)

键盘弹起事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherFolderNameChanged()

> **onLauncherFolderNameChanged**(`id`, `name`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:426](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L426)

launcher 文件夹名称修改事件

#### Parameters

##### id

`string`

##### name

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherShowChanged()

> **onLauncherShowChanged**(`state`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:420](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L420)

Launcher 显示状态改变事件

#### Parameters

##### state

`boolean`

是否显示

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onNativeLaunch()

> **onNativeLaunch**(`event`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:189](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L189)

Native 普通启动及再次启动事件；网页不触发，App/Form 要求 root

#### Parameters

##### event

[`INativeLaunchEvent`](../../lib/native/interfaces/INativeLaunchEvent.md)

业务参数、原生工作目录、来源及请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立收到通知，同一业务动作由应用选择一处执行

***

### onOpenFiles()

> **onOpenFiles**(`paths`, `info`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L200)

宿主外部文件打开事件（Native 文件关联/拖入、WebOS 双击文件等）

#### Parameters

##### paths

`string`[]

完整 ClickGo 标准路径（如 /storage/... 或 /mounted/...）

##### info

[`IOpenFilesInfo`](../../lib/host/interfaces/IOpenFilesInfo.md)

来源与请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立通知，业务自行确认、保存和打开

***

### onRuntimeFileLoad()

> **onRuntimeFileLoad**(`url`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:450](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L450)

环境文件准备加载时的事件

#### Parameters

##### url

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onRuntimeFileLoaded()

> **onRuntimeFileLoaded**(`url`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:456](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L456)

环境文件加载完成的事件

#### Parameters

##### url

`string`

##### state

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onScreenResize()

> **onScreenResize**(): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L273)

屏幕大小改变事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskEnded()

> **onTaskEnded**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:400](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L400)

任务结束事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskStarted()

> **onTaskStarted**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:394](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L394)

任务开始事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTrayChanged()

> **onTrayChanged**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:377](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L377)

托盘数据变更通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayCreated()

> **onTrayCreated**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:366](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L366)

托盘注册通知；通过 task.getTrayList(this) 读取快照

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayRemoved()

> **onTrayRemoved**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:388](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L388)

托盘删除通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onWebMcpStatusChanged()

> **onWebMcpStatusChanged**(`status`): `void` \| `Promise`\<`void`\>

Defined in: [clickgo.ts:410](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L410)

页面级 WebMCP 接入状态变化，独立于各 App 的工具发布

#### Parameters

##### status

[`TWebMcpStatus`](../../lib/command/type-aliases/TWebMcpStatus.md)

浏览器接入状态，与 command.getAgentInfo 的 webMcp.status 一致

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### setSysId()

> **setSysId**(`sysId`): `void`

Defined in: [clickgo.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L233)

#### Parameters

##### sysId

`string`

#### Returns

`void`

clickgo/functions/getCdn.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / getCdn

# Function: getCdn()

> **getCdn**(): `string`

Defined in: [clickgo.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L123)

获取当前 cdn 前缀

## Returns

`string`

clickgo/functions/getDevice.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / getDevice

# Function: getDevice()

> **getDevice**(): `object`

Defined in: [clickgo.ts:146](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L146)

获取当前设备信息（支持 native 和 web）

## Returns

`object`

### os

> **os**: `"android"` \| `"linux"` \| `"unknown"` \| `"ios"` \| `"windows"` \| `"macos"`

### type

> **type**: `"desktop"` \| `"unknown"` \| `"mobile"`

clickgo/functions/getDirname.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / getDirname

# Function: getDirname()

> **getDirname**(): `string`

Defined in: [clickgo.ts:98](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L98)

获取当前 ClickGo 所在的目录，不以 / 结尾

## Returns

`string`

clickgo/functions/getPlatform.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / getPlatform

# Function: getPlatform()

> **getPlatform**(): `Platform` \| `"web"`

Defined in: [clickgo.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L133)

获取当前平台（web 则只返回 web）

## Returns

`Platform` \| `"web"`

clickgo/functions/getVersion.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / getVersion

# Function: getVersion()

> **getVersion**(): `string`

Defined in: [clickgo.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L78)

获取当前版本

## Returns

`string`

clickgo/functions/hasFrame.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / hasFrame

# Function: hasFrame()

> **hasFrame**(): `boolean`

Defined in: [clickgo.ts:177](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L177)

是否含有窗体外边框

## Returns

`boolean`

clickgo/functions/isNative.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / isNative

# Function: isNative()

> **isNative**(): `boolean`

Defined in: [clickgo.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L92)

是否是 native 环境

## Returns

`boolean`

clickgo/functions/launcher.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / launcher

# Function: launcher()

> **launcher**(`boot`): `Promise`\<`void`\>

Defined in: [clickgo.ts:542](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L542)

启动 ClickGo

## Parameters

### boot

[`AbstractBoot`](../classes/AbstractBoot.md)

启动类

## Returns

`Promise`\<`void`\>

clickgo/functions/showBrowserWarning.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / showBrowserWarning

# Function: showBrowserWarning()

> **showBrowserWarning**(`text`): `void`

Defined in: [clickgo.ts:464](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L464)

显示浏览器运行环境提示

## Parameters

### text

#### button

`string`

#### content

`string`

#### title

`string`

## Returns

`void`

clickgo/index.md
---

[**Documents for clickgo**](../index.md)

***

[Documents for clickgo](../index.md) / clickgo

# clickgo

## Classes

- [AbstractBoot](classes/AbstractBoot.md)

## Variables

- [global](variables/global.md)
- [modules](variables/modules.md)

## Functions

- [getCdn](functions/getCdn.md)
- [getDevice](functions/getDevice.md)
- [getDirname](functions/getDirname.md)
- [getPlatform](functions/getPlatform.md)
- [getVersion](functions/getVersion.md)
- [hasFrame](functions/hasFrame.md)
- [isNative](functions/isNative.md)
- [launcher](functions/launcher.md)
- [showBrowserWarning](functions/showBrowserWarning.md)

## References

### automation

Renames and re-exports [lib/automation](../lib/automation/index.md)

***

### command

Renames and re-exports [lib/command](../lib/command/index.md)

***

### control

Renames and re-exports [lib/control](../lib/control/index.md)

***

### core

Renames and re-exports [lib/core](../lib/core/index.md)

***

### db

Renames and re-exports [lib/db](../lib/db/index.md)

***

### dom

Renames and re-exports [lib/dom](../lib/dom/index.md)

***

### form

Renames and re-exports [lib/form](../lib/form/index.md)

***

### fs

Renames and re-exports [lib/fs](../lib/fs/index.md)

***

### host

Renames and re-exports [lib/host](../lib/host/index.md)

***

### native

Renames and re-exports [lib/native](../lib/native/index.md)

***

### secret

Renames and re-exports [lib/secret](../lib/secret/index.md)

***

### sound

Renames and re-exports [lib/sound](../lib/sound/index.md)

***

### storage

Renames and re-exports [lib/storage](../lib/storage/index.md)

***

### system

Renames and re-exports [lib/system](../lib/system/index.md)

***

### task

Renames and re-exports [lib/task](../lib/task/index.md)

***

### theme

Renames and re-exports [lib/theme](../lib/theme/index.md)

***

### tool

Renames and re-exports [lib/tool](../lib/tool/index.md)

***

### zip

Renames and re-exports [lib/zip](../lib/zip/index.md)

clickgo/variables/global.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / global

# Variable: global

> `const` **global**: `any`

Defined in: [clickgo.ts:118](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L118)

用户定义的全局对象

clickgo/variables/modules.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / [clickgo](../index.md) / modules

# Variable: modules

> `const` **modules**: `object`

Defined in: [clickgo.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/clickgo.ts#L53)

原生模块

## Type Declaration

## Index Signature

\[`key`: `string`\]: `any`

其他任何模块

### clickgo

> **clickgo**: *typeof* [`clickgo`](../index.md)

### fabric

> **fabric**: `__module`

原生 fabric

### jszip

> **jszip**: `__module`

原生 jszip

### monaco-editor

> **monaco-editor**: [`IMonacoLoader`](../../lib/core/interfaces/IMonacoLoader.md)

Monaco 模块的加载资源

### mpegts

> **mpegts**: `__module`

原生 mpegts 对象

### pointer

> **pointer**: `__module`

原生 pointer

### vue

> **vue**: `__module`

原生 vue

index.md
---

**Documents for clickgo**

***

# Documents for clickgo

## Modules

- [clickgo](clickgo/index.md)
- [lib/automation](lib/automation/index.md)
- [lib/command](lib/command/index.md)
- [lib/control](lib/control/index.md)
- [lib/core](lib/core/index.md)
- [lib/db](lib/db/index.md)
- [lib/dom](lib/dom/index.md)
- [lib/form](lib/form/index.md)
- [lib/fs](lib/fs/index.md)
- [lib/host](lib/host/index.md)
- [lib/native](lib/native/index.md)
- [lib/secret](lib/secret/index.md)
- [lib/sound](lib/sound/index.md)
- [lib/storage](lib/storage/index.md)
- [lib/system](lib/system/index.md)
- [lib/task](lib/task/index.md)
- [lib/theme](lib/theme/index.md)
- [lib/tool](lib/tool/index.md)
- [lib/zip](lib/zip/index.md)

lib/automation/functions/act.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / act

# Function: act()

## Call Signature

> **act**(`target`, `options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](../interfaces/IActResult.md)\>\>

Defined in: [lib/automation.ts:242](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L242)

执行单个语义控件操作（自动驱动虚拟指针、高亮边框并在命中 ai-danger 时强制人工确认）

### Parameters

#### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

#### options

[`IActOptions`](../interfaces/IActOptions.md)

单步动作配置

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](../interfaces/IActResult.md)\>\>

单步执行结果

## Call Signature

> **act**(`target`, `steps`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](../interfaces/IBatchResult.md)\>\>

Defined in: [lib/automation.ts:250](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L250)

顺序执行一组语义指令（支持连续动画/操作与 wait 等待，遇错/取消/Esc 即停）

### Parameters

#### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

#### steps

[`IBatchStep`](../interfaces/IBatchStep.md)[]

有序指令数组（单次最多 MAX_BATCH_STEPS 步）

#### options?

外部取消信号

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](../interfaces/IBatchResult.md)\>\>

包含已完成步骤结果与可选中断位置的批量结果

lib/automation/functions/capture.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / capture

# Function: capture()

> **capture**(`target`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](../interfaces/ICaptureResult.md)\>\>

Defined in: [lib/automation.ts:378](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L378)

截取目标窗体的可视化图像（零外部依赖，自动脱敏密码框内容）

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### options?

[`ICaptureOptions`](../interfaces/ICaptureOptions.md)

截屏选项

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](../interfaces/ICaptureResult.md)\>\>

含 Blob、dataUrl 与尺寸的结果

lib/automation/functions/clearOwner.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / clearOwner

# Function: clearOwner()

> **clearOwner**(`taskId`, `formId?`): `void`

Defined in: [lib/automation.ts:768](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L768)

**`Internal`**

框架生命周期清理：窗体或任务销毁时自动回收指针场景、快照引用与保留命令状态

## Parameters

### taskId

`string`

所属任务

### formId?

`string` = `''`

所属窗体，不传时清理整个任务

## Returns

`void`

无返回值

lib/automation/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/automation.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L64)

初始化系统级 ID 并挂载语义控件自动发现钩子（仅初始化一次）

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

无返回值

lib/automation/functions/isActive.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / isActive

# Function: isActive()

> **isActive**(`target?`): `boolean`

Defined in: [lib/automation.ts:179](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L179)

判断当前是否存在运行中的可视化自动化会话

## Parameters

### target?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选限定目标任务或窗体

## Returns

`boolean`

是否处于活跃自动化会话

lib/automation/functions/notifySemanticControl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / notifySemanticControl

# Function: notifySemanticControl()

> **notifySemanticControl**(`taskId`): `void`

Defined in: [lib/automation.ts:555](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L555)

**`Internal`**

方式 A：当某 App 挂载了任意标注 ai-name 的语义控件时，自动在 clickgo.command 挂接 UI 保留命令
业务零样板注册，WebMCP、Native MCP、window.clickgo.command 与内置 AI 抽屉天然复用同一套命令出口。

## Parameters

### taskId

`string`

所属 App 任务 ID

## Returns

`void`

无返回值

lib/automation/functions/run.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / run

# Function: run()

> **run**\<`T`\>(`target`, `runner`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<`T`\>\>

Defined in: [lib/automation.ts:526](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L526)

托管运行一段多步 UI 自动化脚本：自动启动虚拟指针场景，并在结束或中断后自动收起指针

## Type Parameters

### T

`T`

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### runner

(`session`) => `Promise`\<`T`\>

接收会话句柄的异步脚本函数

### options?

[`IStartOptions`](../interfaces/IStartOptions.md) = `{}`

会话启动配置

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<`T`\>\>

脚本返回值；目标窗体不可用时返回 unavailable 失败结果

lib/automation/functions/setDangerConfirmHandler.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / setDangerConfirmHandler

# Function: setDangerConfirmHandler()

> **setDangerConfirmHandler**(`handler`, `target?`): () => `void`

Defined in: [lib/automation.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L113)

注册 ai-danger 高危控件的自定义确认处理器（如路由至 <chat> 底部内联确认卡片）
传入 target 时仅绑定到该任务，并在任务销毁时自动清理；省略 target 时作为全局兜底处理器。
处理器返回 true 放行、false 拒绝；返回 null/undefined 时自动回退框架默认确认框。

## Parameters

### handler

[`TDangerConfirmHandler`](../type-aliases/TDangerConfirmHandler.md) \| `null`

确认处理器；传 null 表示移除当前作用域已注册的处理器

### target?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选目标窗体、面板、控件或任务 ID

## Returns

用于解除本次注册的清理函数

() => `void`

lib/automation/functions/snapshot.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / snapshot

# Function: snapshot()

> **snapshot**(`target`): [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

Defined in: [lib/automation.ts:232](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L232)

采集目标窗体及其所有当前活动 Panel 的语义快照
仅包含显式标注了 ai-name / data-cg-ai-name 的可见控件，密码框自动脱敏。

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

## Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

语义快照结果

lib/automation/functions/start.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / start

# Function: start()

> **start**(`target`, `options?`): [`ISession`](../interfaces/ISession.md) \| `null`

Defined in: [lib/automation.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L444)

启动可视化自动化会话：显示顶层虚拟指针、状态提示条并启用 Esc 一键接管

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### options?

[`IStartOptions`](../interfaces/IStartOptions.md) = `{}`

会话标签、空闲超时与外部取消信号

## Returns

[`ISession`](../interfaces/ISession.md) \| `null`

会话句柄；目标窗体不可用时返回 null

lib/automation/functions/stop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / stop

# Function: stop()

> **stop**(`target?`): `void`

Defined in: [lib/automation.ts:199](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L199)

结束当前可视化自动化会话，中止进行中动作并隐藏顶层虚拟指针

## Parameters

### target?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选限定仅在匹配该任务或窗体时停止

## Returns

`void`

无返回值

lib/automation/functions/waitFor.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / waitFor

# Function: waitFor()

> **waitFor**(`target`, `name`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

Defined in: [lib/automation.ts:389](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L389)

等待指定语义名称的控件在当前活动视图中可见

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### name

`string`

目标控件的 ai-name

### options?

[`IWaitOptions`](../interfaces/IWaitOptions.md) = `{}`

超时、轮询间隔与取消信号

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

命中后的语义节点；超时返回 timeout

lib/automation/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/automation

# lib/automation

## Interfaces

- [IActOptions](interfaces/IActOptions.md)
- [IActResult](interfaces/IActResult.md)
- [IAutomationNotice](interfaces/IAutomationNotice.md)
- [IBatchResult](interfaces/IBatchResult.md)
- [IBatchStep](interfaces/IBatchStep.md)
- [ICaptureOptions](interfaces/ICaptureOptions.md)
- [ICaptureResult](interfaces/ICaptureResult.md)
- [IDangerConfirmRequest](interfaces/IDangerConfirmRequest.md)
- [IOptionSummary](interfaces/IOptionSummary.md)
- [IRect](interfaces/IRect.md)
- [ISession](interfaces/ISession.md)
- [ISessionAct](interfaces/ISessionAct.md)
- [ISnapshotNode](interfaces/ISnapshotNode.md)
- [ISnapshotPanel](interfaces/ISnapshotPanel.md)
- [ISnapshotResult](interfaces/ISnapshotResult.md)
- [IStartOptions](interfaces/IStartOptions.md)
- [IWaitOptions](interfaces/IWaitOptions.md)

## Type Aliases

- [TAction](type-aliases/TAction.md)
- [TAutomationResult](type-aliases/TAutomationResult.md)
- [TDangerConfirmHandler](type-aliases/TDangerConfirmHandler.md)
- [TScrollDirection](type-aliases/TScrollDirection.md)
- [TTarget](type-aliases/TTarget.md)

## Variables

- [MAX\_BATCH\_STEPS](variables/MAX_BATCH_STEPS.md)

## Functions

- [act](functions/act.md)
- [capture](functions/capture.md)
- [clearOwner](functions/clearOwner.md)
- [initSysId](functions/initSysId.md)
- [isActive](functions/isActive.md)
- [notifySemanticControl](functions/notifySemanticControl.md)
- [run](functions/run.md)
- [setDangerConfirmHandler](functions/setDangerConfirmHandler.md)
- [snapshot](functions/snapshot.md)
- [start](functions/start.md)
- [stop](functions/stop.md)
- [waitFor](functions/waitFor.md)

lib/automation/interfaces/IActOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActOptions

# Interface: IActOptions

Defined in: [lib/automation/types.ts:127](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L127)

执行单个语义动作的选项

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:129](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L129)

动作类型；省略时按控件类型自动推断（button->click，text->input，select->select，switch/check->toggle，其余->read）

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L139)

下拉选择时是否先清空当前已选项

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L145)

指针移动动画时长（毫秒），0 表示瞬间完成，默认 420

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L137)

下拉选择或页签切换时按展示标签匹配

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L133)

控件语义名称（ai-name），与 ref 二选一

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:149](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L149)

高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截）

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L131)

快照分配的引用（如 "e1"），与 name 二选一

***

### scrollDirection?

> `optional` **scrollDirection?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L141)

滚动方向（action='scroll' 时生效，默认 'down'）

***

### scrollDistance?

> `optional` **scrollDistance?**: `number`

Defined in: [lib/automation/types.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L143)

滚动像素距离（action='scroll' 时生效，默认 240）

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L147)

是否启用虚拟指针与高亮视觉反馈，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L151)

取消信号

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L135)

输入文本、数值、下拉选值、多选值数组或开关目标布尔值

lib/automation/interfaces/IActResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActResult

# Interface: IActResult

Defined in: [lib/automation/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L155)

单次语义动作执行结果

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:159](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L159)

***

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/automation/types.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L161)

***

### confirmed?

> `optional` **confirmed?**: `boolean`

Defined in: [lib/automation/types.ts:164](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L164)

命中 ai-danger 且经用户亲自确认后为 true

***

### control

> **control**: `string`

Defined in: [lib/automation/types.ts:158](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L158)

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:162](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L162)

***

### name

> **name**: `string`

Defined in: [lib/automation/types.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L157)

***

### notices?

> `optional` **notices?**: [`IAutomationNotice`](IAutomationNotice.md)[]

Defined in: [lib/automation/types.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L166)

本步执行期间新产生的前端提示或后端报错弹窗文案

***

### ref

> **ref**: `string`

Defined in: [lib/automation/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L156)

***

### value?

> `optional` **value?**: `string` \| `string`[]

Defined in: [lib/automation/types.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L160)

lib/automation/interfaces/IAutomationNotice.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IAutomationNotice

# Interface: IAutomationNotice

Defined in: [lib/automation/types.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L39)

动作执行或快照采集到的前端提示/弹窗反馈

## Properties

### kind

> **kind**: `"dialog"` \| `"alert"`

Defined in: [lib/automation/types.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L41)

反馈来源：toast 提示或模态弹窗

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L45)

提示或报错正文

***

### type?

> `optional` **type?**: `string`

Defined in: [lib/automation/types.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L43)

可选提示语义类型（如 warning/danger/primary）

lib/automation/interfaces/IBatchResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IBatchResult

# Interface: IBatchResult

Defined in: [lib/automation/types.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L178)

批量顺序执行结果（遇错、取消或 Esc 接管即停，保留已完成步骤与中断位置）

## Properties

### completed

> **completed**: `number`

Defined in: [lib/automation/types.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L182)

已成功完成的步数

***

### done

> **done**: `boolean`

Defined in: [lib/automation/types.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L184)

是否全部执行完成

***

### results

> **results**: [`IActResult`](IActResult.md)[]

Defined in: [lib/automation/types.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L186)

已完成步骤的逐条执行结果

***

### stoppedAt?

> `optional` **stoppedAt?**: `object`

Defined in: [lib/automation/types.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L188)

提前停止时的步骤索引、错误码与说明（done=false 时存在）

#### code

> **code**: `string`

#### index

> **index**: `number`

#### message

> **message**: `string`

***

### total

> **total**: `number`

Defined in: [lib/automation/types.ts:180](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L180)

指令总条数

lib/automation/interfaces/IBatchStep.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IBatchStep

# Interface: IBatchStep

Defined in: [lib/automation/types.ts:170](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L170)

批量顺序执行的单条指令（支持普通控件动作或 wait 等待目标出现）

## Extends

- `Omit`\<[`IActOptions`](IActOptions.md), `"action"`\>

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md) \| `"wait"`

Defined in: [lib/automation/types.ts:172](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L172)

动作类型；传 'wait' 时等待指定 name 的控件在视图中出现

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L139)

下拉选择时是否先清空当前已选项

#### Inherited from

[`IActOptions`](IActOptions.md).[`clear`](IActOptions.md#clear)

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L145)

指针移动动画时长（毫秒），0 表示瞬间完成，默认 420

#### Inherited from

[`IActOptions`](IActOptions.md).[`duration`](IActOptions.md#duration)

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L137)

下拉选择或页签切换时按展示标签匹配

#### Inherited from

[`IActOptions`](IActOptions.md).[`label`](IActOptions.md#label)

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L133)

控件语义名称（ai-name），与 ref 二选一

#### Inherited from

[`IActOptions`](IActOptions.md).[`name`](IActOptions.md#name)

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:149](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L149)

高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截）

#### Inherited from

[`IActOptions`](IActOptions.md).[`reason`](IActOptions.md#reason)

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L131)

快照分配的引用（如 "e1"），与 name 二选一

#### Inherited from

[`IActOptions`](IActOptions.md).[`ref`](IActOptions.md#ref)

***

### scrollDirection?

> `optional` **scrollDirection?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L141)

滚动方向（action='scroll' 时生效，默认 'down'）

#### Inherited from

[`IActOptions`](IActOptions.md).[`scrollDirection`](IActOptions.md#scrolldirection)

***

### scrollDistance?

> `optional` **scrollDistance?**: `number`

Defined in: [lib/automation/types.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L143)

滚动像素距离（action='scroll' 时生效，默认 240）

#### Inherited from

[`IActOptions`](IActOptions.md).[`scrollDistance`](IActOptions.md#scrolldistance)

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L147)

是否启用虚拟指针与高亮视觉反馈，默认 true

#### Inherited from

[`IActOptions`](IActOptions.md).[`showPointer`](IActOptions.md#showpointer)

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L151)

取消信号

#### Inherited from

[`IActOptions`](IActOptions.md).[`signal`](IActOptions.md#signal)

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/automation/types.ts:174](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L174)

action='wait' 时的等待超时毫秒数，默认 5000

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L135)

输入文本、数值、下拉选值、多选值数组或开关目标布尔值

#### Inherited from

[`IActOptions`](IActOptions.md).[`value`](IActOptions.md#value)

lib/automation/interfaces/ICaptureOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ICaptureOptions

# Interface: ICaptureOptions

Defined in: [lib/automation/types.ts:196](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L196)

窗体截屏选项

## Properties

### format?

> `optional` **format?**: `"jpeg"` \| `"png"` \| `"webp"`

Defined in: [lib/automation/types.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L200)

输出图片格式，默认 'png'

***

### includePointer?

> `optional` **includePointer?**: `boolean`

Defined in: [lib/automation/types.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L198)

是否把当前可见虚拟指针与高亮框叠入截图，默认 false

***

### quality?

> `optional` **quality?**: `number`

Defined in: [lib/automation/types.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L202)

有损格式压缩质量（0.1-1），默认 0.92

***

### scale?

> `optional` **scale?**: `number`

Defined in: [lib/automation/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L204)

渲染缩放倍率，默认不超过 2

lib/automation/interfaces/ICaptureResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ICaptureResult

# Interface: ICaptureResult

Defined in: [lib/automation/types.ts:208](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L208)

窗体截屏结果

## Properties

### blob

> **blob**: `Blob`

Defined in: [lib/automation/types.ts:209](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L209)

***

### dataUrl

> **dataUrl**: `string`

Defined in: [lib/automation/types.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L210)

***

### height

> **height**: `number`

Defined in: [lib/automation/types.ts:212](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L212)

***

### mimeType

> **mimeType**: `string`

Defined in: [lib/automation/types.ts:213](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L213)

***

### width

> **width**: `number`

Defined in: [lib/automation/types.ts:211](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L211)

lib/automation/interfaces/IDangerConfirmRequest.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IDangerConfirmRequest

# Interface: IDangerConfirmRequest

Defined in: [lib/automation/types.ts:227](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L227)

命中 ai-danger 控件时交由外部确认器（如 <chat> 底部内联确认卡片）的请求信息

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:235](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L235)

即将执行的语义动作

***

### actionLabel

> **actionLabel**: `string`

Defined in: [lib/automation/types.ts:237](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L237)

按当前任务语种本地化后的动作展示名

***

### cancelText

> **cancelText**: `string`

Defined in: [lib/automation/types.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L249)

本地化后的取消按钮文案

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:231](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L231)

目标窗体 ID

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:241](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L241)

最终高危提示文案（优先 ai-danger 属性值，缺省用框架本地化默认文案）

***

### node

> **node**: [`ISnapshotNode`](ISnapshotNode.md)

Defined in: [lib/automation/types.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L233)

目标控件的语义快照节点（含 name、control、label、value、rect、dangerMessage 等）

***

### okText

> **okText**: `string`

Defined in: [lib/automation/types.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L247)

本地化后的确认按钮文案

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:243](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L243)

可选的本次动作附加说明（来自 options.reason）

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L251)

取消信号（用户按 Esc 接管或会话结束时触发）

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:229](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L229)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:239](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L239)

本地化后的确认标题

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:245](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L245)

即将输入或切换的目标值（如有）

lib/automation/interfaces/IOptionSummary.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IOptionSummary

# Interface: IOptionSummary

Defined in: [lib/automation/types.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L22)

Select / Tab 等选项摘要

## Properties

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/automation/types.ts:25](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L25)

***

### label

> **label**: `string`

Defined in: [lib/automation/types.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L24)

***

### value

> **value**: `string`

Defined in: [lib/automation/types.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L23)

lib/automation/interfaces/IRect.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IRect

# Interface: IRect

Defined in: [lib/automation/types.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L14)

可视矩形区域（视口坐标）

## Properties

### height

> **height**: `number`

Defined in: [lib/automation/types.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L18)

***

### width

> **width**: `number`

Defined in: [lib/automation/types.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L17)

***

### x

> **x**: `number`

Defined in: [lib/automation/types.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L15)

***

### y

> **y**: `number`

Defined in: [lib/automation/types.ts:16](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L16)

lib/automation/interfaces/ISessionAct.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISessionAct

# Interface: ISessionAct()

Defined in: [lib/automation/types.ts:263](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L263)

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

## Call Signature

> **ISessionAct**(`options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

Defined in: [lib/automation/types.ts:264](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L264)

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

### Parameters

#### options

[`IActOptions`](IActOptions.md)

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

## Call Signature

> **ISessionAct**(`steps`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>

Defined in: [lib/automation/types.ts:265](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L265)

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

### Parameters

#### steps

[`IBatchStep`](IBatchStep.md)[]

#### options?

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>

lib/automation/interfaces/ISession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: [lib/automation/types.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L269)

自动化会话句柄，封装起止、快照、动作、截屏与等待

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: [lib/automation/types.ts:275](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L275)

***

### capture

> **capture**: (`options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: [lib/automation/types.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L276)

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:271](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L271)

***

### isActive

> **isActive**: () => `boolean`

Defined in: [lib/automation/types.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L273)

#### Returns

`boolean`

***

### signal

> **signal**: `AbortSignal`

Defined in: [lib/automation/types.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L272)

***

### snapshot

> **snapshot**: () => [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: [lib/automation/types.ts:274](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L274)

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop

> **stop**: () => `void`

Defined in: [lib/automation/types.ts:278](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L278)

#### Returns

`void`

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:270](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L270)

***

### waitFor

> **waitFor**: (`name`, `options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: [lib/automation/types.ts:277](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L277)

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

lib/automation/interfaces/ISnapshotNode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotNode

# Interface: ISnapshotNode

Defined in: [lib/automation/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L49)

语义快照中的单个可见控件节点

## Properties

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/automation/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L65)

勾选/开关控件的布尔状态

***

### control

> **control**: `string`

Defined in: [lib/automation/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L53)

ClickGo 控件名（如 button、text、select、switch、check、tab、label、table）

***

### danger

> **danger**: `boolean`

Defined in: [lib/automation/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L83)

是否标记为高危操作（触发时强制弹出不可绕过的人工确认框）

***

### dangerMessage?

> `optional` **dangerMessage?**: `string`

Defined in: [lib/automation/types.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L85)

可选的高危确认提示文案

***

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/automation/types.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L57)

可选补充说明（ai-desc / data-cg-ai-desc）

***

### disabled

> **disabled**: `boolean`

Defined in: [lib/automation/types.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L79)

是否禁用

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L67)

按钮、标签、已选项的可读文案

***

### maxlength?

> `optional` **maxlength?**: `number`

Defined in: [lib/automation/types.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L73)

文本/编辑器最大字符数（若声明）

***

### multi?

> `optional` **multi?**: `boolean`

Defined in: [lib/automation/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L75)

下拉控件是否多选

***

### name

> **name**: `string`

Defined in: [lib/automation/types.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L55)

业务声明的语义名称（ai-name / data-cg-ai-name）

***

### options?

> `optional` **options?**: [`IOptionSummary`](IOptionSummary.md)[]

Defined in: [lib/automation/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L69)

Select / Tab 等可用选项列表（最多截断至前 50 项）

***

### panelId?

> `optional` **panelId?**: `string`

Defined in: [lib/automation/types.ts:59](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L59)

若位于活动 Panel 内，记录所属 Panel ID

***

### panelPath?

> `optional` **panelPath?**: `string`

Defined in: [lib/automation/types.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L61)

若位于活动 Panel 内，记录所属 Panel 路径

***

### readonly

> **readonly**: `boolean`

Defined in: [lib/automation/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L81)

是否只读（含 ai-readonly 或控件自身 readonly）

***

### rect

> **rect**: [`IRect`](IRect.md)

Defined in: [lib/automation/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L87)

控件在视口中的边界框

***

### ref

> **ref**: `string`

Defined in: [lib/automation/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L51)

本轮快照分配的确定性引用（如 e1、e2）

***

### remote?

> `optional` **remote?**: `boolean`

Defined in: [lib/automation/types.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L77)

下拉控件是否远程搜索（需输入关键词检索）

***

### required?

> `optional` **required?**: `boolean`

Defined in: [lib/automation/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L71)

是否必填（取自 require/required 属性或相邻 .must 标签）

***

### value?

> `optional` **value?**: `string` \| `string`[]

Defined in: [lib/automation/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L63)

控件当前值（password 自动脱敏为 "***"）

lib/automation/interfaces/ISnapshotPanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotPanel

# Interface: ISnapshotPanel

Defined in: [lib/automation/types.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L29)

当前活动 Panel 作用域信息

## Properties

### panelId

> **panelId**: `string`

Defined in: [lib/automation/types.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L31)

Panel 实例 ID

***

### path

> **path**: `string`

Defined in: [lib/automation/types.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L33)

Panel 文件或模块路径

***

### qs

> **qs**: `Record`\<`string`, `string`\>

Defined in: [lib/automation/types.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L35)

当前 Panel 路由查询参数

lib/automation/interfaces/ISnapshotResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotResult

# Interface: ISnapshotResult

Defined in: [lib/automation/types.ts:91](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L91)

窗体语义快照结果

## Properties

### commands

> **commands**: `string`[]

Defined in: [lib/automation/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L107)

当前 App 已公开的业务命令名（不含框架保留 UI 命令），有直达命令时建议优先使用

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L97)

目标窗体 ID

***

### hash

> **hash**: `string`

Defined in: [lib/automation/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L101)

窗体当前 formHash

***

### modal

> **modal**: `boolean`

Defined in: [lib/automation/types.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L103)

当前是否存在模态遮罩/弹窗锁定

***

### nodes

> **nodes**: [`ISnapshotNode`](ISnapshotNode.md)[]

Defined in: [lib/automation/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L109)

当前可见且已声明语义的控件节点列表

***

### notices?

> `optional` **notices?**: [`IAutomationNotice`](IAutomationNotice.md)[]

Defined in: [lib/automation/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L111)

最近几秒内弹出的提示或报错反馈（如前端校验 alert / 后端错误 dialog）

***

### panels

> **panels**: [`ISnapshotPanel`](ISnapshotPanel.md)[]

Defined in: [lib/automation/types.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L105)

当前窗体中全部处于激活状态的 Panel 清单

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L95)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L99)

窗体标题

***

### version

> **version**: `number`

Defined in: [lib/automation/types.ts:93](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L93)

快照递增版本号，用于检测引用陈旧

lib/automation/interfaces/IStartOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IStartOptions

# Interface: IStartOptions

Defined in: [lib/automation/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L115)

启动可视化自动化会话选项

## Properties

### idleTimeout?

> `optional` **idleTimeout?**: `number`

Defined in: [lib/automation/types.ts:119](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L119)

无新动作后自动退出并隐藏指针的空闲毫秒数；0 表示不自动超时，默认 0（MCP 自动启动默认 15000）

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L117)

顶部状态条显示的场景说明

***

### showStatus?

> `optional` **showStatus?**: `boolean`

Defined in: [lib/automation/types.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L121)

是否展示顶部状态条与 Esc 接管按钮，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L123)

外部取消信号

lib/automation/interfaces/IWaitOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IWaitOptions

# Interface: IWaitOptions

Defined in: [lib/automation/types.ts:217](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L217)

等待目标控件出现的选项

## Properties

### interval?

> `optional` **interval?**: `number`

Defined in: [lib/automation/types.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L221)

轮询间隔毫秒数，默认 120

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:223](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L223)

外部取消信号

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/automation/types.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L219)

超时毫秒数，默认 5000

lib/automation/type-aliases/TAction.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TAction

# Type Alias: TAction

> **TAction** = `"click"` \| `"input"` \| `"select"` \| `"toggle"` \| `"read"` \| `"scroll"`

Defined in: [lib/automation/types.ts:8](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L8)

支持的界面控件语义动作类型

lib/automation/type-aliases/TAutomationResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TAutomationResult

# Type Alias: TAutomationResult\<T\>

> **TAutomationResult**\<`T`\> = \{ `data`: `T`; `ok`: `true`; \} \| \{ `error`: \{ `code`: `string`; `message`: `string`; \}; `ok`: `false`; \}

Defined in: [lib/automation/types.ts:4](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L4)

与 clickgo.command.TResult 同构的自动化执行结果

## Type Parameters

### T

`T`

lib/automation/type-aliases/TDangerConfirmHandler.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TDangerConfirmHandler

# Type Alias: TDangerConfirmHandler

> **TDangerConfirmHandler** = (`req`) => `boolean` \| `null` \| `undefined` \| `Promise`\<`boolean` \| `null` \| `undefined`\>

Defined in: [lib/automation/types.ts:255](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L255)

高危控件确认处理器：返回 true 放行、false 拒绝；返回 null/undefined 时回退框架默认确认框

## Parameters

### req

[`IDangerConfirmRequest`](../interfaces/IDangerConfirmRequest.md)

## Returns

`boolean` \| `null` \| `undefined` \| `Promise`\<`boolean` \| `null` \| `undefined`\>

lib/automation/type-aliases/TScrollDirection.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TScrollDirection

# Type Alias: TScrollDirection

> **TScrollDirection** = `"up"` \| `"down"` \| `"left"` \| `"right"`

Defined in: [lib/automation/types.ts:11](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L11)

可选的滚动方向

lib/automation/type-aliases/TTarget.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TTarget

# Type Alias: TTarget

> **TTarget** = [`TCurrent`](../../core/type-aliases/TCurrent.md)

Defined in: [lib/automation/types.ts:260](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L260)

自动化操作目标：支持 Form、Panel、formId、taskId 或 Control

lib/automation/variables/MAX_BATCH_STEPS.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / MAX\_BATCH\_STEPS

# Variable: MAX\_BATCH\_STEPS

> `const` **MAX\_BATCH\_STEPS**: `20` = `20`

Defined in: [lib/automation.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L27)

单次批量顺序执行允许的最大指令步数

lib/command/functions/clear.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / clear

# Function: clear()

> **clear**(`current`): `void`

Defined in: [lib/command.ts:165](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L165)

清理所属 Panel、Form 或整个任务的命令

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务/Form/Panel

## Returns

`void`

无返回值

lib/command/functions/clearOwner.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / clearOwner

# Function: clearOwner()

> **clearOwner**(`taskId`, `formId?`, `panelId?`): `void`

Defined in: [lib/command.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L178)

**`Internal`**

框架生命周期使用的按所属范围清理入口

## Parameters

### taskId

`string`

所属任务

### formId?

`string` = `''`

所属 Form，不传时清理任务

### panelId?

`string` = `''`

所属 Panel，不传时清理整个 Form

## Returns

`void`

无返回值

lib/command/functions/connectWebMcp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / connectWebMcp

# Function: connectWebMcp()

> **connectWebMcp**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/command.ts:396](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L396)

手动将当前 App 已公开的命令发布到浏览器 WebMCP
公开命令注册或移除时框架自动同步，通常无需调用。
仅在发布失败需重试、主动撤销后需恢复，或浏览器稍后才提供 WebMCP 接口时调用。
同一浏览器接口下保留已发布工具，只补齐缺失项；不重置 App 的命令或业务状态。

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属应用

## Returns

`Promise`\<`boolean`\>

是否发布成功；浏览器不支持、App 已退出、发布中途撤销或注册失败时返回 false

lib/command/functions/createBridge.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / createBridge

# Function: createBridge()

> **createBridge**(`current`): [`IBridge`](../interfaces/IBridge.md)

Defined in: [lib/command.ts:358](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L358)

创建绑定单个 App 的可复用代理接口，调用方无需反复传入 taskId

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属应用

## Returns

[`IBridge`](../interfaces/IBridge.md)

不可修改的桥接接口

lib/command/functions/createPageBridge.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / createPageBridge

# Function: createPageBridge()

> **createPageBridge**(): [`IPageBridge`](../interfaces/IPageBridge.md)

Defined in: [lib/command.ts:375](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L375)

网页入口直接读取框架的任务及命令状态，无需应用或宿主重复发布与清理

## Returns

[`IPageBridge`](../interfaces/IPageBridge.md)

不可修改的网页命令接口

lib/command/functions/disconnectWebMcp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / disconnectWebMcp

# Function: disconnectWebMcp()

> **disconnectWebMcp**(`current`): `void`

Defined in: [lib/command.ts:406](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L406)

撤销当前 App 的 WebMCP 工具；不改变页面级接入状态，下次公开命令注册时自动发布

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属应用

## Returns

`void`

无返回值

lib/command/functions/executeAgent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / executeAgent

# Function: executeAgent()

> **executeAgent**(`taskId`, `name`, `args?`, `options?`): `Promise`\<[`TResult`](../type-aliases/TResult.md)\>

Defined in: [lib/command.ts:344](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L344)

代理直接按 taskId 执行公开命令，与界面共用校验和业务执行器

## Parameters

### taskId

`string`

目标 App

### name

`string`

命令名称

### args?

`Record`\<`string`, [`TJson`](../type-aliases/TJson.md)\> = `{}`

参数，默认空对象

### options?

取消信号

#### signal?

`AbortSignal`

## Returns

`Promise`\<[`TResult`](../type-aliases/TResult.md)\>

结构化结果；未公开或不存在的命令返回 not-found

lib/command/functions/execute.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / execute

# Function: execute()

> **execute**(`current`, `name`, `args?`, `options?`): `Promise`\<[`TResult`](../type-aliases/TResult.md)\>

Defined in: [lib/command.ts:327](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L327)

应用界面直接执行已注册的业务命令

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务/Form

### name

`string`

命令名称

### args?

`Record`\<`string`, [`TJson`](../type-aliases/TJson.md)\> = `{}`

参数，默认空对象

### options?

取消信号

#### signal?

`AbortSignal`

## Returns

`Promise`\<[`TResult`](../type-aliases/TResult.md)\>

业务结果

lib/command/functions/failure.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / failure

# Function: failure()

> **failure**(`code`, `message`): [`TResult`](../type-aliases/TResult.md)\<`never`\>

Defined in: [lib/command.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L75)

构造业务失败结果，不抛异常

## Parameters

### code

`string`

稳定的业务错误码

### message

`string`

可公开的错误说明

## Returns

[`TResult`](../type-aliases/TResult.md)\<`never`\>

失败结果

lib/command/functions/getAgentGuide.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / getAgentGuide

# Function: getAgentGuide()

> **getAgentGuide**(`current?`, `options?`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/command.ts:308](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L308)

生成简短英文接入说明，不嵌入临时 App ID；代理通过接口实时发现

## Parameters

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

校验当前 App 生命周期与凭据导出权限；省略时生成页面通用说明

### options?

[`IAgentOptions`](../interfaces/IAgentOptions.md) = `{}`

是否主动导出 HTTP 连接凭据，默认不包含

## Returns

`Promise`\<`string` \| `false` \| `null`\>

Markdown 说明；目标已退出为 null，无权限导出凭据为 false

lib/command/functions/getAgentInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / getAgentInfo

# Function: getAgentInfo()

> **getAgentInfo**(`current?`, `options?`): `Promise`\<`false` \| [`IAgentInfo`](../interfaces/IAgentInfo.md) \| `null`\>

Defined in: [lib/command.ts:257](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L257)

获取当前环境的统一接入信息，不另行维护命令清单或启用服务

## Parameters

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

限定目标 App；省略时由代理发现并选择 App

### options?

[`IAgentOptions`](../interfaces/IAgentOptions.md) = `{}`

是否主动导出 HTTP 连接凭据，默认不包含

## Returns

`Promise`\<`false` \| [`IAgentInfo`](../interfaces/IAgentInfo.md) \| `null`\>

独立信息；目标已退出为 null，无权限导出凭据为 false

lib/command/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/command.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L55)

初始化页面级 WebMCP 接入状态，由框架在执行 Boot.main 前自动调用

## Returns

`void`

无返回值

lib/command/functions/list.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / list

# Function: list()

> **list**(`current`): [`IInfo`](../interfaces/IInfo.md)[]

Defined in: [lib/command.ts:214](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L214)

获取独立元数据和当前状态，不导出业务函数

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属应用

## Returns

[`IInfo`](../interfaces/IInfo.md)[]

命令列表

lib/command/functions/listTasks.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / listTasks

# Function: listTasks()

> **listTasks**(): `object`[]

Defined in: [lib/command.ts:244](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L244)

获取仍可调用的 App 标识与名称，供网页及 Native 代理发现目标

## Returns

`object`[]

未开始退出的 App 列表

lib/command/functions/onClearOwner.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / onClearOwner

# Function: onClearOwner()

> **onClearOwner**(`listener`): `void`

Defined in: [lib/command.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L101)

**`Internal`**

注册所属范围清理监听（供框架内部模块随 Form/Panel/Task 销毁联动回收）

## Parameters

### listener

(`taskId`, `formId`, `panelId`) => `void`

清理回调

## Returns

`void`

无返回值

lib/command/functions/register.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / register

# Function: register()

> **register**\<`T`\>(`current`, `definition`): `boolean`

Defined in: [lib/command.ts:125](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L125)

注册命令；重复名称、不支持的 schema 或已销毁的实例返回 false

## Type Parameters

### T

`T` *extends* `Record`\<`string`, [`TJson`](../../tool/type-aliases/TJson.md)\>

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务/Form/Panel；销毁时自动移除其命令

### definition

[`IDefinition`](../interfaces/IDefinition.md)\<`T`\>

元数据、可用条件与唯一业务执行函数

## Returns

`boolean`

是否注册成功

lib/command/functions/registerSystemCommand.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / registerSystemCommand

# Function: registerSystemCommand()

> **registerSystemCommand**\<`T`\>(`current`, `definition`): `boolean`

Defined in: [lib/command.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L112)

**`Internal`**

注册框架保留系统命令（如 clickgo.ui.* 自动化命令），与业务命令共用校验、权限、WebMCP 与 Native MCP

## Type Parameters

### T

`T` *extends* `Record`\<`string`, [`TJson`](../../tool/type-aliases/TJson.md)\>

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务或范围

### definition

[`IDefinition`](../interfaces/IDefinition.md)\<`T`\>

保留命令定义

## Returns

`boolean`

是否注册成功

lib/command/functions/releaseFile.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / releaseFile

# Function: releaseFile()

> **releaseFile**(`current`, `fileId`): `boolean`

Defined in: [lib/command.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L85)

主动释放旧导出的缓存，释放后代理不能继续读取；不删除磁盘文件

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

文件所属的 App/Form/Panel，Form/Panel 只能释放自身范围

### fileId

`string`

先前交付的文件标识

## Returns

`boolean`

是否找到并释放，已释放或不属于当前范围为 false

lib/command/functions/showAgentGuide.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / showAgentGuide

# Function: showAgentGuide()

> **showAgentGuide**(`current`, `options?`): `Promise`\<`void`\>

Defined in: [lib/command/agent-guide.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/agent-guide.ts#L14)

打开当前应用的 AI 接入说明，可复制给代理并查看已公开的命令

## Parameters

### current

[`AbstractForm`](../../form/classes/AbstractForm.md)

打开窗口的业务 Form

### options?

instructions 为可选的应用操作说明，作为纯文本追加到通用说明中

#### instructions?

`string`

## Returns

`Promise`\<`void`\>

窗口关闭后完成；发起方已关闭或正在加载时直接返回

lib/command/functions/showPalette.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / showPalette

# Function: showPalette()

> **showPalette**(`current`, `options?`): `Promise`\<`void`\>

Defined in: [lib/command/palette.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/palette.ts#L128)

打开原生命令调试面板，也可作为界面操作型代理的可选入口

## Parameters

### current

[`AbstractForm`](../../form/classes/AbstractForm.md)

发起操作的 Form，创建阶段使用其原生 Loading

### options?

是否只显示应用允许代理调用的命令，默认显示全部内部命令

#### exposedOnly?

`boolean`

## Returns

`Promise`\<`void`\>

面板关闭后完成；所属实例失效或正在创建时直接返回

lib/command/functions/success.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / success

# Function: success()

> **success**\<`T`\>(`data`, `files?`): [`TResult`](../type-aliases/TResult.md)\<`T`\>

Defined in: [lib/command.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L65)

构造成功结果

## Type Parameters

### T

`T` *extends* [`TJson`](../../tool/type-aliases/TJson.md)

## Parameters

### data

`T`

可跨入口传输的 JSON 数据

### files?

[`IFileInfo`](../interfaces/IFileInfo.md)[]

本次命令明确交付的框架文件，可省略；不能传入其他 App 的文件

## Returns

[`TResult`](../type-aliases/TResult.md)\<`T`\>

成功结果

lib/command/functions/unregister.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / unregister

# Function: unregister()

> **unregister**(`current`, `name`): `boolean`

Defined in: [lib/command.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L140)

取消尚在执行的命令并解除注册；取消是协作式，不回滚已产生的业务效果

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务/Form/Panel

### name

`string`

命令名称

## Returns

`boolean`

是否找到并移除命令

lib/command/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/command

# lib/command

## Interfaces

- [IAgentInfo](interfaces/IAgentInfo.md)
- [IAgentOptions](interfaces/IAgentOptions.md)
- [IBridge](interfaces/IBridge.md)
- [IContext](interfaces/IContext.md)
- [IDefinition](interfaces/IDefinition.md)
- [IFileChunk](interfaces/IFileChunk.md)
- [IFileInfo](interfaces/IFileInfo.md)
- [IFileOptions](interfaces/IFileOptions.md)
- [IInfo](interfaces/IInfo.md)
- [IMetadata](interfaces/IMetadata.md)
- [IPageBridge](interfaces/IPageBridge.md)
- [ISchema](interfaces/ISchema.md)

## Type Aliases

- [TJson](type-aliases/TJson.md)
- [TResult](type-aliases/TResult.md)
- [TWebMcpRegistrationStatus](type-aliases/TWebMcpRegistrationStatus.md)
- [TWebMcpStatus](type-aliases/TWebMcpStatus.md)

## Functions

- [clear](functions/clear.md)
- [clearOwner](functions/clearOwner.md)
- [connectWebMcp](functions/connectWebMcp.md)
- [createBridge](functions/createBridge.md)
- [createPageBridge](functions/createPageBridge.md)
- [disconnectWebMcp](functions/disconnectWebMcp.md)
- [execute](functions/execute.md)
- [executeAgent](functions/executeAgent.md)
- [failure](functions/failure.md)
- [getAgentGuide](functions/getAgentGuide.md)
- [getAgentInfo](functions/getAgentInfo.md)
- [init](functions/init.md)
- [list](functions/list.md)
- [listTasks](functions/listTasks.md)
- [onClearOwner](functions/onClearOwner.md)
- [register](functions/register.md)
- [registerSystemCommand](functions/registerSystemCommand.md)
- [releaseFile](functions/releaseFile.md)
- [showAgentGuide](functions/showAgentGuide.md)
- [showPalette](functions/showPalette.md)
- [success](functions/success.md)
- [unregister](functions/unregister.md)

lib/command/interfaces/IAgentInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IAgentInfo

# Interface: IAgentInfo

Defined in: [lib/command/types.ts:134](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L134)

可展示或导出的接入信息；命令列表始终从对应入口实时查询

## Properties

### apps

> **apps**: `object`[]

Defined in: [lib/command/types.ts:136](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L136)

#### id

> **id**: `string`

#### name

> **name**: `string`

***

### browser

> **browser**: `object`

Defined in: [lib/command/types.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L138)

#### api

> **api**: `string`

#### url

> **url**: `string` \| `null`

***

### http

> **http**: [`IMcpInfo`](../../native/interfaces/IMcpInfo.md) \| `null`

Defined in: [lib/command/types.ts:150](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L150)

只有显式导出且通过 root 检查时才包含 HTTP 凭据

***

### native

> **native**: [`ICommandEntry`](../../native/interfaces/ICommandEntry.md) \| `null`

Defined in: [lib/command/types.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L148)

***

### schemaVersion

> **schemaVersion**: `1`

Defined in: [lib/command/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L135)

***

### targetTaskId

> **targetTaskId**: `string` \| `null`

Defined in: [lib/command/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L137)

***

### webMcp

> **webMcp**: `object`

Defined in: [lib/command/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L139)

#### publishedTaskIds

> **publishedTaskIds**: `string`[]

已完成工具发布的 App，不表示这些 App 分别建立了浏览器连接

#### registrationStatus

> **registrationStatus**: [`TWebMcpRegistrationStatus`](../type-aliases/TWebMcpRegistrationStatus.md) \| `null`

所选 App 的发布诊断；多个 App 时优先报告失败及进行中的注册，不支持时为 null

#### status

> **status**: [`TWebMcpStatus`](../type-aliases/TWebMcpStatus.md)

全页面共用的浏览器接入状态，不受目标 App 或工具数量影响

#### supported

> **supported**: `boolean`

lib/command/interfaces/IAgentOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IAgentOptions

# Interface: IAgentOptions

Defined in: [lib/command/types.ts:122](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L122)

统一接入说明的生成选项；默认不读取或包含 HTTP 凭据

## Properties

### includeMcpCredentials?

> `optional` **includeMcpCredentials?**: `boolean`

Defined in: [lib/command/types.ts:124](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L124)

仅供应用主动导出 HTTP 连接设置，仍要求当前 App 已有 root 权限

lib/command/interfaces/IBridge.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IBridge

# Interface: IBridge

Defined in: [lib/command/types.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L105)

绑定一个应用实例，只能调用该实例明确公开的命令

## Properties

### execute

> **execute**: (`name`, `args?`, `options?`) => `Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

Defined in: [lib/command/types.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L108)

#### Parameters

##### name

`string`

##### args?

`Record`\<`string`, [`TJson`](../../tool/type-aliases/TJson.md)\>

##### options?

###### signal?

`AbortSignal`

#### Returns

`Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

***

### list

> **list**: () => [`IInfo`](IInfo.md)[]

Defined in: [lib/command/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L107)

#### Returns

[`IInfo`](IInfo.md)[]

***

### taskId

> **taskId**: `string`

Defined in: [lib/command/types.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L106)

lib/command/interfaces/IContext.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IContext

# Interface: IContext

Defined in: [lib/command/types.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L45)

执行来源仅用于展示与记录，不是授权凭证

## Properties

### createFile

> **createFile**: (`blob`, `options`) => `false` \| [`IFileInfo`](IFileInfo.md)

Defined in: [lib/command/types.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L58)

保留已生成文件；用 success(data, [file]) 明确交付，不读取路径或重新生成

#### Parameters

##### blob

`Blob`

原文件，单份最多 64 MiB；每个 App 最多 8 份、合计 128 MiB

##### options

[`IFileOptions`](IFileOptions.md)

文件名及可选 MIME，默认使用 Blob.type 或 application/octet-stream

#### Returns

`false` \| [`IFileInfo`](IFileInfo.md)

十分钟有效的独立句柄，随所属范围销毁；参数/容量无效返回 false
仅在本次执行中有效；失败、取消、无效输出及未交付的文件自动释放，私有命令不公开文件

***

### formId

> **formId**: `string`

Defined in: [lib/command/types.ts:47](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L47)

***

### panelId

> **panelId**: `string`

Defined in: [lib/command/types.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L48)

***

### signal

> **signal**: `AbortSignal`

Defined in: [lib/command/types.ts:50](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L50)

***

### source

> **source**: `"user"` \| `"agent"`

Defined in: [lib/command/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L49)

***

### taskId

> **taskId**: `string`

Defined in: [lib/command/types.ts:46](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L46)

lib/command/interfaces/IDefinition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IDefinition

# Interface: IDefinition\<T\>

Defined in: [lib/command/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L81)

应用声明一次，界面、浏览器代理和 Native 适配器共享执行函数

## Extends

- [`IMetadata`](IMetadata.md)

## Type Parameters

### T

`T` *extends* `Record`\<`string`, [`TJson`](../type-aliases/TJson.md)\> = `Record`\<`string`, [`TJson`](../type-aliases/TJson.md)\>

## Properties

### annotations?

> `optional` **annotations?**: `object`

Defined in: [lib/command/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L69)

行为说明，不代替校验或授权

#### consequentialHint?

> `optional` **consequentialHint?**: `boolean`

WebMCP 的重要或不可逆现实效果说明

#### destructiveHint?

> `optional` **destructiveHint?**: `boolean`

#### idempotentHint?

> `optional` **idempotentHint?**: `boolean`

#### openWorldHint?

> `optional` **openWorldHint?**: `boolean`

#### readOnlyHint?

> `optional` **readOnlyHint?**: `boolean`

#### untrustedContentHint?

> `optional` **untrustedContentHint?**: `boolean`

#### Inherited from

[`IMetadata`](IMetadata.md).[`annotations`](IMetadata.md#annotations)

***

### concurrent?

> `optional` **concurrent?**: `boolean`

Defined in: [lib/command/types.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L85)

默认拒绝同一命令并发；业务确认可并行时才开启

***

### description

> **description**: `string`

Defined in: [lib/command/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L65)

#### Inherited from

[`IMetadata`](IMetadata.md).[`description`](IMetadata.md#description)

***

### enabled?

> `optional` **enabled?**: () => `string` \| `boolean`

Defined in: [lib/command/types.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L89)

true 为可用，false 或原因文本为不可用；每次执行重新检查

#### Returns

`string` \| `boolean`

***

### execute

> **execute**: (`args`, `context`) => [`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\> \| `Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

Defined in: [lib/command/types.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L90)

#### Parameters

##### args

`T`

##### context

[`IContext`](IContext.md)

#### Returns

[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\> \| `Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

***

### exposed?

> `optional` **exposed?**: `boolean`

Defined in: [lib/command/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L83)

明确允许代理发现并调用；默认只允许应用内部调用

***

### inputSchema

> **inputSchema**: [`ISchema`](ISchema.md) & `object`

Defined in: [lib/command/types.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L66)

#### Type Declaration

##### type

> **type**: `"object"`

#### Inherited from

[`IMetadata`](IMetadata.md).[`inputSchema`](IMetadata.md#inputschema)

***

### name

> **name**: `string`

Defined in: [lib/command/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L63)

#### Inherited from

[`IMetadata`](IMetadata.md).[`name`](IMetadata.md#name)

***

### outputSchema?

> `optional` **outputSchema?**: [`ISchema`](ISchema.md)

Defined in: [lib/command/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L67)

#### Inherited from

[`IMetadata`](IMetadata.md).[`outputSchema`](IMetadata.md#outputschema)

***

### permissions?

> `optional` **permissions?**: `string`[]

Defined in: [lib/command/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L87)

必须已经取得的框架权限；执行入口不弹授权窗

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/command/types.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L64)

#### Inherited from

[`IMetadata`](IMetadata.md).[`title`](IMetadata.md#title)

lib/command/interfaces/IFileChunk.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IFileChunk

# Interface: IFileChunk

Defined in: [lib/command/file.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L39)

每段携带同一份快照信息，便于客户端校验文件及交付状态

## Properties

### data

> **data**: `string`

Defined in: [lib/command/file.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L44)

***

### encoding

> **encoding**: `"base64"`

Defined in: [lib/command/file.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L43)

***

### file

> **file**: [`IFileInfo`](IFileInfo.md)

Defined in: [lib/command/file.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L40)

***

### nextOffset

> **nextOffset**: `number` \| `null`

Defined in: [lib/command/file.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L42)

***

### offset

> **offset**: `number`

Defined in: [lib/command/file.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L41)

lib/command/interfaces/IFileInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IFileInfo

# Interface: IFileInfo

Defined in: [lib/command/file.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L19)

文件快照元数据；时间为 Unix 毫秒，URI 仅在所属页面生命周期内有效

## Properties

### byteLength

> **byteLength**: `number`

Defined in: [lib/command/file.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L23)

***

### createdAt

> **createdAt**: `number`

Defined in: [lib/command/file.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L24)

***

### expiresAt

> **expiresAt**: `number`

Defined in: [lib/command/file.ts:25](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L25)

***

### fileId

> **fileId**: `string`

Defined in: [lib/command/file.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L20)

***

### fileName

> **fileName**: `string`

Defined in: [lib/command/file.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L21)

***

### mimeType

> **mimeType**: `string`

Defined in: [lib/command/file.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L22)

***

### readChunkSize

> **readChunkSize**: `number`

Defined in: [lib/command/file.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L28)

***

### readCommand

> **readCommand**: `string`

Defined in: [lib/command/file.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L27)

***

### uri

> **uri**: `string`

Defined in: [lib/command/file.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L26)

lib/command/interfaces/IFileOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IFileOptions

# Interface: IFileOptions

Defined in: [lib/command/file.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L12)

发布的是已生成 Blob，不读取路径、不上传或重新生成文件

## Properties

### fileName

> **fileName**: `string`

Defined in: [lib/command/file.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L13)

***

### mimeType?

> `optional` **mimeType?**: `string`

Defined in: [lib/command/file.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L15)

默认使用 Blob.type；为空时使用 application/octet-stream

lib/command/interfaces/IInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IInfo

# Interface: IInfo

Defined in: [lib/command/types.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L94)

不包含函数或内部对象的独立快照

## Extends

- [`IMetadata`](IMetadata.md)

## Properties

### annotations?

> `optional` **annotations?**: `object`

Defined in: [lib/command/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L69)

行为说明，不代替校验或授权

#### consequentialHint?

> `optional` **consequentialHint?**: `boolean`

WebMCP 的重要或不可逆现实效果说明

#### destructiveHint?

> `optional` **destructiveHint?**: `boolean`

#### idempotentHint?

> `optional` **idempotentHint?**: `boolean`

#### openWorldHint?

> `optional` **openWorldHint?**: `boolean`

#### readOnlyHint?

> `optional` **readOnlyHint?**: `boolean`

#### untrustedContentHint?

> `optional` **untrustedContentHint?**: `boolean`

#### Inherited from

[`IMetadata`](IMetadata.md).[`annotations`](IMetadata.md#annotations)

***

### description

> **description**: `string`

Defined in: [lib/command/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L65)

#### Inherited from

[`IMetadata`](IMetadata.md).[`description`](IMetadata.md#description)

***

### disabledReason

> **disabledReason**: `string`

Defined in: [lib/command/types.ts:100](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L100)

***

### enabled

> **enabled**: `boolean`

Defined in: [lib/command/types.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L99)

***

### exposed

> **exposed**: `boolean`

Defined in: [lib/command/types.ts:98](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L98)

***

### formId

> **formId**: `string`

Defined in: [lib/command/types.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L96)

***

### inputSchema

> **inputSchema**: [`ISchema`](ISchema.md) & `object`

Defined in: [lib/command/types.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L66)

#### Type Declaration

##### type

> **type**: `"object"`

#### Inherited from

[`IMetadata`](IMetadata.md).[`inputSchema`](IMetadata.md#inputschema)

***

### name

> **name**: `string`

Defined in: [lib/command/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L63)

#### Inherited from

[`IMetadata`](IMetadata.md).[`name`](IMetadata.md#name)

***

### outputSchema?

> `optional` **outputSchema?**: [`ISchema`](ISchema.md)

Defined in: [lib/command/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L67)

#### Inherited from

[`IMetadata`](IMetadata.md).[`outputSchema`](IMetadata.md#outputschema)

***

### panelId

> **panelId**: `string`

Defined in: [lib/command/types.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L97)

***

### running

> **running**: `number`

Defined in: [lib/command/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L101)

***

### taskId

> **taskId**: `string`

Defined in: [lib/command/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L95)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/command/types.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L64)

#### Inherited from

[`IMetadata`](IMetadata.md).[`title`](IMetadata.md#title)

lib/command/interfaces/IMetadata.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IMetadata

# Interface: IMetadata

Defined in: [lib/command/types.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L62)

与 MCP 工具描述对齐的公开命令元数据

## Extended by

- [`IDefinition`](IDefinition.md)
- [`IInfo`](IInfo.md)

## Properties

### annotations?

> `optional` **annotations?**: `object`

Defined in: [lib/command/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L69)

行为说明，不代替校验或授权

#### consequentialHint?

> `optional` **consequentialHint?**: `boolean`

WebMCP 的重要或不可逆现实效果说明

#### destructiveHint?

> `optional` **destructiveHint?**: `boolean`

#### idempotentHint?

> `optional` **idempotentHint?**: `boolean`

#### openWorldHint?

> `optional` **openWorldHint?**: `boolean`

#### readOnlyHint?

> `optional` **readOnlyHint?**: `boolean`

#### untrustedContentHint?

> `optional` **untrustedContentHint?**: `boolean`

***

### description

> **description**: `string`

Defined in: [lib/command/types.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L65)

***

### inputSchema

> **inputSchema**: [`ISchema`](ISchema.md) & `object`

Defined in: [lib/command/types.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L66)

#### Type Declaration

##### type

> **type**: `"object"`

***

### name

> **name**: `string`

Defined in: [lib/command/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L63)

***

### outputSchema?

> `optional` **outputSchema?**: [`ISchema`](ISchema.md)

Defined in: [lib/command/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L67)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/command/types.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L64)

lib/command/interfaces/IPageBridge.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IPageBridge

# Interface: IPageBridge

Defined in: [lib/command/types.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L112)

框架向网页发布的统一入口；按任务选择应用，只访问明确公开的命令

## Properties

### execute

> **execute**: (`taskId`, `name`, `args?`, `options?`) => `Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

Defined in: [lib/command/types.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L117)

#### Parameters

##### taskId

`string`

##### name

`string`

##### args?

`Record`\<`string`, [`TJson`](../../tool/type-aliases/TJson.md)\>

##### options?

###### signal?

`AbortSignal`

#### Returns

`Promise`\<[`TResult`](../type-aliases/TResult.md)\<[`TJson`](../../tool/type-aliases/TJson.md)\>\>

***

### getAgentGuide

> **getAgentGuide**: (`taskId?`) => `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/command/types.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L114)

#### Parameters

##### taskId?

`string`

#### Returns

`Promise`\<`string` \| `false` \| `null`\>

***

### getAgentInfo

> **getAgentInfo**: (`taskId?`) => `Promise`\<`false` \| [`IAgentInfo`](IAgentInfo.md) \| `null`\>

Defined in: [lib/command/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L113)

#### Parameters

##### taskId?

`string`

#### Returns

`Promise`\<`false` \| [`IAgentInfo`](IAgentInfo.md) \| `null`\>

***

### list

> **list**: (`taskId`) => [`IInfo`](IInfo.md)[]

Defined in: [lib/command/types.ts:116](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L116)

#### Parameters

##### taskId

`string`

#### Returns

[`IInfo`](IInfo.md)[]

***

### listTasks

> **listTasks**: () => `object`[]

Defined in: [lib/command/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L115)

#### Returns

`object`[]

lib/command/interfaces/ISchema.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / ISchema

# Interface: ISchema

Defined in: [lib/command/types.ts:9](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L9)

JSON Schema 2020-12 的命令校验子集；不支持的关键字在注册时拒绝

## Properties

### $defs?

> `optional` **$defs?**: `Record`\<`string`, `boolean` \| `ISchema`\>

Defined in: [lib/command/types.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L12)

***

### $ref?

> `optional` **$ref?**: `string`

Defined in: [lib/command/types.ts:11](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L11)

***

### $schema?

> `optional` **$schema?**: `string`

Defined in: [lib/command/types.ts:10](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L10)

***

### additionalProperties?

> `optional` **additionalProperties?**: `boolean` \| `ISchema`

Defined in: [lib/command/types.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L20)

***

### allOf?

> `optional` **allOf?**: (`boolean` \| `ISchema`)[]

Defined in: [lib/command/types.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L34)

***

### anyOf?

> `optional` **anyOf?**: (`boolean` \| `ISchema`)[]

Defined in: [lib/command/types.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L35)

***

### const?

> `optional` **const?**: [`TJson`](../../tool/type-aliases/TJson.md)

Defined in: [lib/command/types.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L33)

***

### default?

> `optional` **default?**: [`TJson`](../../tool/type-aliases/TJson.md)

Defined in: [lib/command/types.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L15)

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/command/types.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L14)

***

### enum?

> `optional` **enum?**: [`TJson`](../../tool/type-aliases/TJson.md)[]

Defined in: [lib/command/types.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L32)

***

### examples?

> `optional` **examples?**: [`TJson`](../../tool/type-aliases/TJson.md)[]

Defined in: [lib/command/types.ts:16](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L16)

***

### exclusiveMaximum?

> `optional` **exclusiveMaximum?**: `number`

Defined in: [lib/command/types.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L31)

***

### exclusiveMinimum?

> `optional` **exclusiveMinimum?**: `number`

Defined in: [lib/command/types.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L30)

***

### items?

> `optional` **items?**: `boolean` \| `ISchema`

Defined in: [lib/command/types.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L21)

***

### maximum?

> `optional` **maximum?**: `number`

Defined in: [lib/command/types.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L29)

***

### maxItems?

> `optional` **maxItems?**: `number`

Defined in: [lib/command/types.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L23)

***

### maxLength?

> `optional` **maxLength?**: `number`

Defined in: [lib/command/types.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L26)

***

### minimum?

> `optional` **minimum?**: `number`

Defined in: [lib/command/types.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L28)

***

### minItems?

> `optional` **minItems?**: `number`

Defined in: [lib/command/types.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L22)

***

### minLength?

> `optional` **minLength?**: `number`

Defined in: [lib/command/types.ts:25](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L25)

***

### not?

> `optional` **not?**: `boolean` \| `ISchema`

Defined in: [lib/command/types.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L37)

***

### oneOf?

> `optional` **oneOf?**: (`boolean` \| `ISchema`)[]

Defined in: [lib/command/types.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L36)

***

### pattern?

> `optional` **pattern?**: `string`

Defined in: [lib/command/types.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L27)

***

### properties?

> `optional` **properties?**: `Record`\<`string`, `boolean` \| `ISchema`\>

Defined in: [lib/command/types.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L18)

***

### required?

> `optional` **required?**: `string`[]

Defined in: [lib/command/types.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L19)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/command/types.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L13)

***

### type?

> `optional` **type?**: `"string"` \| `"number"` \| `"boolean"` \| `"object"` \| `"array"` \| `"integer"` \| `"null"`

Defined in: [lib/command/types.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L17)

***

### uniqueItems?

> `optional` **uniqueItems?**: `boolean`

Defined in: [lib/command/types.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L24)

lib/command/type-aliases/TJson.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / TJson

# Type Alias: TJson

> **TJson** = [`TJson`](../../tool/type-aliases/TJson.md)

Defined in: [lib/command/types.ts:6](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L6)

命令输入与输出可跨浏览器、Native 和协议传输的 JSON 值

lib/command/type-aliases/TResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / TResult

# Type Alias: TResult\<T\>

> **TResult**\<`T`\> = \{ `data`: `T`; `files?`: [`IFileInfo`](../interfaces/IFileInfo.md)[]; `ok`: `true`; \} \| \{ `error`: \{ `code`: `string`; `message`: `string`; \}; `ok`: `false`; \}

Defined in: [lib/command/types.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L41)

所有入口共用的结果；错误码用于程序判断，message 用于说明

## Type Parameters

### T

`T` *extends* [`TJson`](TJson.md) = [`TJson`](TJson.md)

lib/command/type-aliases/TWebMcpRegistrationStatus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / TWebMcpRegistrationStatus

# Type Alias: TWebMcpRegistrationStatus

> **TWebMcpRegistrationStatus** = `"idle"` \| `"registering"` \| `"ready"` \| `"failed"`

Defined in: [lib/command/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L131)

工具发布诊断状态，不参与页面级接入事件

lib/command/type-aliases/TWebMcpStatus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / TWebMcpStatus

# Type Alias: TWebMcpStatus

> **TWebMcpStatus** = `"unsupported"` \| `"ready"`

Defined in: [lib/command/types.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/types.ts#L128)

页面级 WebMCP 接入状态；ready 表示浏览器接口可用，不表示某个 App 的工具已发布

lib/control/classes/AbstractControl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / AbstractControl

# Abstract Class: AbstractControl

Defined in: [lib/control.ts:144](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L144)

控件的抽象类

## Constructors

### Constructor

> **new AbstractControl**(): `AbstractControl`

#### Returns

`AbstractControl`

## Properties

### emits

> `readonly` **emits**: `Record`\<`string`, `null` \| ((`payload`) => `boolean`)\> = `{}`

Defined in: [lib/control.ts:396](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L396)

组件参数，由用户定义重写

***

### packageFiles

> `readonly` **packageFiles**: `Record`\<`string`, `Blob` \| `string`\> = `{}`

Defined in: [lib/control.ts:390](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L390)

组件内部文件，由系统重写

***

### props

> `readonly` **props**: `object` = `{}`

Defined in: [lib/control.ts:393](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L393)

组件参数，由用户定义重写

***

### slots

> `readonly` **slots**: `Record`\<`string`, () => `any`[]\> = `{}`

Defined in: [lib/control.ts:399](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L399)

组件的子插槽

## Accessors

### alignHComp

#### Get Signature

> **get** **alignHComp**(): `string` \| `undefined`

Defined in: [lib/control.ts:296](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L296)

获取 alignH 的 css 属性模式，请确保 props.alignH 存在

##### Returns

`string` \| `undefined`

***

### alignVComp

#### Get Signature

> **get** **alignVComp**(): `string` \| `undefined`

Defined in: [lib/control.ts:318](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L318)

获取 alignH 的 css 属性模式，请确保 props.alignH 存在

##### Returns

`string` \| `undefined`

***

### classPrepend

#### Get Signature

> **get** **classPrepend**(): (`cla`) => `string`

Defined in: [lib/control.ts:282](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L282)

layout 中 :class 的转义

##### Returns

(`cla`) => `string`

***

### controlName

#### Get Signature

> **get** **controlName**(): `string`

Defined in: [lib/control.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L161)

当前的控件名称

##### Returns

`string`

***

### element

#### Get Signature

> **get** **element**(): `HTMLElement`

Defined in: [lib/control.ts:191](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L191)

获取当前的 HTML DOM

##### Returns

`HTMLElement`

***

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/control.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L147)

当前文件在包内的路径

##### Returns

`string`

***

### findex

#### Get Signature

> **get** **findex**(): `number`

Defined in: [lib/control.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L155)

当前的窗体创建的位数

##### Returns

`number`

***

### fl

#### Get Signature

> **get** **fl**(): (`key`, `data?`) => `string`

Defined in: [lib/control.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L272)

获取窗体语言内容

##### Returns

(`key`, `data?`) => `string`

***

### formFocus

#### Get Signature

> **get** **formFocus**(): `boolean`

Defined in: [lib/control.ts:228](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L228)

当前窗体是否有焦点

##### Returns

`boolean`

***

### formId

#### Get Signature

> **get** **formId**(): `string`

Defined in: [lib/control.ts:173](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L173)

当前组件所在的窗体 ID

##### Returns

`string`

***

### hasSlot

#### Get Signature

> **get** **hasSlot**(): (`name`) => `boolean`

Defined in: [lib/control.ts:428](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L428)

判断指定插槽是否存在可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本

##### Returns

按插槽名判断是否存在可见内容的函数

(`name`) => `boolean`

***

### l

#### Get Signature

> **get** **l**(): (`key`, `data?`) => `string`

Defined in: [lib/control.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L251)

获取语言内容

##### Returns

(`key`, `data?`) => `string`

***

### locale

#### Get Signature

> **get** **locale**(): `string`

Defined in: [lib/control.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L233)

获取当前语言名

##### Returns

`string`

***

### localeDirection

#### Get Signature

> **get** **localeDirection**(): `"ltr"` \| `"rtl"`

Defined in: [lib/control.ts:244](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L244)

当前语言的书写方向

##### Returns

`"ltr"` \| `"rtl"`

***

### localeTag

#### Get Signature

> **get** **localeTag**(): `string`

Defined in: [lib/control.ts:239](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L239)

当前语言的标准 HTML lang 标签

##### Returns

`string`

***

### nextTick

#### Get Signature

> **get** **nextTick**(): () => `Promise`\<`void`\>

Defined in: [lib/control.ts:361](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L361)

等待渲染

##### Returns

() => `Promise`\<`void`\>

***

### parent

#### Get Signature

> **get** **parent**(): `AbstractControl` & [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/control.ts:477](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L477)

获取上层控件

##### Returns

`AbstractControl` & [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

***

### parentByAccess

#### Get Signature

> **get** **parentByAccess**(): (`name`, `val`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:502](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L502)

根据 control access 查询上层控件

##### Returns

(`name`, `val`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### parentByName

#### Get Signature

> **get** **parentByName**(): (`controlName`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:484](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L484)

根据 control name 查询上层控件

##### Returns

(`controlName`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### path

#### Get Signature

> **get** **path**(): `string`

Defined in: [lib/control.ts:179](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L179)

当前控件所在运行窗体的包内路径不以 / 结尾

##### Returns

`string`

***

### prep

#### Get Signature

> **get** **prep**(): `string`

Defined in: [lib/control.ts:185](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L185)

样式独占前缀

##### Returns

`string`

***

### propArray

#### Get Signature

> **get** **propArray**(): (`name`) => `any`[]

Defined in: [lib/control.ts:459](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L459)

获取 props 中的 array 类型的值

##### Returns

(`name`) => `any`[]

***

### propBoolean

#### Get Signature

> **get** **propBoolean**(): (`name`) => `boolean`

Defined in: [lib/control.ts:438](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L438)

获取 props 中的 boolean 类型的值

##### Returns

(`name`) => `boolean`

***

### propInt

#### Get Signature

> **get** **propInt**(): (`name`) => `number`

Defined in: [lib/control.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L452)

获取 props 中的 int 类型的值

##### Returns

(`name`) => `number`

***

### propNumber

#### Get Signature

> **get** **propNumber**(): (`name`) => `number`

Defined in: [lib/control.ts:445](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L445)

获取 props 中的 number 类型的值

##### Returns

(`name`) => `number`

***

### refs

#### Get Signature

> **get** **refs**(): `Record`\<`string`, `HTMLElement` & `AbstractControl` & `Record`\<`string`, `any`\>\>

Defined in: [lib/control.ts:354](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L354)

获取 refs 情况

##### Returns

`Record`\<`string`, `HTMLElement` & `AbstractControl` & `Record`\<`string`, `any`\>\>

***

### rootControl

#### Get Signature

> **get** **rootControl**(): `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L221)

当前组件如果在开发控件层面被包裹了，则可以获取到包裹他的组件对象

##### Returns

`AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### rootForm

#### Get Signature

> **get** **rootForm**(): [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/control.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L202)

当前控件所在窗体的窗体对象

##### Returns

[`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

***

### slotsAll

#### Get Signature

> **get** **slotsAll**(): (`name`) => `any`[]

Defined in: [lib/control.ts:402](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L402)

获取某插槽所有子类

##### Returns

(`name`) => `any`[]

***

### taskId

#### Get Signature

> **get** **taskId**(): `string`

Defined in: [lib/control.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L167)

当前组件所在的任务 ID

##### Returns

`string`

## Methods

### allowEvent()

> **allowEvent**(`e`): `boolean`

Defined in: [lib/control.ts:369](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L369)

判断当前事件可否执行

#### Parameters

##### e

`PointerEvent` \| `KeyboardEvent`

鼠标、触摸、键盘事件

#### Returns

`boolean`

***

### emit()

> **emit**(`name`, ...`v`): `void`

Defined in: [lib/control.ts:470](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L470)

向上反应事件

#### Parameters

##### name

`string`

事件名

##### v

...`any`

事件值

#### Returns

`void`

***

### onBeforeCreate()

> **onBeforeCreate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:523](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L523)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeMount()

> **onBeforeMount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:531](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L531)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeUnmount()

> **onBeforeUnmount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:548](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L548)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeUpdate()

> **onBeforeUpdate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:540](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L540)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onCreated()

> **onCreated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:527](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L527)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMounted()

> **onMounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:536](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L536)

控件挂载好后触发

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUnmounted()

> **onUnmounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:552](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L552)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUpdated()

> **onUpdated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:544](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L544)

#### Returns

`void` \| `Promise`\<`void`\>

***

### trigger()

> **trigger**(`name`, `param1?`, `param2?`): `Promise`\<`void`\>

Defined in: [lib/control.ts:380](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L380)

触发系统方法

#### Parameters

##### name

[`TGlobalEvent`](../../core/type-aliases/TGlobalEvent.md)

方法名

##### param1?

`string` \| `boolean` \| `Error`

参数1

##### param2?

`string` = `''`

参数2

#### Returns

`Promise`\<`void`\>

***

### watch()

> **watch**\<`T`, `TK`, `TR`\>(`name`, `cb`, `opt?`): () => `void`

Defined in: [lib/control.ts:340](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L340)

监视变动

#### Type Parameters

##### T

`T` *extends* `AbstractControl`

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

##### TR

`TR`

#### Parameters

##### name

`TK` \| (() => `TR`)

监视的属性或 prop 值

##### cb

(`val`, `old`) => `void` \| `Promise`\<`void`\>

回调

##### opt?

参数

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

() => `void`

lib/control/functions/buildComponents.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / buildComponents

# Function: buildComponents()

> **buildComponents**(`taskId`, `path`): `false` \| `Record`\<`string`, `any`\>

Defined in: [lib/control.ts:925](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L925)

初始化获取控件 component 定义（按 taskId 与 path 缓存，init 后执行）

## Parameters

### taskId

`string`

任务 id

### path

`string`

窗体或局部组件路径基准（包内路径），不以 / 结尾

## Returns

`false` \| `Record`\<`string`, `any`\>

lib/control/functions/clearComponents.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / clearComponents

# Function: clearComponents()

> **clearComponents**(`taskId`): `void`

Defined in: [lib/control.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L83)

清理任务的控件组件定义缓存

## Parameters

### taskId

`string`

任务 ID

## Returns

`void`

lib/control/functions/getControlInstance.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / getControlInstance

# Function: getControlInstance()

> **getControlInstance**(`el`): [`AbstractControl`](../classes/AbstractControl.md) \| `null`

Defined in: [lib/control.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L42)

按控件根 DOM 获取对应的活跃 AbstractControl 实例

## Parameters

### el

`HTMLElement`

控件根元素

## Returns

[`AbstractControl`](../classes/AbstractControl.md) \| `null`

控件实例或 null

lib/control/functions/hasRenderableSlotNodes.md
---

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

lib/control/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / init

# Function: init()

> **init**(`taskId`, `opt?`): `Promise`\<`number`\>

Defined in: [lib/control.ts:624](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L624)

任务创建过程中，需要对 control 进行先行初始化，并将样式表插入到实际的任务 DOM 中

## Parameters

### taskId

`string`

要处理的任务 ID

### opt?

#### progress?

(`loaded`, `total`, `path`) => `void` \| `Promise`\<`void`\>

控件加载进度

## Returns

`Promise`\<`number`\>

lib/control/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/control.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L72)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/control/functions/read.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / read

# Function: read()

> **read**(`blob`): `Promise`\<`false` \| [`TControlPackage`](../type-aliases/TControlPackage.md)\>

Defined in: [lib/control.ts:562](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L562)

将 cgc 文件 blob 转换为 control 对象

## Parameters

### blob

`Blob`

文件 blob

## Returns

`Promise`\<`false` \| [`TControlPackage`](../type-aliases/TControlPackage.md)\>

lib/control/functions/setSemanticMountHandler.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / setSemanticMountHandler

# Function: setSemanticMountHandler()

> **setSemanticMountHandler**(`handler`): `void`

Defined in: [lib/control.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L64)

**`Internal`**

注册语义控件挂载通知回调（供 automation 自动挂接保留命令使用）

## Parameters

### handler

((`taskId`) => `void`) \| `null`

回调或 null

## Returns

`void`

无返回值

lib/control/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/control

# lib/control

## Classes

- [AbstractControl](classes/AbstractControl.md)

## Interfaces

- [IAccordionBeforeChangeEvent](interfaces/IAccordionBeforeChangeEvent.md)
- [IAccordionChangedEvent](interfaces/IAccordionChangedEvent.md)
- [IArteditorImageItem](interfaces/IArteditorImageItem.md)
- [IArteditorParagraphItem](interfaces/IArteditorParagraphItem.md)
- [IBreadcrumbSelectEvent](interfaces/IBreadcrumbSelectEvent.md)
- [ICalendarSelectedEvent](interfaces/ICalendarSelectedEvent.md)
- [ICaptchaResultEvent](interfaces/ICaptchaResultEvent.md)
- [IChatAttachment](interfaces/IChatAttachment.md)
- [IChatAttachmentEvent](interfaces/IChatAttachmentEvent.md)
- [IChatContextMenuEvent](interfaces/IChatContextMenuEvent.md)
- [IChatInteraction](interfaces/IChatInteraction.md)
- [IChatInteractionCancelEvent](interfaces/IChatInteractionCancelEvent.md)
- [IChatInteractionField](interfaces/IChatInteractionField.md)
- [IChatInteractionOption](interfaces/IChatInteractionOption.md)
- [IChatInteractionSubmitEvent](interfaces/IChatInteractionSubmitEvent.md)
- [IChatLinkClickEvent](interfaces/IChatLinkClickEvent.md)
- [IChatMessage](interfaces/IChatMessage.md)
- [IChatMessageEvent](interfaces/IChatMessageEvent.md)
- [IChatPasteFilesEvent](interfaces/IChatPasteFilesEvent.md)
- [IChatProcess](interfaces/IChatProcess.md)
- [IChatProcessStep](interfaces/IChatProcessStep.md)
- [IChatSender](interfaces/IChatSender.md)
- [IChatSendEvent](interfaces/IChatSendEvent.md)
- [IChatSystemAction](interfaces/IChatSystemAction.md)
- [IChatSystemActionEvent](interfaces/IChatSystemActionEvent.md)
- [IChatToken](interfaces/IChatToken.md)
- [IChatToolCall](interfaces/IChatToolCall.md)
- [ICheckChangedEvent](interfaces/ICheckChangedEvent.md)
- [ICheckChangeEvent](interfaces/ICheckChangeEvent.md)
- [IChecklistAddEvent](interfaces/IChecklistAddEvent.md)
- [IChecklistItemclickedEvent](interfaces/IChecklistItemclickedEvent.md)
- [IChecklistRemoveEvent](interfaces/IChecklistRemoveEvent.md)
- [IColoristChangedEvent](interfaces/IColoristChangedEvent.md)
- [IControl](interfaces/IControl.md)
- [IControlConfig](interfaces/IControlConfig.md)
- [ICustomEvent](interfaces/ICustomEvent.md)
- [IDateChangedEvent](interfaces/IDateChangedEvent.md)
- [IDatepanelChangedEvent](interfaces/IDatepanelChangedEvent.md)
- [IDatepanelRangeEvent](interfaces/IDatepanelRangeEvent.md)
- [IDatepanelSelectedEvent](interfaces/IDatepanelSelectedEvent.md)
- [IDesktopDropEvent](interfaces/IDesktopDropEvent.md)
- [IDesktopItem](interfaces/IDesktopItem.md)
- [IDesktopLayoutEvent](interfaces/IDesktopLayoutEvent.md)
- [IDesktopOpenEvent](interfaces/IDesktopOpenEvent.md)
- [IDesktopOverflowEvent](interfaces/IDesktopOverflowEvent.md)
- [IDesktopPosition](interfaces/IDesktopPosition.md)
- [IDesktopSelectEvent](interfaces/IDesktopSelectEvent.md)
- [IFabricLayerchangeEvent](interfaces/IFabricLayerchangeEvent.md)
- [IFabricLayerlistchangeEvent](interfaces/IFabricLayerlistchangeEvent.md)
- [IFabricObjectchangeEvent](interfaces/IFabricObjectchangeEvent.md)
- [IFormCloseEvent](interfaces/IFormCloseEvent.md)
- [IFormMaxEvent](interfaces/IFormMaxEvent.md)
- [IFormMinEvent](interfaces/IFormMinEvent.md)
- [IGreatlistAddEvent](interfaces/IGreatlistAddEvent.md)
- [IGreatlistChangedEvent](interfaces/IGreatlistChangedEvent.md)
- [IGreatlistChangeEvent](interfaces/IGreatlistChangeEvent.md)
- [IGreatlistItemclickedEvent](interfaces/IGreatlistItemclickedEvent.md)
- [IGreatlistItemdblclickedEvent](interfaces/IGreatlistItemdblclickedEvent.md)
- [IGreatlistRemoveEvent](interfaces/IGreatlistRemoveEvent.md)
- [IGreatselectAddEvent](interfaces/IGreatselectAddEvent.md)
- [IGreatselectChangedEvent](interfaces/IGreatselectChangedEvent.md)
- [IGreatselectChangeEvent](interfaces/IGreatselectChangeEvent.md)
- [IGreatselectRemoveEvent](interfaces/IGreatselectRemoveEvent.md)
- [IIconviewDropEvent](interfaces/IIconviewDropEvent.md)
- [IIconviewItem](interfaces/IIconviewItem.md)
- [IIconviewItemclickedEvent](interfaces/IIconviewItemclickedEvent.md)
- [IIconviewOpenEvent](interfaces/IIconviewOpenEvent.md)
- [IIconviewSelectEvent](interfaces/IIconviewSelectEvent.md)
- [ILevelselectLevelEvent](interfaces/ILevelselectLevelEvent.md)
- [IListAddEvent](interfaces/IListAddEvent.md)
- [IListChangedEvent](interfaces/IListChangedEvent.md)
- [IListChangeEvent](interfaces/IListChangeEvent.md)
- [IListItemclickedEvent](interfaces/IListItemclickedEvent.md)
- [IListItemdblclickedEvent](interfaces/IListItemdblclickedEvent.md)
- [IListRemoveEvent](interfaces/IListRemoveEvent.md)
- [IMdeditorImageOptions](interfaces/IMdeditorImageOptions.md)
- [IMdeditorImguploadEvent](interfaces/IMdeditorImguploadEvent.md)
- [IMenulistItemCheckEvent](interfaces/IMenulistItemCheckEvent.md)
- [INavItemSelectEvent](interfaces/INavItemSelectEvent.md)
- [INumberBeforeChangeEvent](interfaces/INumberBeforeChangeEvent.md)
- [INumberMinMaxChangeEvent](interfaces/INumberMinMaxChangeEvent.md)
- [IObjviewerContextMenuEvent](interfaces/IObjviewerContextMenuEvent.md)
- [IObjviewerEdge](interfaces/IObjviewerEdge.md)
- [IObjviewerGroup](interfaces/IObjviewerGroup.md)
- [IObjviewerHoverEvent](interfaces/IObjviewerHoverEvent.md)
- [IObjviewerSelectEvent](interfaces/IObjviewerSelectEvent.md)
- [IPaletteChangedEvent](interfaces/IPaletteChangedEvent.md)
- [IPanelGoEvent](interfaces/IPanelGoEvent.md)
- [IPanelWentEvent](interfaces/IPanelWentEvent.md)
- [IPanzoomEditEvent](interfaces/IPanzoomEditEvent.md)
- [IPanzoomPoint](interfaces/IPanzoomPoint.md)
- [IPanzoomView](interfaces/IPanzoomView.md)
- [IPdfViewEvent](interfaces/IPdfViewEvent.md)
- [IRadioChangeEvent](interfaces/IRadioChangeEvent.md)
- [ISelectAddedEvent](interfaces/ISelectAddedEvent.md)
- [ISelectAddEvent](interfaces/ISelectAddEvent.md)
- [ISelectChangedEvent](interfaces/ISelectChangedEvent.md)
- [ISelectChangeEvent](interfaces/ISelectChangeEvent.md)
- [ISelectItemclickedEvent](interfaces/ISelectItemclickedEvent.md)
- [ISelectRemoteEvent](interfaces/ISelectRemoteEvent.md)
- [ISelectRemovedEvent](interfaces/ISelectRemovedEvent.md)
- [ISelectRemoveEvent](interfaces/ISelectRemoveEvent.md)
- [ISelectTagclickEvent](interfaces/ISelectTagclickEvent.md)
- [IStabChangeEvent](interfaces/IStabChangeEvent.md)
- [IStepClickedEvent](interfaces/IStepClickedEvent.md)
- [ISwitchChangeEvent](interfaces/ISwitchChangeEvent.md)
- [ITabChangedEvent](interfaces/ITabChangedEvent.md)
- [ITabChangeEvent](interfaces/ITabChangeEvent.md)
- [ITabCloseEvent](interfaces/ITabCloseEvent.md)
- [ITableSortEvent](interfaces/ITableSortEvent.md)
- [ITagDropEvent](interfaces/ITagDropEvent.md)
- [ITextBeforeChangeEvent](interfaces/ITextBeforeChangeEvent.md)
- [ITextMinMaxChangeEvent](interfaces/ITextMinMaxChangeEvent.md)
- [IUploaderRemoveEvent](interfaces/IUploaderRemoveEvent.md)

## Type Aliases

- [IArteditorItem](type-aliases/IArteditorItem.md)
- [TControlPackage](type-aliases/TControlPackage.md)
- [TDesktopLayoutReason](type-aliases/TDesktopLayoutReason.md)
- [TDesktopPositions](type-aliases/TDesktopPositions.md)
- [TIconBadgePosition](type-aliases/TIconBadgePosition.md)
- [TObjviewerStatus](type-aliases/TObjviewerStatus.md)

## Functions

- [buildComponents](functions/buildComponents.md)
- [clearComponents](functions/clearComponents.md)
- [getControlInstance](functions/getControlInstance.md)
- [hasRenderableSlotNodes](functions/hasRenderableSlotNodes.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [read](functions/read.md)
- [setSemanticMountHandler](functions/setSemanticMountHandler.md)

lib/control/interfaces/IAccordionBeforeChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IAccordionBeforeChangeEvent

# Interface: IAccordionBeforeChangeEvent

Defined in: [lib/control.ts:1979](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1979)

用户切换折叠面板前的可取消事件

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1980](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1980)

#### expanded

> **expanded**: `boolean`

被操作项是否展开

#### name

> **name**: `string`

被操作项的标识

#### value

> **value**: `string`[]

切换后的展开项

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IAccordionChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IAccordionChangedEvent

# Interface: IAccordionChangedEvent

Defined in: [lib/control.ts:1991](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1991)

用户切换折叠面板后的通知

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1992](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1992)

#### expanded

> **expanded**: `boolean`

被操作项是否展开

#### name

> **name**: `string`

被操作项的标识

#### value

> **value**: `string`[]

切换后的展开项

lib/control/interfaces/IArteditorImageItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IArteditorImageItem

# Interface: IArteditorImageItem

Defined in: [lib/control.ts:2015](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2015)

文章编辑器图片项

## Properties

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/control.ts:2018](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2018)

***

### type

> **type**: `"img"`

Defined in: [lib/control.ts:2016](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2016)

***

### value

> **value**: `string`

Defined in: [lib/control.ts:2017](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2017)

lib/control/interfaces/IArteditorParagraphItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IArteditorParagraphItem

# Interface: IArteditorParagraphItem

Defined in: [lib/control.ts:2005](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2005)

文章编辑器段落项；正文支持简单行内 Markdown（加粗、倾斜、链接）

## Properties

### b?

> `optional` **b?**: `boolean`

Defined in: [lib/control.ts:2009](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2009)

整段加粗

***

### i?

> `optional` **i?**: `boolean`

Defined in: [lib/control.ts:2011](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2011)

整段倾斜

***

### type

> **type**: `"p"`

Defined in: [lib/control.ts:2006](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2006)

***

### value

> **value**: `string`

Defined in: [lib/control.ts:2007](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2007)

lib/control/interfaces/IBreadcrumbSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IBreadcrumbSelectEvent

# Interface: IBreadcrumbSelectEvent

Defined in: [lib/control.ts:1628](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1628)

面包屑历史层级的激活通知，不包含自动跳转行为

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1629](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1629)

#### index

> **index**: `number`

当前显示顺序中的零起始索引

#### name

> **name**: `string`

层级标识，未设置 name 时为 label

lib/control/interfaces/ICalendarSelectedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ICalendarSelectedEvent

# Interface: ICalendarSelectedEvent

Defined in: [lib/control.ts:1192](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1192)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1193](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1193)

#### date

> **date**: `string`

#### month

> **month**: `string`

#### type

> **type**: `"click"` \| `"default"`

#### value

> **value**: `string`

#### year

> **year**: `string`

lib/control/interfaces/ICaptchaResultEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ICaptchaResultEvent

# Interface: ICaptchaResultEvent

Defined in: [lib/control.ts:1341](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1341)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1342](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1342)

#### result

> **result**: `number`

#### token

> **token**: `string`

lib/control/interfaces/IChatAttachmentEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachmentEvent

# Interface: IChatAttachmentEvent

Defined in: [lib/control.ts:2272](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2272)

聊天附件点击/移除事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2273](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2273)

#### attachment

> **attachment**: [`IChatAttachment`](IChatAttachment.md)

#### index

> **index**: `number`

#### message?

> `optional` **message?**: [`IChatMessage`](IChatMessage.md)

lib/control/interfaces/IChatAttachment.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachment

# Interface: IChatAttachment

Defined in: [lib/control.ts:2039](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2039)

聊天附件/图片项（发送前预览与发送后展示共用）

## Properties

### id

> **id**: `string`

Defined in: [lib/control.ts:2041](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2041)

唯一标识

***

### name

> **name**: `string`

Defined in: [lib/control.ts:2045](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2045)

文件或图片展示名称

***

### size?

> `optional` **size?**: `number`

Defined in: [lib/control.ts:2049](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2049)

可选文件字节大小

***

### status?

> `optional` **status?**: `"error"` \| `"uploading"` \| `"ready"`

Defined in: [lib/control.ts:2051](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2051)

可选上传状态

***

### type

> **type**: `"image"` \| `"file"`

Defined in: [lib/control.ts:2043](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2043)

附件类型：image 图片、file 普通文件

***

### url?

> `optional` **url?**: `string`

Defined in: [lib/control.ts:2047](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2047)

资源地址（图片地址或文件链接）

lib/control/interfaces/IChatContextMenuEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatContextMenuEvent

# Interface: IChatContextMenuEvent

Defined in: [lib/control.ts:2281](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2281)

聊天消息右键事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2282](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2282)

#### clientX

> **clientX**: `number`

#### clientY

> **clientY**: `number`

#### event

> **event**: `PointerEvent`

#### message

> **message**: [`IChatMessage`](IChatMessage.md)

#### selectedText

> **selectedText**: `string`

lib/control/interfaces/IChatInteractionCancelEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionCancelEvent

# Interface: IChatInteractionCancelEvent

Defined in: [lib/control.ts:2321](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2321)

聊天底部内联交互卡片取消/拒绝事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2322](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2322)

#### interaction

> **interaction**: [`IChatInteraction`](IChatInteraction.md)

lib/control/interfaces/IChatInteractionField.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionField

# Interface: IChatInteractionField

Defined in: [lib/control.ts:2136](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2136)

聊天底部内联交互卡片的单个输入或选择字段

## Properties

### allowCustom?

> `optional` **allowCustom?**: `boolean`

Defined in: [lib/control.ts:2148](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2148)

单选或多选是否附带“其他”自定义文本输入

***

### defaultValue?

> `optional` **defaultValue?**: `string` \| `string`[]

Defined in: [lib/control.ts:2154](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2154)

默认值（单选/文本为 string，多选为 string[]）

***

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/control.ts:2144](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2144)

可选辅助说明

***

### key

> **key**: `string`

Defined in: [lib/control.ts:2138](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2138)

字段提交键

***

### label

> **label**: `string`

Defined in: [lib/control.ts:2140](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2140)

问题或字段标题

***

### options?

> `optional` **options?**: [`IChatInteractionOption`](IChatInteractionOption.md)[]

Defined in: [lib/control.ts:2146](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2146)

单选或多选候选列表

***

### placeholder?

> `optional` **placeholder?**: `string`

Defined in: [lib/control.ts:2150](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2150)

输入框或自定义项占位提示

***

### required?

> `optional` **required?**: `boolean`

Defined in: [lib/control.ts:2152](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2152)

是否必填，默认 false

***

### type

> **type**: `"textarea"` \| `"text"` \| `"radio"` \| `"checkbox"`

Defined in: [lib/control.ts:2142](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2142)

控件形态：radio 单选、checkbox 多选、text 单行文本、textarea 多行文本

lib/control/interfaces/IChatInteraction.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteraction

# Interface: IChatInteraction

Defined in: [lib/control.ts:2158](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2158)

聊天底部内联交互卡片（用于 ai-danger 确认、业务审批及 AI 单选/多选/输入提问，紧贴输入框上方不遮挡主界面）

## Properties

### cancellable?

> `optional` **cancellable?**: `boolean`

Defined in: [lib/control.ts:2180](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2180)

是否允许取消或拒绝，默认 true

***

### cancelText?

> `optional` **cancelText?**: `string`

Defined in: [lib/control.ts:2178](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2178)

取消或拒绝按钮文案，缺省使用内置多语言文案

***

### confirmText?

> `optional` **confirmText?**: `string`

Defined in: [lib/control.ts:2176](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2176)

确认或提交按钮文案，缺省使用内置多语言文案

***

### danger?

> `optional` **danger?**: `boolean`

Defined in: [lib/control.ts:2170](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2170)

是否标记为高危确认（使用危险语义色边框与按钮）

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2184](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2184)

透传给事件的自定义业务数据

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/control.ts:2168](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2168)

可选说明或风险提示文案

***

### fields?

> `optional` **fields?**: [`IChatInteractionField`](IChatInteractionField.md)[]

Defined in: [lib/control.ts:2174](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2174)

kind='form' 时的交互字段列表

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2160](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2160)

唯一交互 ID，变更时重置内部表单草稿

***

### kind

> **kind**: `"form"` \| `"confirm"`

Defined in: [lib/control.ts:2162](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2162)

交互形态：confirm 确认/审批、form 提问/选择/输入

***

### layout?

> `optional` **layout?**: `"step"` \| `"all"`

Defined in: [lib/control.ts:2164](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2164)

多字段展示模式：step 分步上一题/下一题（默认，仅 1 题时自动直显）、all 全部平铺展开

***

### meta?

> `optional` **meta?**: `object`[]

Defined in: [lib/control.ts:2172](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2172)

可选只读元信息摘要行（如目标控件、动作、关键参数）

#### label

> **label**: `string`

#### value

> **value**: `string`

***

### submitting?

> `optional` **submitting?**: `boolean`

Defined in: [lib/control.ts:2182](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2182)

是否提交中（禁用操作按钮防重）

***

### title

> **title**: `string`

Defined in: [lib/control.ts:2166](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2166)

卡片标题

lib/control/interfaces/IChatInteractionOption.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionOption

# Interface: IChatInteractionOption

Defined in: [lib/control.ts:2124](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2124)

聊天底部内联交互卡片的候选选项

## Properties

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/control.ts:2130](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2130)

可选辅助说明

***

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/control.ts:2132](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2132)

是否禁用

***

### label

> **label**: `string`

Defined in: [lib/control.ts:2128](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2128)

选项展示文本

***

### value

> **value**: `string`

Defined in: [lib/control.ts:2126](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2126)

选项提交值

lib/control/interfaces/IChatInteractionSubmitEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionSubmitEvent

# Interface: IChatInteractionSubmitEvent

Defined in: [lib/control.ts:2310](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2310)

聊天底部内联交互卡片提交事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2311](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2311)

#### confirmed

> **confirmed**: `boolean`

kind='confirm' 确认通过时为 true；kind='form' 提交成功时同样为 true

#### interaction

> **interaction**: [`IChatInteraction`](IChatInteraction.md)

#### values

> **values**: `Record`\<`string`, `string` \| `string`[]\>

各字段键到最终提交值的映射（confirm 形态为空对象）

lib/control/interfaces/IChatLinkClickEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatLinkClickEvent

# Interface: IChatLinkClickEvent

Defined in: [lib/control.ts:2292](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2292)

聊天正文链接点击事件（可调用 preventDefault 拦截以执行应用内跳转）

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2293](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2293)

#### event

> **event**: `MouseEvent`

#### href

> **href**: `string`

#### message

> **message**: [`IChatMessage`](IChatMessage.md)

#### target

> **target**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IChatMessageEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatMessageEvent

# Interface: IChatMessageEvent

Defined in: [lib/control.ts:2257](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2257)

聊天消息交互事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2258](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2258)

#### message

> **message**: [`IChatMessage`](IChatMessage.md)

lib/control/interfaces/IChatMessage.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatMessage

# Interface: IChatMessage

Defined in: [lib/control.ts:2188](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2188)

通用聊天消息项（覆盖人-人 IM、AI 对话与 AI 转人工混排）

## Properties

### actions?

> `optional` **actions?**: [`IChatSystemAction`](IChatSystemAction.md)[]

Defined in: [lib/control.ts:2237](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2237)

居中系统消息的行内动作

***

### attachments?

> `optional` **attachments?**: [`IChatAttachment`](IChatAttachment.md)[]

Defined in: [lib/control.ts:2212](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2212)

附带图片与文件附件列表

***

### collapsible?

> `optional` **collapsible?**: `boolean`

Defined in: [lib/control.ts:2214](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2214)

单条覆写是否允许超长自动折叠

***

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2198](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2198)

消息正文或 Markdown

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2241](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2241)

已格式化的成本文本

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2245](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2245)

透传给业务插槽或事件的自定义扩展数据

***

### error?

> `optional` **error?**: `object`

Defined in: [lib/control.ts:2227](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2227)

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

Defined in: [lib/control.ts:2190](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2190)

稳定唯一消息 ID

***

### incomplete?

> `optional` **incomplete?**: `object`

Defined in: [lib/control.ts:2222](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2222)

上游非正常结束/截断提示标签

#### label

> **label**: `string`

#### type?

> `optional` **type?**: `"danger"` \| `"info"` \| `"warning"`

***

### process?

> `optional` **process?**: [`IChatProcess`](IChatProcess.md)

Defined in: [lib/control.ts:2220](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2220)

聚合过程块数据（type='process' 时使用）

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2216](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2216)

附着思考过程文本

***

### requestId?

> `optional` **requestId?**: `string`

Defined in: [lib/control.ts:2243](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2243)

请求追踪 ID

***

### sender?

> `optional` **sender?**: [`IChatSender`](IChatSender.md)

Defined in: [lib/control.ts:2202](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2202)

发送方信息

***

### showAvatar?

> `optional` **showAvatar?**: `boolean`

Defined in: [lib/control.ts:2204](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2204)

单条覆写是否显示头像

***

### showName?

> `optional` **showName?**: `boolean`

Defined in: [lib/control.ts:2206](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2206)

单条覆写是否显示昵称

***

### side

> **side**: `"center"` \| `"self"` \| `"peer"`

Defined in: [lib/control.ts:2192](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2192)

排列侧：self 右侧本人、peer 左侧对方/AI、center 居中系统提示

***

### status?

> `optional` **status?**: `"sending"` \| `"sent"` \| `"failed"`

Defined in: [lib/control.ts:2210](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2210)

消息发送状态：sending 发送中、sent 已发送、failed 发送失败

***

### streaming?

> `optional` **streaming?**: `boolean`

Defined in: [lib/control.ts:2200](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2200)

是否正在流式输出中（开启后自动节流 Markdown 渲染并显示流式光标）

***

### time?

> `optional` **time?**: `string` \| `number`

Defined in: [lib/control.ts:2208](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2208)

发送时间（Unix 秒时间戳或已格式化字符串）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2239](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2239)

Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2218](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2218)

关联工具调用列表

***

### type?

> `optional` **type?**: `"error"` \| `"system"` \| `"text"` \| `"reasoning"` \| `"tool"` \| `"markdown"` \| `"process"` \| `"custom"`

Defined in: [lib/control.ts:2194](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2194)

内容类型：text 纯文本、markdown 富文本、system 系统消息、tool 工具调用块、reasoning 独立思考块、process 聚合过程块、error 错误诊断、custom 业务自定义插槽

***

### variant?

> `optional` **variant?**: `"flat"` \| `"bubble"`

Defined in: [lib/control.ts:2196](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2196)

单条展示形态覆写：bubble 气泡、flat 无气泡宽幅

lib/control/interfaces/IChatPasteFilesEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatPasteFilesEvent

# Interface: IChatPasteFilesEvent

Defined in: [lib/control.ts:2302](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2302)

聊天输入区粘贴/拖入/选择文件事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2303](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2303)

#### files

> **files**: `File`[]

#### source?

> `optional` **source?**: `"select"` \| `"drop"` \| `"paste"`

lib/control/interfaces/IChatProcess.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcess

# Interface: IChatProcess

Defined in: [lib/control.ts:2112](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2112)

聊天聚合过程块（将同一回合正文前的思考与多步工具调用折叠为一个可展开区块）

## Properties

### duration?

> `optional` **duration?**: `string`

Defined in: [lib/control.ts:2118](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2118)

可选耗时展示文案（如 3.2s）

***

### status?

> `optional` **status?**: `"error"` \| `"done"` \| `"running"`

Defined in: [lib/control.ts:2116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2116)

运行状态：running 进行中（默认展开）、done 已完成（默认折叠）、error 异常

***

### steps

> **steps**: [`IChatProcessStep`](IChatProcessStep.md)[]

Defined in: [lib/control.ts:2120](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2120)

按时序排列的思考与工具步骤

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/control.ts:2114](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2114)

可选标题覆写

lib/control/interfaces/IChatProcessStep.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcessStep

# Interface: IChatProcessStep

Defined in: [lib/control.ts:2096](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2096)

聊天消息流过程步骤项（思考过程或工具调用）

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2102](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2102)

reasoning 类型的思考文本

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2098](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2098)

步骤唯一标识

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2106](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2106)

可选附着思考过程（兼容 tool 步自带前置思考）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2108](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2108)

该步 Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2104](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2104)

tool 类型的工具调用列表

***

### type

> **type**: `"reasoning"` \| `"tool"`

Defined in: [lib/control.ts:2100](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2100)

步骤类型：reasoning 思考片段、tool 工具调用

lib/control/interfaces/IChatSender.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatSender

# Interface: IChatSender

Defined in: [lib/control.ts:2027](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2027)

聊天发送方信息

## Properties

### avatar?

> `optional` **avatar?**: `string`

Defined in: [lib/control.ts:2031](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2031)

头像地址，缺省且展示头像时回退首字头像

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/control.ts:2029](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2029)

发送方名称

***

### tag?

> `optional` **tag?**: `string`

Defined in: [lib/control.ts:2033](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2033)

角色徽标文案，如 AI、客服

***

### tagType?

> `optional` **tagType?**: `"default"` \| `"danger"` \| `"primary"` \| `"info"` \| `"warning"` \| `"cg"`

Defined in: [lib/control.ts:2035](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2035)

角色徽标语义色

lib/control/interfaces/IChatSendEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatSendEvent

# Interface: IChatSendEvent

Defined in: [lib/control.ts:2249](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2249)

聊天发送事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2250](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2250)

#### attachments

> **attachments**: [`IChatAttachment`](IChatAttachment.md)[]

#### text

> **text**: `string`

lib/control/interfaces/IChatSystemActionEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatSystemActionEvent

# Interface: IChatSystemActionEvent

Defined in: [lib/control.ts:2264](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2264)

居中系统消息动作点击事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2265](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2265)

#### action

> **action**: `string`

#### message

> **message**: [`IChatMessage`](IChatMessage.md)

lib/control/interfaces/IChatSystemAction.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatSystemAction

# Interface: IChatSystemAction

Defined in: [lib/control.ts:2090](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2090)

居中系统消息的行内操作按钮（如撤回后“重新编辑”）

## Properties

### key

> **key**: `string`

Defined in: [lib/control.ts:2091](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2091)

***

### label

> **label**: `string`

Defined in: [lib/control.ts:2092](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2092)

lib/control/interfaces/IChatToken.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatToken

# Interface: IChatToken

Defined in: [lib/control.ts:2055](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2055)

聊天 Token 消耗统计

## Properties

### cache?

> `optional` **cache?**: `number`

Defined in: [lib/control.ts:2057](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2057)

***

### input?

> `optional` **input?**: `number`

Defined in: [lib/control.ts:2056](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2056)

***

### output?

> `optional` **output?**: `number`

Defined in: [lib/control.ts:2058](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2058)

***

### reasoning?

> `optional` **reasoning?**: `number`

Defined in: [lib/control.ts:2059](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2059)

***

### total?

> `optional` **total?**: `number`

Defined in: [lib/control.ts:2060](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2060)

lib/control/interfaces/IChatToolCall.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatToolCall

# Interface: IChatToolCall

Defined in: [lib/control.ts:2064](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2064)

聊天工具调用配对项（合并提交参数与返回结果）

## Properties

### builtin?

> `optional` **builtin?**: `boolean`

Defined in: [lib/control.ts:2080](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2080)

是否为无单独返回结果的内置工具

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2086](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2086)

已格式化的成本文本（如 $0.0003）

***

### display?

> `optional` **display?**: `string`

Defined in: [lib/control.ts:2070](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2070)

面向终端用户的简洁展示名（compact 模式优先）

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2066](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2066)

唯一调用 ID（如 call_id）

***

### input?

> `optional` **input?**: `string`

Defined in: [lib/control.ts:2076](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2076)

提交参数原文或 JSON 字符串

***

### name

> **name**: `string`

Defined in: [lib/control.ts:2068](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2068)

工具名称

***

### output?

> `optional` **output?**: `string`

Defined in: [lib/control.ts:2078](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2078)

返回结果原文或 JSON 字符串

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2082](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2082)

可选附着于该工具步前的思考过程

***

### status?

> `optional` **status?**: `"error"` \| `"waiting"` \| `"done"` \| `"running"` \| `"incomplete"` \| `"builtin"`

Defined in: [lib/control.ts:2074](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2074)

状态：running 执行中、waiting 等待回传、done 已完成、error 调用失败、incomplete 未返回、builtin 内置工具

***

### summary?

> `optional` **summary?**: `string`

Defined in: [lib/control.ts:2072](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2072)

标题栏一行参数摘要（如 locator/list (dc=cn)）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2084](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2084)

该工具步的 Token 统计

lib/control/interfaces/ICheckChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ICheckChangedEvent

# Interface: ICheckChangedEvent

Defined in: [lib/control.ts:1130](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1130)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1131](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1131)

#### indeterminate

> **indeterminate**: `boolean`

#### name

> **name**: `string`

#### value

> **value**: `boolean`

lib/control/interfaces/ICheckChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ICheckChangeEvent

# Interface: ICheckChangeEvent

Defined in: [lib/control.ts:1122](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1122)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1123](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1123)

#### indeterminate

> **indeterminate**: `boolean`

#### name

> **name**: `string`

#### value

> **value**: `boolean`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IChecklistAddEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChecklistAddEvent

# Interface: IChecklistAddEvent

Defined in: [lib/control.ts:1566](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1566)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1567](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1567)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IChecklistItemclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChecklistItemclickedEvent

# Interface: IChecklistItemclickedEvent

Defined in: [lib/control.ts:1573](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1573)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1574](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1574)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `string`

lib/control/interfaces/IChecklistRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChecklistRemoveEvent

# Interface: IChecklistRemoveEvent

Defined in: [lib/control.ts:1559](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1559)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1560](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1560)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IColoristChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IColoristChangedEvent

# Interface: IColoristChangedEvent

Defined in: [lib/control.ts:1698](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1698)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1699](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1699)

#### hsl?

> `optional` **hsl?**: `object`

对象

##### hsl.a

> **a**: `number`

##### hsl.h

> **h**: `number`

##### hsl.l

> **l**: `number`

##### hsl.s

> **s**: `number`

#### rgb?

> `optional` **rgb?**: `object`

##### rgb.a

> **a**: `number`

##### rgb.b

> **b**: `number`

##### rgb.g

> **g**: `number`

##### rgb.r

> **r**: `number`

#### value

> **value**: `string`

颜色值

lib/control/interfaces/IControlConfig.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IControlConfig

# Interface: IControlConfig

Defined in: [lib/control.ts:1079](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1079)

控件文件包的 config

## Properties

### author

> **author**: `string`

Defined in: [lib/control.ts:1083](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1083)

***

### code

> **code**: `string`

Defined in: [lib/control.ts:1086](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1086)

不带扩展名，系统会在末尾添加 .js

***

### controls?

> `optional` **controls?**: `string`[]

Defined in: [lib/control.ts:1095](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1095)

依赖的其他控件包路径（自动去重加载，支持绝对路径或相对当前控件包路径）

***

### layout

> **layout**: `string`

Defined in: [lib/control.ts:1088](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1088)

不带扩展名，系统会在末尾添加 .html

***

### modules?

> `optional` **modules?**: `string`[]

Defined in: [lib/control.ts:1093](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1093)

要提前加载的库名

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1080](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1080)

***

### style

> **style**: `string`

Defined in: [lib/control.ts:1090](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1090)

不带扩展名，系统会在末尾添加 .css

***

### ver

> **ver**: `number`

Defined in: [lib/control.ts:1081](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1081)

***

### version

> **version**: `string`

Defined in: [lib/control.ts:1082](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1082)

lib/control/interfaces/IControl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IControl

# Interface: IControl

Defined in: [lib/control.ts:1099](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1099)

控件对象

## Properties

### config

> **config**: [`IControlConfig`](IControlConfig.md)

Defined in: [lib/control.ts:1102](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1102)

控件对象配置文件

***

### files

> **files**: `Record`\<`string`, `Blob` \| `string`\>

Defined in: [lib/control.ts:1104](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1104)

所有已加载的文件内容

***

### type

> **type**: `"control"`

Defined in: [lib/control.ts:1100](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1100)

lib/control/interfaces/ICustomEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ICustomEvent

# Interface: ICustomEvent

Defined in: [lib/control.ts:1115](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1115)

Custom Event

## Extended by

- [`ICheckChangeEvent`](ICheckChangeEvent.md)
- [`INumberBeforeChangeEvent`](INumberBeforeChangeEvent.md)
- [`INumberMinMaxChangeEvent`](INumberMinMaxChangeEvent.md)
- [`ITextBeforeChangeEvent`](ITextBeforeChangeEvent.md)
- [`ITextMinMaxChangeEvent`](ITextMinMaxChangeEvent.md)
- [`IMenulistItemCheckEvent`](IMenulistItemCheckEvent.md)
- [`IDatepanelRangeEvent`](IDatepanelRangeEvent.md)
- [`IFormCloseEvent`](IFormCloseEvent.md)
- [`IGreatlistChangeEvent`](IGreatlistChangeEvent.md)
- [`IGreatlistRemoveEvent`](IGreatlistRemoveEvent.md)
- [`IGreatlistAddEvent`](IGreatlistAddEvent.md)
- [`IGreatselectChangeEvent`](IGreatselectChangeEvent.md)
- [`IGreatselectRemoveEvent`](IGreatselectRemoveEvent.md)
- [`IGreatselectAddEvent`](IGreatselectAddEvent.md)
- [`IUploaderRemoveEvent`](IUploaderRemoveEvent.md)
- [`IChecklistRemoveEvent`](IChecklistRemoveEvent.md)
- [`IChecklistAddEvent`](IChecklistAddEvent.md)
- [`IListChangeEvent`](IListChangeEvent.md)
- [`IListRemoveEvent`](IListRemoveEvent.md)
- [`IListAddEvent`](IListAddEvent.md)
- [`INavItemSelectEvent`](INavItemSelectEvent.md)
- [`IPanelGoEvent`](IPanelGoEvent.md)
- [`IRadioChangeEvent`](IRadioChangeEvent.md)
- [`ISelectAddEvent`](ISelectAddEvent.md)
- [`ISelectRemoveEvent`](ISelectRemoveEvent.md)
- [`ISelectChangeEvent`](ISelectChangeEvent.md)
- [`IStabChangeEvent`](IStabChangeEvent.md)
- [`ISwitchChangeEvent`](ISwitchChangeEvent.md)
- [`ITabChangeEvent`](ITabChangeEvent.md)
- [`ITabCloseEvent`](ITabCloseEvent.md)
- [`ITableSortEvent`](ITableSortEvent.md)
- [`IAccordionBeforeChangeEvent`](IAccordionBeforeChangeEvent.md)
- [`IChatLinkClickEvent`](IChatLinkClickEvent.md)
- [`IFormDialogSelectEvent`](../../form/interfaces/IFormDialogSelectEvent.md)
- [`IFormPromptSelectEvent`](../../form/interfaces/IFormPromptSelectEvent.md)

## Properties

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

lib/control/interfaces/IDateChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDateChangedEvent

# Interface: IDateChangedEvent

Defined in: [lib/control.ts:1183](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1183)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1184](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1184)

#### before?

> `optional` **before?**: `number`

#### value?

> `optional` **value?**: `number`

lib/control/interfaces/IDatepanelChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDatepanelChangedEvent

# Interface: IDatepanelChangedEvent

Defined in: [lib/control.ts:1211](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1211)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1212](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1212)

#### before?

> `optional` **before?**: `number`

#### value?

> `optional` **value?**: `number`

lib/control/interfaces/IDatepanelRangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDatepanelRangeEvent

# Interface: IDatepanelRangeEvent

Defined in: [lib/control.ts:1204](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1204)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1205](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1205)

#### end

> **end**: `number`

#### start

> **start**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IDatepanelSelectedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDatepanelSelectedEvent

# Interface: IDatepanelSelectedEvent

Defined in: [lib/control.ts:1218](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1218)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1219](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1219)

#### date

> **date**: `number`

#### day

> **day**: `number`

#### month

> **month**: `number`

#### str

> **str**: `string`

#### time

> **time**: `number`

#### year

> **year**: `number`

lib/control/interfaces/IDesktopDropEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopDropEvent

# Interface: IDesktopDropEvent

Defined in: [lib/control.ts:1526](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1526)

文件拖入桌面或目录，文件操作由应用决定

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1527](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1527)

#### event?

> `optional` **event?**: `PointerEvent`

原始松手指针事件，可读取 Ctrl/Shift/Alt；Pointer.js 1.8.0 起提供

#### from

> **from**: `object`[]

#### position

> **position**: [`IDesktopPosition`](IDesktopPosition.md)

#### self

> **self**: `boolean`

#### to

> **to**: [`IDesktopItem`](IDesktopItem.md) \| `null`

lib/control/interfaces/IDesktopItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopItem

# Interface: IDesktopItem

Defined in: [lib/control.ts:1465](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1465)

桌面图标；位置和选择使用稳定 ID，不依赖数据顺序

## Properties

### badge?

> `optional` **badge?**: `string`

Defined in: [lib/control.ts:1470](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1470)

图标角标：内置 'link'（快捷方式箭头）或图片 URL/Data URL

***

### badgePosition?

> `optional` **badgePosition?**: [`TIconBadgePosition`](../type-aliases/TIconBadgePosition.md)

Defined in: [lib/control.ts:1472](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1472)

单项角标位置，缺省沿用控件 badgePosition

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/control.ts:1468](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1468)

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1466](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1466)

***

### locked?

> `optional` **locked?**: `boolean`

Defined in: [lib/control.ts:1478](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1478)

禁止用户拖动；区域变化时仍可自动调整位置

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1467](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1467)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/control.ts:1474](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1474)

通用文件拖拽路径，由应用解释和执行操作

***

### type?

> `optional` **type?**: `0` \| `1`

Defined in: [lib/control.ts:1476](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1476)

0: 文件夹，1: 文件

lib/control/interfaces/IDesktopLayoutEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopLayoutEvent

# Interface: IDesktopLayoutEvent

Defined in: [lib/control.ts:1508](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1508)

自动重排或用户拖动完成后的布局快照

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1509](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1509)

#### overflow

> **overflow**: `string`[]

#### positions

> **positions**: [`TDesktopPositions`](../type-aliases/TDesktopPositions.md)

#### preferredPositions

> **preferredPositions**: [`TDesktopPositions`](../type-aliases/TDesktopPositions.md)

持久化位置，窗口临时缩小时不被覆盖

#### reason

> **reason**: [`TDesktopLayoutReason`](../type-aliases/TDesktopLayoutReason.md)

lib/control/interfaces/IDesktopOpenEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopOpenEvent

# Interface: IDesktopOpenEvent

Defined in: [lib/control.ts:1501](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1501)

双击、Enter 或溢出菜单请求打开图标

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1502](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1502)

#### value

> **value**: `string`[]

lib/control/interfaces/IDesktopOverflowEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopOverflowEvent

# Interface: IDesktopOverflowEvent

Defined in: [lib/control.ts:1519](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1519)

未放入区域的图标 ID 发生变化；数据和已有位置仍保留

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1520](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1520)

#### value

> **value**: `string`[]

lib/control/interfaces/IDesktopPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopPosition

# Interface: IDesktopPosition

Defined in: [lib/control.ts:1482](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1482)

相对控件内边缘的物理像素坐标，RTL 下也不镜像

## Properties

### x

> **x**: `number`

Defined in: [lib/control.ts:1483](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1483)

***

### y

> **y**: `number`

Defined in: [lib/control.ts:1484](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1484)

lib/control/interfaces/IDesktopSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopSelectEvent

# Interface: IDesktopSelectEvent

Defined in: [lib/control.ts:1494](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1494)

用户选择完成后的通知，属性同步不触发

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1495](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1495)

#### value

> **value**: `string`[]

lib/control/interfaces/IFabricLayerchangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFabricLayerchangeEvent

# Interface: IFabricLayerchangeEvent

Defined in: [lib/control.ts:1870](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1870)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1871](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1871)

#### next

> **next**: `string`[]

图层变更后的 name 属性值数组

#### prev

> **prev**: `string`[]

图层变更前的 name 属性值数组

lib/control/interfaces/IFabricLayerlistchangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFabricLayerlistchangeEvent

# Interface: IFabricLayerlistchangeEvent

Defined in: [lib/control.ts:1879](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1879)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1880](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1880)

#### names

> **names**: `string`[]

涉及的图层/文件夹 name 列表

#### type

> **type**: `"add"` \| `"move"` \| `"remove"` \| `"rename"` \| `"visible"` \| `"locked"`

变更类型：add 新增、remove 移除、rename 重命名、visible 可见性、locked 锁定状态、move 移动位置

#### value?

> `optional` **value?**: `string` \| `boolean`

rename 时为新显示名称；visible 时为新可见状态（true 表示可见）；locked 时为新锁定状态

lib/control/interfaces/IFabricObjectchangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFabricObjectchangeEvent

# Interface: IFabricObjectchangeEvent

Defined in: [lib/control.ts:1890](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1890)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1891](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1891)

#### angle

> **angle**: `number`

#### height

> **height**: `number`

#### left

> **left**: `number`

#### name

> **name**: `string`

发生变换的对象 name

#### scaleX

> **scaleX**: `number`

#### scaleY

> **scaleY**: `number`

#### top

> **top**: `number`

#### width

> **width**: `number`

lib/control/interfaces/IFormCloseEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFormCloseEvent

# Interface: IFormCloseEvent

Defined in: [lib/control.ts:1231](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1231)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1232](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1232)

#### event

> **event**: `MouseEvent` \| `null`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IFormMaxEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFormMaxEvent

# Interface: IFormMaxEvent

Defined in: [lib/control.ts:1237](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1237)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1238](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1238)

#### action

> **action**: `"click"` \| `"move"`

#### event

> **event**: `MouseEvent` \| `TouchEvent` \| `null`

#### history

> **history**: \{ `height`: `number`; `left`: `number`; `top`: `number`; `width`: `number`; \} \| `null`

最大化之前的窗体位置

#### max

> **max**: `boolean`

当前是否时最大化状态

lib/control/interfaces/IFormMinEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IFormMinEvent

# Interface: IFormMinEvent

Defined in: [lib/control.ts:1253](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1253)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1254](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1254)

#### action

> **action**: `"click"` \| `"method"`

#### event

> **event**: `MouseEvent` \| `TouchEvent` \| `null`

#### history

> **history**: \{ `height`: `number`; `left`: `number`; `top`: `number`; `width`: `number`; \} \| `null`

最小化之前的窗体位置

#### min

> **min**: `boolean`

当前是否时最小化状态

lib/control/interfaces/IGreatlistAddEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistAddEvent

# Interface: IGreatlistAddEvent

Defined in: [lib/control.ts:1290](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1290)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1291](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1291)

#### index

> **index**: `number`

#### value

> **value**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IGreatlistChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistChangedEvent

# Interface: IGreatlistChangedEvent

Defined in: [lib/control.ts:1277](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1277)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1278](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1278)

#### value

> **value**: `number`[]

lib/control/interfaces/IGreatlistChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistChangeEvent

# Interface: IGreatlistChangeEvent

Defined in: [lib/control.ts:1271](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1271)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1272](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1272)

#### value

> **value**: `number`[]

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IGreatlistItemclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistItemclickedEvent

# Interface: IGreatlistItemclickedEvent

Defined in: [lib/control.ts:1297](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1297)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1298](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1298)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `number`

lib/control/interfaces/IGreatlistItemdblclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistItemdblclickedEvent

# Interface: IGreatlistItemdblclickedEvent

Defined in: [lib/control.ts:1305](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1305)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1306](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1306)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `number`

lib/control/interfaces/IGreatlistRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatlistRemoveEvent

# Interface: IGreatlistRemoveEvent

Defined in: [lib/control.ts:1283](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1283)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1284](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1284)

#### index

> **index**: `number`

#### value

> **value**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IGreatselectAddEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatselectAddEvent

# Interface: IGreatselectAddEvent

Defined in: [lib/control.ts:1333](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1333)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1334](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1334)

#### value

> **value**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IGreatselectChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatselectChangedEvent

# Interface: IGreatselectChangedEvent

Defined in: [lib/control.ts:1321](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1321)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1322](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1322)

#### value

> **value**: `number`[]

lib/control/interfaces/IGreatselectChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatselectChangeEvent

# Interface: IGreatselectChangeEvent

Defined in: [lib/control.ts:1315](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1315)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1316](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1316)

#### value

> **value**: `number`[]

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IGreatselectRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IGreatselectRemoveEvent

# Interface: IGreatselectRemoveEvent

Defined in: [lib/control.ts:1327](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1327)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1328](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1328)

#### value

> **value**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IIconviewDropEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IIconviewDropEvent

# Interface: IIconviewDropEvent

Defined in: [lib/control.ts:1428](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1428)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1429](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1429)

#### event?

> `optional` **event?**: `PointerEvent`

原始松手指针事件，可读取 Ctrl/Shift/Alt；Pointer.js 1.8.0 起提供

#### from

> **from**: `object`[]

#### self

> **self**: `boolean`

#### to

> **to**: `object`

##### to.index

> **index**: `number`

##### to.path

> **path**: `string`

##### to.type

> **type**: `0` \| `1` \| `-1` \| `undefined`

lib/control/interfaces/IIconviewItemclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IIconviewItemclickedEvent

# Interface: IIconviewItemclickedEvent

Defined in: [lib/control.ts:1415](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1415)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1416](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1416)

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `number`

lib/control/interfaces/IIconviewItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IIconviewItem

# Interface: IIconviewItem

Defined in: [lib/control.ts:1401](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1401)

## Properties

### badge?

> `optional` **badge?**: `string`

Defined in: [lib/control.ts:1410](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1410)

图标角标：内置 'link'（快捷方式箭头）或图片路径/URL

***

### badgePosition?

> `optional` **badgePosition?**: [`TIconBadgePosition`](../type-aliases/TIconBadgePosition.md)

Defined in: [lib/control.ts:1412](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1412)

单项角标位置，缺省沿用控件 badgePosition

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/control.ts:1407](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1407)

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/control.ts:1402](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1402)

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/control.ts:1405](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1405)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/control.ts:1408](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1408)

***

### time?

> `optional` **time?**: `number`

Defined in: [lib/control.ts:1406](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1406)

***

### type?

> `optional` **type?**: `0` \| `1` \| `-1`

Defined in: [lib/control.ts:1404](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1404)

0: 文件夹, 1: 文件

lib/control/interfaces/IIconviewOpenEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IIconviewOpenEvent

# Interface: IIconviewOpenEvent

Defined in: [lib/control.ts:1422](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1422)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1423](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1423)

#### value

> **value**: `number`[]

lib/control/interfaces/IIconviewSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IIconviewSelectEvent

# Interface: IIconviewSelectEvent

Defined in: [lib/control.ts:1446](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1446)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1447](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1447)

#### area

> **area**: `object`

##### area.ctrl

> **ctrl**: `boolean`

##### area.empty

> **empty**: `boolean`

##### area.end

> **end**: `number`

##### area.height

> **height**: `number`

##### area.shift

> **shift**: `boolean`

##### area.start

> **start**: `number`

##### area.width

> **width**: `number`

##### area.x

> **x**: `number`

##### area.y

> **y**: `number`

lib/control/interfaces/ILevelselectLevelEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ILevelselectLevelEvent

# Interface: ILevelselectLevelEvent

Defined in: [lib/control.ts:1546](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1546)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1547](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1547)

#### labels

> **labels**: `string`[]

#### list

> **list**: `object`[]

#### values

> **values**: `string`[]

lib/control/interfaces/IListAddEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListAddEvent

# Interface: IListAddEvent

Defined in: [lib/control.ts:1602](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1602)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1603](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1603)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IListChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListChangedEvent

# Interface: IListChangedEvent

Defined in: [lib/control.ts:1589](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1589)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1590](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1590)

#### value

> **value**: `string`[]

lib/control/interfaces/IListChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListChangeEvent

# Interface: IListChangeEvent

Defined in: [lib/control.ts:1583](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1583)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1584](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1584)

#### value

> **value**: `string`[]

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IListItemclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListItemclickedEvent

# Interface: IListItemclickedEvent

Defined in: [lib/control.ts:1609](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1609)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1610](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1610)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `string`

lib/control/interfaces/IListItemdblclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListItemdblclickedEvent

# Interface: IListItemdblclickedEvent

Defined in: [lib/control.ts:1617](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1617)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1618](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1618)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `string`

lib/control/interfaces/IListRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IListRemoveEvent

# Interface: IListRemoveEvent

Defined in: [lib/control.ts:1595](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1595)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1596](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1596)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IMdeditorImageOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IMdeditorImageOptions

# Interface: IMdeditorImageOptions

Defined in: [lib/control.ts:1835](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1835)

## Properties

### align?

> `optional` **align?**: `string`

Defined in: [lib/control.ts:1839](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1839)

***

### alt?

> `optional` **alt?**: `string`

Defined in: [lib/control.ts:1836](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1836)

***

### height?

> `optional` **height?**: `number`

Defined in: [lib/control.ts:1838](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1838)

***

### width?

> `optional` **width?**: `number`

Defined in: [lib/control.ts:1837](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1837)

lib/control/interfaces/IMdeditorImguploadEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IMdeditorImguploadEvent

# Interface: IMdeditorImguploadEvent

Defined in: [lib/control.ts:1842](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1842)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1843](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1843)

#### callback

> **callback**: (`url`, `opt?`) => `void` \| `Promise`\<`void`\>

##### Parameters

###### url

`string`

###### opt?

[`IMdeditorImageOptions`](IMdeditorImageOptions.md)

##### Returns

`void` \| `Promise`\<`void`\>

#### file

> **file**: `Blob`

lib/control/interfaces/IMenulistItemCheckEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IMenulistItemCheckEvent

# Interface: IMenulistItemCheckEvent

Defined in: [lib/control.ts:1172](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1172)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1173](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1173)

#### label?

> `optional` **label?**: `string`

radio 模式下，当前项的 label 内容

#### value

> **value**: `string` \| `boolean`

当前要选中的项

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/INavItemSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / INavItemSelectEvent

# Interface: INavItemSelectEvent

Defined in: [lib/control.ts:1639](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1639)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1640](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1640)

#### name

> **name**: `string`

#### selected

> **selected**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/INumberBeforeChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / INumberBeforeChangeEvent

# Interface: INumberBeforeChangeEvent

Defined in: [lib/control.ts:1140](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1140)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1141](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1141)

#### change?

> `optional` **change?**: `string`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/INumberMinMaxChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / INumberMinMaxChangeEvent

# Interface: INumberMinMaxChangeEvent

Defined in: [lib/control.ts:1147](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1147)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1148](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1148)

#### before

> **before**: `string`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IObjviewerContextMenuEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerContextMenuEvent

# Interface: IObjviewerContextMenuEvent

Defined in: [lib/control.ts:1965](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1965)

节点或分区右键菜单事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1966](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1966)

#### clientX

> **clientX**: `number`

#### clientY

> **clientY**: `number`

#### event

> **event**: `MouseEvent`

#### kind

> **kind**: `"node"` \| `"group"`

#### label

> **label**: `string`

#### nodeId

> **nodeId**: `string`

lib/control/interfaces/IObjviewerEdge.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerEdge

# Interface: IObjviewerEdge

Defined in: [lib/control.ts:1930](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1930)

按稳定节点或分区 ID 声明的连接，端点暂不存在时不绘制，不保存 DOM 引用

## Properties

### animation?

> `optional` **animation?**: `"none"` \| `"dash"` \| `"dots"`

Defined in: [lib/control.ts:1937](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1937)

默认 none，dash 为流动虚线，dots 为静止底线上的移动圆点

***

### direction?

> `optional` **direction?**: `"reverse"` \| `"forward"` \| `"both"`

Defined in: [lib/control.ts:1939](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1939)

默认 forward，沿 source 到 target；reverse 反向，both 双向

***

### dotCount?

> `optional` **dotCount?**: `number`

Defined in: [lib/control.ts:1943](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1943)

dots 模式每个方向的圆点数，默认 3，取整并限制为 1–8

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/control.ts:1941](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1941)

动画周期，单位秒，默认 3，限制为 0.25–60；dots 为走完整条路径的时间

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/control.ts:1933](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1933)

***

### source

> **source**: `string`

Defined in: [lib/control.ts:1931](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1931)

***

### status?

> `optional` **status?**: [`TObjviewerStatus`](../type-aliases/TObjviewerStatus.md)

Defined in: [lib/control.ts:1935](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1935)

默认 default，连接状态由应用明确提供

***

### target

> **target**: `string`

Defined in: [lib/control.ts:1932](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1932)

lib/control/interfaces/IObjviewerGroup.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerGroup

# Interface: IObjviewerGroup

Defined in: [lib/control.ts:1910](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1910)

分区容器声明，由 objviewer 统一按所属节点计算边界并绘制底板

## Properties

### collapsed?

> `optional` **collapsed?**: `boolean`

Defined in: [lib/control.ts:1924](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1924)

是否折叠，折叠时仅显示分区头摘要并隐藏内部节点

***

### columns?

> `optional` **columns?**: `number`

Defined in: [lib/control.ts:1922](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1922)

分区内部自动网格的最大列数，缺省时按子节点数自动计算，限制为 1–8

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/control.ts:1916](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1916)

分区标题旁的简短说明，如节点数或地域

***

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/control.ts:1926](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1926)

是否禁止选择该分区，默认 false

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1912](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1912)

稳定唯一的分区 ID，与节点 ID 共享选择、聚焦与连线引用空间

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/control.ts:1914](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1914)

分区标题，空时显示 id

***

### status?

> `optional` **status?**: [`TObjviewerStatus`](../type-aliases/TObjviewerStatus.md)

Defined in: [lib/control.ts:1918](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1918)

分区语义状态，默认 default

***

### statusLabel?

> `optional` **statusLabel?**: `string`

Defined in: [lib/control.ts:1920](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1920)

覆盖默认状态文案

lib/control/interfaces/IObjviewerHoverEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerHoverEvent

# Interface: IObjviewerHoverEvent

Defined in: [lib/control.ts:1956](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1956)

节点或分区悬停事件，离开目标时 nodeId 与 kind 为空串

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1957](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1957)

#### kind

> **kind**: `""` \| `"node"` \| `"group"`

#### label

> **label**: `string`

#### nodeId

> **nodeId**: `string`

lib/control/interfaces/IObjviewerSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerSelectEvent

# Interface: IObjviewerSelectEvent

Defined in: [lib/control.ts:1947](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1947)

节点或分区选择事件，仅通知选择，不在控件内执行业务跳转

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1948](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1948)

#### kind

> **kind**: `"node"` \| `"group"`

#### label

> **label**: `string`

#### nodeId

> **nodeId**: `string`

lib/control/interfaces/IPaletteChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPaletteChangedEvent

# Interface: IPaletteChangedEvent

Defined in: [lib/control.ts:1676](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1676)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1677](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1677)

#### hsl?

> `optional` **hsl?**: `object`

对象

##### hsl.a

> **a**: `number`

##### hsl.h

> **h**: `number`

##### hsl.l

> **l**: `number`

##### hsl.s

> **s**: `number`

#### rgb?

> `optional` **rgb?**: `object`

##### rgb.a

> **a**: `number`

##### rgb.b

> **b**: `number`

##### rgb.g

> **g**: `number`

##### rgb.r

> **r**: `number`

#### value

> **value**: `string`

颜色值

lib/control/interfaces/IPanelGoEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPanelGoEvent

# Interface: IPanelGoEvent

Defined in: [lib/control.ts:1648](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1648)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1649](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1649)

#### from

> **from**: `string`

#### to

> **to**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IPanelWentEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPanelWentEvent

# Interface: IPanelWentEvent

Defined in: [lib/control.ts:1655](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1655)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1656](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1656)

#### from

> **from**: `string`

#### result

> **result**: `boolean`

#### to

> **to**: `string`

lib/control/interfaces/IPanzoomEditEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPanzoomEditEvent

# Interface: IPanzoomEditEvent

Defined in: [lib/control.ts:1365](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1365)

编辑事件；editcancel 时 event 可能因主动销毁而不存在

## Extends

- [`IPanzoomPoint`](IPanzoomPoint.md)

## Properties

### event

> **event**: `Event` \| `undefined`

Defined in: [lib/control.ts:1366](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1366)

***

### inside

> **inside**: `boolean`

Defined in: [lib/control.ts:1361](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1361)

#### Inherited from

[`IPanzoomPoint`](IPanzoomPoint.md).[`inside`](IPanzoomPoint.md#inside)

***

### x

> **x**: `number`

Defined in: [lib/control.ts:1359](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1359)

#### Inherited from

[`IPanzoomPoint`](IPanzoomPoint.md).[`x`](IPanzoomPoint.md#x)

***

### y

> **y**: `number`

Defined in: [lib/control.ts:1360](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1360)

#### Inherited from

[`IPanzoomPoint`](IPanzoomPoint.md).[`y`](IPanzoomPoint.md#y)

lib/control/interfaces/IPanzoomPoint.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPanzoomPoint

# Interface: IPanzoomPoint

Defined in: [lib/control.ts:1358](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1358)

Panzoom 内容坐标，单位为缩放前的内容像素

## Extended by

- [`IPanzoomEditEvent`](IPanzoomEditEvent.md)

## Properties

### inside

> **inside**: `boolean`

Defined in: [lib/control.ts:1361](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1361)

***

### x

> **x**: `number`

Defined in: [lib/control.ts:1359](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1359)

***

### y

> **y**: `number`

Defined in: [lib/control.ts:1360](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1360)

lib/control/interfaces/IPanzoomView.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPanzoomView

# Interface: IPanzoomView

Defined in: [lib/control.ts:1351](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1351)

Panzoom 视图状态，偏移单位为视口 CSS 像素

## Properties

### x

> **x**: `number`

Defined in: [lib/control.ts:1353](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1353)

***

### y

> **y**: `number`

Defined in: [lib/control.ts:1354](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1354)

***

### zoom

> **zoom**: `number`

Defined in: [lib/control.ts:1352](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1352)

lib/control/interfaces/IPdfViewEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IPdfViewEvent

# Interface: IPdfViewEvent

Defined in: [lib/control.ts:1371](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1371)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1372](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1372)

#### height

> **height**: `number`

高度 point

#### inheight

> **inheight**: `number`

高度英寸

#### inwidth

> **inwidth**: `number`

宽度英寸

#### pxheight

> **pxheight**: `number`

高度像素

#### pxwidth

> **pxwidth**: `number`

宽度像素

#### width

> **width**: `number`

宽度 point

lib/control/interfaces/IRadioChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IRadioChangeEvent

# Interface: IRadioChangeEvent

Defined in: [lib/control.ts:1665](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1665)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1666](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1666)

#### selected

> **selected**: `string`

选中的值

#### value

> **value**: `string`

设定的值

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ISelectAddedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectAddedEvent

# Interface: ISelectAddedEvent

Defined in: [lib/control.ts:1735](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1735)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1736](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1736)

#### index

> **index**: `number`

#### value

> **value**: `string`

lib/control/interfaces/ISelectAddEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectAddEvent

# Interface: ISelectAddEvent

Defined in: [lib/control.ts:1720](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1720)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1721](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1721)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ISelectChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectChangedEvent

# Interface: ISelectChangedEvent

Defined in: [lib/control.ts:1756](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1756)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1757](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1757)

#### before

> **before**: `string`[]

#### value

> **value**: `string`[]

lib/control/interfaces/ISelectChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectChangeEvent

# Interface: ISelectChangeEvent

Defined in: [lib/control.ts:1750](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1750)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1751](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1751)

#### value

> **value**: `string`[]

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ISelectItemclickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectItemclickedEvent

# Interface: ISelectItemclickedEvent

Defined in: [lib/control.ts:1778](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1778)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1779](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1779)

#### arrow

> **arrow**: `boolean`

#### event

> **event**: `MouseEvent` \| `TouchEvent`

#### value

> **value**: `string`

lib/control/interfaces/ISelectRemoteEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectRemoteEvent

# Interface: ISelectRemoteEvent

Defined in: [lib/control.ts:1770](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1770)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1771](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1771)

#### callback

> **callback**: (`data?`) => `Promise`\<`void`\>

返回远程结果的一次性回调；过期搜索结果不会覆盖当前结果

##### Parameters

###### data?

`any`[] \| `Record`\<`string`, `string`\>

##### Returns

`Promise`\<`void`\>

#### value

> **value**: `string`

lib/control/interfaces/ISelectRemovedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectRemovedEvent

# Interface: ISelectRemovedEvent

Defined in: [lib/control.ts:1742](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1742)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1743](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1743)

#### index

> **index**: `number`

#### mode

> **mode**: `"backspace"` \| `"tag"` \| `"list"`

#### value

> **value**: `string`

lib/control/interfaces/ISelectRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectRemoveEvent

# Interface: ISelectRemoveEvent

Defined in: [lib/control.ts:1727](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1727)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1728](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1728)

#### index

> **index**: `number`

#### mode

> **mode**: `"backspace"` \| `"tag"` \| `"list"`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ISelectTagclickEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISelectTagclickEvent

# Interface: ISelectTagclickEvent

Defined in: [lib/control.ts:1763](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1763)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1764](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1764)

#### index

> **index**: `number`

#### value

> **value**: `string`

lib/control/interfaces/IStabChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IStabChangeEvent

# Interface: IStabChangeEvent

Defined in: [lib/control.ts:1788](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1788)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1789](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1789)

#### value

> **value**: `string` \| `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IStepClickedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IStepClickedEvent

# Interface: IStepClickedEvent

Defined in: [lib/control.ts:1860](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1860)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1861](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1861)

#### index

> **index**: `number`

#### label

> **label**: `string`

#### value

> **value**: `string`

lib/control/interfaces/ISwitchChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ISwitchChangeEvent

# Interface: ISwitchChangeEvent

Defined in: [lib/control.ts:1796](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1796)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1797](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1797)

#### value

> **value**: `boolean`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ITabChangedEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITabChangedEvent

# Interface: ITabChangedEvent

Defined in: [lib/control.ts:1810](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1810)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1811](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1811)

#### value

> **value**: `string`

lib/control/interfaces/ITabChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITabChangeEvent

# Interface: ITabChangeEvent

Defined in: [lib/control.ts:1804](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1804)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1805](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1805)

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ITabCloseEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITabCloseEvent

# Interface: ITabCloseEvent

Defined in: [lib/control.ts:1816](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1816)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1817](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1817)

#### index

> **index**: `number`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ITableSortEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITableSortEvent

# Interface: ITableSortEvent

Defined in: [lib/control.ts:1825](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1825)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1826](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1826)

#### index

> **index**: `number`

#### label

> **label**: `string`

#### sort

> **sort**: `"desc"` \| `"asc"`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ITagDropEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITagDropEvent

# Interface: ITagDropEvent

Defined in: [lib/control.ts:1851](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1851)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1852](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1852)

#### after

> **after**: `number`

#### before

> **before**: `number`

lib/control/interfaces/ITextBeforeChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITextBeforeChangeEvent

# Interface: ITextBeforeChangeEvent

Defined in: [lib/control.ts:1156](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1156)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1157](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1157)

#### change?

> `optional` **change?**: `string`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/ITextMinMaxChangeEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / ITextMinMaxChangeEvent

# Interface: ITextMinMaxChangeEvent

Defined in: [lib/control.ts:1163](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1163)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1164](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1164)

#### before

> **before**: `string`

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/interfaces/IUploaderRemoveEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IUploaderRemoveEvent

# Interface: IUploaderRemoveEvent

Defined in: [lib/control.ts:1390](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1390)

Custom Event

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1391](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1391)

#### index

> **index**: `number`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)

lib/control/type-aliases/IArteditorItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IArteditorItem

# Type Alias: IArteditorItem

> **IArteditorItem** = [`IArteditorParagraphItem`](../interfaces/IArteditorParagraphItem.md) \| [`IArteditorImageItem`](../interfaces/IArteditorImageItem.md)

Defined in: [lib/control.ts:2022](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2022)

文章编辑器内容项

lib/control/type-aliases/TControlPackage.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / TControlPackage

# Type Alias: TControlPackage

> **TControlPackage** = `Record`\<`string`, [`IControl`](../interfaces/IControl.md)\>

Defined in: [lib/control.ts:1108](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1108)

控件文件包

lib/control/type-aliases/TDesktopLayoutReason.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / TDesktopLayoutReason

# Type Alias: TDesktopLayoutReason

> **TDesktopLayoutReason** = `"data"` \| `"positions"` \| `"resize"` \| `"options"` \| `"arrange"` \| `"drag"`

Defined in: [lib/control.ts:1491](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1491)

布局变化的来源

lib/control/type-aliases/TDesktopPositions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / TDesktopPositions

# Type Alias: TDesktopPositions

> **TDesktopPositions** = `Record`\<`string`, [`IDesktopPosition`](../interfaces/IDesktopPosition.md)\>

Defined in: [lib/control.ts:1488](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1488)

图标 ID 到位置的映射，可独立保存和恢复

lib/control/type-aliases/TIconBadgePosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / TIconBadgePosition

# Type Alias: TIconBadgePosition

> **TIconBadgePosition** = `"bottom-start"` \| `"bottom-end"` \| `"top-start"` \| `"top-end"`

Defined in: [lib/control.ts:1399](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1399)

图标角标定位（逻辑方向，RTL 下自动镜像）

lib/control/type-aliases/TObjviewerStatus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / TObjviewerStatus

# Type Alias: TObjviewerStatus

> **TObjviewerStatus** = `"default"` \| `"online"` \| `"warning"` \| `"offline"`

Defined in: [lib/control.ts:1907](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1907)

节点、分区和连接的语义状态，不依赖主题的具体颜色

lib/core/classes/AbstractApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / AbstractApp

# Abstract Class: AbstractApp

Defined in: [lib/core.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L65)

App 抽象类

## Constructors

### Constructor

> **new AbstractApp**(): `AbstractApp`

#### Returns

`AbstractApp`

## Properties

### filename

> **filename**: `string` = `''`

Defined in: [lib/core.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L111)

当前 js 文件在包内的完整路径

***

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/core.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L114)

系统会自动设置本项

## Methods

### main()

> `abstract` **main**(`data`): `Promise`\<`void`\>

Defined in: [lib/core.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L117)

App 的入口文件

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`void`\>

***

### onActiveChanged()

> **onActiveChanged**(`active`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L138)

宿主活跃状态改变时广播；初始化不通知，内部切换 Form 不触发

#### Parameters

##### active

`boolean`

页面可见且拥有焦点时为 true；切换页签、窗口或焦点移出页面时为 false

#### Returns

`void` \| `Promise`\<`void`\>

无

***

### onAuthChanged()

> **onAuthChanged**(`session`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:93](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L93)

宿主登录态变更事件（如 WebOS 登录、切换账号或退出登录时广播）

#### Parameters

##### session

[`IAuthSession`](../../host/interfaces/IAuthSession.md)

最新宿主非敏感会话信息

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onConfigChanged()

> **onConfigChanged**\<`T`, `TK`\>(`n`, `v`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:150](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L150)

系统配置变更事件

#### Type Parameters

##### T

`T` *extends* [`IConfig`](../interfaces/IConfig.md)

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

#### Parameters

##### n

`TK`

##### v

`T`\[`TK`\]

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`taskId`, `formId`, `error`, `info`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L128)

全局错误事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### error

`Error`

##### info

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormBlurred()

> **onFormBlurred**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L206)

窗体丢失焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormCreated()

> **onFormCreated**(`taskId`, `formId`, `title`, `icon`, `showInSystemTask`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L156)

窗体创建事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

##### showInSystemTask

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFlash()

> **onFormFlash**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:212](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L212)

窗体闪烁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFocused()

> **onFormFocused**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L200)

窗体获得焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormHashChange()

> **onFormHashChange**(`taskId`, `formId`, `value`, `data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:224](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L224)

窗体的 formHash 改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`string`

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormIconChanged()

> **onFormIconChanged**(`taskId`, `formId`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:176](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L176)

窗体图标改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormRemoved()

> **onFormRemoved**(`taskId`, `formId`, `title`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:164](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L164)

窗体销毁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowChanged()

> **onFormShowChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L194)

窗体显示状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowInSystemTaskChange()

> **onFormShowInSystemTaskChange**(`taskId`, `formId`, `value`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:218](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L218)

窗体是否显示在任务栏属性改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMaxChanged()

> **onFormStateMaxChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L188)

窗体最大化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMinChanged()

> **onFormStateMinChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L182)

窗体最小化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormTitleChanged()

> **onFormTitleChanged**(`taskId`, `formId`, `title`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:170](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L170)

窗体标题改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHashChanged()

> **onHashChanged**(`hash`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:324](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L324)

location hash 改变事件

#### Parameters

##### hash

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHostServiceEvent()

> **onHostServiceEvent**(`service`, `event`, `data?`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L105)

宿主自定义扩展服务事件（由 WebOS 经 host.emitServiceEvent 投递）

#### Parameters

##### service

`string`

服务命名空间

##### event

`string`

事件名

##### data?

`any`

附加事件数据

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onKeydown()

> **onKeydown**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:330](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L330)

键盘按下事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onKeyup()

> **onKeyup**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:336](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L336)

键盘弹起事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherFolderNameChanged()

> **onLauncherFolderNameChanged**(`id`, `name`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:318](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L318)

launcher 文件夹名称修改事件

#### Parameters

##### id

`string`

##### name

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherShowChanged()

> **onLauncherShowChanged**(`state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:312](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L312)

Launcher 显示状态改变事件

#### Parameters

##### state

`boolean`

是否显示

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onNativeLaunch()

> **onNativeLaunch**(`event`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L72)

Native 普通启动及再次启动事件；网页不触发，App/Form 要求 root

#### Parameters

##### event

[`INativeLaunchEvent`](../../native/interfaces/INativeLaunchEvent.md)

业务参数、原生工作目录、来源及请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立收到通知，同一业务动作由应用选择一处执行

***

### onOpenFiles()

> **onOpenFiles**(`paths`, `info`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L83)

宿主外部文件打开事件（Native 文件关联/拖入、WebOS 双击文件等）

#### Parameters

##### paths

`string`[]

完整 ClickGo 标准路径（如 /storage/... 或 /mounted/...）

##### info

[`IOpenFilesInfo`](../../host/interfaces/IOpenFilesInfo.md)

来源与请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立通知，业务自行确认、保存和打开

***

### onScreenResize()

> **onScreenResize**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:144](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L144)

屏幕大小改变事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskEnded()

> **onTaskEnded**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:292](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L292)

任务结束事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskStarted()

> **onTaskStarted**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:286](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L286)

任务开始事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTrayChanged()

> **onTrayChanged**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:248](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L248)

托盘数据变更通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayClick()

> **onTrayClick**(`trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L269)

自己的托盘左键点击，只投递到所属任务

#### Parameters

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayCreated()

> **onTrayCreated**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:237](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L237)

托盘注册通知；通过 task.getTrayList(this) 读取快照

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayMenuClick()

> **onTrayMenuClick**(`trayId`, `menuId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:280](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L280)

自己的托盘菜单命令，只投递到所属任务

#### Parameters

##### trayId

`string`

托盘 ID

##### menuId

`string`

菜单命令

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayRemoved()

> **onTrayRemoved**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:259](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L259)

托盘删除通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onWebMcpStatusChanged()

> **onWebMcpStatusChanged**(`status`): `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:302](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L302)

页面级 WebMCP 接入状态变化，所有 App 共用同一状态

#### Parameters

##### status

[`TWebMcpStatus`](../../command/type-aliases/TWebMcpStatus.md)

浏览器接入状态，与 command.getAgentInfo 的 webMcp.status 一致

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### run()

> **run**(`form`): `Promise`\<`void`\>

Defined in: [lib/core.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L123)

以某个窗体进行正式启动这个 app（入口 form），不启动则任务也启动失败

#### Parameters

##### form

[`AbstractForm`](../../form/classes/AbstractForm.md)

窗体对象

#### Returns

`Promise`\<`void`\>

lib/core/functions/back.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / back

# Function: back()

> **back**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/core.ts:1066](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1066)

对浏览器做返回操作

## Parameters

### current

[`TCurrent`](../type-aliases/TCurrent.md)

当前任务 id

## Returns

`Promise`\<`boolean`\>

lib/core/functions/checkModule.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / checkModule

# Function: checkModule()

> **checkModule**(`name`): `boolean`

Defined in: [lib/core.ts:1333](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1333)

检查特殊模块是否注册

## Parameters

### name

`string`

模块名

## Returns

`boolean`

lib/core/functions/fetchApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / fetchApp

# Function: fetchApp()

> **fetchApp**(`taskId`, `url`, `opt?`): `Promise`\<[`IApp`](../interfaces/IApp.md) \| `null`\>

Defined in: [lib/core.ts:875](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L875)

从网址下载应用

## Parameters

### taskId

`string`

所属任务 ID

### url

`string`

对于当前网页的相对、绝对路径，以 .cga 结尾的文件

### opt?

[`ICoreFetchAppOptions`](../interfaces/ICoreFetchAppOptions.md) = `{}`

选项

## Returns

`Promise`\<[`IApp`](../interfaces/IApp.md) \| `null`\>

lib/core/functions/getAvailArea.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / getAvailArea

# Function: getAvailArea()

> **getAvailArea**(): [`IAvailArea`](../interfaces/IAvailArea.md)

Defined in: [lib/core.ts:947](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L947)

获取屏幕可用区域

## Returns

[`IAvailArea`](../interfaces/IAvailArea.md)

lib/core/functions/getHash.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / getHash

# Function: getHash()

> **getHash**(): `string`

Defined in: [lib/core.ts:1023](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1023)

获取当前浏览器的 hash

## Returns

`string`

lib/core/functions/getHost.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / getHost

# Function: getHost()

> **getHost**(): `string`

Defined in: [lib/core.ts:1030](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1030)

获取当前浏览器的 host

## Returns

`string`

lib/core/functions/getLocation.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / getLocation

# Function: getLocation()

> **getLocation**(): `string`

Defined in: [lib/core.ts:1058](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1058)

获取当前的浏览器的 url

## Returns

`string`

lib/core/functions/getModule.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / getModule

# Function: getModule()

获取模块内容，通常用于异步加载模块时使用

## Param

模块名

## Call Signature

> **getModule**(`name`): `Promise`\<[`IMonacoLoader`](../interfaces/IMonacoLoader.md) \| `null`\>

Defined in: [lib/core.ts:1337](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1337)

### Parameters

#### name

`"monaco-editor"`

### Returns

`Promise`\<[`IMonacoLoader`](../interfaces/IMonacoLoader.md) \| `null`\>

## Call Signature

> **getModule**(`name`): `Promise`\<\{ \} \| `null`\>

Defined in: [lib/core.ts:1338](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1338)

### Parameters

#### name

`"mpegts"`

### Returns

`Promise`\<\{ \} \| `null`\>

## Call Signature

> **getModule**(`name`): `Promise`\<`__module` \| `null`\>

Defined in: [lib/core.ts:1339](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1339)

### Parameters

#### name

`"fabric"`

### Returns

`Promise`\<`__module` \| `null`\>

## Call Signature

> **getModule**(`name`): `Promise`\<`any`\>

Defined in: [lib/core.ts:1340](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1340)

### Parameters

#### name

`string`

### Returns

`Promise`\<`any`\>

lib/core/functions/hash.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / hash

# Function: hash()

> **hash**(`current`, `hash`): `Promise`\<`boolean`\>

Defined in: [lib/core.ts:1008](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1008)

修改浏览器 hash

## Parameters

### current

[`TCurrent`](../type-aliases/TCurrent.md)

当前任务 id

### hash

`string`

修改的值，不含 #

## Returns

`Promise`\<`boolean`\>

lib/core/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/core.ts:1407](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1407)

## Returns

`void`

lib/core/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/core.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L39)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/core/functions/loadModule.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / loadModule

# Function: loadModule()

> **loadModule**(`name`): `Promise`\<`boolean`\>

Defined in: [lib/core.ts:1357](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1357)

加载模块，返回 true / false

## Parameters

### name

`string`

模块名

## Returns

`Promise`\<`boolean`\>

lib/core/functions/location.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / location

# Function: location()

> **location**(`current`, `url`): `Promise`\<`boolean`\>

Defined in: [lib/core.ts:1043](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1043)

对浏览器做跳转操作

## Parameters

### current

[`TCurrent`](../type-aliases/TCurrent.md)

当前任务 id

### url

`string`

要跳转的新 URL

## Returns

`Promise`\<`boolean`\>

lib/core/functions/open.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / open

# Function: open()

> **open**(`url`): `void`

Defined in: [lib/core.ts:1082](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1082)

打开新的标签页

## Parameters

### url

`string`

要访问的网址

## Returns

`void`

lib/core/functions/readApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / readApp

# Function: readApp()

> **readApp**(`blob`): `Promise`\<`false` \| [`IApp`](../interfaces/IApp.md)\>

Defined in: [lib/core.ts:848](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L848)

读取 CGA 应用包及其配置

## Parameters

### blob

`Blob`

CGA 应用包的二进制内容

## Returns

`Promise`\<`false` \| [`IApp`](../interfaces/IApp.md)\>

应用信息；包无法识别或缺少文本配置时返回 false

lib/core/functions/regModule.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / regModule

# Function: regModule()

> **regModule**(`current`, `name`, `opt`): `Promise`\<`boolean`\>

Defined in: [lib/core.ts:1304](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1304)

注册模块

## Parameters

### current

[`TCurrent`](../type-aliases/TCurrent.md)

当前任务 id

### name

`string`

模块名

### opt

选项

#### func?

() => `any`

除 ESM 模式外必填

#### version?

`string`

ESM 模式必填

## Returns

`Promise`\<`boolean`\>

lib/core/functions/setBoot.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / setBoot

# Function: setBoot()

> **setBoot**(`b`): `void`

Defined in: [lib/core.ts:345](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L345)

## Parameters

### b

[`AbstractBoot`](../../../clickgo/classes/AbstractBoot.md)

## Returns

`void`

lib/core/functions/trigger.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / trigger

# Function: trigger()

> **trigger**(`name`, `taskId?`, `formId?`, `param1?`, `param2?`, `param3?`): `Promise`\<`void`\>

Defined in: [lib/core.ts:403](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L403)

主动触发系统级事件，用 this.trigger 替代

## Parameters

### name

[`TGlobalEvent`](../type-aliases/TGlobalEvent.md)

### taskId?

`string` \| `boolean` \| `KeyboardEvent`

### formId?

`string` \| `number` \| `boolean` \| `Record`\<`string`, `any`\> \| `null`

### param1?

`string` \| `boolean` \| `Error`

### param2?

`string` \| `Record`\<`string`, `any`\>

### param3?

`boolean` = `true`

## Returns

`Promise`\<`void`\>

lib/core/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/core

# lib/core

## Classes

- [AbstractApp](classes/AbstractApp.md)

## Interfaces

- [IApp](interfaces/IApp.md)
- [IAppConfig](interfaces/IAppConfig.md)
- [IAppPackage](interfaces/IAppPackage.md)
- [IAppPackageEntry](interfaces/IAppPackageEntry.md)
- [IAppPackageStats](interfaces/IAppPackageStats.md)
- [IAvailArea](interfaces/IAvailArea.md)
- [IConfig](interfaces/IConfig.md)
- [IConfigLauncherItem](interfaces/IConfigLauncherItem.md)
- [ICoreFetchAppOptions](interfaces/ICoreFetchAppOptions.md)
- [IMonacoLoader](interfaces/IMonacoLoader.md)
- [IVApp](interfaces/IVApp.md)
- [IVNode](interfaces/IVNode.md)
- [IVue](interfaces/IVue.md)
- [IVueConfig](interfaces/IVueConfig.md)
- [IVueObject](interfaces/IVueObject.md)

## Type Aliases

- [IVueOptionMergeFunction](type-aliases/IVueOptionMergeFunction.md)
- [TCurrent](type-aliases/TCurrent.md)
- [TGlobalEvent](type-aliases/TGlobalEvent.md)

## Variables

- [config](variables/config.md)

## Functions

- [back](functions/back.md)
- [checkModule](functions/checkModule.md)
- [fetchApp](functions/fetchApp.md)
- [getAvailArea](functions/getAvailArea.md)
- [getHash](functions/getHash.md)
- [getHost](functions/getHost.md)
- [getLocation](functions/getLocation.md)
- [getModule](functions/getModule.md)
- [hash](functions/hash.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [loadModule](functions/loadModule.md)
- [location](functions/location.md)
- [open](functions/open.md)
- [readApp](functions/readApp.md)
- [regModule](functions/regModule.md)
- [setBoot](functions/setBoot.md)
- [trigger](functions/trigger.md)

lib/core/interfaces/IAppConfig.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAppConfig

# Interface: IAppConfig

Defined in: [lib/core.ts:1601](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1601)

应用文件包 config

## Properties

### author

> **author**: `string`

Defined in: [lib/core.ts:1614](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1614)

作者

***

### controls

> **controls**: `string`[]

Defined in: [lib/core.ts:1617](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1617)

将要加载的控件

***

### files?

> `optional` **files?**: `string`[]

Defined in: [lib/core.ts:1632](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1632)

将要加载的非 js 文件列表，打包为 cga 模式下此配置可省略

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/core.ts:1627](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1627)

图标路径，需包含扩展名

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/core.ts:1606](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1606)

固定应用 ID，如 net.example.notepad；Native 持久存储必填，跨位置和版本保持不变
1-128 位字母、数字、点、下划线或连字符，以字母或数字开头。

***

### locales?

> `optional` **locales?**: `Record`\<`string`, `string`\>

Defined in: [lib/core.ts:1623](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1623)

将自动加载的语言包，path: lang

***

### modules?

> `optional` **modules?**: `string`[]

Defined in: [lib/core.ts:1634](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1634)

要提前加载的库名

***

### name

> **name**: `string`

Defined in: [lib/core.ts:1608](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1608)

应用名

***

### permissions?

> `optional` **permissions?**: `string`[]

Defined in: [lib/core.ts:1621](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1621)

将自动申请的权限

***

### style?

> `optional` **style?**: `string`

Defined in: [lib/core.ts:1625](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1625)

全局样式，不带扩展名，系统会在末尾添加 .css

***

### themes?

> `optional` **themes?**: `string`[]

Defined in: [lib/core.ts:1619](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1619)

将自动加载的主题

***

### update?

> `optional` **update?**: `string`

Defined in: [lib/core.ts:1629](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1629)

可选更新清单（latest.json）HTTPS 地址，供独立网页或 WebOS 宿主执行用户自持 .cga 更新

***

### ver

> **ver**: `number`

Defined in: [lib/core.ts:1610](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1610)

发行版本

***

### version

> **version**: `string`

Defined in: [lib/core.ts:1612](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1612)

发行版本字符串

lib/core/interfaces/IApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IApp

# Interface: IApp

Defined in: [lib/core.ts:1568](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1568)

应用包解包后对象

## Properties

### config

> **config**: [`IAppConfig`](IAppConfig.md)

Defined in: [lib/core.ts:1571](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1571)

控件对象配置文件

***

### icon

> **icon**: `string`

Defined in: [lib/core.ts:1573](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1573)

应用图标

***

### package

> **package**: [`IAppPackage`](IAppPackage.md)

Defined in: [lib/core.ts:1575](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1575)

新 CGA 的按需解密包读取器

***

### type

> **type**: `"app"`

Defined in: [lib/core.ts:1569](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1569)

lib/core/interfaces/IAppPackageEntry.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAppPackageEntry

# Interface: IAppPackageEntry

Defined in: [lib/core.ts:1579](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1579)

CGA 包内项目

## Properties

### isDirectory

> **isDirectory**: `boolean`

Defined in: [lib/core.ts:1580](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1580)

***

### isFile

> **isFile**: `boolean`

Defined in: [lib/core.ts:1581](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1581)

***

### name

> **name**: `string`

Defined in: [lib/core.ts:1582](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1582)

lib/core/interfaces/IAppPackage.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAppPackage

# Interface: IAppPackage

Defined in: [lib/core.ts:1593](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1593)

CGA 按需解密包读取器

## Methods

### clear()

> **clear**(): `void`

Defined in: [lib/core.ts:1597](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1597)

#### Returns

`void`

***

### getContent()

> **getContent**(`path`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/core.ts:1594](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1594)

#### Parameters

##### path

`string`

#### Returns

`Promise`\<`string` \| `Blob` \| `null`\>

***

### readDir()

> **readDir**(`path`): [`IAppPackageEntry`](IAppPackageEntry.md)[]

Defined in: [lib/core.ts:1596](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1596)

#### Parameters

##### path

`string`

#### Returns

[`IAppPackageEntry`](IAppPackageEntry.md)[]

***

### stats()

> **stats**(`path`): [`IAppPackageStats`](IAppPackageStats.md) \| `null`

Defined in: [lib/core.ts:1595](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1595)

#### Parameters

##### path

`string`

#### Returns

[`IAppPackageStats`](IAppPackageStats.md) \| `null`

lib/core/interfaces/IAppPackageStats.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAppPackageStats

# Interface: IAppPackageStats

Defined in: [lib/core.ts:1586](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1586)

CGA 包内项目属性

## Properties

### isDirectory

> **isDirectory**: `boolean`

Defined in: [lib/core.ts:1587](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1587)

***

### isFile

> **isFile**: `boolean`

Defined in: [lib/core.ts:1588](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1588)

***

### size

> **size**: `number`

Defined in: [lib/core.ts:1589](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1589)

lib/core/interfaces/IAvailArea.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAvailArea

# Interface: IAvailArea

Defined in: [lib/core.ts:1534](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1534)

屏幕可用区域

## Properties

### height

> **height**: `number`

Defined in: [lib/core.ts:1538](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1538)

***

### left

> **left**: `number`

Defined in: [lib/core.ts:1535](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1535)

***

### oheight

> **oheight**: `number`

Defined in: [lib/core.ts:1540](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1540)

***

### owidth

> **owidth**: `number`

Defined in: [lib/core.ts:1539](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1539)

***

### top

> **top**: `number`

Defined in: [lib/core.ts:1536](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1536)

***

### width

> **width**: `number`

Defined in: [lib/core.ts:1537](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1537)

lib/core/interfaces/IConfigLauncherItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IConfigLauncherItem

# Interface: IConfigLauncherItem

Defined in: [lib/core.ts:1525](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1525)

Launcher 的 item 对象

## Properties

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/core.ts:1529](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1529)

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/core.ts:1526](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1526)

***

### list?

> `optional` **list?**: `object`[]

Defined in: [lib/core.ts:1530](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1530)

#### icon

> **icon**: `string`

#### id?

> `optional` **id?**: `string`

#### name

> **name**: `string`

#### path

> **path**: `string`

***

### name

> **name**: `string`

Defined in: [lib/core.ts:1527](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1527)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/core.ts:1528](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1528)

lib/core/interfaces/IConfig.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IConfig

# Interface: IConfig

Defined in: [lib/core.ts:1509](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1509)

Config 对象

## Properties

### desktop.icon.recycler

> **desktop.icon.recycler**: `boolean`

Defined in: [lib/core.ts:1516](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1516)

***

### desktop.icon.storage

> **desktop.icon.storage**: `boolean`

Defined in: [lib/core.ts:1515](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1515)

***

### desktop.path

> **desktop.path**: `string` \| `null`

Defined in: [lib/core.ts:1518](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1518)

***

### desktop.wallpaper

> **desktop.wallpaper**: `string` \| `null`

Defined in: [lib/core.ts:1517](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1517)

***

### launcher.list

> **launcher.list**: [`IConfigLauncherItem`](IConfigLauncherItem.md)[]

Defined in: [lib/core.ts:1519](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1519)

***

### locale

> **locale**: `string`

Defined in: [lib/core.ts:1510](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1510)

***

### sound.volume

> **sound.volume**: `number`

Defined in: [lib/core.ts:1521](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1521)

全局声音音量（0 - 1，0 为静音关闭）

***

### task.margin

> **task.margin**: `number`

Defined in: [lib/core.ts:1513](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1513)

***

### task.mode

> **task.mode**: `"bar"` \| `"dock"`

Defined in: [lib/core.ts:1512](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1512)

***

### task.pin

> **task.pin**: `Record`\<`string`, \{ `icon`: `string`; `name`: `string`; \}\>

Defined in: [lib/core.ts:1514](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1514)

***

### task.position

> **task.position**: `"left"` \| `"right"` \| `"top"` \| `"bottom"`

Defined in: [lib/core.ts:1511](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1511)

lib/core/interfaces/ICoreFetchAppOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / ICoreFetchAppOptions

# Interface: ICoreFetchAppOptions

Defined in: [lib/core.ts:1547](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1547)

现场下载 app 的参数

## Properties

### after?

> `optional` **after?**: `string`

Defined in: [lib/core.ts:1557](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1557)

网址后面附带的前缀，如 ?123

***

### notify?

> `optional` **notify?**: `number` \| \{ `id?`: `number`; `loaded?`: `number`; `total?`: `number`; \}

Defined in: [lib/core.ts:1548](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1548)

#### Union Members

`number`

***

##### Type Literal

\{ `id?`: `number`; `loaded?`: `number`; `total?`: `number`; \}

##### id?

> `optional` **id?**: `number`

notify id

##### loaded?

> `optional` **loaded?**: `number`

偏移基准

##### total?

> `optional` **total?**: `number`

偏移总量

***

### progress?

> `optional` **progress?**: (`loaded`, `total`, `per`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/core.ts:1564](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1564)

下载进度

#### Parameters

##### loaded

`number`

已下载字节

##### total

`number`

总字节

##### per

`number`

含偏移进度百分比（0 - 1）

#### Returns

`void` \| `Promise`\<`void`\>

lib/core/interfaces/IMonacoLoader.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IMonacoLoader

# Interface: IMonacoLoader

Defined in: [lib/core.ts:1720](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1720)

Monaco 模块的加载资源，编辑器实例由控件在独立 srcdoc iframe 内加载

## Properties

### loader

> **loader**: `string`

Defined in: [lib/core.ts:1722](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1722)

AMD loader 脚本地址

***

### vs

> **vs**: `string`

Defined in: [lib/core.ts:1724](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1724)

Monaco vs 资源根路径

***

### workers

> **workers**: `object`

Defined in: [lib/core.ts:1726](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1726)

各语言单文件 Worker 地址

#### css

> **css**: `string`

#### editor

> **editor**: `string`

#### html

> **html**: `string`

#### json

> **json**: `string`

#### typescript

> **typescript**: `string`

lib/core/interfaces/IVApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVApp

# Interface: IVApp

Defined in: [lib/core.ts:1700](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1700)

Vue 应用

## Properties

### \_container

> **\_container**: `HTMLElement`

Defined in: [lib/core.ts:1712](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1712)

***

### config

> **config**: [`IVueConfig`](IVueConfig.md)

Defined in: [lib/core.ts:1703](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1703)

***

### version

> **version**: `string`

Defined in: [lib/core.ts:1710](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1710)

## Methods

### component()

#### Call Signature

> **component**(`name`): `any`

Defined in: [lib/core.ts:1701](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1701)

##### Parameters

###### name

`string`

##### Returns

`any`

#### Call Signature

> **component**(`name`, `config`): `this`

Defined in: [lib/core.ts:1702](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1702)

##### Parameters

###### name

`string`

###### config

`any`

##### Returns

`this`

***

### directive()

#### Call Signature

> **directive**(`name`): `any`

Defined in: [lib/core.ts:1704](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1704)

##### Parameters

###### name

`string`

##### Returns

`any`

#### Call Signature

> **directive**(`name`, `config`): `this`

Defined in: [lib/core.ts:1705](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1705)

##### Parameters

###### name

`string`

###### config

`any`

##### Returns

`this`

***

### mixin()

> **mixin**(`mixin`): `this`

Defined in: [lib/core.ts:1706](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1706)

#### Parameters

##### mixin

`any`

#### Returns

`this`

***

### mount()

> **mount**(`rootContainer`): [`IVue`](IVue.md)

Defined in: [lib/core.ts:1707](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1707)

#### Parameters

##### rootContainer

`string` \| `HTMLElement`

#### Returns

[`IVue`](IVue.md)

***

### provide()

> **provide**\<`T`\>(`key`, `value`): `this`

Defined in: [lib/core.ts:1708](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1708)

#### Type Parameters

##### T

`T`

#### Parameters

##### key

`string`

##### value

`T`

#### Returns

`this`

***

### unmount()

> **unmount**(): `void`

Defined in: [lib/core.ts:1709](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1709)

#### Returns

`void`

lib/core/interfaces/IVNode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVNode

# Interface: IVNode

Defined in: [lib/core.ts:1663](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1663)

Vue 节点

## Indexable

> \[`key`: `string`\]: `any`

## Properties

### children

> **children**: `object` & `IVNode`[]

Defined in: [lib/core.ts:1664](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1664)

#### Type Declaration

##### default

> **default**: (() => `IVNode`[]) \| `undefined`

***

### props

> **props**: `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1668](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1668)

***

### type

> **type**: `symbol` \| `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1669](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1669)

lib/core/interfaces/IVueConfig.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVueConfig

# Interface: IVueConfig

Defined in: [lib/core.ts:1690](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1690)

Vue 配置

## Properties

### globalProperties

> **globalProperties**: `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1692](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1692)

***

### optionMergeStrategies

> **optionMergeStrategies**: `Record`\<`string`, [`IVueOptionMergeFunction`](../type-aliases/IVueOptionMergeFunction.md)\>

Defined in: [lib/core.ts:1694](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1694)

***

### performance

> **performance**: `boolean`

Defined in: [lib/core.ts:1695](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1695)

## Methods

### errorHandler()?

> `optional` **errorHandler**(`err`, `instance`, `info`): `void`

Defined in: [lib/core.ts:1691](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1691)

#### Parameters

##### err

`unknown`

##### instance

[`IVue`](IVue.md) \| `null`

##### info

`string`

#### Returns

`void`

***

### isCustomElement()

> **isCustomElement**(`tag`): `boolean`

Defined in: [lib/core.ts:1693](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1693)

#### Parameters

##### tag

`string`

#### Returns

`boolean`

***

### warnHandler()?

> `optional` **warnHandler**(`msg`, `instance`, `trace`): `void`

Defined in: [lib/core.ts:1696](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1696)

#### Parameters

##### msg

`string`

##### instance

[`IVue`](IVue.md) \| `null`

##### trace

`string`

#### Returns

`void`

lib/core/interfaces/IVue.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVue

# Interface: IVue

Defined in: [lib/core.ts:1638](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1638)

Vue 实例

## Indexable

> \[`key`: `string`\]: `any`

## Properties

### $attrs

> **$attrs**: `Record`\<`string`, `string`\>

Defined in: [lib/core.ts:1639](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1639)

***

### $data

> **$data**: `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1640](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1640)

***

### $el

> **$el**: `HTMLElement`

Defined in: [lib/core.ts:1641](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1641)

***

### $options

> **$options**: `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1645](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1645)

***

### $parent

> **$parent**: `IVue` \| `null`

Defined in: [lib/core.ts:1646](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1646)

***

### $props

> **$props**: `Record`\<`string`, `any`\>

Defined in: [lib/core.ts:1647](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1647)

***

### $refs

> **$refs**: `Record`\<`string`, `HTMLElement` & `IVue`\>

Defined in: [lib/core.ts:1648](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1648)

***

### $root

> **$root**: `IVue`

Defined in: [lib/core.ts:1649](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1649)

***

### $slots

> **$slots**: `object`

Defined in: [lib/core.ts:1650](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1650)

#### Index Signature

\[`key`: `string`\]: ((`o?`) => [`IVNode`](IVNode.md)[]) \| `undefined`

#### default

> **default**: ((`o?`) => [`IVNode`](IVNode.md)[]) \| `undefined`

***

### $watch

> **$watch**: (`o`, `cb`, `opt?`) => `void`

Defined in: [lib/core.ts:1654](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1654)

#### Parameters

##### o

`any`

##### cb

(`n`, `o`) => `void`

##### opt?

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

`void`

## Methods

### $emit()

> **$emit**(`name`, ...`arg`): `void`

Defined in: [lib/core.ts:1642](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1642)

#### Parameters

##### name

`string`

##### arg

...`any`

#### Returns

`void`

***

### $forceUpdate()

> **$forceUpdate**(): `void`

Defined in: [lib/core.ts:1643](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1643)

#### Returns

`void`

***

### $nextTick()

> **$nextTick**(): `Promise`\<`void`\>

Defined in: [lib/core.ts:1644](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1644)

#### Returns

`Promise`\<`void`\>

lib/core/interfaces/IVueObject.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVueObject

# Interface: IVueObject

Defined in: [lib/core.ts:1674](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1674)

## Methods

### createApp()

> **createApp**(`opt`): [`IVApp`](IVApp.md)

Defined in: [lib/core.ts:1675](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1675)

#### Parameters

##### opt

`any`

#### Returns

[`IVApp`](IVApp.md)

***

### h()

> **h**(`tag`, `props?`, `list?`): `any`

Defined in: [lib/core.ts:1683](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1683)

#### Parameters

##### tag

`string`

##### props?

`any`[] \| `Record`\<`string`, `any`\>

##### list?

`any`[]

#### Returns

`any`

***

### reactive()

> **reactive**\<`T`\>(`obj`): `T`

Defined in: [lib/core.ts:1677](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1677)

#### Type Parameters

##### T

`T`

#### Parameters

##### obj

`T`

#### Returns

`T`

***

### ref()

> **ref**\<`T`\>(`obj`): `object`

Defined in: [lib/core.ts:1676](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1676)

#### Type Parameters

##### T

`T` *extends* `string` \| `number`

#### Parameters

##### obj

`T`

#### Returns

`object`

##### value

> **value**: `T`

***

### watch()

> **watch**(`v`, `cb`, `opt`): `void`

Defined in: [lib/core.ts:1678](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1678)

#### Parameters

##### v

`any`

##### cb

(`n`, `o`) => `void` \| `Promise`\<`void`\>

##### opt

`Record`\<`string`, `string` \| `boolean`\>

#### Returns

`void`

lib/core/type-aliases/IVueOptionMergeFunction.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IVueOptionMergeFunction

# Type Alias: IVueOptionMergeFunction

> **IVueOptionMergeFunction** = (`to`, `from`, `instance`) => `any`

Defined in: [lib/core.ts:1687](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1687)

Vue 选项合并函数

## Parameters

### to

`unknown`

### from

`unknown`

### instance

[`IVue`](../interfaces/IVue.md)

## Returns

`any`

lib/core/type-aliases/TCurrent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / TCurrent

# Type Alias: TCurrent

> **TCurrent** = `string` \| [`AbstractForm`](../../form/classes/AbstractForm.md) \| [`AbstractPanel`](../../form/classes/AbstractPanel.md) \| [`AbstractControl`](../../control/classes/AbstractControl.md) \| [`AbstractApp`](../classes/AbstractApp.md)

Defined in: [lib/core.ts:1715](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1715)

lib/core/type-aliases/TGlobalEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / TGlobalEvent

# Type Alias: TGlobalEvent

> **TGlobalEvent** = `"activeChanged"` \| `"nativeLaunch"` \| `"openFiles"` \| `"authChanged"` \| `"hostServiceEvent"` \| `"trayCreated"` \| `"trayChanged"` \| `"trayRemoved"` \| `"error"` \| `"screenResize"` \| `"configChanged"` \| `"formCreated"` \| `"formRemoved"` \| `"formTitleChanged"` \| `"formIconChanged"` \| `"formStateMinChanged"` \| `"formStateMaxChanged"` \| `"formShowChanged"` \| `"formFocused"` \| `"formBlurred"` \| `"formFlash"` \| `"formShowInSystemTaskChange"` \| `"formHashChange"` \| `"taskStarted"` \| `"taskEnded"` \| `"webMcpStatusChanged"` \| `"launcherShowChanged"` \| `"launcherFolderNameChanged"` \| `"hashChanged"` \| `"keydown"` \| `"keyup"`

Defined in: [lib/core.ts:1544](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1544)

全局事件类型

lib/core/variables/config.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / config

# Variable: config

> **config**: [`IConfig`](../interfaces/IConfig.md)

Defined in: [lib/core.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L62)

Config 配置对象

lib/db/functions/close.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / close

# Function: close()

> **close**(`current`, `handleId`): `Promise`\<`boolean`\>

Defined in: [lib/db.ts:124](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L124)

关闭已打开的数据库句柄

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### handleId

`string`

数据库句柄 ID

## Returns

`Promise`\<`boolean`\>

是否关闭成功

lib/db/functions/execute.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / execute

# Function: execute()

> **execute**(`current`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/db.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L82)

执行写语句（INSERT / UPDATE / DELETE / DDL）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### handleId

`string`

数据库句柄 ID

### sql

`string`

SQL 语句

### params?

`any`[] = `[]`

绑定参数列表

## Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

执行结果，失败返回 null

lib/db/functions/isAvailable.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / isAvailable

# Function: isAvailable()

> **isAvailable**(): `boolean`

Defined in: [lib/db.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L29)

查询当前宿主是否提供数据库能力（Native 为内置 SQLite，WebOS 可接云端库或 OPFS SQLite）

## Returns

`boolean`

是否可用

lib/db/functions/openApp.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / openApp

# Function: openApp()

> **openApp**(`current`, `name?`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/db.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L39)

打开当前应用专属隔离数据库（按 config.id 隔离）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name?

`string` = `'default'`

数据库名，默认为 default

## Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

数据库句柄，宿主不支持或打开失败返回 null

lib/db/functions/openFile.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / openFile

# Function: openFile()

> **openFile**(`current`, `path`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/db.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L57)

按 ClickGo 标准虚拟路径打开指定数据库文件（如 /storage/path/to/data.db）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### path

`string`

ClickGo 标准路径

## Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

数据库句柄，无权限、宿主不支持或打开失败返回 null

lib/db/functions/query.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / query

# Function: query()

> **query**(`current`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/db.ts:104](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L104)

执行查询语句（SELECT）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### handleId

`string`

数据库句柄 ID

### sql

`string`

SQL 语句

### params?

`any`[] = `[]`

绑定参数列表

## Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

查询结果，失败返回 null

lib/db/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/db

# lib/db

## Functions

- [close](functions/close.md)
- [execute](functions/execute.md)
- [isAvailable](functions/isAvailable.md)
- [openApp](functions/openApp.md)
- [openFile](functions/openFile.md)
- [query](functions/query.md)

lib/dom/functions/clearWatch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / clearWatch

# Function: clearWatch()

> **clearWatch**(`taskId`): `void`

Defined in: [lib/dom.ts:1107](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1107)

清除某个任务下面的所有 watch 监视

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 id

## Returns

`void`

lib/dom/functions/clearWatchPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / clearWatchPosition

# Function: clearWatchPosition()

> **clearWatchPosition**(`formId`, `panelId?`): `void`

Defined in: [lib/dom.ts:641](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L641)

清除某个窗体的所有 watch position 监视，虽然窗体结束后相关监视永远不会再被执行，但是会形成冗余

## Parameters

### formId

`string`

窗体 id

### panelId?

`string`

若指定则只清除当前窗体的某个 panel 的 watch

## Returns

`void`

lib/dom/functions/clearWatchProperty.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / clearWatchProperty

# Function: clearWatchProperty()

> **clearWatchProperty**(`formId`, `panelId?`): `void`

Defined in: [lib/dom.ts:1560](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1560)

清除某个窗体的所有 watch property 监视，虽然窗体结束后相关监视永远不会再被执行，但是会形成冗余

## Parameters

### formId

`string`

窗体 id

### panelId?

`string`

若指定则只清除当前窗体的某个 panel 的 watch

## Returns

`void`

lib/dom/functions/clearWatchSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / clearWatchSize

# Function: clearWatchSize()

> **clearWatchSize**(`taskId`): `void`

Defined in: [lib/dom.ts:922](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L922)

清除某个任务的所有 watch size 监视

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 id

## Returns

`void`

lib/dom/functions/clearWatchStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / clearWatchStyle

# Function: clearWatchStyle()

> **clearWatchStyle**(`formId`, `panelId?`): `void`

Defined in: [lib/dom.ts:1351](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1351)

清除某个窗体的所有 watch style 监视

## Parameters

### formId

`string`

窗体 id

### panelId?

`string`

若指定则只清除当前窗体的某个 panel 的 watch

## Returns

`void`

无返回值

lib/dom/functions/createElement.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / createElement

# Function: createElement()

> **createElement**\<`T`\>(`tagName`): `HTMLElementTagNameMap`\[`T`\]

Defined in: [lib/dom.ts:2056](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2056)

创建 element

## Type Parameters

### T

`T` *extends* keyof `HTMLElementTagNameMap`

## Parameters

### tagName

`T`

标签名

## Returns

`HTMLElementTagNameMap`\[`T`\]

lib/dom/functions/createToStyleList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / createToStyleList

# Function: createToStyleList()

> **createToStyleList**(`taskId`): `void`

Defined in: [lib/dom.ts:378](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L378)

创建任务时连同一起创建的 style 标签

## Parameters

### taskId

`string`

任务 id

## Returns

`void`

lib/dom/functions/exitFullscreen.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / exitFullscreen

# Function: exitFullscreen()

> **exitFullscreen**(): `Promise`\<`boolean`\>

Defined in: [lib/dom.ts:2037](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2037)

退出全屏

## Returns

`Promise`\<`boolean`\>

lib/dom/functions/findParentByClass.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / findParentByClass

# Function: findParentByClass()

> **findParentByClass**(`el`, `name`): `HTMLElement` \| `null`

Defined in: [lib/dom.ts:1925](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1925)

通过 class 名查找上层所有标签是否存在

## Parameters

### el

`HTMLElement`

当前标签

### name

`string`

要查找的 class 名

## Returns

`HTMLElement` \| `null`

lib/dom/functions/findParentByData.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / findParentByData

# Function: findParentByData()

> **findParentByData**(`el`, `name`, `value?`): `HTMLElement` \| `null`

Defined in: [lib/dom.ts:1897](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1897)

通过 data 名查找上层所有标签是否存在

## Parameters

### el

`HTMLElement`

当前标签

### name

`string`

要查找的 data 名

### value?

`string`

data 对应的值，留空则代表只要匹配了名就可以

## Returns

`HTMLElement` \| `null`

lib/dom/functions/findParentByTag.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / findParentByTag

# Function: findParentByTag()

> **findParentByTag**(`el`, `name`): `HTMLElement` \| `null`

Defined in: [lib/dom.ts:1945](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1945)

通过 tagname 查找上层所有标签是否存在

## Parameters

### el

`HTMLElement`

当前标签

### name

`string`

要查找的 tagname 名，小写，如 table

## Returns

`HTMLElement` \| `null`

lib/dom/functions/fullscreen.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / fullscreen

# Function: fullscreen()

> **fullscreen**(): `Promise`\<`boolean`\>

Defined in: [lib/dom.ts:2019](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2019)

全屏

## Returns

`Promise`\<`boolean`\>

lib/dom/functions/getColorScheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getColorScheme

# Function: getColorScheme()

> **getColorScheme**(): `"system"` \| `"light"` \| `"dark"`

Defined in: [lib/dom.ts:2426](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2426)

获取当前宿主亮暗色策略

## Returns

`"system"` \| `"light"` \| `"dark"`

system、light 或 dark

lib/dom/functions/getElementRPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getElementRPosition

# Function: getElementRPosition()

> **getElementRPosition**(`el`, `wrap`): `object`

Defined in: [lib/dom.ts:2061](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2061)

获取元素的相对位置信息

## Parameters

### el

`HTMLElement`

### wrap

`HTMLElement`

## Returns

`object`

### height

> **height**: `number`

### left

> **left**: `number`

### top

> **top**: `number`

### width

> **width**: `number`

lib/dom/functions/getRectPoint.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getRectPoint

# Function: getRectPoint()

> **getRectPoint**(`el`, `wrap`, `pos`): `object`

Defined in: [lib/dom.ts:2079](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2079)

根据角位置获取八角坐标

## Parameters

### el

`HTMLElement`

### wrap

`HTMLElement`

### pos

`"b"` \| `"tr"` \| `"l"` \| `"r"` \| `"rb"` \| `"t"` \| `"lt"` \| `"bl"`

## Returns

`object`

### x

> **x**: `number`

### y

> **y**: `number`

lib/dom/functions/getScrollInlineOffset.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getScrollInlineOffset

# Function: getScrollInlineOffset()

> **getScrollInlineOffset**(`el`): `number`

Defined in: [lib/dom.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L202)

获取标准化后的逻辑 inline 横向滚动位置（距 inline-start）

## Parameters

### el

`HTMLElement`

滚动元素

## Returns

`number`

逻辑横向滚动位置

lib/dom/functions/getScrollLeft.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getScrollLeft

# Function: getScrollLeft()

> **getScrollLeft**(`el`): `number`

Defined in: [lib/dom.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L182)

获取标准化后的物理横向滚动位置（距内容物理左侧）

## Parameters

### el

`HTMLElement`

滚动元素

## Returns

`number`

物理横向滚动位置

lib/dom/functions/getStyleCount.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getStyleCount

# Function: getStyleCount()

> **getStyleCount**(`taskId`, `type`): `number`

Defined in: [lib/dom.ts:508](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L508)

获取任务中子类有几个子元素

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID

### type

`"form"` \| `"control"` \| `"theme"`

类型

## Returns

`number`

lib/dom/functions/getWatchCount.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getWatchCount

# Function: getWatchCount()

> **getWatchCount**(`taskId?`): `number`

Defined in: [lib/dom.ts:952](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L952)

获取当前 watch 中的元素总数

## Parameters

### taskId?

`string`

留空则获取全部总数

## Returns

`number`

lib/dom/functions/getWatchInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getWatchInfo

# Function: getWatchInfo()

> **getWatchInfo**(): [`IGetWatchInfoResult`](../interfaces/IGetWatchInfoResult.md)

Defined in: [lib/dom.ts:1587](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1587)

## Returns

[`IGetWatchInfoResult`](../interfaces/IGetWatchInfoResult.md)

lib/dom/functions/getWatchSizeCount.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / getWatchSizeCount

# Function: getWatchSizeCount()

> **getWatchSizeCount**(`taskId?`): `number`

Defined in: [lib/dom.ts:675](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L675)

获取当前 watch size 中的元素总数

## Parameters

### taskId?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

留空则获取全部总数

## Returns

`number`

lib/dom/functions/index.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / index

# Function: index()

> **index**(`el`): `number`

Defined in: [lib/dom.ts:1965](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1965)

判断一个元素是当前同级的第几位

## Parameters

### el

`HTMLElement`

要判断的元素

## Returns

`number`

lib/dom/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/dom.ts:2432](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2432)

## Returns

`void`

lib/dom/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/dom.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L29)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/dom/functions/inPage.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / inPage

# Function: inPage()

> **inPage**(`el`): `boolean`

Defined in: [lib/dom.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L78)

判断一个元素是否还存在于页面当中

## Parameters

### el

`HTMLElement`

要判断的元素

## Returns

`boolean`

lib/dom/functions/isRtl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isRtl

# Function: isRtl()

> **isRtl**(`el`): `boolean`

Defined in: [lib/dom.ts:119](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L119)

判断元素的 inline 方向是否为 RTL

## Parameters

### el

`Element` \| `null` \| `undefined`

要判断的元素；控件首次渲染时可能尚未生成实际元素

## Returns

`boolean`

是否 RTL

lib/dom/functions/isWatch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isWatch

# Function: isWatch()

> **isWatch**(`el`): `boolean`

Defined in: [lib/dom.ts:1099](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1099)

检测一个标签是否正在被 watchSize

## Parameters

### el

`HTMLElement`

要检测的标签

## Returns

`boolean`

lib/dom/functions/isWatchPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isWatchPosition

# Function: isWatchPosition()

> **isWatchPosition**(`el`): `boolean`

Defined in: [lib/dom.ts:632](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L632)

检测一个标签是否正在被 watchSize

## Parameters

### el

`HTMLElement`

要检测的标签

## Returns

`boolean`

lib/dom/functions/isWatchProperty.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isWatchProperty

# Function: isWatchProperty()

> **isWatchProperty**(`el`): `boolean`

Defined in: [lib/dom.ts:1551](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1551)

检测一个标签是否正在被 watchProperty

## Parameters

### el

`HTMLElement`

要检测的标签

## Returns

`boolean`

lib/dom/functions/isWatchSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isWatchSize

# Function: isWatchSize()

> **isWatchSize**(`el`): `boolean`

Defined in: [lib/dom.ts:914](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L914)

检测一个标签是否正在被 watchSize

## Parameters

### el

`HTMLElement`

要检测的标签

## Returns

`boolean`

lib/dom/functions/isWatchStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / isWatchStyle

# Function: isWatchStyle()

> **isWatchStyle**(`el`): `boolean`

Defined in: [lib/dom.ts:1341](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1341)

检测一个标签是否正在被 watchStyle

## Parameters

### el

`HTMLElement`

要检测的标签

## Returns

`boolean`

是否有属于该元素的样式监听

lib/dom/functions/onDarkChange.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / onDarkChange

# Function: onDarkChange()

> **onDarkChange**(`listener`): () => `void`

Defined in: [lib/dom.ts:2382](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2382)

**`Internal`**

订阅系统亮暗态（dom.is.dark）变化，供框架内部模块（如 theme.applyMode）自动响应

## Parameters

### listener

(`dark`) => `void`

变化回调，参数为最新是否深色

## Returns

取消订阅函数

() => `void`

lib/dom/functions/pruneDetachedWatchers.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / pruneDetachedWatchers

# Function: pruneDetachedWatchers()

> **pruneDetachedWatchers**(): `void`

Defined in: [lib/dom.ts:1132](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1132)

立即清理已脱离文档的 watchSize 与 watch 监听记录，避免游离 DOM 滞留至后台定时周期

## Returns

`void`

lib/dom/functions/pushStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / pushStyle

# Function: pushStyle()

> **pushStyle**(`taskId`, `style`, `type?`, `formId?`, `panelId?`): `void`

Defined in: [lib/dom.ts:402](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L402)

将 style 内容写入 dom

## Parameters

### taskId

`string`

当前任务 ID

### style

`string`

样式内容

### type?

`"form"` \| `"global"` \| `"control"` \| `"theme"`

插入的类型

### formId?

`string` = `''`

当前窗体 ID（global 下可空，theme 下为主题唯一标识符，control 下为控件名）

### panelId?

`string`

若是 panel 中创建的则需要指定 panelId，仅 type 为 form 有效

## Returns

`void`

lib/dom/functions/removeFromStyleList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / removeFromStyleList

# Function: removeFromStyleList()

> **removeFromStyleList**(`taskId`): `void`

Defined in: [lib/dom.ts:388](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L388)

任务结束时需要移除 task 的所有 style

## Parameters

### taskId

`string`

任务 id

## Returns

`void`

lib/dom/functions/removeStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / removeStyle

# Function: removeStyle()

> **removeStyle**(`taskId`, `type?`, `formId?`, `panelId?`): `void`

Defined in: [lib/dom.ts:464](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L464)

移除 style 样式 dom

## Parameters

### taskId

`string`

要移除的任务 ID

### type?

`"form"` \| `"global"` \| `"control"` \| `"theme"`

移除的类型

### formId?

`string` = `''`

要移除的窗体 ID

### panelId?

`string`

type 为 form 模式下若不指定则当前 form 包含 panel 的样式都会被移除

## Returns

`void`

lib/dom/functions/setColorScheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setColorScheme

# Function: setColorScheme()

> **setColorScheme**(`current`, `scheme`): `boolean`

Defined in: [lib/dom.ts:2413](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2413)

由宿主（如 WebOS）覆盖或恢复 ClickGo 系统亮暗态（驱动 dom.is.dark）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### scheme

`"system"` \| `"light"` \| `"dark"`

system 跟随真实 OS/浏览器，light/dark 强制指定宿主亮暗态

## Returns

`boolean`

是否设置成功

lib/dom/functions/setGlobalCursor.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setGlobalCursor

# Function: setGlobalCursor()

> **setGlobalCursor**(`type?`): `void`

Defined in: [lib/dom.ts:263](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L263)

设置全局鼠标样式

## Parameters

### type?

`string`

样式或留空，留空代表取消

## Returns

`void`

lib/dom/functions/setGlobalTransition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setGlobalTransition

# Function: setGlobalTransition()

> **setGlobalTransition**(`enable`): `void`

Defined in: [lib/dom.ts:287](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L287)

启用/禁用全局 transition

## Parameters

### enable

`boolean`

是否启用

## Returns

`void`

lib/dom/functions/setScrollInlineOffset.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setScrollInlineOffset

# Function: setScrollInlineOffset()

> **setScrollInlineOffset**(`el`, `value`): `void`

Defined in: [lib/dom.ts:217](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L217)

设置标准化后的逻辑 inline 横向滚动位置（距 inline-start）

## Parameters

### el

`HTMLElement`

滚动元素

### value

`number`

逻辑横向滚动位置

## Returns

`void`

lib/dom/functions/setScrollLeft.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setScrollLeft

# Function: setScrollLeft()

> **setScrollLeft**(`el`, `value`): `void`

Defined in: [lib/dom.ts:192](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L192)

设置标准化后的物理横向滚动位置（距内容物理左侧）

## Parameters

### el

`HTMLElement`

滚动元素

### value

`number`

物理横向滚动位置

## Returns

`void`

lib/dom/functions/siblingsData.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / siblingsData

# Function: siblingsData()

> **siblingsData**(`el`, `name`): `HTMLElement`[]

Defined in: [lib/dom.ts:2004](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2004)

查找指定 el 的同级的存在 data 的元素

## Parameters

### el

`HTMLElement`

基准

### name

`string`

data 名，不含 data-

## Returns

`HTMLElement`[]

HTMLElement[]

lib/dom/functions/siblings.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / siblings

# Function: siblings()

> **siblings**(`el`): `HTMLElement`[]

Defined in: [lib/dom.ts:1983](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1983)

查找指定 el 的同级所有元素

## Parameters

### el

`HTMLElement`

基准

## Returns

`HTMLElement`[]

HTMLElement[]

lib/dom/functions/unwatch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / unwatch

# Function: unwatch()

> **unwatch**(`taskId`, `el`): `void`

Defined in: [lib/dom.ts:1078](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1078)

移除监视 Element 对象变动

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 id

### el

`HTMLElement`

要移除监视

## Returns

`void`

lib/dom/functions/unwatchPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / unwatchPosition

# Function: unwatchPosition()

> **unwatchPosition**(`el`): `void`

Defined in: [lib/dom.ts:598](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L598)

移除监视 Element 对象位置

## Parameters

### el

`HTMLElement`

要移除监视

## Returns

`void`

lib/dom/functions/unwatchSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / unwatchSize

# Function: unwatchSize()

> **unwatchSize**(`el`): `void`

Defined in: [lib/dom.ts:834](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L834)

移除监视 Element 对象大小

## Parameters

### el

`HTMLElement`

要移除监视

## Returns

`void`

lib/dom/functions/unwatchSizeMulti.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / unwatchSizeMulti

# Function: unwatchSizeMulti()

> **unwatchSizeMulti**(`current`, `el`, `cb?`): `void`

Defined in: [lib/dom.ts:889](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L889)

移除当前任务的可共存 Element 大小监视

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前执行的任务

### el

`HTMLElement`

要移除监视的元素

### cb?

() => `void` \| `Promise`\<`void`\>

只移除此回调，留空则移除当前任务在本元素上的全部可共存回调

## Returns

`void`

lib/dom/functions/unwatchStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / unwatchStyle

# Function: unwatchStyle()

> **unwatchStyle**(`el`, `name?`, `cb?`): `void`

Defined in: [lib/dom.ts:1312](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1312)

取消元素的样式监听，可只移除指定属性或指定回调

## Parameters

### el

`HTMLElement`

要取消监听的元素，移出页面后仍可取消

### name?

`string` \| `string`[]

样式名，留空则匹配全部属性

### cb?

[`TWatchStyleCallback`](../type-aliases/TWatchStyleCallback.md)

只移除此回调，留空则移除匹配属性的全部回调

## Returns

`void`

无返回值

lib/dom/functions/watch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watch

# Function: watch()

> **watch**(`current`, `el`, `cb`, `mode?`, `immediate?`): `boolean`

Defined in: [lib/dom.ts:976](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L976)

添加 DOM 内容变化监视

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务

### el

`HTMLElement`

dom 对象

### cb

(`mutations`) => `void` \| `Promise`\<`void`\>

回调

### mode?

`"default"` \| `"style"` \| `"text"` \| `"child"` \| `"childsub"`

监听模式，默认 default

### immediate?

`boolean` = `false`

## Returns

`boolean`

lib/dom/functions/watchPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watchPosition

# Function: watchPosition()

> **watchPosition**(`el`, `cb`, `immediate?`): `boolean`

Defined in: [lib/dom.ts:545](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L545)

添加监视 Element 对象位置，元素移除后自动停止监视，已经监视中的不会再次监视，请短时间使用（虽然本方法也可以监听 element 的大小改变，但这是监听位置改变的副产品，如果仅仅监听大小改变请使用效率更高的 watch size）

## Parameters

### el

`HTMLElement`

要监视的大小

### cb

(`state`) => `void` \| `Promise`\<`void`\>

回调函数

### immediate?

`boolean` = `false`

立刻先执行一次回调

## Returns

`boolean`

lib/dom/functions/watchProperty.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watchProperty

# Function: watchProperty()

> **watchProperty**(`el`, `name`, `cb`, `immediate?`): `void`

Defined in: [lib/dom.ts:1481](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1481)

监听一个对象的属性变化

## Parameters

### el

`HTMLElement`

对象

### name

`string` \| `string`[]

属性名

### cb

(`name`, `value`) => `void` \| `Promise`\<`void`\>

回调函数

### immediate?

`boolean` = `false`

是否立即执行一次

## Returns

`void`

lib/dom/functions/watchSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watchSize

# Function: watchSize()

> **watchSize**(`current`, `el`, `cb`, `immediate?`): `boolean`

Defined in: [lib/dom.ts:797](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L797)

添加监视 Element 对象大小，元素移除后自动停止监视，已经通过本方法监视的不会再次监视

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前执行的任务

### el

`HTMLElement`

要监视的大小

### cb

() => `void` \| `Promise`\<`void`\>

回调函数

### immediate?

`boolean` = `false`

立刻先执行一次回调

## Returns

`boolean`

lib/dom/functions/watchSizeMulti.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watchSizeMulti

# Function: watchSizeMulti()

> **watchSizeMulti**(`current`, `el`, `cb`, `immediate?`): `boolean`

Defined in: [lib/dom.ts:850](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L850)

添加可与其他订阅者共存的 Element 大小监视

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前执行的任务

### el

`HTMLElement`

要监视的大小

### cb

() => `void` \| `Promise`\<`void`\>

回调函数

### immediate?

`boolean` = `false`

立刻先执行一次回调

## Returns

`boolean`

lib/dom/functions/watchStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / watchStyle

# Function: watchStyle()

> **watchStyle**(`el`, `name`, `cb`, `immediate?`): `void`

Defined in: [lib/dom.ts:1240](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1240)

监听一个标签的计算后样式的变化

## Parameters

### el

`HTMLElement`

对象

### name

`string` \| `string`[]

样式名

### cb

[`TWatchStyleCallback`](../type-aliases/TWatchStyleCallback.md)

变更回调

### immediate?

`boolean` = `false`

是否立刻执行一次

## Returns

`void`

无返回值

lib/dom/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/dom

# lib/dom

## Interfaces

- [IDomSize](interfaces/IDomSize.md)
- [IGetWatchInfoResult](interfaces/IGetWatchInfoResult.md)
- [IWatchItem](interfaces/IWatchItem.md)
- [IWatchPositionItem](interfaces/IWatchPositionItem.md)
- [IWatchSizeItem](interfaces/IWatchSizeItem.md)

## Type Aliases

- [TDomBorder](type-aliases/TDomBorder.md)
- [TDomBorderCustom](type-aliases/TDomBorderCustom.md)
- [TWatchStyleCallback](type-aliases/TWatchStyleCallback.md)

## Variables

- [dpi](variables/dpi.md)
- [hues](variables/hues.md)
- [is](variables/is.md)
- [mic](variables/mic.md)

## Functions

- [clearWatch](functions/clearWatch.md)
- [clearWatchPosition](functions/clearWatchPosition.md)
- [clearWatchProperty](functions/clearWatchProperty.md)
- [clearWatchSize](functions/clearWatchSize.md)
- [clearWatchStyle](functions/clearWatchStyle.md)
- [createElement](functions/createElement.md)
- [createToStyleList](functions/createToStyleList.md)
- [exitFullscreen](functions/exitFullscreen.md)
- [findParentByClass](functions/findParentByClass.md)
- [findParentByData](functions/findParentByData.md)
- [findParentByTag](functions/findParentByTag.md)
- [fullscreen](functions/fullscreen.md)
- [getColorScheme](functions/getColorScheme.md)
- [getElementRPosition](functions/getElementRPosition.md)
- [getRectPoint](functions/getRectPoint.md)
- [getScrollInlineOffset](functions/getScrollInlineOffset.md)
- [getScrollLeft](functions/getScrollLeft.md)
- [getStyleCount](functions/getStyleCount.md)
- [getWatchCount](functions/getWatchCount.md)
- [getWatchInfo](functions/getWatchInfo.md)
- [getWatchSizeCount](functions/getWatchSizeCount.md)
- [index](functions/index.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [inPage](functions/inPage.md)
- [isRtl](functions/isRtl.md)
- [isWatch](functions/isWatch.md)
- [isWatchPosition](functions/isWatchPosition.md)
- [isWatchProperty](functions/isWatchProperty.md)
- [isWatchSize](functions/isWatchSize.md)
- [isWatchStyle](functions/isWatchStyle.md)
- [onDarkChange](functions/onDarkChange.md)
- [pruneDetachedWatchers](functions/pruneDetachedWatchers.md)
- [pushStyle](functions/pushStyle.md)
- [removeFromStyleList](functions/removeFromStyleList.md)
- [removeStyle](functions/removeStyle.md)
- [setColorScheme](functions/setColorScheme.md)
- [setGlobalCursor](functions/setGlobalCursor.md)
- [setGlobalTransition](functions/setGlobalTransition.md)
- [setScrollInlineOffset](functions/setScrollInlineOffset.md)
- [setScrollLeft](functions/setScrollLeft.md)
- [siblings](functions/siblings.md)
- [siblingsData](functions/siblingsData.md)
- [unwatch](functions/unwatch.md)
- [unwatchPosition](functions/unwatchPosition.md)
- [unwatchSize](functions/unwatchSize.md)
- [unwatchSizeMulti](functions/unwatchSizeMulti.md)
- [unwatchStyle](functions/unwatchStyle.md)
- [watch](functions/watch.md)
- [watchPosition](functions/watchPosition.md)
- [watchProperty](functions/watchProperty.md)
- [watchSize](functions/watchSize.md)
- [watchSizeMulti](functions/watchSizeMulti.md)
- [watchStyle](functions/watchStyle.md)

lib/dom/interfaces/IDomSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / IDomSize

# Interface: IDomSize

Defined in: [lib/dom.ts:2533](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2533)

Element 的大小

## Properties

### border

> **border**: `object`

Defined in: [lib/dom.ts:2546](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2546)

#### bottom

> **bottom**: `number`

#### left

> **left**: `number`

#### right

> **right**: `number`

#### top

> **top**: `number`

***

### bottom

> **bottom**: `number`

Defined in: [lib/dom.ts:2536](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2536)

***

### clientHeight

> **clientHeight**: `number`

Defined in: [lib/dom.ts:2552](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2552)

***

### clientWidth

> **clientWidth**: `number`

Defined in: [lib/dom.ts:2553](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2553)

***

### height

> **height**: `number`

Defined in: [lib/dom.ts:2539](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2539)

***

### innerHeight

> **innerHeight**: `number`

Defined in: [lib/dom.ts:2555](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2555)

***

### innerWidth

> **innerWidth**: `number`

Defined in: [lib/dom.ts:2554](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2554)

***

### left

> **left**: `number`

Defined in: [lib/dom.ts:2537](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2537)

***

### padding

> **padding**: `object`

Defined in: [lib/dom.ts:2540](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2540)

#### bottom

> **bottom**: `number`

#### left

> **left**: `number`

#### right

> **right**: `number`

#### top

> **top**: `number`

***

### right

> **right**: `number`

Defined in: [lib/dom.ts:2535](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2535)

***

### scrollHeight

> **scrollHeight**: `number`

Defined in: [lib/dom.ts:2557](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2557)

***

### scrollWidth

> **scrollWidth**: `number`

Defined in: [lib/dom.ts:2556](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2556)

***

### top

> **top**: `number`

Defined in: [lib/dom.ts:2534](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2534)

***

### width

> **width**: `number`

Defined in: [lib/dom.ts:2538](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2538)

lib/dom/interfaces/IGetWatchInfoResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / IGetWatchInfoResult

# Interface: IGetWatchInfoResult

Defined in: [lib/dom.ts:2591](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2591)

获取当前正在监视中的 property、style 和 position 的元素信息

## Properties

### default

> **default**: `Record`\<`string`, \{ `position`: \{ `count`: `number`; \}; `property`: \{ `count`: `number`; `list`: `string`[]; \}; `style`: \{ `count`: `number`; `list`: `string`[]; \}; \}\>

Defined in: [lib/dom.ts:2593](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2593)

***

### formId

> **formId**: `string`

Defined in: [lib/dom.ts:2592](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2592)

***

### panels

> **panels**: `Record`\<`string`, `Record`\<`string`, \{ `position`: \{ `count`: `number`; \}; `property`: \{ `count`: `number`; `list`: `string`[]; \}; `style`: \{ `count`: `number`; `list`: `string`[]; \}; \}\>\>

Defined in: [lib/dom.ts:2606](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2606)

lib/dom/interfaces/IWatchItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / IWatchItem

# Interface: IWatchItem

Defined in: [lib/dom.ts:2584](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2584)

监视变化中的元素

## Properties

### el

> **el**: `HTMLElement`

Defined in: [lib/dom.ts:2585](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2585)

***

### mo

> **mo**: `MutationObserver`

Defined in: [lib/dom.ts:2586](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2586)

***

### taskId?

> `optional` **taskId?**: `string`

Defined in: [lib/dom.ts:2587](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2587)

lib/dom/interfaces/IWatchPositionItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / IWatchPositionItem

# Interface: IWatchPositionItem

Defined in: [lib/dom.ts:2561](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2561)

监视位置中的元素

## Properties

### el

> **el**: `HTMLElement`

Defined in: [lib/dom.ts:2562](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2562)

***

### handler

> **handler**: (`state`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/dom.ts:2564](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2564)

#### Parameters

##### state

###### position

`boolean`

###### size

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### rect

> **rect**: `DOMRect`

Defined in: [lib/dom.ts:2563](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2563)

lib/dom/interfaces/IWatchSizeItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / IWatchSizeItem

# Interface: IWatchSizeItem

Defined in: [lib/dom.ts:2571](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2571)

监视大小中的元素

## Properties

### el

> **el**: `HTMLElement`

Defined in: [lib/dom.ts:2572](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2572)

***

### handler?

> `optional` **handler?**: `object`

Defined in: [lib/dom.ts:2573](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2573)

#### handler

> **handler**: () => `void` \| `Promise`\<`void`\>

##### Returns

`void` \| `Promise`\<`void`\>

#### taskId

> **taskId**: `string`

***

### handlers

> **handlers**: `object`[]

Defined in: [lib/dom.ts:2577](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2577)

#### handler

> **handler**: () => `void` \| `Promise`\<`void`\>

##### Returns

`void` \| `Promise`\<`void`\>

#### taskId

> **taskId**: `string`

lib/dom/type-aliases/TDomBorderCustom.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / TDomBorderCustom

# Type Alias: TDomBorderCustom

> **TDomBorderCustom** = [`TDomBorder`](TDomBorder.md) \| \{ `height?`: `number`; `left`: `number`; `top?`: `number`; `width`: `number`; \}

Defined in: [lib/dom.ts:2530](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2530)

lib/dom/type-aliases/TDomBorder.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / TDomBorder

# Type Alias: TDomBorder

> **TDomBorder** = `"lt"` \| `"t"` \| `"tr"` \| `"r"` \| `"rb"` \| `"b"` \| `"bl"` \| `"l"` \| `""`

Defined in: [lib/dom.ts:2528](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2528)

方向类型，从左上开始

lib/dom/type-aliases/TWatchStyleCallback.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / TWatchStyleCallback

# Type Alias: TWatchStyleCallback

> **TWatchStyleCallback** = (`name`, `value`, `old`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/dom.ts:1170](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L1170)

样式变化通知回调

## Parameters

### name

`string`

CSS 属性名

### value

`string`

当前计算样式值

### old

`string`

上次记录的计算样式值

## Returns

`void` \| `Promise`\<`void`\>

无返回值，可异步完成

lib/dom/variables/dpi.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / dpi

# Variable: dpi

> `const` **dpi**: `number`

Defined in: [lib/dom.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L233)

lib/dom/variables/hues.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / hues

# Variable: hues

> `const` **hues**: `string`[] = `[]`

Defined in: [lib/dom.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L53)

hue 色盘

lib/dom/variables/is.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / is

# Variable: is

> **is**: `object`

Defined in: [lib/dom.ts:237](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L237)

相关状态

## Type Declaration

### active

> **active**: `boolean`

宿主页面当前是否可见且拥有焦点

### ctrl

> **ctrl**: `boolean`

### dark

> **dark**: `boolean`

是否是黑暗模式

### full

> **full**: `boolean`

当前是否是全屏

### keyboard

> **keyboard**: `boolean`

虚拟键盘是否正在显示

### meta

> **meta**: `boolean`

### move

> **move**: `boolean`

### shift

> **shift**: `boolean`

### transition

> **transition**: `boolean`

动画开启状态

lib/dom/variables/mic.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / mic

# Variable: mic

> `const` **mic**: `object`

Defined in: [lib/dom.ts:2240](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2240)

麦克风通过 WebSocket 对讲

## Type Declaration

### start

> **start**: (`ws`, `opts`) => `Promise`\<`boolean`\>

开始对讲

#### Parameters

##### ws

`string`

ws:// wss://

##### opts?

选项

###### onProcess?

(`data`) => `void` \| `Promise`\<`void`\>

rms 音量回调

###### onStart?

() => `void` \| `Promise`\<`void`\>

开始事件回调，此时说话才会被发送

###### onStop?

() => `void` \| `Promise`\<`void`\>

结束事件回调，主动结束也会回调

###### onVoiceEnd?

() => `void` \| `Promise`\<`void`\>

有人声结束

###### onVoiceStart?

() => `void` \| `Promise`\<`void`\>

有人声开始

###### rtn?

`boolean`

需要初次 message 认证返回 { "result": 1 } 后才开始对讲，默认为 true

#### Returns

`Promise`\<`boolean`\>

### stop

> **stop**: () => `void`

结束对讲

#### Returns

`void`

lib/form/classes/AbstractComponent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / AbstractComponent

# Abstract Class: AbstractComponent

Defined in: [lib/form/abstract-component.ts:8](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L8)

Form/Panel 内使用的应用局部组件抽象类

## Extends

- `AbstractCommon`

## Constructors

### Constructor

> **new AbstractComponent**(): `AbstractComponent`

#### Returns

`AbstractComponent`

#### Inherited from

`AbstractCommon.constructor`

## Properties

### components

> `readonly` **components**: `Record`\<`string`, () => `AbstractComponent`\> = `{}`

Defined in: [lib/form/abstract-component.ts:11](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L11)

当前组件内继续局部注册的应用组件

#### Overrides

`AbstractCommon.components`

***

### emits

> `readonly` **emits**: `Record`\<`string`, `null` \| ((`payload`) => `boolean`)\> = `{}`

Defined in: [lib/form/abstract-component.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L74)

组件事件，由用户定义重写

***

### packageFiles

> `readonly` **packageFiles**: `Record`\<`string`, `Blob` \| `string`\> = `{}`

Defined in: [lib/form/abstract-component.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L68)

组件内部文件，由系统重写

***

### props

> `readonly` **props**: `object` = `{}`

Defined in: [lib/form/abstract-component.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L71)

组件参数，由用户定义重写

***

### slots

> `readonly` **slots**: `Record`\<`string`, () => `any`[]\> = `{}`

Defined in: [lib/form/abstract-component.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L77)

组件的子插槽

## Accessors

### classPrepend

#### Get Signature

> **get** **classPrepend**(): (`cla`) => `string`

Defined in: [lib/form/abstract-component.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L58)

应用组件动态 class 的隔离前缀

##### Returns

(`cla`) => `string`

#### Overrides

`AbstractCommon.classPrepend`

***

### controlName

#### Get Signature

> **get** **controlName**(): `string`

Defined in: [lib/form/base.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L23)

当前控件的名字

##### Returns

`string`

#### Set Signature

> **set** **controlName**(`v`): `void`

Defined in: [lib/form/base.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L27)

##### Parameters

###### v

`string`

##### Returns

`void`

#### Inherited from

`AbstractCommon.controlName`

***

### element

#### Get Signature

> **get** **element**(): `HTMLElement`

Defined in: [lib/form/base.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L141)

获取当前的 HTML DOM

##### Returns

`HTMLElement`

#### Inherited from

`AbstractCommon.element`

***

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/form/base.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L17)

当前文件在包内的路径

##### Returns

`string`

#### Inherited from

`AbstractCommon.filename`

***

### findex

#### Get Signature

> **get** **findex**(): `number`

Defined in: [lib/form/abstract-component.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L14)

当前组件所在窗体的创建序号

##### Returns

`number`

***

### fl

#### Get Signature

> **get** **fl**(): (`key`, `data?`) => `string`

Defined in: [lib/form/abstract-component.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L48)

获取宿主窗体语言内容

##### Returns

(`key`, `data?`) => `string`

***

### formFocus

#### Get Signature

> **get** **formFocus**(): `boolean`

Defined in: [lib/form/abstract-component.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L36)

当前组件是否跟随宿主窗体获得焦点

##### Returns

`boolean`

#### Overrides

`AbstractCommon.formFocus`

***

### formId

#### Get Signature

> **get** **formId**(): `string`

Defined in: [lib/form/base.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L43)

当前的窗体 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.formId`

***

### hasSlot

#### Get Signature

> **get** **hasSlot**(): (`name?`) => `boolean`

Defined in: [lib/form/abstract-component.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L103)

判断指定插槽是否存在可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本

##### Returns

按插槽名判断是否存在可见内容的函数

(`name?`) => `boolean`

***

### l

#### Get Signature

> **get** **l**(): (`key`, `data?`) => `string`

Defined in: [lib/form/abstract-component.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L41)

获取宿主 Form/Panel 的语言内容

##### Returns

(`key`, `data?`) => `string`

#### Overrides

`AbstractCommon.l`

***

### locale

#### Get Signature

> **get** **locale**(): `string`

Defined in: [lib/form/base.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L69)

当前的语言

##### Returns

`string`

#### Inherited from

`AbstractCommon.locale`

***

### localeDirection

#### Get Signature

> **get** **localeDirection**(): `"ltr"` \| `"rtl"`

Defined in: [lib/form/base.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L80)

当前语言的书写方向

##### Returns

`"ltr"` \| `"rtl"`

#### Inherited from

`AbstractCommon.localeDirection`

***

### localeTag

#### Get Signature

> **get** **localeTag**(): `string`

Defined in: [lib/form/base.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L75)

当前语言的标准 HTML lang 标签

##### Returns

`string`

#### Inherited from

`AbstractCommon.localeTag`

***

### nextTick

#### Get Signature

> **get** **nextTick**(): () => `Promise`\<`void`\>

Defined in: [lib/form/base.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L148)

等待渲染

##### Returns

() => `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.nextTick`

***

### parent

#### Get Signature

> **get** **parent**(): `never`

Defined in: [lib/form/abstract-component.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L138)

获取上层控件或组件

##### Returns

`never`

***

### parentByAccess

#### Get Signature

> **get** **parentByAccess**(): (`name`, `val`) => `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/form/abstract-component.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L157)

根据 access 查询上层对象

##### Returns

(`name`, `val`) => `Record`\<`string`, `any`\> \| `null`

***

### parentByName

#### Get Signature

> **get** **parentByName**(): (`controlName`) => `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/form/abstract-component.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L143)

根据 controlName 查询上层对象

##### Returns

(`controlName`) => `Record`\<`string`, `any`\> \| `null`

***

### path

#### Get Signature

> **get** **path**(): `string`

Defined in: [lib/form/base.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L57)

当前文件的包内路径不以 / 结尾

##### Returns

`string`

#### Inherited from

`AbstractCommon.path`

***

### prep

#### Get Signature

> **get** **prep**(): `string`

Defined in: [lib/form/base.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L63)

样式独占前缀

##### Returns

`string`

#### Inherited from

`AbstractCommon.prep`

***

### propArray

#### Get Signature

> **get** **propArray**(): (`name`) => `any`[]

Defined in: [lib/form/abstract-component.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L128)

获取 props 中的 array 类型值

##### Returns

(`name`) => `any`[]

***

### propBoolean

#### Get Signature

> **get** **propBoolean**(): (`name`) => `boolean`

Defined in: [lib/form/abstract-component.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L113)

获取 props 中的 boolean 类型值

##### Returns

(`name`) => `boolean`

***

### propInt

#### Get Signature

> **get** **propInt**(): (`name`) => `number`

Defined in: [lib/form/abstract-component.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L123)

获取 props 中的 int 类型值

##### Returns

(`name`) => `number`

***

### propNumber

#### Get Signature

> **get** **propNumber**(): (`name`) => `number`

Defined in: [lib/form/abstract-component.ts:118](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L118)

获取 props 中的 number 类型值

##### Returns

(`name`) => `number`

***

### refs

#### Get Signature

> **get** **refs**(): `Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

Defined in: [lib/form/base.ts:136](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L136)

获取 refs 情况

##### Returns

`Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

#### Inherited from

`AbstractCommon.refs`

***

### rootForm

#### Get Signature

> **get** **rootForm**(): [`AbstractForm`](AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/form/abstract-component.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L21)

##### Returns

[`AbstractForm`](AbstractForm.md) & `Record`\<`string`, `any`\>

***

### slotsAll

#### Get Signature

> **get** **slotsAll**(): (`name`) => `any`[]

Defined in: [lib/form/abstract-component.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L80)

获取某插槽所有子项

##### Returns

(`name`) => `any`[]

***

### taskId

#### Get Signature

> **get** **taskId**(): `string`

Defined in: [lib/form/base.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L37)

当前的任务 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.taskId`

## Methods

### allowEvent()

> **allowEvent**(`e`): `boolean`

Defined in: [lib/form/base.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L156)

判断当前事件可否执行

#### Parameters

##### e

`PointerEvent` \| `KeyboardEvent`

鼠标、触摸、键盘事件

#### Returns

`boolean`

#### Inherited from

`AbstractCommon.allowEvent`

***

### emit()

> **emit**(`name`, ...`v`): `void`

Defined in: [lib/form/abstract-component.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L133)

向上触发组件事件

#### Parameters

##### name

`string`

##### v

...`any`[]

#### Returns

`void`

***

### onBeforeCreate()

> **onBeforeCreate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L186)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeCreate`

***

### onBeforeMount()

> **onBeforeMount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L194)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeMount`

***

### onBeforeUnmount()

> **onBeforeUnmount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L206)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUnmount`

***

### onBeforeUpdate()

> **onBeforeUpdate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L198)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUpdate`

***

### onCreated()

> **onCreated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L190)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onCreated`

***

### onMounted()

> **onMounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-component.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-component.ts#L171)

组件挂载好后触发

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUnmounted()

> **onUnmounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L210)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUnmounted`

***

### onUpdated()

> **onUpdated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L202)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUpdated`

***

### send()

> **send**(`fid`, `obj`): `void`

Defined in: [lib/form/base.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L178)

给一个窗体发送一个对象，不会知道成功与失败状态

#### Parameters

##### fid

`string`

formId 要接收对象的 form id

##### obj

`Record`\<`string`, `any`\>

要发送的对象

#### Returns

`void`

#### Inherited from

`AbstractCommon.send`

***

### trigger()

> **trigger**(`name`, `param1?`, `param2?`): `Promise`\<`void`\>

Defined in: [lib/form/base.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L166)

触发系统方法

#### Parameters

##### name

[`TGlobalEvent`](../../core/type-aliases/TGlobalEvent.md)

方法名

##### param1?

`string` \| `boolean` \| `Error`

参数1

##### param2?

`string` = `''`

参数2

#### Returns

`Promise`\<`void`\>

#### Inherited from

`AbstractCommon.trigger`

***

### watch()

> **watch**\<`T`, `TK`, `TR`\>(`name`, `cb`, `opt?`): () => `void`

Defined in: [lib/form/base.ts:122](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L122)

监视变动

#### Type Parameters

##### T

`T` *extends* `AbstractComponent`

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

##### TR

`TR`

#### Parameters

##### name

`TK` \| (() => `TR`)

监视的属性

##### cb

(`val`, `old`) => `void` \| `Promise`\<`void`\>

回调

##### opt?

参数

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

() => `void`

#### Inherited from

`AbstractCommon.watch`

lib/form/classes/AbstractForm.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / AbstractForm

# Abstract Class: AbstractForm

Defined in: [lib/form/abstract-form.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L23)

窗体的抽象类

## Extends

- `AbstractCommon`

## Constructors

### Constructor

> **new AbstractForm**(): `AbstractForm`

#### Returns

`AbstractForm`

#### Inherited from

`AbstractCommon.constructor`

## Properties

### components

> `readonly` **components**: `Record`\<`string`, () => [`AbstractComponent`](AbstractComponent.md)\> = `{}`

Defined in: [lib/form/base.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L14)

当前视图内局部注册的应用组件

#### Inherited from

`AbstractCommon.components`

***

### dialogResult

> **dialogResult**: `string` = `''`

Defined in: [lib/form/abstract-form.ts:442](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L442)

本轮模态返回值，每次开始 showDialog 时清空，hide 或 close 时返回

***

### isNativeNoFrameFirst

> **isNativeNoFrameFirst**: `boolean` = `false`

Defined in: [lib/form/abstract-form.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L74)

是否是 native 下无边框的第一个窗体

***

### isReady

> **isReady**: `boolean` = `false`

Defined in: [lib/form/abstract-form.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L71)

当前是否完全创建完毕

***

### lockLoading

> **lockLoading**: `boolean` = `false`

Defined in: [lib/form/abstract-form.ts:226](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L226)

是否阻止任何人修改 loading

## Accessors

### bottomMost

#### Get Signature

> **get** **bottomMost**(): `boolean`

Defined in: [lib/form/abstract-form.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L111)

是否是置底

##### Returns

`boolean`

#### Set Signature

> **set** **bottomMost**(`v`): `void`

Defined in: [lib/form/abstract-form.ts:116](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L116)

##### Parameters

###### v

`boolean`

##### Returns

`void`

***

### classPrepend

#### Get Signature

> **get** **classPrepend**(): (`cla`) => `string`

Defined in: [lib/form/base.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L106)

layout 中 :class 的转义

##### Returns

(`cla`) => `string`

#### Inherited from

`AbstractCommon.classPrepend`

***

### controlName

#### Get Signature

> **get** **controlName**(): `string`

Defined in: [lib/form/base.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L23)

当前控件的名字

##### Returns

`string`

#### Set Signature

> **set** **controlName**(`v`): `void`

Defined in: [lib/form/base.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L27)

##### Parameters

###### v

`string`

##### Returns

`void`

#### Inherited from

`AbstractCommon.controlName`

***

### element

#### Get Signature

> **get** **element**(): `HTMLElement`

Defined in: [lib/form/base.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L141)

获取当前的 HTML DOM

##### Returns

`HTMLElement`

#### Inherited from

`AbstractCommon.element`

***

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/form/base.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L17)

当前文件在包内的路径

##### Returns

`string`

#### Inherited from

`AbstractCommon.filename`

***

### findex

#### Get Signature

> **get** **findex**(): `number`

Defined in: [lib/form/abstract-form.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L77)

当前的窗体创建的位数

##### Returns

`number`

***

### formFocus

#### Get Signature

> **get** **formFocus**(): `boolean`

Defined in: [lib/form/abstract-form.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L141)

当前窗体是否是焦点

##### Returns

`boolean`

#### Overrides

`AbstractCommon.formFocus`

***

### formHash

#### Get Signature

> **get** **formHash**(): `string`

Defined in: [lib/form/abstract-form.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L83)

获取 form 的 hash 值，不是浏览器的 hash

##### Returns

`string`

#### Set Signature

> **set** **formHash**(`v`): `void`

Defined in: [lib/form/abstract-form.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L87)

##### Parameters

###### v

`string`

##### Returns

`void`

***

### formHashData

#### Get Signature

> **get** **formHashData**(): `Record`\<`string`, `any`\>

Defined in: [lib/form/abstract-form.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L92)

获取 form 的 formhash with data 值

##### Returns

`Record`\<`string`, `any`\>

#### Set Signature

> **set** **formHashData**(`v`): `void`

Defined in: [lib/form/abstract-form.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L96)

##### Parameters

###### v

`Record`\<`string`, `any`\>

##### Returns

`void`

***

### formId

#### Get Signature

> **get** **formId**(): `string`

Defined in: [lib/form/base.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L43)

当前的窗体 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.formId`

***

### inStep

#### Get Signature

> **get** **inStep**(): `boolean`

Defined in: [lib/form/abstract-form.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L233)

当前是否在 step 环节中

##### Returns

`boolean`

***

### isMask

#### Get Signature

> **get** **isMask**(): `boolean`

Defined in: [lib/form/abstract-form.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L123)

是否在本窗体上显示遮罩层

##### Returns

`boolean`

***

### l

#### Get Signature

> **get** **l**(): (`key`, `data?`, `origin?`) => `string`

Defined in: [lib/form/base.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L87)

获取语言内容

##### Returns

(`key`, `data?`, `origin?`) => `string`

#### Inherited from

`AbstractCommon.l`

***

### loading

#### Get Signature

> **get** **loading**(): `boolean`

Defined in: [lib/form/abstract-form.ts:214](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L214)

覆盖整个窗体的 loading

##### Returns

`boolean`

#### Set Signature

> **set** **loading**(`val`): `void`

Defined in: [lib/form/abstract-form.ts:218](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L218)

##### Parameters

###### val

`boolean`

##### Returns

`void`

***

### locale

#### Get Signature

> **get** **locale**(): `string`

Defined in: [lib/form/base.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L69)

当前的语言

##### Returns

`string`

#### Inherited from

`AbstractCommon.locale`

***

### localeDirection

#### Get Signature

> **get** **localeDirection**(): `"ltr"` \| `"rtl"`

Defined in: [lib/form/base.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L80)

当前语言的书写方向

##### Returns

`"ltr"` \| `"rtl"`

#### Inherited from

`AbstractCommon.localeDirection`

***

### localeTag

#### Get Signature

> **get** **localeTag**(): `string`

Defined in: [lib/form/base.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L75)

当前语言的标准 HTML lang 标签

##### Returns

`string`

#### Inherited from

`AbstractCommon.localeTag`

***

### nextTick

#### Get Signature

> **get** **nextTick**(): () => `Promise`\<`void`\>

Defined in: [lib/form/base.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L148)

等待渲染

##### Returns

() => `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.nextTick`

***

### path

#### Get Signature

> **get** **path**(): `string`

Defined in: [lib/form/base.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L57)

当前文件的包内路径不以 / 结尾

##### Returns

`string`

#### Inherited from

`AbstractCommon.path`

***

### prep

#### Get Signature

> **get** **prep**(): `string`

Defined in: [lib/form/base.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L63)

样式独占前缀

##### Returns

`string`

#### Inherited from

`AbstractCommon.prep`

***

### refs

#### Get Signature

> **get** **refs**(): `Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

Defined in: [lib/form/base.ts:136](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L136)

获取 refs 情况

##### Returns

`Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

#### Inherited from

`AbstractCommon.refs`

***

### showInSystemTask

#### Get Signature

> **get** **showInSystemTask**(): `boolean`

Defined in: [lib/form/abstract-form.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L147)

当前窗体是否显示在任务栏

##### Returns

`boolean`

#### Set Signature

> **set** **showInSystemTask**(`v`): `void`

Defined in: [lib/form/abstract-form.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L152)

##### Parameters

###### v

`boolean`

##### Returns

`void`

***

### taskId

#### Get Signature

> **get** **taskId**(): `string`

Defined in: [lib/form/base.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L37)

当前的任务 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.taskId`

***

### topMost

#### Get Signature

> **get** **topMost**(): `boolean`

Defined in: [lib/form/abstract-form.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L101)

是否是置顶

##### Returns

`boolean`

#### Set Signature

> **set** **topMost**(`v`): `void`

Defined in: [lib/form/abstract-form.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L106)

##### Parameters

###### v

`boolean`

##### Returns

`void`

## Methods

### allowEvent()

> **allowEvent**(`e`): `boolean`

Defined in: [lib/form/base.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L156)

判断当前事件可否执行

#### Parameters

##### e

`PointerEvent` \| `KeyboardEvent`

鼠标、触摸、键盘事件

#### Returns

`boolean`

#### Inherited from

`AbstractCommon.allowEvent`

***

### close()

> **close**(): `void`

Defined in: [lib/form/abstract-form.ts:435](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L435)

关闭当前窗体

#### Returns

`void`

***

### doneStep()

> **doneStep**(): `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:280](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L280)

完成当前步骤条

#### Returns

`Promise`\<`void`\>

***

### enterStep()

> **enterStep**(`list`): `Promise`\<`boolean`\>

Defined in: [lib/form/abstract-form.ts:241](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L241)

进入 form hash 为源的步进条

#### Parameters

##### list

`object`[]

#### Returns

`Promise`\<`boolean`\>

***

### formHashBack()

> **formHashBack**(): `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:163](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L163)

form hash 回退

#### Returns

`Promise`\<`void`\>

***

### hide()

> **hide**(): `void`

Defined in: [lib/form/abstract-form.ts:421](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L421)

隐藏窗体并保留实例；模态窗体同时结束本轮 showDialog

#### Returns

`void`

***

### onActiveChanged()

> **onActiveChanged**(`active`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:462](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L462)

宿主活跃状态改变时广播；初始化不通知，内部切换 Form 不触发

#### Parameters

##### active

`boolean`

页面可见且拥有焦点时为 true；切换页签、窗口或焦点移出页面时为 false

#### Returns

`void` \| `Promise`\<`void`\>

无

***

### onAuthChanged()

> **onAuthChanged**(`session`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L51)

宿主登录态变更事件（如 WebOS 登录、切换账号或退出登录时广播）

#### Parameters

##### session

[`IAuthSession`](../../host/interfaces/IAuthSession.md)

最新宿主非敏感会话信息

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onBeforeCreate()

> **onBeforeCreate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L186)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeCreate`

***

### onBeforeMount()

> **onBeforeMount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L194)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeMount`

***

### onBeforeUnmount()

> **onBeforeUnmount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L206)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUnmount`

***

### onBeforeUpdate()

> **onBeforeUpdate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L198)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUpdate`

***

### onConfigChanged()

> **onConfigChanged**\<`T`\>(`n`, `v`): `void`

Defined in: [lib/form/abstract-form.ts:474](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L474)

系统配置变更事件

#### Type Parameters

##### T

`T` *extends* keyof [`IConfig`](../../core/interfaces/IConfig.md)

#### Parameters

##### n

keyof [`IConfig`](../../core/interfaces/IConfig.md)

##### v

[`IConfig`](../../core/interfaces/IConfig.md)\[`T`\]

#### Returns

`void`

***

### onCreated()

> **onCreated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L190)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onCreated`

***

### onFormBlurred()

> **onFormBlurred**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:530](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L530)

窗体丢失焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormCreated()

> **onFormCreated**(`taskId`, `formId`, `title`, `icon`, `showInSystemTask`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:480](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L480)

窗体创建事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

##### showInSystemTask

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFlash()

> **onFormFlash**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:536](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L536)

窗体闪烁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormFocused()

> **onFormFocused**(`taskId`, `formId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:524](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L524)

窗体获得焦点事件

#### Parameters

##### taskId

`string`

##### formId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormHashChange()

> **onFormHashChange**(`taskId`, `formId`, `value`, `data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:548](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L548)

窗体的 formHash 改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`string`

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormIconChanged()

> **onFormIconChanged**(`taskId`, `formId`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:500](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L500)

窗体图标改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormRemoved()

> **onFormRemoved**(`taskId`, `formId`, `title`, `icon`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:488](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L488)

窗体销毁事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

##### icon

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowChanged()

> **onFormShowChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:518](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L518)

窗体显示状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormShowInSystemTaskChange()

> **onFormShowInSystemTaskChange**(`taskId`, `formId`, `value`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:542](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L542)

窗体是否显示在任务栏属性改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### value

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMaxChanged()

> **onFormStateMaxChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:512](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L512)

窗体最大化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormStateMinChanged()

> **onFormStateMinChanged**(`taskId`, `formId`, `state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:506](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L506)

窗体最小化状态改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### state

`boolean`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onFormTitleChanged()

> **onFormTitleChanged**(`taskId`, `formId`, `title`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:494](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L494)

窗体标题改变事件

#### Parameters

##### taskId

`string`

##### formId

`string`

##### title

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHashChanged()

> **onHashChanged**(`hash`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:648](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L648)

location hash 改变事件

#### Parameters

##### hash

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onHostServiceEvent()

> **onHostServiceEvent**(`service`, `event`, `data?`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L63)

宿主自定义扩展服务事件（由 WebOS 经 host.emitServiceEvent 投递）

#### Parameters

##### service

`string`

服务命名空间

##### event

`string`

事件名

##### data?

`any`

附加事件数据

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onKeydown()

> **onKeydown**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:654](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L654)

键盘按下事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onKeyup()

> **onKeyup**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:660](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L660)

键盘弹起事件

#### Parameters

##### e

`KeyboardEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherFolderNameChanged()

> **onLauncherFolderNameChanged**(`id`, `name`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:642](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L642)

launcher 文件夹名称修改事件

#### Parameters

##### id

`string`

##### name

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onLauncherShowChanged()

> **onLauncherShowChanged**(`state`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:636](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L636)

Launcher 显示状态改变事件

#### Parameters

##### state

`boolean`

是否显示

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onMounted()

> **onMounted**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:446](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L446)

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onNativeLaunch()

> **onNativeLaunch**(`event`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L30)

Native 普通启动及再次启动事件；网页不触发，App/Form 要求 root

#### Parameters

##### event

[`INativeLaunchEvent`](../../native/interfaces/INativeLaunchEvent.md)

业务参数、原生工作目录、来源及请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立收到通知，同一业务动作由应用选择一处执行

***

### onOpenFiles()

> **onOpenFiles**(`paths`, `info`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L41)

宿主外部文件打开事件（Native 文件关联/拖入、WebOS 双击文件等）

#### Parameters

##### paths

`string`[]

完整 ClickGo 标准路径（如 /storage/... 或 /mounted/...）

##### info

[`IOpenFilesInfo`](../../host/interfaces/IOpenFilesInfo.md)

来源与请求 ID

#### Returns

`void` \| `Promise`\<`void`\>

无；各层级独立通知，业务自行确认、保存和打开

***

### onReceive()

> **onReceive**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L452)

接收 send 传递过来的 data 数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onScreenResize()

> **onScreenResize**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:468](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L468)

屏幕大小改变事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskEnded()

> **onTaskEnded**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:616](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L616)

任务结束事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTaskStarted()

> **onTaskStarted**(`taskId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:610](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L610)

任务开始事件

#### Parameters

##### taskId

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTrayChanged()

> **onTrayChanged**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:572](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L572)

托盘数据变更通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayClick()

> **onTrayClick**(`trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:593](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L593)

自己的托盘左键点击，只投递到所属任务

#### Parameters

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayCreated()

> **onTrayCreated**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:561](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L561)

托盘注册通知；通过 task.getTrayList(this) 读取快照

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayMenuClick()

> **onTrayMenuClick**(`trayId`, `menuId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:604](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L604)

自己的托盘菜单命令，只投递到所属任务

#### Parameters

##### trayId

`string`

托盘 ID

##### menuId

`string`

菜单命令

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onTrayRemoved()

> **onTrayRemoved**(`taskId`, `trayId`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:583](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L583)

托盘删除通知

#### Parameters

##### taskId

`string`

所属任务

##### trayId

`string`

托盘 ID

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### onUnmounted()

> **onUnmounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L210)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUnmounted`

***

### onUpdated()

> **onUpdated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L202)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUpdated`

***

### onWebMcpStatusChanged()

> **onWebMcpStatusChanged**(`status`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:626](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L626)

页面级 WebMCP 接入状态变化，所有 Form 共用同一状态

#### Parameters

##### status

[`TWebMcpStatus`](../../command/type-aliases/TWebMcpStatus.md)

浏览器接入状态，与 command.getAgentInfo 的 webMcp.status 一致

#### Returns

`void` \| `Promise`\<`void`\>

无返回值

***

### ready()

> **ready**(`cb`): `void`

Defined in: [lib/form/abstract-form.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L157)

将在 form 完全装载完后执行，如果已经装载完则立即执行

#### Parameters

##### cb

() => `void` \| `Promise`\<`void`\>

#### Returns

`void`

***

### send()

> **send**(`fid`, `obj`): `void`

Defined in: [lib/form/base.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L178)

给一个窗体发送一个对象，不会知道成功与失败状态

#### Parameters

##### fid

`string`

formId 要接收对象的 form id

##### obj

`Record`\<`string`, `any`\>

要发送的对象

#### Returns

`void`

#### Inherited from

`AbstractCommon.send`

***

### sendToPanel()

> **sendToPanel**(`panel`, `data`): `void`

Defined in: [lib/form/abstract-form.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L206)

发送一段数据到 panel 控件，本质上也是调用的 panel 控件的 send 方法

#### Parameters

##### panel

[`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`

***

### show()

> **show**(): `Promise`\<`void`\>

Defined in: [lib/form/abstract-form.ts:297](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L297)

按更新后的布局显示窗体，重新计算仍采用自动定位的坐标

#### Returns

`Promise`\<`void`\>

***

### showDialog()

> **showDialog**(): `Promise`\<`string`\>

Defined in: [lib/form/abstract-form.ts:357](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L357)

以模态显示窗体，同一轮重复调用会等待同一个结果

#### Returns

`Promise`\<`string`\>

隐藏或关闭时的 dialogResult，默认或显示失败时返回空字符串

***

### trigger()

> **trigger**(`name`, `param1?`, `param2?`): `Promise`\<`void`\>

Defined in: [lib/form/base.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L166)

触发系统方法

#### Parameters

##### name

[`TGlobalEvent`](../../core/type-aliases/TGlobalEvent.md)

方法名

##### param1?

`string` \| `boolean` \| `Error`

参数1

##### param2?

`string` = `''`

参数2

#### Returns

`Promise`\<`void`\>

#### Inherited from

`AbstractCommon.trigger`

***

### updateStep()

> **updateStep**(`index`, `value`): `boolean`

Defined in: [lib/form/abstract-form.ts:268](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-form.ts#L268)

更新步进条，用于动态改变某个项的 hash 值时使用

#### Parameters

##### index

`number`

##### value

`string`

#### Returns

`boolean`

***

### watch()

> **watch**\<`T`, `TK`, `TR`\>(`name`, `cb`, `opt?`): () => `void`

Defined in: [lib/form/base.ts:122](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L122)

监视变动

#### Type Parameters

##### T

`T` *extends* `AbstractForm`

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

##### TR

`TR`

#### Parameters

##### name

`TK` \| (() => `TR`)

监视的属性

##### cb

(`val`, `old`) => `void` \| `Promise`\<`void`\>

回调

##### opt?

参数

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

() => `void`

#### Inherited from

`AbstractCommon.watch`

lib/form/classes/AbstractPanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / AbstractPanel

# Abstract Class: AbstractPanel

Defined in: [lib/form/abstract-panel.ts:9](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L9)

Panel 控件抽象类

## Extends

- `AbstractCommon`

## Constructors

### Constructor

> **new AbstractPanel**(): `AbstractPanel`

#### Returns

`AbstractPanel`

#### Inherited from

`AbstractCommon.constructor`

## Properties

### components

> `readonly` **components**: `Record`\<`string`, () => [`AbstractComponent`](AbstractComponent.md)\> = `{}`

Defined in: [lib/form/base.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L14)

当前视图内局部注册的应用组件

#### Inherited from

`AbstractCommon.components`

***

### qs

> **qs**: `Record`\<`string`, `string`\> = `{}`

Defined in: [lib/form/abstract-panel.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L73)

当前的 nav（若有）传递过来的 qs

## Accessors

### classPrepend

#### Get Signature

> **get** **classPrepend**(): (`cla`) => `string`

Defined in: [lib/form/base.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L106)

layout 中 :class 的转义

##### Returns

(`cla`) => `string`

#### Inherited from

`AbstractCommon.classPrepend`

***

### controlName

#### Get Signature

> **get** **controlName**(): `string`

Defined in: [lib/form/base.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L23)

当前控件的名字

##### Returns

`string`

#### Set Signature

> **set** **controlName**(`v`): `void`

Defined in: [lib/form/base.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L27)

##### Parameters

###### v

`string`

##### Returns

`void`

#### Inherited from

`AbstractCommon.controlName`

***

### element

#### Get Signature

> **get** **element**(): `HTMLElement`

Defined in: [lib/form/base.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L141)

获取当前的 HTML DOM

##### Returns

`HTMLElement`

#### Inherited from

`AbstractCommon.element`

***

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/form/base.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L17)

当前文件在包内的路径

##### Returns

`string`

#### Inherited from

`AbstractCommon.filename`

***

### formFocus

#### Get Signature

> **get** **formFocus**(): `boolean`

Defined in: [lib/form/abstract-panel.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L81)

当前窗体是否是焦点

##### Returns

`boolean`

#### Overrides

`AbstractCommon.formFocus`

***

### formHash

#### Get Signature

> **get** **formHash**(): `string`

Defined in: [lib/form/abstract-panel.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L28)

获取母窗体的 formHash

##### Returns

`string`

#### Set Signature

> **set** **formHash**(`fh`): `void`

Defined in: [lib/form/abstract-panel.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L33)

设置母窗体的 formHash

##### Parameters

###### fh

`string`

##### Returns

`void`

***

### formHashData

#### Get Signature

> **get** **formHashData**(): `Record`\<`string`, `any`\>

Defined in: [lib/form/abstract-panel.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L38)

获取 form 的 formhash with data 值

##### Returns

`Record`\<`string`, `any`\>

#### Set Signature

> **set** **formHashData**(`v`): `void`

Defined in: [lib/form/abstract-panel.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L42)

##### Parameters

###### v

`Record`\<`string`, `any`\>

##### Returns

`void`

***

### formId

#### Get Signature

> **get** **formId**(): `string`

Defined in: [lib/form/base.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L43)

当前的窗体 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.formId`

***

### l

#### Get Signature

> **get** **l**(): (`key`, `data?`, `origin?`) => `string`

Defined in: [lib/form/base.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L87)

获取语言内容

##### Returns

(`key`, `data?`, `origin?`) => `string`

#### Inherited from

`AbstractCommon.l`

***

### locale

#### Get Signature

> **get** **locale**(): `string`

Defined in: [lib/form/base.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L69)

当前的语言

##### Returns

`string`

#### Inherited from

`AbstractCommon.locale`

***

### localeDirection

#### Get Signature

> **get** **localeDirection**(): `"ltr"` \| `"rtl"`

Defined in: [lib/form/base.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L80)

当前语言的书写方向

##### Returns

`"ltr"` \| `"rtl"`

#### Inherited from

`AbstractCommon.localeDirection`

***

### localeTag

#### Get Signature

> **get** **localeTag**(): `string`

Defined in: [lib/form/base.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L75)

当前语言的标准 HTML lang 标签

##### Returns

`string`

#### Inherited from

`AbstractCommon.localeTag`

***

### nextTick

#### Get Signature

> **get** **nextTick**(): () => `Promise`\<`void`\>

Defined in: [lib/form/base.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L148)

等待渲染

##### Returns

() => `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.nextTick`

***

### panelId

#### Get Signature

> **get** **panelId**(): `string`

Defined in: [lib/form/abstract-panel.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L12)

当前的 panel ID

##### Returns

`string`

***

### path

#### Get Signature

> **get** **path**(): `string`

Defined in: [lib/form/base.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L57)

当前文件的包内路径不以 / 结尾

##### Returns

`string`

#### Inherited from

`AbstractCommon.path`

***

### prep

#### Get Signature

> **get** **prep**(): `string`

Defined in: [lib/form/base.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L63)

样式独占前缀

##### Returns

`string`

#### Inherited from

`AbstractCommon.prep`

***

### refs

#### Get Signature

> **get** **refs**(): `Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

Defined in: [lib/form/base.ts:136](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L136)

获取 refs 情况

##### Returns

`Record`\<`string`, `HTMLElement` & [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>\>

#### Inherited from

`AbstractCommon.refs`

***

### rootForm

#### Get Signature

> **get** **rootForm**(): [`AbstractForm`](AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/form/abstract-panel.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L18)

当前 panel 所在窗体的窗体对象，系统会在创建时重写本函数

##### Returns

[`AbstractForm`](AbstractForm.md) & `Record`\<`string`, `any`\>

***

### rootPanel

#### Get Signature

> **get** **rootPanel**(): [`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>

Defined in: [lib/form/abstract-panel.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L23)

当前 panel 所在的 panel control 对象，系统会在创建时重写本函数

##### Returns

[`AbstractControl`](../../control/classes/AbstractControl.md) & `Record`\<`string`, `any`\>

***

### taskId

#### Get Signature

> **get** **taskId**(): `string`

Defined in: [lib/form/base.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L37)

当前的任务 ID

##### Returns

`string`

#### Inherited from

`AbstractCommon.taskId`

## Methods

### allowEvent()

> **allowEvent**(`e`): `boolean`

Defined in: [lib/form/base.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L156)

判断当前事件可否执行

#### Parameters

##### e

`PointerEvent` \| `KeyboardEvent`

鼠标、触摸、键盘事件

#### Returns

`boolean`

#### Inherited from

`AbstractCommon.allowEvent`

***

### clearQs()

> **clearQs**(): `void`

Defined in: [lib/form/abstract-panel.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L76)

确定不再使用 qs 时可调用此方法清空，这样再次通过相同 qs 进入本 panel 依然会响应 qschange 事件

#### Returns

`void`

***

### doneStep()

> **doneStep**(): `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L68)

目窗体完成当前步骤

#### Returns

`Promise`\<`void`\>

***

### enterStep()

> **enterStep**(`list`): `Promise`\<`boolean`\>

Defined in: [lib/form/abstract-panel.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L57)

母窗体进入 form hash 为源的步进条

#### Parameters

##### list

`object`[]

#### Returns

`Promise`\<`boolean`\>

***

### formHashBack()

> **formHashBack**(): `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:47](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L47)

将母窗体的 form hash 回退

#### Returns

`Promise`\<`void`\>

***

### onActiveChanged()

> **onActiveChanged**(`active`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L128)

宿主活跃状态改变时触发，仅通知当前正在显示的 panel；初始化及 panel 间切换不触发

#### Parameters

##### active

`boolean`

页面可见且拥有焦点时为 true；切换页签、窗口或焦点移出页面时为 false

#### Returns

`void` \| `Promise`\<`void`\>

无

***

### onBeforeCreate()

> **onBeforeCreate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L186)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeCreate`

***

### onBeforeMount()

> **onBeforeMount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L194)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeMount`

***

### onBeforeUnmount()

> **onBeforeUnmount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L206)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUnmount`

***

### onBeforeUpdate()

> **onBeforeUpdate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L198)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onBeforeUpdate`

***

### onCreated()

> **onCreated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L190)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onCreated`

***

### onHide()

> **onHide**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L96)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMounted()

> **onMounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L101)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onQsChange()

> **onQsChange**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L113)

qs 变动时调用，如果只是用来做 qs 数据处理，建议用此方法

#### Returns

`void` \| `Promise`\<`void`\>

***

### onQsChangeShow()

> **onQsChangeShow**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:118](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L118)

无论是 show 还是 qschange 都会触发，优先触发 show 或 qschange 事件本身，之后触发这个

#### Parameters

##### e

[`IAbstractPanelQsChangeShowEvent`](../interfaces/IAbstractPanelQsChangeShowEvent.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onReceive()

> **onReceive**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L107)

接收 send 传递过来的 data 数据（是 panel 控件的 send，不是 form 的 send）

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onShow()

> **onShow**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L85)

#### Parameters

##### e

[`IAbstractPanelShowEvent`](../interfaces/IAbstractPanelShowEvent.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onShowed()

> **onShowed**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/abstract-panel.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L90)

panel 已经完全显示后所要执行的

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUnmounted()

> **onUnmounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L210)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUnmounted`

***

### onUpdated()

> **onUpdated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/form/base.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L202)

#### Returns

`void` \| `Promise`\<`void`\>

#### Inherited from

`AbstractCommon.onUpdated`

***

### send()

> **send**(`fid`, `obj`): `void`

Defined in: [lib/form/base.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L178)

给一个窗体发送一个对象，不会知道成功与失败状态

#### Parameters

##### fid

`string`

formId 要接收对象的 form id

##### obj

`Record`\<`string`, `any`\>

要发送的对象

#### Returns

`void`

#### Inherited from

`AbstractCommon.send`

***

### sendToRootPanel()

> **sendToRootPanel**(`data`): `void`

Defined in: [lib/form/abstract-panel.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/abstract-panel.ts#L52)

发送一段数据到自己这个 panel 控件，本质上也是调用的 panel 控件的 send 方法，主要用来实现发送给跳转后的 panel

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`

***

### trigger()

> **trigger**(`name`, `param1?`, `param2?`): `Promise`\<`void`\>

Defined in: [lib/form/base.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L166)

触发系统方法

#### Parameters

##### name

[`TGlobalEvent`](../../core/type-aliases/TGlobalEvent.md)

方法名

##### param1?

`string` \| `boolean` \| `Error`

参数1

##### param2?

`string` = `''`

参数2

#### Returns

`Promise`\<`void`\>

#### Inherited from

`AbstractCommon.trigger`

***

### watch()

> **watch**\<`T`, `TK`, `TR`\>(`name`, `cb`, `opt?`): () => `void`

Defined in: [lib/form/base.ts:122](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/base.ts#L122)

监视变动

#### Type Parameters

##### T

`T` *extends* `AbstractPanel`

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

##### TR

`TR`

#### Parameters

##### name

`TK` \| (() => `TR`)

监视的属性

##### cb

(`val`, `old`) => `void` \| `Promise`\<`void`\>

回调

##### opt?

参数

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

() => `void`

#### Inherited from

`AbstractCommon.watch`

lib/form/functions/alert.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / alert

# Function: alert()

> **alert**(`content`, `type?`): `number`

Defined in: [lib/form/notification.ts:91](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L91)

从下方弹出 alert

## Parameters

### content

`string`

内容

### type?

`"default"` \| `"danger"` \| `"primary"` \| `"info"` \| `"warning"` \| `"cg"`

样式，可留空

## Returns

`number`

alert id

lib/form/functions/appendToPop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / appendToPop

# Function: appendToPop()

> **appendToPop**(`el`): `void`

Defined in: [lib/form/popup.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L87)

将标签追加到 pop 层

## Parameters

### el

`HTMLElement`

要追加的标签

## Returns

`void`

无返回值

lib/form/functions/bindDrag.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / bindDrag

# Function: bindDrag()

> **bindDrag**(`e`): `void`

Defined in: [lib/form/window.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L90)

绑定窗体拖动事件，在 pointerdown 中绑定

## Parameters

### e

`PointerEvent`

事件源

## Returns

`void`

lib/form/functions/bindResize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / bindResize

# Function: bindResize()

> **bindResize**(`e`, `border`): `void`

Defined in: [lib/form/window.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L69)

绑定窗体拖动大小事件，在 pointerdown 中绑定

## Parameters

### e

`PointerEvent`

事件源

### border

[`TDomBorder`](../../dom/type-aliases/TDomBorder.md)

调整大小的方位

## Returns

`void`

lib/form/functions/captcha.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / captcha

# Function: captcha()

> **captcha**(`current`, `opt`): `Promise`\<`false` \| [`ICaptchaResultEvent`](../../control/interfaces/ICaptchaResultEvent.md)\>

Defined in: [lib/form/dialog.ts:124](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/dialog.ts#L124)

显示一个验证码窗口

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务

### opt

[`IFormCaptchaOptions`](../interfaces/IFormCaptchaOptions.md)

选项

## Returns

`Promise`\<`false` \| [`ICaptchaResultEvent`](../../control/interfaces/ICaptchaResultEvent.md)\>

验证是否通过

lib/form/functions/changeFocusMaxZIndex.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / changeFocusMaxZIndex

# Function: changeFocusMaxZIndex()

> **changeFocusMaxZIndex**(): `Promise`\<`void`\>

Defined in: [lib/form/window.ts:713](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L713)

让最大的 z index 窗体获取焦点（不含 top 和最小化的）

## Returns

`Promise`\<`void`\>

lib/form/functions/changeFocus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / changeFocus

# Function: changeFocus()

> **changeFocus**(`formId?`, `mode?`): `Promise`\<`void`\>

Defined in: [lib/form/window.ts:549](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L549)

将键盘焦点和任务焦点切换到目标窗体

## Parameters

### formId?

`string` = `''`

变更后的 form id

### mode?

`"activate"` \| `"restore"`

activate 主动激活并提到本层最前，restore 在现有可见窗体之间恢复焦点

## Returns

`Promise`\<`void`\>

lib/form/functions/close.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / close

# Function: close()

> **close**(`formId`): `boolean`

Defined in: [lib/form/window.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L60)

关闭一个窗体

## Parameters

### formId

`string`

窗体 id

## Returns

`boolean`

lib/form/functions/confirm.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / confirm

# Function: confirm()

> **confirm**(`current`, `opt`): `Promise`\<`number` \| `boolean`\>

Defined in: [lib/form/dialog.ts:232](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/dialog.ts#L232)

显示一个 confirm

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### opt

`string` \| [`IFormConfirmOptions`](../interfaces/IFormConfirmOptions.md)

选项或者一段文字

## Returns

`Promise`\<`number` \| `boolean`\>

lib/form/functions/create.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / create

# Function: create()

> **create**\<`T`\>(`current`, `cls`, `data?`, `opt?`): `Promise`\<`T`\>

Defined in: [lib/form/create.ts:458](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/create.ts#L458)

创建一个窗体

## Type Parameters

### T

`T` *extends* [`AbstractForm`](../classes/AbstractForm.md)

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

### cls

`string` \| (() => `T`)

路径字符串或 AbstractForm 类

### data?

`Record`\<`string`, `any`\>

要传递的对象

### opt?

其他替换选项

#### layout?

`string`

#### path?

`string`

cls 为 string 时，path 参数才有效，为基准路径，如果不以 / 结尾则以最后一个 / 字符为准

#### style?

`string`

## Returns

`Promise`\<`T`\>

lib/form/functions/createPanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / createPanel

# Function: createPanel()

> **createPanel**\<`T`\>(`rootPanel`, `cls`, `opt?`): `Promise`\<\{ `id`: `string`; `vapp`: [`IVApp`](../../core/interfaces/IVApp.md); `vroot`: `T`; \}\>

Defined in: [lib/form/create.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/create.ts#L44)

创建 panel 对象，一般情况下无需使用

## Type Parameters

### T

`T` *extends* [`AbstractPanel`](../classes/AbstractPanel.md)

## Parameters

### rootPanel

[`AbstractControl`](../../control/classes/AbstractControl.md)

根 panel 控件

### cls

`string` \| (() => `T`)

路径字符串或 AbstractPanel 类

### opt?

选项

#### layout?

`string`

布局内容

#### path?

`string`

cls 为 string 时，path 参数才有效，为基准路径，如果不以 / 结尾则以最后一个 / 字符为准

#### style?

`string`

样式内容

## Returns

`Promise`\<\{ `id`: `string`; `vapp`: [`IVApp`](../../core/interfaces/IVApp.md); `vroot`: `T`; \}\>

lib/form/functions/dialog.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / dialog

# Function: dialog()

> **dialog**(`current`, `opt`): `Promise`\<`string`\>

Defined in: [lib/form/dialog.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/dialog.ts#L20)

显示一个 dialog

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务

### opt

`string` \| [`IFormDialogOptions`](../interfaces/IFormDialogOptions.md)

选项或者一段文字

## Returns

`Promise`\<`string`\>

lib/form/functions/doFocusAndPopEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / doFocusAndPopEvent

# Function: doFocusAndPopEvent()

> **doFocusAndPopEvent**(`e`): `Promise`\<`void`\>

Defined in: [lib/form/popup.ts:331](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L331)

点下 pointerdown 屏幕任意一位置时根据点击处处理隐藏 pop 和焦点丢失事件，鼠标和 touch 只会响应一个

## Parameters

### e

`PointerEvent`

事件对象

## Returns

`Promise`\<`void`\>

处理完成

lib/form/functions/flash.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / flash

# Function: flash()

> **flash**(`current`, `formId`): `Promise`\<`void`\>

Defined in: [lib/form/window.ts:746](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L746)

让窗体闪烁

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属的 taskId

### formId

`string`

要闪烁的窗体 id，必填

## Returns

`Promise`\<`void`\>

lib/form/functions/getActivePanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getActivePanel

# Function: getActivePanel()

> **getActivePanel**(`formId`): `string`[]

Defined in: [lib/form/window.ts:347](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L347)

获取窗体当前活跃中的 panelId 列表

## Parameters

### formId

`string`

要获取的窗体 id

## Returns

`string`[]

lib/form/functions/getFocus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getFocus

# Function: getFocus()

> **getFocus**(): `string` \| `null`

Defined in: [lib/form/window.ts:277](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L277)

获取当前有焦点的窗体 form id

## Returns

`string` \| `null`

lib/form/functions/getHash.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getHash

# Function: getHash()

> **getHash**(`formId`): `string`

Defined in: [lib/form/window.ts:435](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L435)

获取窗体的 hash

## Parameters

### formId

`string`

## Returns

`string`

lib/form/functions/getLauncherShow.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getLauncherShow

# Function: getLauncherShow()

> **getLauncherShow**(): `boolean`

Defined in: [lib/form/system.ts:707](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L707)

查询 Launcher 当前显示状态，供首次挂载时同步

## Returns

`boolean`

是否显示

lib/form/functions/getList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getList

# Function: getList()

> **getList**(`taskId`): `Record`\<`string`, [`IFormInfo`](../interfaces/IFormInfo.md)\>

Defined in: [lib/form/window.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L249)

获取 form list 的简略情况

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID

## Returns

`Record`\<`string`, [`IFormInfo`](../interfaces/IFormInfo.md)\>

lib/form/functions/getMaxZIndexID.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getMaxZIndexID

# Function: getMaxZIndexID()

> **getMaxZIndexID**(`current`, `out?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/form/window.ts:647](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L647)

获取可见且未置底的窗体中 z-index 最大的 form id

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### out?

排除选项

#### formIds?

`string`[]

#### taskIds?

`string`[]

## Returns

`Promise`\<`string` \| `null`\>

lib/form/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / get

# Function: get()

> **get**(`formId`): [`IFormInfo`](../interfaces/IFormInfo.md) \| `null`

Defined in: [lib/form/window.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L202)

获取窗体信息

## Parameters

### formId

`string`

窗体 id

## Returns

[`IFormInfo`](../interfaces/IFormInfo.md) \| `null`

lib/form/functions/getRectByBorder.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getRectByBorder

# Function: getRectByBorder()

> **getRectByBorder**(`border`, `area?`): `object`

Defined in: [lib/form/effects.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/effects.ts#L32)

根据 border 方向获取理论窗体大小

## Parameters

### border

[`TDomBorderCustom`](../../dom/type-aliases/TDomBorderCustom.md)

显示的位置代号或自定义矩形

### area?

[`IAvailArea`](../../core/interfaces/IAvailArea.md) = `...`

布局区域，默认避开任务栏

## Returns

`object`

对应区域内的窗体矩形

### height

> **height**: `number`

### left

> **left**: `number`

### top

> **top**: `number`

### width

> **width**: `number`

lib/form/functions/getTaskId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / getTaskId

# Function: getTaskId()

> **getTaskId**(`formId`): `string`

Defined in: [lib/form/window.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L178)

根据窗体 id 获取 task id

## Parameters

### formId

`string`

窗体 id

## Returns

`string`

lib/form/functions/hashBack.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hashBack

# Function: hashBack()

> **hashBack**(`formId`): `Promise`\<`boolean`\>

Defined in: [lib/form/window.ts:454](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L454)

将窗体的 hash 退回上一个

## Parameters

### formId

`string`

## Returns

`Promise`\<`boolean`\>

lib/form/functions/hash.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hash

# Function: hash()

> **hash**(`formId`, `hash`): `boolean`

Defined in: [lib/form/window.ts:415](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L415)

修改窗体 hash

## Parameters

### formId

`string`

要修改的窗体 ID

### hash

`string`

修改的值，不含 #

## Returns

`boolean`

lib/form/functions/hideKeyboard.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hideKeyboard

# Function: hideKeyboard()

> **hideKeyboard**(): `void`

Defined in: [lib/form/system.ts:688](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L688)

隐藏系统级虚拟键盘

## Returns

`void`

无返回值

lib/form/functions/hideLauncher.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hideLauncher

# Function: hideLauncher()

> **hideLauncher**(): `void`

Defined in: [lib/form/system.ts:735](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L735)

隐藏 launcher 界面；重复关闭不重复通知或安排清理

## Returns

`void`

无返回值

lib/form/functions/hideNotify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hideNotify

# Function: hideNotify()

> **hideNotify**(`notifyId`): `void`

Defined in: [lib/form/notification.ts:316](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L316)

隐藏 notify

## Parameters

### notifyId

`number`

要隐藏的 notify id

## Returns

`void`

无返回值

lib/form/functions/hidePop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hidePop

# Function: hidePop()

> **hidePop**(`pop?`): `void`

Defined in: [lib/form/popup.ts:222](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L222)

隐藏正在显示中的所有 pop，或指定 pop/el

## Parameters

### pop?

`HTMLElement` \| [`IVue`](../../core/interfaces/IVue.md)

要隐藏的浮层或触发元素；省略时隐藏全部

## Returns

`void`

无返回值

lib/form/functions/hideRectangle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / hideRectangle

# Function: hideRectangle()

> **hideRectangle**(): `void`

Defined in: [lib/form/effects.ts:240](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/effects.ts#L240)

结束时隐藏拖动提示矩形

## Returns

`void`

无返回值

lib/form/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/form/system.ts:756](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L756)

初始化系统宿主，多次调用仅执行一次

## Returns

`void`

无返回值

lib/form/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/form/state.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/state.ts#L219)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/form/functions/isJustPop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / isJustPop

# Function: isJustPop()

> **isJustPop**(`el`): `boolean`

Defined in: [lib/form/popup.ts:311](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L311)

检测 pop 是不是刚刚显示的

## Parameters

### el

`number` \| `HTMLElement`

触发元素或浮层层级

## Returns

`boolean`

是否在 100 毫秒内显示

lib/form/functions/max.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / max

# Function: max()

> **max**(`formId`): `boolean`

Defined in: [lib/form/window.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L52)

最大化某个窗体

## Parameters

### formId

`string`

窗体 id

## Returns

`boolean`

lib/form/functions/min.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / min

# Function: min()

> **min**(`formId`): `boolean`

Defined in: [lib/form/window.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L44)

最小化某个窗体

## Parameters

### formId

`string`

窗体 id

## Returns

`boolean`

lib/form/functions/moveRectangle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / moveRectangle

# Function: moveRectangle()

> **moveRectangle**(`border`): `void`

Defined in: [lib/form/effects.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/effects.ts#L160)

移动矩形到新位置

## Parameters

### border

[`TDomBorderCustom`](../../dom/type-aliases/TDomBorderCustom.md)

显示的位置代号或自定义矩形

## Returns

`void`

无返回值

lib/form/functions/notifyContent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / notifyContent

# Function: notifyContent()

> **notifyContent**(`notifyId`, `opt`): `void`

Defined in: [lib/form/notification.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L276)

修改 notify 的提示信息

## Parameters

### notifyId

`number`

notify id

### opt

[`INotifyContentOptions`](../interfaces/INotifyContentOptions.md)

参数，timeout 只能缩短通知存续时间

## Returns

`void`

无返回值

lib/form/functions/notify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / notify

# Function: notify()

> **notify**(`opt`): `number`

Defined in: [lib/form/notification.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L184)

弹出右下角信息框

## Parameters

### opt

[`INotifyOptions`](../interfaces/INotifyOptions.md)

通知参数，timeout 默认 5 秒，最大 10 分钟

## Returns

`number`

notify id，一定大于 0

lib/form/functions/notifyProgress.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / notifyProgress

# Function: notifyProgress()

> **notifyProgress**(`notifyId`, `per`): `void`

Defined in: [lib/form/notification.ts:246](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L246)

修改 notify 的进度条进度

## Parameters

### notifyId

`number`

notify id

### per

`number`

进度，0 - 100 或 0% - 100% (0 - 1)

## Returns

`void`

无返回值

lib/form/functions/prompt.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / prompt

# Function: prompt()

> **prompt**(`current`, `opt`): `Promise`\<`string`\>

Defined in: [lib/form/dialog.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/dialog.ts#L269)

显示一个输入框 dialog

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### opt

`string` \| [`IFormPromptOptions`](../interfaces/IFormPromptOptions.md)

选项或者提示文字

## Returns

`Promise`\<`string`\>

lib/form/functions/refreshLocaleDirection.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / refreshLocaleDirection

# Function: refreshLocaleDirection()

> **refreshLocaleDirection**(`taskId?`, `targetWraps?`): `void`

Defined in: [lib/form/system.ts:547](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L547)

刷新系统根节点及任务窗体的语言方向

## Parameters

### taskId?

`string`

仅刷新指定任务，省略时刷新全部任务

### targetWraps?

`HTMLElement`[]

仅刷新新插入的指定包装节点，避免每次开窗重算全量窗体和通知布局

## Returns

`void`

无返回值

lib/form/functions/refreshMaxPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / refreshMaxPosition

# Function: refreshMaxPosition()

> **refreshMaxPosition**(): `void`

Defined in: [lib/form/window.ts:110](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L110)

重置所有已经最大化的窗体大小和位置

## Returns

`void`

lib/form/functions/refreshNotifyPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / refreshNotifyPosition

# Function: refreshNotifyPosition()

> **refreshNotifyPosition**(): `void`

Defined in: [lib/form/notification.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/notification.ts#L147)

按当前可用区域和实际高度重新排列通知

## Returns

`void`

无返回值

lib/form/functions/removeActivePanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / removeActivePanel

# Function: removeActivePanel()

> **removeActivePanel**(`current`, `formId`, `panelId`): `boolean`

Defined in: [lib/form/window.ts:357](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L357)

移除 form 中正在活跃中的 panel id （panel 本身被置于隐藏时）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### formId

`string`

所属 form id

### panelId

`string`

panel id

## Returns

`boolean`

lib/form/functions/removeFromPop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / removeFromPop

# Function: removeFromPop()

> **removeFromPop**(`el`): `void`

Defined in: [lib/form/popup.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L96)

将标签从 pop 层移除

## Parameters

### el

`HTMLElement`

要移除的标签

## Returns

`void`

无返回值

lib/form/functions/remove.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / remove

# Function: remove()

> **remove**(`formId`): `boolean`

Defined in: [lib/form/remove.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/remove.ts#L67)

移除一个 form（关闭窗口）

## Parameters

### formId

`string`

要移除的 form id

## Returns

`boolean`

lib/form/functions/removePanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / removePanel

# Function: removePanel()

> **removePanel**(`id`, `vapp`, `el`): `boolean`

Defined in: [lib/form/remove.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/remove.ts#L155)

移除 panel 挂载，通常发生在 panel 控件的 onBeforeUnmount 中

## Parameters

### id

`string`

panel id

### vapp

[`IVApp`](../../core/interfaces/IVApp.md)

panel 的 vapp 对象

### el

`HTMLElement`

panel 控件

## Returns

`boolean`

lib/form/functions/send.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / send

# Function: send()

> **send**(`formId`, `obj`): `void`

Defined in: [lib/form/window.ts:232](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L232)

给一个窗体发送一个对象，不会知道成功与失败状态，用 this.send 替代

## Parameters

### formId

`string`

要接收对象的 form id

### obj

`Record`\<`string`, `any`\>

要发送的对象

## Returns

`void`

lib/form/functions/setActivePanel.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / setActivePanel

# Function: setActivePanel()

> **setActivePanel**(`current`, `formId`, `panelId`): `boolean`

Defined in: [lib/form/window.ts:388](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L388)

将 form 中某个 panel 设置为活动的

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### formId

`string`

所属 form id

### panelId

`string`

panel id

## Returns

`boolean`

lib/form/functions/showCircular.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showCircular

# Function: showCircular()

> **showCircular**(`x`, `y`): `void`

Defined in: [lib/form/effects.ts:123](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/effects.ts#L123)

显示从小到大的圆圈动画特效对象

## Parameters

### x

`number`

X 坐标

### y

`number`

Y 坐标

## Returns

`void`

无返回值

lib/form/functions/showKeyboard.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showKeyboard

# Function: showKeyboard()

> **showKeyboard**(): `void`

Defined in: [lib/form/system.ts:659](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L659)

显示系统级虚拟键盘

## Returns

`void`

无返回值

lib/form/functions/showLauncher.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showLauncher

# Function: showLauncher()

> **showLauncher**(): `void`

Defined in: [lib/form/system.ts:715](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L715)

显示 launcher 界面；状态变化时通知所有应用与窗体

## Returns

`void`

无返回值

lib/form/functions/showPop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showPop

# Function: showPop()

> **showPop**(`el`, `pop`, `direction`, `opt?`): `void`

Defined in: [lib/form/popup.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L108)

获取 pop 显示出来的坐标并报系统全局记录

## Parameters

### el

`HTMLElement` \| [`IVue`](../../core/interfaces/IVue.md)

响应的元素

### pop

`HTMLElement` \| [`IVue`](../../core/interfaces/IVue.md) \| `undefined`

要显示 pop 元素

### direction

`"v"` \| `PointerEvent` \| `"h"` \| `"t"` \| \{ `x`: `number`; `y`: `number`; \}

要显示方向（以 $el 为准的 h 水平 v 垂直 t 垂直水平居中）或坐标

### opt?

[`IShowPopOptions`](../interfaces/IShowPopOptions.md) = `{}`

显示选项

## Returns

`void`

无返回值

lib/form/functions/showRectangle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showRectangle

# Function: showRectangle()

> **showRectangle**(`x`, `y`, `border`): `void`

Defined in: [lib/form/effects.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/effects.ts#L204)

显示从小到大的矩形动画特效对象

## Parameters

### x

`number`

起始 X 坐标

### y

`number`

起始 Y 坐标

### border

[`TDomBorderCustom`](../../dom/type-aliases/TDomBorderCustom.md)

最大时位置代号或自定义矩形

## Returns

`void`

无返回值

lib/form/functions/superConfirm.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / superConfirm

# Function: superConfirm()

> **superConfirm**(`current`, `html`, `opt?`): `Promise`\<`boolean`\>

Defined in: [lib/form/system.ts:579](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L579)

显示最高级别系统询问框（权限申请、卸载、清空及 AI 高危操作共用）

## Parameters

### current

`string`

系统级 ID

### html

`string`

询问框内容 HTML（动态内容由调用方先 escapeHTML）

### opt?

[`ISuperConfirmOptions`](../interfaces/ISuperConfirmOptions.md) = `{}`

可选标题、按钮文案、高危样式与取消信号

## Returns

`Promise`\<`boolean`\>

用户选择；ID 不匹配、已有询问框或信号中止时返回 false

lib/form/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/form

# lib/form

## Classes

- [AbstractComponent](classes/AbstractComponent.md)
- [AbstractForm](classes/AbstractForm.md)
- [AbstractPanel](classes/AbstractPanel.md)

## Interfaces

- [IAbstractPanelQsChangeShowEvent](interfaces/IAbstractPanelQsChangeShowEvent.md)
- [IAbstractPanelShowEvent](interfaces/IAbstractPanelShowEvent.md)
- [IForm](interfaces/IForm.md)
- [IFormCaptchaOptions](interfaces/IFormCaptchaOptions.md)
- [IFormConfirmOptions](interfaces/IFormConfirmOptions.md)
- [IFormDialogOptions](interfaces/IFormDialogOptions.md)
- [IFormDialogSelectEvent](interfaces/IFormDialogSelectEvent.md)
- [IFormInfo](interfaces/IFormInfo.md)
- [IFormPromptOptions](interfaces/IFormPromptOptions.md)
- [IFormPromptSelectEvent](interfaces/IFormPromptSelectEvent.md)
- [IMoveDragOptions](interfaces/IMoveDragOptions.md)
- [INotifyContentOptions](interfaces/INotifyContentOptions.md)
- [INotifyOptions](interfaces/INotifyOptions.md)
- [IShowPopOptions](interfaces/IShowPopOptions.md)
- [ISuperConfirmOptions](interfaces/ISuperConfirmOptions.md)
- [ISystemElements](interfaces/ISystemElements.md)

## Variables

- [activePanels](variables/activePanels.md)
- [elements](variables/elements.md)
- [launcherRoot](variables/launcherRoot.md)
- [simpleSystemTaskRoot](variables/simpleSystemTaskRoot.md)

## Functions

- [alert](functions/alert.md)
- [appendToPop](functions/appendToPop.md)
- [bindDrag](functions/bindDrag.md)
- [bindResize](functions/bindResize.md)
- [captcha](functions/captcha.md)
- [changeFocus](functions/changeFocus.md)
- [changeFocusMaxZIndex](functions/changeFocusMaxZIndex.md)
- [close](functions/close.md)
- [confirm](functions/confirm.md)
- [create](functions/create.md)
- [createPanel](functions/createPanel.md)
- [dialog](functions/dialog.md)
- [doFocusAndPopEvent](functions/doFocusAndPopEvent.md)
- [flash](functions/flash.md)
- [get](functions/get.md)
- [getActivePanel](functions/getActivePanel.md)
- [getFocus](functions/getFocus.md)
- [getHash](functions/getHash.md)
- [getLauncherShow](functions/getLauncherShow.md)
- [getList](functions/getList.md)
- [getMaxZIndexID](functions/getMaxZIndexID.md)
- [getRectByBorder](functions/getRectByBorder.md)
- [getTaskId](functions/getTaskId.md)
- [hash](functions/hash.md)
- [hashBack](functions/hashBack.md)
- [hideKeyboard](functions/hideKeyboard.md)
- [hideLauncher](functions/hideLauncher.md)
- [hideNotify](functions/hideNotify.md)
- [hidePop](functions/hidePop.md)
- [hideRectangle](functions/hideRectangle.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [isJustPop](functions/isJustPop.md)
- [max](functions/max.md)
- [min](functions/min.md)
- [moveRectangle](functions/moveRectangle.md)
- [notify](functions/notify.md)
- [notifyContent](functions/notifyContent.md)
- [notifyProgress](functions/notifyProgress.md)
- [prompt](functions/prompt.md)
- [refreshLocaleDirection](functions/refreshLocaleDirection.md)
- [refreshMaxPosition](functions/refreshMaxPosition.md)
- [refreshNotifyPosition](functions/refreshNotifyPosition.md)
- [remove](functions/remove.md)
- [removeActivePanel](functions/removeActivePanel.md)
- [removeFromPop](functions/removeFromPop.md)
- [removePanel](functions/removePanel.md)
- [send](functions/send.md)
- [setActivePanel](functions/setActivePanel.md)
- [showCircular](functions/showCircular.md)
- [showKeyboard](functions/showKeyboard.md)
- [showLauncher](functions/showLauncher.md)
- [showPop](functions/showPop.md)
- [showRectangle](functions/showRectangle.md)
- [superConfirm](functions/superConfirm.md)

lib/form/interfaces/IAbstractPanelQsChangeShowEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IAbstractPanelQsChangeShowEvent

# Interface: IAbstractPanelQsChangeShowEvent

Defined in: [lib/form/types.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L36)

AbstractPanel qsChange 显示事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/form/types.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L37)

#### action

> **action**: `"forword"` \| `"back"`

仅 nav 联动时有效，代表是前进还是回退

#### data

> **data**: `Record`\<`string`, `any`\>

#### nav

> **nav**: `boolean`

是否是 nav 模式

#### previous

> **previous**: `string`

仅 nav 联动时有效，代表上一个的 formHash 的值

#### qsChange

> **qsChange**: `boolean`

仅 nav 联动时有效，代表本次 qs 是否发生了变化

lib/form/interfaces/IAbstractPanelShowEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IAbstractPanelShowEvent

# Interface: IAbstractPanelShowEvent

Defined in: [lib/form/types.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L21)

AbstractPanel 显示事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/form/types.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L22)

#### action

> **action**: `"forword"` \| `"back"`

仅 nav 联动时有效，代表是前进还是回退

#### data

> **data**: `Record`\<`string`, `any`\>

#### nav

> **nav**: `boolean`

是否是 nav 模式

#### previous

> **previous**: `string`

仅 nav 联动时有效，代表上一个的 formHash 的值

#### qsChange

> **qsChange**: `boolean`

仅 nav 联动时有效，代表本次 show 的时候 qs 是否发生了变化

lib/form/interfaces/IFormCaptchaOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormCaptchaOptions

# Interface: IFormCaptchaOptions

Defined in: [lib/form/types.ts:174](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L174)

显示验证码选项

## Properties

### akey

> **akey**: `string`

Defined in: [lib/form/types.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L178)

验证码 key

***

### factory

> **factory**: `"tc"` \| `"cf"`

Defined in: [lib/form/types.ts:176](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L176)

验证码服务商

lib/form/interfaces/IFormConfirmOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormConfirmOptions

# Interface: IFormConfirmOptions

Defined in: [lib/form/types.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L167)

Confirm 选项

## Properties

### cancel?

> `optional` **cancel?**: `boolean`

Defined in: [lib/form/types.ts:170](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L170)

***

### content

> **content**: `string`

Defined in: [lib/form/types.ts:169](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L169)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/types.ts:168](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L168)

lib/form/interfaces/IFormDialogOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormDialogOptions

# Interface: IFormDialogOptions

Defined in: [lib/form/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L113)

Dialog 选项

## Properties

### autoDialogResult?

> `optional` **autoDialogResult?**: `boolean`

Defined in: [lib/form/types.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L121)

点击按钮后是否自动将按钮文本写入 dialogResult，默认 true

***

### buttons?

> `optional` **buttons?**: `string`[]

Defined in: [lib/form/types.ts:119](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L119)

底部按钮文本列表，默认使用当前语言的确定按钮文本

***

### content

> **content**: `string`

Defined in: [lib/form/types.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L117)

dialog 内容，支持直接传布局字符串

***

### data?

> `optional` **data?**: `Record`\<`string`, `any`\>

Defined in: [lib/form/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L135)

传值，需要用 data.x 读取

***

### direction?

> `optional` **direction?**: `"v"` \| `"h"`

Defined in: [lib/form/types.ts:124](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L124)

dialog 控件内容布局方向，h 为横向，v 为纵向

***

### gutter?

> `optional` **gutter?**: `string` \| `number`

Defined in: [lib/form/types.ts:126](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L126)

dialog 控件内容区项目间距，会透传给 dialog 控件

***

### height?

> `optional` **height?**: `string` \| `number`

Defined in: [lib/form/types.ts:130](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L130)

dialog 控件高度，传数字时为像素值，传 fill 时代表填充可用高度

***

### methods?

> `optional` **methods?**: `Record`\<`string`, (...`param`) => `any`\>

Defined in: [lib/form/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L137)

传值，需要用 methods.x 读取

***

### onMounted?

> `optional` **onMounted?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/form/types.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L157)

窗体挂载完成事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### padding?

> `optional` **padding?**: `string` \| `boolean`

Defined in: [lib/form/types.ts:132](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L132)

dialog 控件内容区是否显示内边距，默认表现与控件自身一致

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/form/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L141)

路径基，以 / 结束或文件路径则以文件的基路径为准，可留空

***

### select?

> `optional` **select?**: (`this`, `e`, `button`) => `void`

Defined in: [lib/form/types.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L148)

点击按钮触发事件，不能用 Promise

#### Parameters

##### this

[`AbstractForm`](../classes/AbstractForm.md) & `object`

##### e

[`IFormDialogSelectEvent`](IFormDialogSelectEvent.md)

数据事件

##### button

`string`

按钮的文本

#### Returns

`void`

***

### style?

> `optional` **style?**: `string`

Defined in: [lib/form/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L139)

样式表

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L115)

dialog 窗体标题，不传则使用默认标题 dialog

***

### width?

> `optional` **width?**: `string` \| `number`

Defined in: [lib/form/types.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L128)

dialog 控件宽度，传数字时为像素值，传 fill 时代表填充可用宽度

lib/form/interfaces/IFormDialogSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormDialogSelectEvent

# Interface: IFormDialogSelectEvent

Defined in: [lib/form/types.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L160)

Custom Event

## Extends

- [`ICustomEvent`](../../control/interfaces/ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/form/types.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L161)

#### button

> **button**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](../../control/interfaces/ICustomEvent.md).[`go`](../../control/interfaces/ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](../../control/interfaces/ICustomEvent.md).[`preventDefault`](../../control/interfaces/ICustomEvent.md#preventdefault)

lib/form/interfaces/IFormInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormInfo

# Interface: IFormInfo

Defined in: [lib/form/types.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L68)

Form 的简略情况，通常在 list 当中

## Properties

### focus

> **focus**: `boolean`

Defined in: [lib/form/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L75)

***

### icon

> **icon**: `string`

Defined in: [lib/form/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L71)

***

### show

> **show**: `boolean`

Defined in: [lib/form/types.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L74)

***

### showInSystemTask

> **showInSystemTask**: `boolean`

Defined in: [lib/form/types.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L76)

***

### stateMax

> **stateMax**: `boolean`

Defined in: [lib/form/types.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L72)

***

### stateMin

> **stateMin**: `boolean`

Defined in: [lib/form/types.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L73)

***

### taskId

> **taskId**: `string`

Defined in: [lib/form/types.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L69)

***

### title

> **title**: `string`

Defined in: [lib/form/types.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L70)

lib/form/interfaces/IForm.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IForm

# Interface: IForm

Defined in: [lib/form/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L51)

运行时 task 中的 form 对象

## Properties

### closed

> **closed**: `boolean`

Defined in: [lib/form/types.ts:56](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L56)

是否已经执行过了关闭窗体方法，此处加判断为了防止重复执行 close 导致的 bug

***

### dialog?

> `optional` **dialog?**: `object`

Defined in: [lib/form/types.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L58)

本次模态的返回值、打开前的焦点和层级，隐藏后释放

#### bottomMost

> **bottomMost**: `boolean`

#### finish

> **finish**: () => `void`

##### Returns

`void`

#### focus

> **focus**: `string` \| `null`

#### result

> **result**: `Promise`\<`string`\>

#### topMost

> **topMost**: `boolean`

***

### id

> **id**: `string`

Defined in: [lib/form/types.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L52)

***

### vapp

> **vapp**: [`IVApp`](../../core/interfaces/IVApp.md)

Defined in: [lib/form/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L53)

***

### vroot

> **vroot**: [`IVue`](../../core/interfaces/IVue.md)

Defined in: [lib/form/types.ts:54](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L54)

lib/form/interfaces/IFormPromptOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormPromptOptions

# Interface: IFormPromptOptions

Defined in: [lib/form/types.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L182)

Prompt 选项

## Properties

### cancel?

> `optional` **cancel?**: `boolean`

Defined in: [lib/form/types.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L190)

是否显示取消按钮，默认显示

***

### content

> **content**: `string`

Defined in: [lib/form/types.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L186)

内容说明

***

### select?

> `optional` **select?**: (`this`, `e`, `button`) => `void`

Defined in: [lib/form/types.ts:197](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L197)

点击按钮触发事件

#### Parameters

##### this

[`AbstractForm`](../classes/AbstractForm.md) & `object`

##### e

[`IFormPromptSelectEvent`](IFormPromptSelectEvent.md)

数据事件

##### button

`boolean`

true 代表确定，false 代表取消

#### Returns

`void`

***

### text?

> `optional` **text?**: `string`

Defined in: [lib/form/types.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L188)

文本默认值

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/types.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L184)

标题

lib/form/interfaces/IFormPromptSelectEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IFormPromptSelectEvent

# Interface: IFormPromptSelectEvent

Defined in: [lib/form/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L204)

Custom Event

## Extends

- [`ICustomEvent`](../../control/interfaces/ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/form/types.ts:205](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L205)

#### button

> **button**: `boolean`

true 代表确定，false 代表取消

#### value

> **value**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](../../control/interfaces/ICustomEvent.md).[`go`](../../control/interfaces/ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](../../control/interfaces/ICustomEvent.md).[`preventDefault`](../../control/interfaces/ICustomEvent.md#preventdefault)

lib/form/interfaces/IMoveDragOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IMoveDragOptions

# Interface: IMoveDragOptions

Defined in: [lib/form/types.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L80)

移动 drag 到新位置函数的选项

## Properties

### height?

> `optional` **height?**: `number`

Defined in: [lib/form/types.ts:84](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L84)

***

### icon?

> `optional` **icon?**: `boolean`

Defined in: [lib/form/types.ts:85](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L85)

***

### left?

> `optional` **left?**: `number`

Defined in: [lib/form/types.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L82)

***

### top?

> `optional` **top?**: `number`

Defined in: [lib/form/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L81)

***

### width?

> `optional` **width?**: `number`

Defined in: [lib/form/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L83)

lib/form/interfaces/INotifyContentOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / INotifyContentOptions

# Interface: INotifyContentOptions

Defined in: [lib/form/types.ts:102](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L102)

notify 信息框的修改选项

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [lib/form/types.ts:104](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L104)

***

### note?

> `optional` **note?**: `string`

Defined in: [lib/form/types.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L105)

***

### progress?

> `optional` **progress?**: `number`

Defined in: [lib/form/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L107)

可顺便修改进度

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/form/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L109)

设置后将在 x 毫秒后隐藏，这不会大于创建时的设置的总时长

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/types.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L103)

lib/form/interfaces/INotifyOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / INotifyOptions

# Interface: INotifyOptions

Defined in: [lib/form/types.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L89)

弹出 notify 信息框的选项

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [lib/form/types.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L92)

正文

***

### icon?

> `optional` **icon?**: `string` \| `null`

Defined in: [lib/form/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L95)

***

### note?

> `optional` **note?**: `string`

Defined in: [lib/form/types.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L94)

浅色描述

***

### progress?

> `optional` **progress?**: `boolean`

Defined in: [lib/form/types.ts:98](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L98)

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/form/types.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L96)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/types.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L90)

***

### type?

> `optional` **type?**: `"progress"` \| `"danger"` \| `"primary"` \| `"info"` \| `"warning"`

Defined in: [lib/form/types.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/types.ts#L97)

lib/form/interfaces/IShowPopOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IShowPopOptions

# Interface: IShowPopOptions

Defined in: [lib/form/popup.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L24)

showPop 选项

## Properties

### autoPosition?

> `optional` **autoPosition?**: `boolean`

Defined in: [lib/form/popup.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L30)

是否随内容尺寸更新位置

***

### autoScroll?

> `optional` **autoScroll?**: `boolean`

Defined in: [lib/form/popup.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L32)

是否随原元素位置更新

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: [lib/form/popup.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L34)

默认加入 pop 流，为 false 时不会随全局点击自动隐藏

***

### null?

> `optional` **null?**: `boolean`

Defined in: [lib/form/popup.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L28)

为 true 时 pop 为空也会记录触发元素

***

### overflow?

> `optional` **overflow?**: `"auto"` \| `"visible"`

Defined in: [lib/form/popup.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L36)

滚动内容默认 auto；带外部箭头的提示框使用 visible

***

### size?

> `optional` **size?**: `object`

Defined in: [lib/form/popup.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L26)

自定义宽高

#### height?

> `optional` **height?**: `number`

#### width?

> `optional` **width?**: `number`

***

### way?

> `optional` **way?**: `"click"` \| `"normal"` \| `"hover"`

Defined in: [lib/form/popup.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L38)

展示托管方式

lib/form/interfaces/ISuperConfirmOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / ISuperConfirmOptions

# Interface: ISuperConfirmOptions

Defined in: [lib/form/system.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L28)

系统级高危询问框的可选配置（全部省略时与旧签名完全兼容）

## Properties

### cancelText?

> `optional` **cancelText?**: `string`

Defined in: [lib/form/system.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L34)

可选取消按钮文案，省略时沿用当前语种默认 cancel 文案

***

### danger?

> `optional` **danger?**: `boolean`

Defined in: [lib/form/system.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L36)

是否按高危警示态渲染标题与确认按钮

***

### okText?

> `optional` **okText?**: `string`

Defined in: [lib/form/system.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L32)

可选确认按钮文案，省略时沿用当前语种默认 ok 文案

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/form/system.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L38)

外部取消信号，触发时立即关闭弹窗并返回 false

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/system.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L30)

可选标题栏文本，省略时隐藏标题栏

lib/form/interfaces/ISystemElements.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / ISystemElements

# Interface: ISystemElements

Defined in: [lib/form/system.types.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L18)

系统宿主创建的 DOM 节点，init 将它们挂载到页面

## Properties

### alert

> **alert**: `HTMLElement`

Defined in: [lib/form/system.types.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L26)

***

### circular

> **circular**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L22)

***

### confirm

> **confirm**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L29)

***

### init

> **init**: () => `void`

Defined in: [lib/form/system.types.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L30)

#### Returns

`void`

***

### keyboard

> **keyboard**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L24)

***

### launcher

> **launcher**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L28)

***

### list

> **list**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L20)

***

### notify

> **notify**: `HTMLElement`

Defined in: [lib/form/system.types.ts:25](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L25)

***

### popList

> **popList**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L21)

***

### rectangle

> **rectangle**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L23)

***

### simpletask

> **simpletask**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L27)

***

### wrap

> **wrap**: `HTMLDivElement`

Defined in: [lib/form/system.types.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.types.ts#L19)

lib/form/variables/activePanels.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / activePanels

# Variable: activePanels

> `const` **activePanels**: `Record`\<`string`, `string`[]\> = `{}`

Defined in: [lib/form/window.ts:284](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/window.ts#L284)

当前活跃中的 panelId 列表

lib/form/variables/elements.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / elements

# Variable: elements

> `const` **elements**: [`ISystemElements`](../interfaces/ISystemElements.md)

Defined in: [lib/form/system.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L72)

系统宿主 DOM 节点

lib/form/variables/launcherRoot.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / launcherRoot

# Variable: launcherRoot

> **launcherRoot**: [`IVue`](../../core/interfaces/IVue.md)

Defined in: [lib/form/system.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L69)

启动器的 Vue 根实例

lib/form/variables/simpleSystemTaskRoot.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / simpleSystemTaskRoot

# Variable: simpleSystemTaskRoot

> **simpleSystemTaskRoot**: [`IVue`](../../core/interfaces/IVue.md)

Defined in: [lib/form/system.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L66)

系统任务栏的 Vue 根实例

lib/fs/functions/chmod.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / chmod

# Function: chmod()

> **chmod**(`current`, `path`, `mod`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1073](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1073)

修改权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

要修改的路径

### mod

`string` \| `number`

权限

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/copyFile.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / copyFile

# Function: copyFile()

> **copyFile**(`current`, `src`, `dest`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1469](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1469)

复制文件

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### src

`string`

源文件

### dest

`string`

目标文件

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/copyFolder.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / copyFolder

# Function: copyFolder()

> **copyFolder**(`current`, `from`, `to`, `ignore?`): `Promise`\<`number`\>

Defined in: [lib/fs.ts:1418](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1418)

复制文件夹里的内容到另一个地方，失败不会回滚

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### from

`string`

源，末尾加 /

### to

`string`

目标，末尾加 /

### ignore?

`RegExp`[] = `[]`

忽略的文件

## Returns

`Promise`\<`number`\>

lib/fs/functions/getContent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / getContent

# Function: getContent()

读取完整文件或一段

## Param

当前任务 id（可传 null 将只读取完全公开数据，如 clickgo 文件夹）

## Param

文件路径

## Param

编码或选项

## Call Signature

> **getContent**(`current`, `path`, `options?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/fs.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L219)

### Parameters

#### current

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

#### path

`string`

#### options?

##### after?

`string`

网络模式下携带后缀，如 ?123

##### end?

`number`

##### progress?

(`loaded`, `total`) => `void` \| `Promise`\<`void`\>

##### start?

`number`

### Returns

`Promise`\<`string` \| `Blob` \| `null`\>

## Call Signature

> **getContent**(`current`, `path`, `options`): `Promise`\<`string` \| `null`\>

Defined in: [lib/fs.ts:226](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L226)

### Parameters

#### current

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

#### path

`string`

#### options

`BufferEncoding` \| \{ `encoding`: `BufferEncoding`; `end?`: `number`; `progress?`: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>; `start?`: `number`; \}

### Returns

`Promise`\<`string` \| `null`\>

lib/fs/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/fs.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L23)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/fs/functions/isDir.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / isDir

# Function: isDir()

> **isDir**(`current`, `path`): `Promise`\<`false` \| [`IStats`](../interfaces/IStats.md)\>

Defined in: [lib/fs.ts:889](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L889)

判断是否是目录或目录是否存在，是的话返回 stats

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

判断路径

## Returns

`Promise`\<`false` \| [`IStats`](../interfaces/IStats.md)\>

lib/fs/functions/isFile.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / isFile

# Function: isFile()

> **isFile**(`current`, `path`): `Promise`\<`false` \| [`IStats`](../interfaces/IStats.md)\>

Defined in: [lib/fs.ts:902](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L902)

判断是否是文件或文件是否存在，是的话返回 stats

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

判断路径

## Returns

`Promise`\<`false` \| [`IStats`](../interfaces/IStats.md)\>

lib/fs/functions/mkdir.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / mkdir

# Function: mkdir()

> **mkdir**(`current`, `path`, `mode?`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:916](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L916)

深度创建目录，如果最末目录存在，则自动创建成功

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

要创建的路径，如 /a/b/c/

### mode?

`number` = `0o755`

权限

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/mount.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / mount

# Function: mount()

> **mount**(`current`, `name`, `handler`): `boolean`

Defined in: [lib/fs.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L107)

挂载到 mounted 目录下

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### name

`string`

目录名

### handler

[`IMountHandler`](../interfaces/IMountHandler.md)

回调相关

## Returns

`boolean`

lib/fs/functions/openDialog.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / openDialog

# Function: openDialog()

> **openDialog**(`current`, `options?`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/fs.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L166)

弹出跨宿主文件/目录选择框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径读写权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### options?

[`IOpenDialogOptions`](../../host/interfaces/IOpenDialogOptions.md) = `{}`

标题、初始标准路径、扩展名过滤与多选/目录选项

## Returns

`Promise`\<`string`[] \| `null`\>

选中的 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）；取消或不支持返回 null

lib/fs/functions/putContent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / putContent

# Function: putContent()

> **putContent**(`current`, `path`, `data`, `options?`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:397](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L397)

写入文件内容

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

文件路径

### data

`string` \| `Blob`

要写入的内容

### options?

选项

#### encoding?

`BufferEncoding` \| `null`

#### flag?

`string` \| `number`

#### mode?

`string` \| `number`

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/readDir.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / readDir

# Function: readDir()

> **readDir**(`current`, `path`, `encoding?`): `Promise`\<[`IDirent`](../interfaces/IDirent.md)[]\>

Defined in: [lib/fs.ts:1196](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1196)

获取文件夹下文件列表

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

文件夹路径

### encoding?

`BufferEncoding`

编码

## Returns

`Promise`\<[`IDirent`](../interfaces/IDirent.md)[]\>

lib/fs/functions/readLink.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / readLink

# Function: readLink()

> **readLink**(`current`, `path`, `encoding?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/fs.ts:460](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L460)

读取链接的 target

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

要读取的路径

### encoding?

`BufferEncoding`

编码

## Returns

`Promise`\<`string` \| `null`\>

lib/fs/functions/rename.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / rename

# Function: rename()

> **rename**(`current`, `oldPath`, `newPath`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1124](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1124)

重命名/移动 文件文件夹

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### oldPath

`string`

老名

### newPath

`string`

新名

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/rmdirDeep.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / rmdirDeep

# Function: rmdirDeep()

> **rmdirDeep**(`current`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1036](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1036)

删除一个非空目录
[ Danger ] [ 危险 ]

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

目录路径

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/rmdir.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / rmdir

# Function: rmdir()

> **rmdir**(`current`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:977](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L977)

删除空目录

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

要删除的目录

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/saveDialog.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / saveDialog

# Function: saveDialog()

> **saveDialog**(`current`, `options?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/fs.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L198)

弹出跨宿主文件保存框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径写入权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### options?

[`ISaveDialogOptions`](../../host/interfaces/ISaveDialogOptions.md) = `{}`

标题、默认文件名、初始标准路径与扩展名过滤

## Returns

`Promise`\<`string` \| `null`\>

选中的 ClickGo 标准路径（如 /storage/... 或 /mounted/...）；取消或不支持返回 null

lib/fs/functions/stats.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / stats

# Function: stats()

> **stats**(`current`, `path`): `Promise`\<[`IStats`](../interfaces/IStats.md) \| `null`\>

Defined in: [lib/fs.ts:714](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L714)

获取对象是否存在，存在则返回 stats 对象，否则返回 null

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

对象路径

## Returns

`Promise`\<[`IStats`](../interfaces/IStats.md) \| `null`\>

lib/fs/functions/symlink.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / symlink

# Function: symlink()

> **symlink**(`current`, `filePath`, `linkPath`, `type?`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:519](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L519)

把源文件创建一个 link

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### filePath

`string`

源文件

### linkPath

`string`

连接路径

### type?

`"file"` \| `"dir"` \| `"junction"`

选项

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/unlink.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / unlink

# Function: unlink()

> **unlink**(`current`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:576](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L576)

删除一个文件

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### path

`string`

要删除的文件路径

## Returns

`Promise`\<`boolean`\>

lib/fs/functions/unmount.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / unmount

# Function: unmount()

> **unmount**(`name`, `current?`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L140)

卸载 mounted（受保护挂载点仅允许 sysId 卸载；系统级 sysId 调用时静默卸载，普通调用弹出确认）

## Parameters

### name

`string`

目录名

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选调用方；传入 sysId 时免确认直接卸载（用于 WebOS 切换账号或登出时重置挂载）

## Returns

`Promise`\<`boolean`\>

lib/fs/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/fs

# lib/fs

## Interfaces

- [IDirent](interfaces/IDirent.md)
- [IMountHandler](interfaces/IMountHandler.md)
- [IStats](interfaces/IStats.md)

## Functions

- [chmod](functions/chmod.md)
- [copyFile](functions/copyFile.md)
- [copyFolder](functions/copyFolder.md)
- [getContent](functions/getContent.md)
- [initSysId](functions/initSysId.md)
- [isDir](functions/isDir.md)
- [isFile](functions/isFile.md)
- [mkdir](functions/mkdir.md)
- [mount](functions/mount.md)
- [openDialog](functions/openDialog.md)
- [putContent](functions/putContent.md)
- [readDir](functions/readDir.md)
- [readLink](functions/readLink.md)
- [rename](functions/rename.md)
- [rmdir](functions/rmdir.md)
- [rmdirDeep](functions/rmdirDeep.md)
- [saveDialog](functions/saveDialog.md)
- [stats](functions/stats.md)
- [symlink](functions/symlink.md)
- [unlink](functions/unlink.md)
- [unmount](functions/unmount.md)

lib/fs/interfaces/IDirent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / IDirent

# Interface: IDirent

Defined in: [lib/fs.ts:1586](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1586)

目录下项目

## Properties

### name

> **name**: `string`

Defined in: [lib/fs.ts:1590](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1590)

## Methods

### isDirectory()

> **isDirectory**(): `boolean`

Defined in: [lib/fs.ts:1588](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1588)

#### Returns

`boolean`

***

### isFile()

> **isFile**(): `boolean`

Defined in: [lib/fs.ts:1587](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1587)

#### Returns

`boolean`

***

### isSymbolicLink()

> **isSymbolicLink**(): `boolean`

Defined in: [lib/fs.ts:1589](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1589)

#### Returns

`boolean`

lib/fs/interfaces/IMountHandler.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / IMountHandler

# Interface: IMountHandler

Defined in: [lib/fs.ts:1538](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1538)

## Properties

### chmod?

> `optional` **chmod?**: (`path`, `mod`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1562](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1562)

#### Parameters

##### path

`string`

##### mod

`string` \| `number`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### copyFile?

> `optional` **copyFile?**: (`src`, `dest`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1565](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1565)

#### Parameters

##### src

`string`

##### dest

`string`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### date?

> `optional` **date?**: `Date`

Defined in: [lib/fs.ts:1540](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1540)

挂载时间，无需设置

***

### getContent?

> `optional` **getContent?**: (`path`, `options?`) => `string` \| `Blob` \| `Promise`\<`string` \| `Blob` \| `null`\> \| `null`

Defined in: [lib/fs.ts:1545](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1545)

#### Parameters

##### path

`string`

##### options?

`BufferEncoding` \| \{ `encoding?`: BufferEncoding \| undefined; `end?`: `number`; `progress?`: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>; `start?`: `number`; \}

#### Returns

`string` \| `Blob` \| `Promise`\<`string` \| `Blob` \| `null`\> \| `null`

***

### mkdir?

> `optional` **mkdir?**: (`path`, `mode?`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1560](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1560)

#### Parameters

##### path

`string`

##### mode?

`number`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### protected?

> `optional` **protected?**: `boolean`

Defined in: [lib/fs.ts:1542](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1542)

受保护挂载点（仅 sysId 挂载时生效）：禁止非 sysId 卸载

***

### publicRead?

> `optional` **publicRead?**: `boolean`

Defined in: [lib/fs.ts:1544](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1544)

公共只读授权（仅 sysId 挂载时生效）：读操作免权限弹窗，写操作仍受权限与实现约束

***

### putContent?

> `optional` **putContent?**: (`path`, `data`, `options?`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1551](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1551)

#### Parameters

##### path

`string`

##### data

`string` \| `Blob`

##### options?

###### encoding?

`BufferEncoding` \| `null`

###### flag?

`string` \| `number`

###### mode?

`string` \| `number`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### readDir?

> `optional` **readDir?**: (`path`, `encoding?`) => [`IDirent`](IDirent.md)[] \| `Promise`\<[`IDirent`](IDirent.md)[]\>

Defined in: [lib/fs.ts:1564](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1564)

#### Parameters

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

[`IDirent`](IDirent.md)[] \| `Promise`\<[`IDirent`](IDirent.md)[]\>

***

### readLink?

> `optional` **readLink?**: (`path`, `encoding?`) => `string` \| `Promise`\<`string` \| `null`\> \| `null`

Defined in: [lib/fs.ts:1556](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1556)

#### Parameters

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

`string` \| `Promise`\<`string` \| `null`\> \| `null`

***

### rename?

> `optional` **rename?**: (`oldPath`, `newPath`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1563](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1563)

#### Parameters

##### oldPath

`string`

##### newPath

`string`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### rmdir?

> `optional` **rmdir?**: (`path`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1561](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1561)

#### Parameters

##### path

`string`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### stats?

> `optional` **stats?**: (`path`) => [`IStats`](IStats.md) \| `Promise`\<[`IStats`](IStats.md) \| `null`\> \| `null`

Defined in: [lib/fs.ts:1559](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1559)

#### Parameters

##### path

`string`

#### Returns

[`IStats`](IStats.md) \| `Promise`\<[`IStats`](IStats.md) \| `null`\> \| `null`

***

### symlink?

> `optional` **symlink?**: (`filePath`, `linkPath`, `type?`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1557](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1557)

#### Parameters

##### filePath

`string`

##### linkPath

`string`

##### type?

`"file"` \| `"dir"` \| `"junction"`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### unlink?

> `optional` **unlink?**: (`path`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:1558](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1558)

#### Parameters

##### path

`string`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

lib/fs/interfaces/IStats.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / IStats

# Interface: IStats

Defined in: [lib/fs.ts:1569](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1569)

文件/文件夹信息对象

## Properties

### atime

> **atime**: `Date`

Defined in: [lib/fs.ts:1579](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1579)

***

### atimeMs

> **atimeMs**: `number`

Defined in: [lib/fs.ts:1575](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1575)

***

### birthtime

> **birthtime**: `Date`

Defined in: [lib/fs.ts:1582](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1582)

***

### birthtimeMs

> **birthtimeMs**: `number`

Defined in: [lib/fs.ts:1578](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1578)

***

### blksize

> **blksize**: `number`

Defined in: [lib/fs.ts:1574](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1574)

***

### ctime

> **ctime**: `Date`

Defined in: [lib/fs.ts:1581](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1581)

***

### ctimeMs

> **ctimeMs**: `number`

Defined in: [lib/fs.ts:1577](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1577)

***

### mtime

> **mtime**: `Date`

Defined in: [lib/fs.ts:1580](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1580)

***

### mtimeMs

> **mtimeMs**: `number`

Defined in: [lib/fs.ts:1576](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1576)

***

### size

> **size**: `number`

Defined in: [lib/fs.ts:1573](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1573)

## Methods

### isDirectory()

> **isDirectory**(): `boolean`

Defined in: [lib/fs.ts:1571](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1571)

#### Returns

`boolean`

***

### isFile()

> **isFile**(): `boolean`

Defined in: [lib/fs.ts:1570](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1570)

#### Returns

`boolean`

***

### isSymbolicLink()

> **isSymbolicLink**(): `boolean`

Defined in: [lib/fs.ts:1572](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L1572)

#### Returns

`boolean`

lib/host/functions/can.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / can

# Function: can()

> **can**(`capability`, `current?`): `boolean`

Defined in: [lib/host.ts:181](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L181)

查询当前宿主是否具备某项能力，替代业务侧零散的 isNative() 判断

## Parameters

### capability

[`THostCapability`](../type-aliases/THostCapability.md)

能力标识

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选任务或窗体；查询 'update' 时传入可精确判断当前应用是否声明了独立网页更新源

## Returns

`boolean`

当前宿主是否支持该能力

lib/host/functions/createWebUpdateDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / createWebUpdateDriver

# Function: createWebUpdateDriver()

> **createWebUpdateDriver**(`options?`): [`IUpdateDriver`](../interfaces/IUpdateDriver.md)

Defined in: [lib/host/web.ts:814](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/web.ts#L814)

创建读取标准 ClickGo latest.json 清单的默认独立网页更新驱动

## Parameters

### options?

[`IWebUpdateDriverOptions`](../interfaces/IWebUpdateDriverOptions.md) = `{}`

可选清单地址解析器与超时设置；默认直接读取应用 config.json 的 update 字段

## Returns

[`IUpdateDriver`](../interfaces/IUpdateDriver.md)

独立网页更新驱动

lib/host/functions/dispatchOpenFiles.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / dispatchOpenFiles

# Function: dispatchOpenFiles()

> **dispatchOpenFiles**(`current`, `paths`, `info`, `targetTaskId?`, `access?`): `Promise`\<`boolean`\>

Defined in: [lib/host.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L276)

统一向应用投递外部文件打开请求（Native 文件关联/拖入或 MAIYUN.RUN 双击云盘文件）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### paths

`string`[]

完整 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）

### info

[`IOpenFilesInfo`](../interfaces/IOpenFilesInfo.md)

请求来源与标识

### targetTaskId?

`string`

指定目标任务 ID；省略时按系统事件广播给 Boot 与授权任务

### access?

`"r"` \| `"w"`

自动授予目标任务的单文件权限，默认 'w'（允许编辑后保存回原文件），只读场景可传 'r'

## Returns

`Promise`\<`boolean`\>

是否成功进入分发

lib/host/functions/emitServiceEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / emitServiceEvent

# Function: emitServiceEvent()

> **emitServiceEvent**(`current`, `service`, `event`, `data?`, `targetTaskId?`): `Promise`\<`boolean`\>

Defined in: [lib/host.ts:432](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L432)

由宿主向应用分发自定义扩展服务事件（仅允许 sysId 调用），触发 onHostServiceEvent

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### service

`string`

服务命名空间

### event

`string`

事件名

### data?

`any`

可选事件数据

### targetTaskId?

`string`

指定目标任务 ID；省略时广播给全部运行中任务与 Boot

## Returns

`Promise`\<`boolean`\>

是否成功进入分发

lib/host/functions/getAppDataDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getAppDataDriver

# Function: getAppDataDriver()

> **getAppDataDriver**(): [`IStorageFsDriver`](../interfaces/IStorageFsDriver.md) \| `null`

Defined in: [lib/host.ts:491](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L491)

**`Internal`**

读取应用私有数据目录 /appdata/ 驱动（未显式覆写时在网页端默认使用 OPFS）

## Returns

[`IStorageFsDriver`](../interfaces/IStorageFsDriver.md) \| `null`

lib/host/functions/getAutostartDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getAutostartDriver

# Function: getAutostartDriver()

> **getAutostartDriver**(): [`IAutostartDriver`](../interfaces/IAutostartDriver.md) \| `null`

Defined in: [lib/host.ts:562](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L562)

**`Internal`**

读取已解析的自启驱动（框架内部模块使用）

## Returns

[`IAutostartDriver`](../interfaces/IAutostartDriver.md) \| `null`

lib/host/functions/getClipboardDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getClipboardDriver

# Function: getClipboardDriver()

> **getClipboardDriver**(): [`IClipboardDriver`](../interfaces/IClipboardDriver.md)

Defined in: [lib/host.ts:523](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L523)

**`Internal`**

读取已解析的剪贴板驱动（框架内部模块使用）

## Returns

[`IClipboardDriver`](../interfaces/IClipboardDriver.md)

lib/host/functions/getColorScheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getColorScheme

# Function: getColorScheme()

> **getColorScheme**(): [`TColorScheme`](../type-aliases/TColorScheme.md)

Defined in: [lib/host.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L171)

读取当前宿主亮暗色策略

## Returns

[`TColorScheme`](../type-aliases/TColorScheme.md)

system、light 或 dark

lib/host/functions/getDbDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getDbDriver

# Function: getDbDriver()

> **getDbDriver**(): [`IDbDriver`](../interfaces/IDbDriver.md) \| `null`

Defined in: [lib/host.ts:506](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L506)

**`Internal`**

读取已解析的数据库驱动；未显式覆写且浏览器支持 Worker + OPFS 时返回懒加载 SQLite WASM 驱动

## Returns

[`IDbDriver`](../interfaces/IDbDriver.md) \| `null`

lib/host/functions/getFileDialogDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getFileDialogDriver

# Function: getFileDialogDriver()

> **getFileDialogDriver**(): [`IFileDialogDriver`](../interfaces/IFileDialogDriver.md)

Defined in: [lib/host.ts:483](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L483)

**`Internal`**

读取已解析的文件对话框驱动（框架内部模块使用）

## Returns

[`IFileDialogDriver`](../interfaces/IFileDialogDriver.md)

lib/host/functions/getMode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getMode

# Function: getMode()

> **getMode**(): [`THostMode`](../type-aliases/THostMode.md)

Defined in: [lib/host.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L133)

获取当前宿主运行形态；未显式覆写时按 Native 环境与当前是否挂载系统任务栏动态推导

## Returns

[`THostMode`](../type-aliases/THostMode.md)

standalone（独立网页）、native（桌面壳）或 desktop（挂载系统任务栏的桌面环境）

lib/host/functions/getNotifyDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getNotifyDriver

# Function: getNotifyDriver()

> **getNotifyDriver**(): [`INotifyDriver`](../interfaces/INotifyDriver.md)

Defined in: [lib/host.ts:531](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L531)

**`Internal`**

读取已解析的通知驱动（框架内部模块使用）

## Returns

[`INotifyDriver`](../interfaces/INotifyDriver.md)

lib/host/functions/getOpenUrlDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getOpenUrlDriver

# Function: getOpenUrlDriver()

> **getOpenUrlDriver**(): (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: [lib/host.ts:539](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L539)

**`Internal`**

读取已解析的外链打开驱动（框架内部模块使用）

## Returns

(`ctx`, `url`) => `Promise`\<`boolean`\>

lib/host/functions/getPermissionDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getPermissionDriver

# Function: getPermissionDriver()

> **getPermissionDriver**(): [`IPermissionDriver`](../interfaces/IPermissionDriver.md) \| `null`

Defined in: [lib/host.ts:587](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L587)

**`Internal`**

读取已解析的权限审批驱动（框架内部模块使用）

## Returns

[`IPermissionDriver`](../interfaces/IPermissionDriver.md) \| `null`

lib/host/functions/getReloadDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getReloadDriver

# Function: getReloadDriver()

> **getReloadDriver**(): ((`ctx`) => `Promise`\<`boolean`\>) \| `null`

Defined in: [lib/host.ts:570](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L570)

**`Internal`**

读取已解析的应用重载驱动；仅独立网页默认支持刷新页面，多任务桌面须由宿主覆写以免误刷整个桌面

## Returns

((`ctx`) => `Promise`\<`boolean`\>) \| `null`

lib/host/functions/getSecretDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getSecretDriver

# Function: getSecretDriver()

> **getSecretDriver**(): [`ISecretDriver`](../interfaces/ISecretDriver.md) \| `null`

Defined in: [lib/host.ts:463](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L463)

**`Internal`**

读取已解析的密钥驱动（框架内部模块使用）

## Returns

[`ISecretDriver`](../interfaces/ISecretDriver.md) \| `null`

lib/host/functions/getStorageDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getStorageDriver

# Function: getStorageDriver()

> **getStorageDriver**(): [`IStorageDriver`](../interfaces/IStorageDriver.md)

Defined in: [lib/host.ts:455](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L455)

**`Internal`**

读取已解析的 KV 存储驱动（框架内部模块使用）

## Returns

[`IStorageDriver`](../interfaces/IStorageDriver.md)

lib/host/functions/getStorageFsDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getStorageFsDriver

# Function: getStorageFsDriver()

> **getStorageFsDriver**(): [`IStorageFsDriver`](../interfaces/IStorageFsDriver.md) \| `null`

Defined in: [lib/host.ts:471](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L471)

**`Internal`**

读取本地 /storage/ 文件系统驱动；严格限定仅在真实本地（Native）环境可用

## Returns

[`IStorageFsDriver`](../interfaces/IStorageFsDriver.md) \| `null`

lib/host/functions/getThemePolicy.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getThemePolicy

# Function: getThemePolicy()

> **getThemePolicy**(): [`TThemePolicy`](../type-aliases/TThemePolicy.md)

Defined in: [lib/host.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L147)

获取当前宿主的主题作用域策略；未显式覆写时随系统任务栏挂载自动切至 task-only

## Returns

[`TThemePolicy`](../type-aliases/TThemePolicy.md)

global 或 task-only

lib/host/functions/getTrayDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getTrayDriver

# Function: getTrayDriver()

> **getTrayDriver**(): [`ITrayDriver`](../interfaces/ITrayDriver.md) \| `null`

Defined in: [lib/host.ts:595](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L595)

**`Internal`**

读取已解析的外部托盘同步驱动（框架内部模块使用）

## Returns

[`ITrayDriver`](../interfaces/ITrayDriver.md) \| `null`

lib/host/functions/getUpdateDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getUpdateDriver

# Function: getUpdateDriver()

> **getUpdateDriver**(): [`IUpdateDriver`](../interfaces/IUpdateDriver.md) \| `null`

Defined in: [lib/host.ts:547](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L547)

**`Internal`**

读取已解析的应用更新驱动；独立网页未显式覆写时默认提供读取 latest.json 的内置驱动

## Returns

[`IUpdateDriver`](../interfaces/IUpdateDriver.md) \| `null`

lib/host/functions/getWindowDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getWindowDriver

# Function: getWindowDriver()

> **getWindowDriver**(): [`IWindowDriver`](../interfaces/IWindowDriver.md) \| `null`

Defined in: [lib/host.ts:603](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L603)

**`Internal`**

读取已解析的宿主窗口代理驱动（框架内部模块使用）

## Returns

[`IWindowDriver`](../interfaces/IWindowDriver.md) \| `null`

lib/host/functions/grantFilePermissions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / grantFilePermissions

# Function: grantFilePermissions()

> **grantFilePermissions**(`taskId`, `paths`, `access`): `void`

Defined in: [lib/host.ts:619](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L619)

**`Internal`**

为任务授予单文件隐式读写权限（文件框选中或宿主打开文件后调用）

## Parameters

### taskId

`string`

### paths

`string`[]

### access

`"r"` \| `"w"`

## Returns

`void`

lib/host/functions/hasService.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / hasService

# Function: hasService()

> **hasService**(`namespace`): `boolean`

Defined in: [lib/host.ts:380](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L380)

检查当前宿主是否注册了指定命名空间的扩展服务

## Parameters

### namespace

`string`

服务命名空间（如 'maiyun.pay'）

## Returns

`boolean`

是否已注册

lib/host/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/host.ts:104](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L104)

按当前运行环境初始化默认宿主驱动；Native 环境自动装配 Rust 宿主适配器

## Returns

`void`

无返回值

lib/host/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/host.ts:93](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L93)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

无返回值

lib/host/functions/invokeService.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / invokeService

# Function: invokeService()

> **invokeService**\<`T`\>(`current`, `service`, `payload?`): `Promise`\<`T` \| `null`\>

Defined in: [lib/host.ts:399](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L399)

调用宿主注册的自定义扩展服务（如 'maiyun.pay.checkout'），框架自动注入可信 ctx

## Type Parameters

### T

`T` = `any`

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### service

`string`

服务调用名（支持已注册命名空间 + '.action' 或精确命名空间）

### payload?

`Record`\<`string`, `any`\>

可选请求载荷

## Returns

`Promise`\<`T` \| `null`\>

服务返回结果；未注册、任务无效或异常返回 null

lib/host/functions/isWindowManaged.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / isWindowManaged

# Function: isWindowManaged()

> **isWindowManaged**(`findex`): `boolean`

Defined in: [lib/host.ts:611](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L611)

**`Internal`**

判断指定序号窗体是否由外部宿主窗口代理（框架内部模块使用）

## Parameters

### findex

`number`

## Returns

`boolean`

lib/host/functions/listServices.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / listServices

# Function: listServices()

> **listServices**(): `string`[]

Defined in: [lib/host.ts:388](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L388)

列出当前宿主已注册的全部扩展服务命名空间

## Returns

`string`[]

命名空间数组

lib/host/functions/onTaskRelease.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / onTaskRelease

# Function: onTaskRelease()

> **onTaskRelease**(`listener`): `void`

Defined in: [lib/host.ts:640](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L640)

**`Internal`**

注册任务结束时的宿主资源清理回调（框架内部模块使用）

## Parameters

### listener

(`taskId`) => `void`

清理回调

## Returns

`void`

lib/host/functions/register.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / register

# Function: register()

> **register**(`current`, `provider`): `boolean`

Defined in: [lib/host.ts:120](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L120)

由宿主 Boot 注册或覆写宿主驱动（供 MAIYUN.RUN 等 WebOS 或定制网页壳接管能力）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### provider

[`IHostProvider`](../interfaces/IHostProvider.md)

要覆写的宿主驱动集合，未提供的域保留框架默认实现

## Returns

`boolean`

是否注册成功

lib/host/functions/releaseTaskResources.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / releaseTaskResources

# Function: releaseTaskResources()

> **releaseTaskResources**(`taskId`): `void`

Defined in: [lib/host.ts:648](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L648)

**`Internal`**

任务结束时清理宿主层为其分配的临时资源（如 Web 虚拟文件句柄）

## Parameters

### taskId

`string`

## Returns

`void`

lib/host/functions/resolveContext.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / resolveContext

# Function: resolveContext()

> **resolveContext**(`current`): [`IHostContext`](../interfaces/IHostContext.md) \| `null`

Defined in: [lib/host.ts:236](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L236)

由框架将当前任务或窗体解析为可信宿主上下文；任务不存在或正在退出时返回 null

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID、App、Form 或 sysId

## Returns

[`IHostContext`](../interfaces/IHostContext.md) \| `null`

可信上下文；无效或已退出任务返回 null

lib/host/functions/setColorScheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / setColorScheme

# Function: setColorScheme()

> **setColorScheme**(`current`, `scheme`): `boolean`

Defined in: [lib/host.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L160)

设置宿主亮暗色策略，同步驱动 clickgo.dom.is.dark（WebOS 切换主题时调用，让跟随系统的应用同步变色）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### scheme

[`TColorScheme`](../type-aliases/TColorScheme.md)

system 跟随真实 OS/浏览器，light/dark 固定为宿主当前明暗态

## Returns

`boolean`

是否设置成功

lib/host/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/host

# lib/host

## Interfaces

- [IAuthDriver](interfaces/IAuthDriver.md)
- [IAuthGrant](interfaces/IAuthGrant.md)
- [IAuthRequestOptions](interfaces/IAuthRequestOptions.md)
- [IAuthSession](interfaces/IAuthSession.md)
- [IAutostartDriver](interfaces/IAutostartDriver.md)
- [IClipboardDriver](interfaces/IClipboardDriver.md)
- [IDbDriver](interfaces/IDbDriver.md)
- [IFileDialogDriver](interfaces/IFileDialogDriver.md)
- [IFileDialogFilter](interfaces/IFileDialogFilter.md)
- [IHostContext](interfaces/IHostContext.md)
- [IHostProvider](interfaces/IHostProvider.md)
- [INotifyDriver](interfaces/INotifyDriver.md)
- [IOpenDialogOptions](interfaces/IOpenDialogOptions.md)
- [IOpenFilesInfo](interfaces/IOpenFilesInfo.md)
- [IPermissionDriver](interfaces/IPermissionDriver.md)
- [ISaveDialogOptions](interfaces/ISaveDialogOptions.md)
- [ISecretDriver](interfaces/ISecretDriver.md)
- [IStorageDriver](interfaces/IStorageDriver.md)
- [IStorageFsDriver](interfaces/IStorageFsDriver.md)
- [IStoredValue](interfaces/IStoredValue.md)
- [ITrayDriver](interfaces/ITrayDriver.md)
- [IUpdateDriver](interfaces/IUpdateDriver.md)
- [IUpdateProgress](interfaces/IUpdateProgress.md)
- [IUpdateState](interfaces/IUpdateState.md)
- [IWebUpdateDriverOptions](interfaces/IWebUpdateDriverOptions.md)
- [IWindowDriver](interfaces/IWindowDriver.md)

## Type Aliases

- [TColorScheme](type-aliases/TColorScheme.md)
- [THostCapability](type-aliases/THostCapability.md)
- [THostMode](type-aliases/THostMode.md)
- [THostServiceHandler](type-aliases/THostServiceHandler.md)
- [TOpenFilesSource](type-aliases/TOpenFilesSource.md)
- [TStorageValue](type-aliases/TStorageValue.md)
- [TThemePolicy](type-aliases/TThemePolicy.md)

## Variables

- [auth](variables/auth.md)

## Functions

- [can](functions/can.md)
- [createWebUpdateDriver](functions/createWebUpdateDriver.md)
- [dispatchOpenFiles](functions/dispatchOpenFiles.md)
- [emitServiceEvent](functions/emitServiceEvent.md)
- [getAppDataDriver](functions/getAppDataDriver.md)
- [getAutostartDriver](functions/getAutostartDriver.md)
- [getClipboardDriver](functions/getClipboardDriver.md)
- [getColorScheme](functions/getColorScheme.md)
- [getDbDriver](functions/getDbDriver.md)
- [getFileDialogDriver](functions/getFileDialogDriver.md)
- [getMode](functions/getMode.md)
- [getNotifyDriver](functions/getNotifyDriver.md)
- [getOpenUrlDriver](functions/getOpenUrlDriver.md)
- [getPermissionDriver](functions/getPermissionDriver.md)
- [getReloadDriver](functions/getReloadDriver.md)
- [getSecretDriver](functions/getSecretDriver.md)
- [getStorageDriver](functions/getStorageDriver.md)
- [getStorageFsDriver](functions/getStorageFsDriver.md)
- [getThemePolicy](functions/getThemePolicy.md)
- [getTrayDriver](functions/getTrayDriver.md)
- [getUpdateDriver](functions/getUpdateDriver.md)
- [getWindowDriver](functions/getWindowDriver.md)
- [grantFilePermissions](functions/grantFilePermissions.md)
- [hasService](functions/hasService.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [invokeService](functions/invokeService.md)
- [isWindowManaged](functions/isWindowManaged.md)
- [listServices](functions/listServices.md)
- [onTaskRelease](functions/onTaskRelease.md)
- [register](functions/register.md)
- [releaseTaskResources](functions/releaseTaskResources.md)
- [resolveContext](functions/resolveContext.md)
- [setColorScheme](functions/setColorScheme.md)

lib/host/interfaces/IAuthDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthDriver

# Interface: IAuthDriver

Defined in: [lib/host/types.ts:246](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L246)

宿主统一身份驱动（如 WebOS 接管平台通行证）

## Properties

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:248](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L248)

身份体系标识

## Methods

### getSession()

> **getSession**(`ctx`): `Promise`\<[`IAuthSession`](IAuthSession.md) \| `null`\>

Defined in: [lib/host/types.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L249)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<[`IAuthSession`](IAuthSession.md) \| `null`\>

***

### requestAuth()

> **requestAuth**(`ctx`, `options?`): `Promise`\<[`IAuthGrant`](IAuthGrant.md) \| `null`\>

Defined in: [lib/host/types.ts:250](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L250)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options?

[`IAuthRequestOptions`](IAuthRequestOptions.md)

#### Returns

`Promise`\<[`IAuthGrant`](IAuthGrant.md) \| `null`\>

lib/host/interfaces/IAuthGrant.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthGrant

# Interface: IAuthGrant

Defined in: [lib/host/types.ts:230](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L230)

宿主按可信 ctx.appId 签发的应用专属授权凭据（交由业务后端换取自有会话）

## Properties

### code?

> `optional` **code?**: `string`

Defined in: [lib/host/types.ts:234](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L234)

一次性授权码（推荐交业务后端校验换取应用自有会话）

***

### expiresAt?

> `optional` **expiresAt?**: `number`

Defined in: [lib/host/types.ts:238](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L238)

凭据过期时间戳（毫秒）

***

### extra?

> `optional` **extra?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:242](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L242)

额外字段

***

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:232](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L232)

身份体系标识

***

### session?

> `optional` **session?**: [`IAuthSession`](IAuthSession.md)

Defined in: [lib/host/types.ts:240](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L240)

授权完成后的最新会话状态

***

### token?

> `optional` **token?**: `string`

Defined in: [lib/host/types.ts:236](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L236)

应用专属短期令牌（不得为宿主主站令牌）

lib/host/interfaces/IAuthRequestOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthRequestOptions

# Interface: IAuthRequestOptions

Defined in: [lib/host/types.ts:220](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L220)

业务向宿主请求应用级授权凭据的参数

## Properties

### interactive?

> `optional` **interactive?**: `boolean`

Defined in: [lib/host/types.ts:222](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L222)

宿主未登录时是否允许弹出统一登录窗，默认 true

***

### params?

> `optional` **params?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:226](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L226)

可选自定义参数（如受众 audience、state）

***

### scopes?

> `optional` **scopes?**: `string`[]

Defined in: [lib/host/types.ts:224](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L224)

可选申请权限范围

lib/host/interfaces/IAuthSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthSession

# Interface: IAuthSession

Defined in: [lib/host/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L204)

宿主身份基础会话（仅含非敏感用户状态，不得直接暴露宿主主站会话令牌）

## Properties

### avatar?

> `optional` **avatar?**: `string`

Defined in: [lib/host/types.ts:214](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L214)

用户头像地址

***

### extra?

> `optional` **extra?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:216](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L216)

额外非敏感资料

***

### loggedIn

> **loggedIn**: `boolean`

Defined in: [lib/host/types.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L206)

当前宿主是否已登录

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/host/types.ts:212](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L212)

用户显示名称

***

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:208](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L208)

身份体系标识（如 'byterun' / 'maiyun'），供业务确认是否匹配自身账号体系

***

### uid?

> `optional` **uid?**: `string`

Defined in: [lib/host/types.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L210)

用户唯一标识（未登录时可缺省）

lib/host/interfaces/IAutostartDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAutostartDriver

# Interface: IAutostartDriver

Defined in: [lib/host/types.ts:297](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L297)

跨宿主自启驱动（Native 为开机自启，WebOS 可接管为登录桌面后自动启动）

## Methods

### get()

> **get**(`ctx`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:298](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L298)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`boolean`\>

***

### set()

> **set**(`ctx`, `enabled`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:299](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L299)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### enabled

`boolean`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IClipboardDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IClipboardDriver

# Interface: IClipboardDriver

Defined in: [lib/host/types.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L160)

剪贴板驱动

## Methods

### readText()

> **readText**(`ctx`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L161)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`string` \| `null`\>

***

### writeText()

> **writeText**(`ctx`, `text`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:162](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L162)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### text

`string`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IDbDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IDbDriver

# Interface: IDbDriver

Defined in: [lib/host/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L151)

数据库（SQLite / 云端关系库）驱动

## Methods

### close()

> **close**(`ctx`, `handleId`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L156)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

***

### execute()

> **execute**(`ctx`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/host/types.ts:154](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L154)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[]

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

***

### openApp()

> **openApp**(`ctx`, `name?`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/host/types.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L152)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### name?

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

***

### openFile()?

> `optional` **openFile**(`ctx`, `path`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/host/types.ts:153](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L153)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

***

### query()

> **query**(`ctx`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/host/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L155)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[]

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

lib/host/interfaces/IFileDialogDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IFileDialogDriver

# Interface: IFileDialogDriver

Defined in: [lib/host/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L145)

文件打开/保存对话框驱动，统一返回完整 ClickGo 标准路径

## Methods

### open()?

> `optional` **open**(`ctx`, `options`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/host/types.ts:146](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L146)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options

[`IOpenDialogOptions`](IOpenDialogOptions.md)

#### Returns

`Promise`\<`string`[] \| `null`\>

***

### save()?

> `optional` **save**(`ctx`, `options`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L147)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options

[`ISaveDialogOptions`](ISaveDialogOptions.md)

#### Returns

`Promise`\<`string` \| `null`\>

lib/host/interfaces/IFileDialogFilter.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IFileDialogFilter

# Interface: IFileDialogFilter

Defined in: [lib/host/types.ts:119](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L119)

文件选择/保存对话框扩展名过滤项

## Properties

### accept

> **accept**: `string`[]

Defined in: [lib/host/types.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L121)

***

### name

> **name**: `string`

Defined in: [lib/host/types.ts:120](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L120)

lib/host/interfaces/IHostContext.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostContext

# Interface: IHostContext

Defined in: [lib/host/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L49)

框架解析后的可信任务上下文，业务代码不可伪造

## Properties

### appId

> **appId**: `string`

Defined in: [lib/host/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L53)

应用隔离标识：优先 config.id，缺省回退任务路径

***

### hasStableAppId

> **hasStableAppId**: `boolean`

Defined in: [lib/host/types.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L55)

是否具备显式声明的稳定 config.id

***

### isSys

> **isSys**: `boolean`

Defined in: [lib/host/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L63)

是否为系统级调用

***

### path

> **path**: `string`

Defined in: [lib/host/types.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L57)

应用运行路径

***

### taskId

> **taskId**: `string`

Defined in: [lib/host/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L51)

当前任务 ID 或 sysId

***

### update?

> `optional` **update?**: `string`

Defined in: [lib/host/types.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L61)

当前应用声明的更新清单地址（来自 config.json 的 update）

***

### version?

> `optional` **version?**: `string`

Defined in: [lib/host/types.ts:59](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L59)

当前应用版本字符串（来自 config.json）

lib/host/interfaces/IHostProvider.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostProvider

# Interface: IHostProvider

Defined in: [lib/host/types.ts:303](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L303)

宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/

## Properties

### appdata?

> `optional` **appdata?**: [`IStorageFsDriver`](IStorageFsDriver.md) \| `null`

Defined in: [lib/host/types.ts:307](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L307)

***

### auth?

> `optional` **auth?**: [`IAuthDriver`](IAuthDriver.md) \| `null`

Defined in: [lib/host/types.ts:314](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L314)

***

### autostart?

> `optional` **autostart?**: [`IAutostartDriver`](IAutostartDriver.md) \| `null`

Defined in: [lib/host/types.ts:317](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L317)

***

### clipboard?

> `optional` **clipboard?**: [`IClipboardDriver`](IClipboardDriver.md)

Defined in: [lib/host/types.ts:311](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L311)

***

### db?

> `optional` **db?**: [`IDbDriver`](IDbDriver.md) \| `null`

Defined in: [lib/host/types.ts:310](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L310)

***

### fileDialog?

> `optional` **fileDialog?**: [`IFileDialogDriver`](IFileDialogDriver.md)

Defined in: [lib/host/types.ts:309](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L309)

***

### mode?

> `optional` **mode?**: [`THostMode`](../type-aliases/THostMode.md) \| `null`

Defined in: [lib/host/types.ts:304](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L304)

***

### notify?

> `optional` **notify?**: [`INotifyDriver`](INotifyDriver.md)

Defined in: [lib/host/types.ts:312](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L312)

***

### openUrl?

> `optional` **openUrl?**: (`ctx`, `url`) => `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:313](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L313)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### url

`string`

#### Returns

`Promise`\<`boolean`\>

***

### permission?

> `optional` **permission?**: [`IPermissionDriver`](IPermissionDriver.md)

Defined in: [lib/host/types.ts:319](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L319)

***

### reload?

> `optional` **reload?**: ((`ctx`) => `Promise`\<`boolean`\>) \| `null`

Defined in: [lib/host/types.ts:318](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L318)

***

### secret?

> `optional` **secret?**: [`ISecretDriver`](ISecretDriver.md) \| `null`

Defined in: [lib/host/types.ts:308](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L308)

***

### services?

> `optional` **services?**: `Record`\<`string`, [`THostServiceHandler`](../type-aliases/THostServiceHandler.md) \| `null`\>

Defined in: [lib/host/types.ts:315](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L315)

***

### storage?

> `optional` **storage?**: [`IStorageDriver`](IStorageDriver.md)

Defined in: [lib/host/types.ts:306](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L306)

***

### themePolicy?

> `optional` **themePolicy?**: [`TThemePolicy`](../type-aliases/TThemePolicy.md) \| `null`

Defined in: [lib/host/types.ts:305](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L305)

***

### tray?

> `optional` **tray?**: [`ITrayDriver`](ITrayDriver.md) \| `null`

Defined in: [lib/host/types.ts:320](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L320)

***

### update?

> `optional` **update?**: [`IUpdateDriver`](IUpdateDriver.md) \| `null`

Defined in: [lib/host/types.ts:316](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L316)

***

### window?

> `optional` **window?**: [`IWindowDriver`](IWindowDriver.md) \| `null`

Defined in: [lib/host/types.ts:321](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L321)

lib/host/interfaces/INotifyDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / INotifyDriver

# Interface: INotifyDriver

Defined in: [lib/host/types.ts:166](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L166)

通知驱动

## Methods

### send()

> **send**(`ctx`, `title`, `body`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L167)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### title

`string`

##### body

`string`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IOpenDialogOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IOpenDialogOptions

# Interface: IOpenDialogOptions

Defined in: [lib/host/types.ts:125](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L125)

打开文件/目录对话框选项

## Properties

### filters?

> `optional` **filters?**: [`IFileDialogFilter`](IFileDialogFilter.md)[]

Defined in: [lib/host/types.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L128)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/host/types.ts:127](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L127)

***

### props?

> `optional` **props?**: `object`

Defined in: [lib/host/types.ts:129](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L129)

#### directory?

> `optional` **directory?**: `boolean`

#### file?

> `optional` **file?**: `boolean`

#### multi?

> `optional` **multi?**: `boolean`

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/host/types.ts:126](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L126)

lib/host/interfaces/IOpenFilesInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IOpenFilesInfo

# Interface: IOpenFilesInfo

Defined in: [lib/host/types.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L43)

外部文件打开事件上下文

## Properties

### requestId

> **requestId**: `number`

Defined in: [lib/host/types.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L44)

***

### source

> **source**: [`TOpenFilesSource`](../type-aliases/TOpenFilesSource.md)

Defined in: [lib/host/types.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L45)

lib/host/interfaces/IPermissionDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IPermissionDriver

# Interface: IPermissionDriver

Defined in: [lib/host/types.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L171)

权限审批驱动（供 WebOS / 自定义宿主接管弹窗）

## Methods

### approve()

> **approve**(`ctx`, `permissions`, `highRisk`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:172](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L172)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### permissions

`string`[]

##### highRisk

`boolean`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/ISaveDialogOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ISaveDialogOptions

# Interface: ISaveDialogOptions

Defined in: [lib/host/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L137)

保存文件对话框选项

## Properties

### defaultName?

> `optional` **defaultName?**: `string`

Defined in: [lib/host/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L139)

***

### filters?

> `optional` **filters?**: [`IFileDialogFilter`](IFileDialogFilter.md)[]

Defined in: [lib/host/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L141)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/host/types.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L140)

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/host/types.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L138)

lib/host/interfaces/ISecretDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ISecretDriver

# Interface: ISecretDriver

Defined in: [lib/host/types.ts:86](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L86)

加密密钥存储驱动

## Methods

### get()

> **get**(`ctx`, `key`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/host/types.ts:88](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L88)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`string` \| `false` \| `null`\>

***

### isAvailable()

> **isAvailable**(`ctx`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L87)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`boolean`\>

***

### remove()

> **remove**(`ctx`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L90)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`boolean`\>

***

### set()

> **set**(`ctx`, `key`, `value`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L89)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

##### value

`string`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IStorageDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IStorageDriver

# Interface: IStorageDriver

Defined in: [lib/host/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L75)

应用级 KV 持久存储驱动

## Methods

### all()?

> `optional` **all**(): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/host/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L81)

#### Returns

`Promise`\<`Record`\<`string`, `number`\>\>

***

### clear()?

> `optional` **clear**(`appId`): `Promise`\<`number`\>

Defined in: [lib/host/types.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L82)

#### Parameters

##### appId

`string`

#### Returns

`Promise`\<`number`\>

***

### get()

> **get**(`ctx`, `key`): `Promise`\<`false` \| [`IStoredValue`](IStoredValue.md)\<[`TStorageValue`](../type-aliases/TStorageValue.md)\> \| `null`\>

Defined in: [lib/host/types.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L76)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`false` \| [`IStoredValue`](IStoredValue.md)\<[`TStorageValue`](../type-aliases/TStorageValue.md)\> \| `null`\>

***

### keys()?

> `optional` **keys**(`ctx`): `Promise`\<`string`[]\>

Defined in: [lib/host/types.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L79)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`string`[]\>

***

### list()?

> `optional` **list**(`ctx`): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/host/types.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L80)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`Record`\<`string`, `number`\>\>

***

### remove()

> **remove**(`ctx`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L78)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`boolean`\>

***

### set()

> **set**(`ctx`, `key`, `value`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L77)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

##### value

[`TStorageValue`](../type-aliases/TStorageValue.md)

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IStorageFsDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IStorageFsDriver

# Interface: IStorageFsDriver

Defined in: [lib/host/types.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L94)

/storage/ 根目录的文件系统驱动，路径为去除 /storage 前缀后的 / 开头标准路径

## Methods

### chmod()?

> `optional` **chmod**(`ctx`, `path`, `mod`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L112)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### mod

`string` \| `number`

#### Returns

`Promise`\<`boolean`\>

***

### copyFile()?

> `optional` **copyFile**(`ctx`, `src`, `dest`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L115)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### src

`string`

##### dest

`string`

#### Returns

`Promise`\<`boolean`\>

***

### getContent()?

> `optional` **getContent**(`ctx`, `path`, `options?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/host/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L95)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### options?

###### encoding?

`BufferEncoding`

###### end?

`number`

###### progress?

(`loaded`, `total`) => `void` \| `Promise`\<`void`\>

###### start?

`number`

#### Returns

`Promise`\<`string` \| `Blob` \| `null`\>

***

### mkdir()?

> `optional` **mkdir**(`ctx`, `path`, `mode?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:110](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L110)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### mode?

`number`

#### Returns

`Promise`\<`boolean`\>

***

### putContent()?

> `optional` **putContent**(`ctx`, `path`, `data`, `options?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L101)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### data

`string` \| `Blob`

##### options?

###### encoding?

`BufferEncoding` \| `null`

###### flag?

`string` \| `number`

###### mode?

`string` \| `number`

#### Returns

`Promise`\<`boolean`\>

***

### readDir()?

> `optional` **readDir**(`ctx`, `path`, `encoding?`): `Promise`\<[`IDirent`](../../fs/interfaces/IDirent.md)[]\>

Defined in: [lib/host/types.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L114)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

`Promise`\<[`IDirent`](../../fs/interfaces/IDirent.md)[]\>

***

### readLink()?

> `optional` **readLink**(`ctx`, `path`, `encoding?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L106)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

`Promise`\<`string` \| `null`\>

***

### rename()?

> `optional` **rename**(`ctx`, `oldPath`, `newPath`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L113)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### oldPath

`string`

##### newPath

`string`

#### Returns

`Promise`\<`boolean`\>

***

### rmdir()?

> `optional` **rmdir**(`ctx`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L111)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<`boolean`\>

***

### stats()?

> `optional` **stats**(`ctx`, `path`): `Promise`\<[`IStats`](../../fs/interfaces/IStats.md) \| `null`\>

Defined in: [lib/host/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L109)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<[`IStats`](../../fs/interfaces/IStats.md) \| `null`\>

***

### symlink()?

> `optional` **symlink**(`ctx`, `filePath`, `linkPath`, `type?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L107)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### filePath

`string`

##### linkPath

`string`

##### type?

`"file"` \| `"dir"` \| `"junction"`

#### Returns

`Promise`\<`boolean`\>

***

### unlink()?

> `optional` **unlink**(`ctx`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L108)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IStoredValue.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IStoredValue

# Interface: IStoredValue\<T\>

Defined in: [lib/host/types.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L70)

KV 持久存储值包装，区分不存在与读取失败

## Type Parameters

### T

`T` *extends* [`TStorageValue`](../type-aliases/TStorageValue.md) = [`TStorageValue`](../type-aliases/TStorageValue.md)

## Properties

### value

> **value**: `T`

Defined in: [lib/host/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L71)

lib/host/interfaces/ITrayDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ITrayDriver

# Interface: ITrayDriver

Defined in: [lib/host/types.ts:176](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L176)

外部托盘同步驱动

## Methods

### sync()

> **sync**(`ctx`, `trays`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:177](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L177)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### trays

`Record`\<`string`, [`ITrayInfo`](../../task/interfaces/ITrayInfo.md)\>

#### Returns

`Promise`\<`boolean`\>

lib/host/interfaces/IUpdateDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IUpdateDriver

# Interface: IUpdateDriver

Defined in: [lib/host/types.ts:280](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L280)

跨宿主应用更新驱动（Native 自动桥接 Rust 更新器，独立网页默认内置读取 latest.json，WebOS 可按需覆写）

## Methods

### check()

> **check**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:281](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L281)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### download()

> **download**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:282](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L282)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### getState()

> **getState**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:284](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L284)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### install()

> **install**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:283](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L283)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### onState()?

> `optional` **onState**(`ctx`, `handler`, `formId?`): `void`

Defined in: [lib/host/types.ts:285](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L285)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handler

(`state`) => `void` \| `Promise`\<`void`\>

##### formId?

`string`

#### Returns

`void`

lib/host/interfaces/IUpdateProgress.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IUpdateProgress

# Interface: IUpdateProgress

Defined in: [lib/host/types.ts:261](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L261)

更新下载进度：百分比 0–100，其余值为字节数或字节/秒

## Properties

### bytesPerSecond

> **bytesPerSecond**: `number`

Defined in: [lib/host/types.ts:265](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L265)

***

### percent

> **percent**: `number`

Defined in: [lib/host/types.ts:262](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L262)

***

### total

> **total**: `number`

Defined in: [lib/host/types.ts:264](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L264)

***

### transferred

> **transferred**: `number`

Defined in: [lib/host/types.ts:263](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L263)

lib/host/interfaces/IUpdateState.md
---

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

lib/host/interfaces/IWebUpdateDriverOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IWebUpdateDriverOptions

# Interface: IWebUpdateDriverOptions

Defined in: [lib/host/types.ts:289](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L289)

独立网页标准 latest.json 更新驱动选项

## Properties

### resolveEndpoint?

> `optional` **resolveEndpoint?**: (`ctx`) => `string` \| `null` \| `undefined`

Defined in: [lib/host/types.ts:291](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L291)

自定义更新清单地址解析器；默认读取应用 config.json 声明的 update 地址

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`string` \| `null` \| `undefined`

***

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Defined in: [lib/host/types.ts:293](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L293)

清单请求超时时间（毫秒），默认 15000

lib/host/interfaces/IWindowDriver.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IWindowDriver

# Interface: IWindowDriver

Defined in: [lib/host/types.ts:181](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L181)

宿主窗口代理驱动（如 Native 无边框实体首窗）

## Methods

### close()

> **close**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:192](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L192)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### isManaged()

> **isManaged**(`findex`): `boolean`

Defined in: [lib/host/types.ts:183](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L183)

判断指定序号的窗体是否由外部宿主窗口代理

#### Parameters

##### findex

`number`

#### Returns

`boolean`

***

### isMax()?

> `optional` **isMax**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L194)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### max()

> **max**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:185](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L185)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### maximizable()

> **maximizable**(`current`, `val`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L190)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### val

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### min()

> **min**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L184)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### minSize()

> **minSize**(`current`, `width`, `height`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:189](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L189)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

#### Returns

`Promise`\<`boolean`\>

***

### on()

> **on**(`current`, `event`, `handler`, `formId?`): `void`

Defined in: [lib/host/types.ts:195](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L195)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### event

`"close-request"` \| `"maximize"` \| `"unmaximize"`

##### handler

() => `void`

##### formId?

`string`

#### Returns

`void`

***

### restore()

> **restore**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:187](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L187)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### setTitle()?

> `optional` **setTitle**(`current`, `title`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:193](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L193)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### title

`string`

#### Returns

`Promise`\<`boolean`\>

***

### size()

> **size**(`current`, `width`, `height`, `center?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L188)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

##### center?

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### startDragging()

> **startDragging**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:191](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L191)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### unmaximize()

> **unmaximize**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L186)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

lib/host/type-aliases/TColorScheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / TColorScheme

# Type Alias: TColorScheme

> **TColorScheme** = `"system"` \| `"light"` \| `"dark"`

Defined in: [lib/host/types.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L17)

宿主亮暗色策略：system 跟随真实操作系统/浏览器，light/dark 由 WebOS 等宿主主导

lib/host/type-aliases/THostCapability.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / THostCapability

# Type Alias: THostCapability

> **THostCapability** = `"storage"` \| `"secret"` \| `"fs.storage"` \| `"fs.appdata"` \| `"dialog.open"` \| `"dialog.save"` \| `"db"` \| `"clipboard"` \| `"notify"` \| `"openUrl"` \| `"auth"` \| `"tray"` \| `"window.host"` \| `"update"` \| `"autostart"` \| `"mcp"` \| `"net.raw"`

Defined in: [lib/host/types.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L20)

宿主能力探测键

lib/host/type-aliases/THostMode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / THostMode

# Type Alias: THostMode

> **THostMode** = `"standalone"` \| `"native"` \| `"desktop"`

Defined in: [lib/host/types.ts:11](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L11)

ClickGo 运行宿主形态

lib/host/type-aliases/THostServiceHandler.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / THostServiceHandler

# Type Alias: THostServiceHandler

> **THostServiceHandler** = (`ctx`, `action`, `payload?`) => `any` \| `Promise`\<`any`\>

Defined in: [lib/host/types.ts:254](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L254)

宿主自定义扩展服务处理器（由框架自动注入可信 ctx，业务不可伪造 appId）

## Parameters

### ctx

[`IHostContext`](../interfaces/IHostContext.md)

### action

`string`

### payload?

`Record`\<`string`, `any`\>

## Returns

`any` \| `Promise`\<`any`\>

lib/host/type-aliases/TOpenFilesSource.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / TOpenFilesSource

# Type Alias: TOpenFilesSource

> **TOpenFilesSource** = `"startup"` \| `"second-instance"` \| `"association"` \| `"drop"` \| `"host"`

Defined in: [lib/host/types.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L40)

外部文件打开请求来源

lib/host/type-aliases/TStorageValue.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / TStorageValue

# Type Alias: TStorageValue

> **TStorageValue** = [`TJson`](../../tool/type-aliases/TJson.md) \| `Record`\<`string`, `any`\> \| `any`[]

Defined in: [lib/host/types.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L67)

KV 持久存储允许保存的可序列化 JSON 值

lib/host/type-aliases/TThemePolicy.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / TThemePolicy

# Type Alias: TThemePolicy

> **TThemePolicy** = `"global"` \| `"task-only"`

Defined in: [lib/host/types.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L14)

主题作用域策略：global 允许应用修改全局主题，task-only 仅限当前任务

lib/host/variables/auth.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / auth

# Variable: auth

> `const` **auth**: `object`

Defined in: [lib/host.ts:304](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L304)

宿主统一身份入口（独立网页与 Native 默认未注册，WebOS 等平台宿主可通过 host.register({ auth }) 接入）

## Type Declaration

### getProvider

> **getProvider**: () => `string`

返回当前宿主声明的身份体系标识（未接入时返回空串）

#### Returns

`string`

### getSession

> **getSession**: (`current`) => `Promise`\<[`IAuthSession`](../interfaces/IAuthSession.md) \| `null`\>

读取当前宿主非敏感登录态（宿主未接入或任务无效返回 null）

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<[`IAuthSession`](../interfaces/IAuthSession.md) \| `null`\>

### notifyChanged

> **notifyChanged**: (`current`, `session`) => `Promise`\<`boolean`\>

宿主在登录/登出/切换账号后调用（仅允许 sysId），向全部运行中的应用广播 onAuthChanged

#### Parameters

##### current

`string`

##### session

[`IAuthSession`](../interfaces/IAuthSession.md)

#### Returns

`Promise`\<`boolean`\>

### request

> **request**: (`current`, `options`) => `Promise`\<[`IAuthGrant`](../interfaces/IAuthGrant.md) \| `null`\>

向宿主申请按可信 appId 签发的应用级授权凭据（未登录时可由宿主弹出统一登录窗）

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### options?

[`IAuthRequestOptions`](../interfaces/IAuthRequestOptions.md) = `{}`

#### Returns

`Promise`\<[`IAuthGrant`](../interfaces/IAuthGrant.md) \| `null`\>

lib/native/functions/activate.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / activate

# Function: activate()

> **activate**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:755](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L755)

激活并聚焦实体窗体

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/checkPermission.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / checkPermission

# Function: checkPermission()

> **checkPermission**(`current`, `payload`): `Promise`\<\{ `allowed`: `boolean`; `error?`: \{ `code`: `string`; `message`: `string`; \}; \} \| `null`\>

Defined in: [lib/native.ts:629](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L629)

校验当前会话是否拥有某权限或资源范围

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### payload

#### action

`string`

#### host?

`string`

#### path?

`string`

#### resource?

`string`

#### url?

`string`

## Returns

`Promise`\<\{ `allowed`: `boolean`; `error?`: \{ `code`: `string`; `message`: `string`; \}; \} \| `null`\>

lib/native/functions/checkUpdates.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / checkUpdates

# Function: checkUpdates()

> **checkUpdates**(`current`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native/update.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L12)

检测软件更新，宿主须在 manifest.json 启用 update 并配置受信任的更新清单地址

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，要求 root 权限

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

检测状态；开发/便携/未启用返回 disabled，无权限为 false，网页/旧宿主为 null

lib/native/functions/clear.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / clear

# Function: clear()

> **clear**(`taskId`, `formId?`): `void`

Defined in: [lib/native.ts:572](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L572)

清除某个窗体或某个任务的全部宿主事件监听

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务或窗体

### formId?

`string`

窗体 ID，留空则清除整个任务的所有监听

## Returns

`void`

lib/native/functions/close.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / close

# Function: close()

> **close**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:662](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L662)

关闭当前 Native 实体窗体（quitOnClose=false 时保留托盘与 Rust 后台）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/dialog.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / dialog

# Function: dialog()

> **dialog**(`options?`, `current?`): `Promise`\<`number`\>

Defined in: [lib/native.ts:866](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L866)

弹出操作系统原生消息框，返回点击按钮索引（0=确认/主按钮，1=取消/次按钮）

## Parameters

### options?

`string` \| \{ `buttons?`: `string`[]; `detail?`: `string`; `message?`: `string`; `title?`: `string`; `type?`: `"error"` \| `"info"` \| `"warning"` \| `"question"`; \}

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`number`\>

lib/native/functions/downloadUpdate.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / downloadUpdate

# Function: downloadUpdate()

> **downloadUpdate**(`current`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native/update.ts:21](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L21)

下载检测到的版本，合并并发下载，由 Native 校验文件

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，要求 root 权限，业务须先取得用户确认

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

downloaded 表示校验完成，未就绪/失败为 error；无权限为 false，不支持为 null

lib/native/functions/enterMain.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / enterMain

# Function: enterMain()

> **enterMain**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:773](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L773)

从启动页尺寸展开至配置的主窗体尺寸

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/formatPath.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / formatPath

# Function: formatPath()

> **formatPath**(`cgPath`): `string`

Defined in: [lib/native.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L219)

将 ClickGo 统一路径转为宿主操作系统路径（Windows 下 /c/a/b 转为 C:\a\b）

## Parameters

### cgPath

`string`

ClickGo 路径（不含 /storage 前缀）

## Returns

`string`

供宿主原生接口使用的系统路径

lib/native/functions/getCommandEntry.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getCommandEntry

# Function: getCommandEntry()

> **getCommandEntry**(): `Promise`\<[`ICommandEntry`](../interfaces/ICommandEntry.md) \| `null`\>

Defined in: [lib/native.ts:1051](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1051)

取得软件自身的 CLI/stdio 入口信息

## Returns

`Promise`\<[`ICommandEntry`](../interfaces/ICommandEntry.md) \| `null`\>

lib/native/functions/getHostInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getHostInfo

# Function: getHostInfo()

> **getHostInfo**(`current`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/native.ts:624](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L624)

读取宿主及当前会话信息

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

lib/native/functions/getListenerList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getListenerList

# Function: getListenerList()

> **getListenerList**(`taskId?`): `Record`\<`string`, `Record`\<`string`, `Record`\<`string`, `number`\>\>\>

Defined in: [lib/native.ts:598](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L598)

获取当前宿主事件监听统计

## Parameters

### taskId?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

指定任务，留空返回全部

## Returns

`Record`\<`string`, `Record`\<`string`, `Record`\<`string`, `number`\>\>\>

按任务和窗体汇总的监听计数

lib/native/functions/getMcpInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getMcpInfo

# Function: getMcpInfo()

> **getMcpInfo**(`current`): `Promise`\<`false` \| [`IMcpInfo`](../interfaces/IMcpInfo.md) \| `null`\>

Defined in: [lib/native.ts:1034](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1034)

读取本地 MCP 服务连接设置

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`false` \| [`IMcpInfo`](../interfaces/IMcpInfo.md) \| `null`\>

lib/native/functions/getSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getSession

# Function: getSession()

> **getSession**(`current`): `Omit`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md), `"sessionToken"`\> \| `null`

Defined in: [lib/native.ts:411](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L411)

读取指定任务已注册的宿主会话信息（不含令牌原文）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务或窗体

## Returns

`Omit`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md), `"sessionToken"`\> \| `null`

会话元数据；未注册时返回 null

lib/native/functions/getUpdateState.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getUpdateState

# Function: getUpdateState()

> **getUpdateState**(`current`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native/update.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L39)

读取 Native 软件级更新状态快照

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，要求 root 权限

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

当前状态，无权限为 false，网页或旧宿主不支持为 null

lib/native/functions/getWindowState.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getWindowState

# Function: getWindowState()

> **getWindowState**(`current`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/native.ts:791](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L791)

获取实体窗体状态快照（最大化、最小化、可见性与尺寸）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

lib/native/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/native.ts:258](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L258)

初始化 Native 桥接并订阅全局系统启动与文件打开事件

## Returns

`void`

无返回值

lib/native/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/native.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L247)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/native/functions/installUpdate.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / installUpdate

# Function: installUpdate()

> **installUpdate**(`current`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native/update.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L30)

安装本进程已下载的版本并重启，业务须先保存文档并确认

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，要求 root 权限

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

restarting 表示安装开始；异步失败由 onUpdateState 通知，无权限为 false，不支持为 null

lib/native/functions/invoke.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invoke

# Function: invoke()

> **invoke**(`current`, `command`, `payload?`): `Promise`\<`any`\>

Defined in: [lib/native.ts:453](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L453)

按当前任务的 sessionToken 向 Rust 宿主调用域点分命令

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务、窗体或 sysId

### command

`string`

域点分命令名，如 fs.readText 或 ext.demo.daemonStatus

### payload?

`Record`\<`string`, `any`\> = `{}`

JSON 请求参数

## Returns

`Promise`\<`any`\>

命令返回数据，非 Native 环境返回 null

lib/native/functions/invokeSys.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invokeSys

# Function: invokeSys()

> **invokeSys**(`current`, `command`, `payload?`): `Promise`\<`any`\>

Defined in: [lib/native.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L476)

向宿主发送系统级指令（仅 sysId 可调用）

## Parameters

### current

`string`

仅支持 sysId

### command

`string`

域点分命令名

### payload?

`Record`\<`string`, `any`\> = `{}`

JSON 请求参数

## Returns

`Promise`\<`any`\>

命令返回数据

lib/native/functions/invokeUpdate.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invokeUpdate

# Function: invokeUpdate()

> **invokeUpdate**(`current`, `action`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native.ts:1070](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1070)

软件更新动作入口（要求 root 权限，走宿主 update.* 协议）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### action

`"check"` \| `"download"` \| `"install"` \| `"state"`

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

lib/native/functions/isMax.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / isMax

# Function: isMax()

> **isMax**(`current?`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:796](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L796)

判断实体窗体当前是否处于最大化状态

## Parameters

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/maximizable.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / maximizable

# Function: maximizable()

> **maximizable**(`current`, `val`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:764](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L764)

设置实体窗体是否允许最大化

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### val

`boolean`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/max.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / max

# Function: max()

> **max**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:701](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L701)

最大化实体窗体

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/min.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / min

# Function: min()

> **min**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:710](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L710)

最小化实体窗体

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/minSize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / minSize

# Function: minSize()

> **minSize**(`current`, `width`, `height`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:689](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L689)

设置实体窗体最小尺寸，0 表示不限制对应方向

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### width

`number`

### height

`number`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/notify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / notify

# Function: notify()

> **notify**(`current`, `title`, `body`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:858](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L858)

弹出系统原生通知

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### title

`string`

### body

`string`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/off.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / off

# Function: off()

> **off**(`current`, `name`, `formId?`): `void`

Defined in: [lib/native.ts:554](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L554)

解除宿主事件监听

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name

`string`

事件名

### formId?

`string`

限定某个窗体

## Returns

`void`

lib/native/functions/once.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / once

# Function: once()

> **once**(`current`, `name`, `handler`, `formId?`): `void`

Defined in: [lib/native.ts:539](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L539)

监听宿主事件（仅触发一次）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name

`string`

事件名

### handler

(...`param`) => `any`

回调函数

### formId?

`string`

限定某个窗体

## Returns

`void`

lib/native/functions/on.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / on

# Function: on()

> **on**(`current`, `name`, `handler`, `once?`, `formId?`): `void`

Defined in: [lib/native.ts:495](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L495)

监听 Rust 宿主推送的事件，按任务 ID 自动隔离

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name

`string`

事件名

### handler

(...`param`) => `any`

回调函数

### once?

`boolean` = `false`

是否只触发一次

### formId?

`string`

限定某个窗体，窗体关闭时自动解绑

## Returns

`void`

lib/native/functions/onUpdateState.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / onUpdateState

# Function: onUpdateState()

> **onUpdateState**(`current`, `handler`): `void`

Defined in: [lib/native/update.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L49)

监听软件级公开状态及下载进度；不包含 URL、凭据或文件路径

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，不要求 root；控制更新仍须 root

### handler

(`state`) => `void` \| `Promise`\<`void`\>

状态回调，业务不需要定义 Native 事件名

## Returns

`void`

无返回值；窗体或任务销毁时自动解除，网页/旧宿主不会投递

lib/native/functions/open.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / open

# Function: open()

> **open**(`options?`, `current?`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/native.ts:817](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L817)

弹出原生文件/目录选择框，选中路径会自动获得临时单文件读取授权

## Parameters

### options?

#### filters?

`object`[]

#### path?

`string`

#### props?

\{ `directory?`: `boolean`; `file?`: `boolean`; `multi?`: `boolean`; \}

#### props.directory?

`boolean`

#### props.file?

`boolean`

#### props.multi?

`boolean`

#### title?

`string`

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`string`[] \| `null`\>

lib/native/functions/openUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / openUrl

# Function: openUrl()

> **openUrl**(`current`, `url`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:890](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L890)

使用系统默认浏览器或关联程序打开 URL

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### url

`string`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/parsePath.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / parsePath

# Function: parsePath()

> **parsePath**(`rawPath`): `string`

Defined in: [lib/native.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L202)

将宿主返回的操作系统路径转为 ClickGo 统一路径（Windows 盘符 C:\a\b 转为 /c/a/b）

## Parameters

### rawPath

`string`

宿主原生路径

## Returns

`string`

以 / 开头的 ClickGo 路径（不含 /storage 前缀）

lib/native/functions/ping.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ping

# Function: ping()

> **ping**(`val`): `Promise`\<`string`\>

Defined in: [lib/native.ts:804](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L804)

测试与宿主的连通性

## Parameters

### val

`string`

## Returns

`Promise`\<`string`\>

lib/native/functions/quit.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / quit

# Function: quit()

> **quit**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:653](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L653)

直接退出整个 Native 进程

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/ready.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ready

# Function: ready()

> **ready**(`current`): `void`

Defined in: [lib/native.ts:338](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L338)

完成宿主业务初始化，预留给 Boot 完成后调用并拉取冷启动暂存事件

## Parameters

### current

`string`

系统级 ID

## Returns

`void`

无返回值

lib/native/functions/registerChildSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / registerChildSession

# Function: registerChildSession()

> **registerChildSession**(`current`, `taskId`, `appId`, `permissions?`): `Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

Defined in: [lib/native.ts:386](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L386)

派生一个受限子会话（需调用方持有 host.session.register 或 root 权限）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

调用任务

### taskId

`string`

子任务 ID

### appId

`string`

子应用 ID

### permissions?

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[] = `[]`

子会话申请的权限规则列表

## Returns

`Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

注册后的会话快照；失败抛出宿主错误或返回 null

lib/native/functions/registerTaskSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / registerTaskSession

# Function: registerTaskSession()

> **registerTaskSession**(`current`, `taskId`, `appId`, `permissions?`): `Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

Defined in: [lib/native.ts:355](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L355)

为新启动的 ClickGo 任务向 Rust 宿主注册隔离会话

## Parameters

### current

`string`

仅支持 sysId

### taskId

`string`

任务 ID

### appId

`string`

应用固定 ID

### permissions?

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[] = `[]`

申请的权限规则列表

## Returns

`Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

注册后的会话快照，非 Native 环境返回 null

lib/native/functions/requestPermission.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / requestPermission

# Function: requestPermission()

> **requestPermission**(`current`, `rules`, `reason?`): `Promise`\<\{ `approved`: `boolean`; `granted?`: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]; \} \| `null`\>

Defined in: [lib/native.ts:637](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L637)

弹窗向用户动态申请额外权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### rules

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[]

### reason?

`string`

## Returns

`Promise`\<\{ `approved`: `boolean`; `granted?`: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]; \} \| `null`\>

lib/native/functions/restore.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / restore

# Function: restore()

> **restore**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:728](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L728)

从最小化或最大化还原实体窗体

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/save.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / save

# Function: save()

> **save**(`options?`, `current?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/native.ts:839](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L839)

弹出原生文件保存框，选中路径会自动获得临时单文件写入授权

## Parameters

### options?

#### defaultName?

`string`

#### filters?

`object`[]

#### path?

`string`

#### title?

`string`

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`string` \| `null`\>

lib/native/functions/setTitle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / setTitle

# Function: setTitle()

> **setTitle**(`current`, `title`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:782](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L782)

设置实体窗体标题

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### title

`string`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/size.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / size

# Function: size()

> **size**(`current`, `width`, `height`, `center?`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:671](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L671)

设置实体窗体逻辑尺寸，可选同时居中

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### width

`number`

### height

`number`

### center?

`boolean` = `false`

## Returns

`Promise`\<`boolean`\>

lib/native/functions/startDragging.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / startDragging

# Function: startDragging()

> **startDragging**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:746](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L746)

触发操作系统原生无边框窗口拖拽

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/toggleMaximize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / toggleMaximize

# Function: toggleMaximize()

> **toggleMaximize**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:737](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L737)

切换实体窗体最大化状态

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/unmaximize.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / unmaximize

# Function: unmaximize()

> **unmaximize**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/native.ts:719](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L719)

取消最大化

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`boolean`\>

lib/native/functions/unregisterTaskSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / unregisterTaskSession

# Function: unregisterTaskSession()

> **unregisterTaskSession**(`current`, `taskId`): `Promise`\<`void`\>

Defined in: [lib/native.ts:430](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L430)

注销结束任务的宿主会话并自动释放其名下全部句柄

## Parameters

### current

`string`

仅支持 sysId

### taskId

`string`

已结束的任务 ID

## Returns

`Promise`\<`void`\>

无返回值

lib/native/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/native

# lib/native

## Interfaces

- [ICommandEntry](interfaces/ICommandEntry.md)
- [IMcpInfo](interfaces/IMcpInfo.md)
- [INativeLaunchEvent](interfaces/INativeLaunchEvent.md)
- [IPermissionScope](interfaces/IPermissionScope.md)
- [IRegisteredSession](interfaces/IRegisteredSession.md)
- [ITrayMenuItem](interfaces/ITrayMenuItem.md)

## Type Aliases

- [TPermissionRule](type-aliases/TPermissionRule.md)

## Variables

- [autostart](variables/autostart.md)
- [clipboard](variables/clipboard.md)
- [db](variables/db.md)
- [ext](variables/ext.md)
- [fs](variables/fs.md)
- [net](variables/net.md)
- [tray](variables/tray.md)

## Functions

- [activate](functions/activate.md)
- [checkPermission](functions/checkPermission.md)
- [checkUpdates](functions/checkUpdates.md)
- [clear](functions/clear.md)
- [close](functions/close.md)
- [dialog](functions/dialog.md)
- [downloadUpdate](functions/downloadUpdate.md)
- [enterMain](functions/enterMain.md)
- [formatPath](functions/formatPath.md)
- [getCommandEntry](functions/getCommandEntry.md)
- [getHostInfo](functions/getHostInfo.md)
- [getListenerList](functions/getListenerList.md)
- [getMcpInfo](functions/getMcpInfo.md)
- [getSession](functions/getSession.md)
- [getUpdateState](functions/getUpdateState.md)
- [getWindowState](functions/getWindowState.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [installUpdate](functions/installUpdate.md)
- [invoke](functions/invoke.md)
- [invokeSys](functions/invokeSys.md)
- [invokeUpdate](functions/invokeUpdate.md)
- [isMax](functions/isMax.md)
- [max](functions/max.md)
- [maximizable](functions/maximizable.md)
- [min](functions/min.md)
- [minSize](functions/minSize.md)
- [notify](functions/notify.md)
- [off](functions/off.md)
- [on](functions/on.md)
- [once](functions/once.md)
- [onUpdateState](functions/onUpdateState.md)
- [open](functions/open.md)
- [openUrl](functions/openUrl.md)
- [parsePath](functions/parsePath.md)
- [ping](functions/ping.md)
- [quit](functions/quit.md)
- [ready](functions/ready.md)
- [registerChildSession](functions/registerChildSession.md)
- [registerTaskSession](functions/registerTaskSession.md)
- [requestPermission](functions/requestPermission.md)
- [restore](functions/restore.md)
- [save](functions/save.md)
- [setTitle](functions/setTitle.md)
- [size](functions/size.md)
- [startDragging](functions/startDragging.md)
- [toggleMaximize](functions/toggleMaximize.md)
- [unmaximize](functions/unmaximize.md)
- [unregisterTaskSession](functions/unregisterTaskSession.md)

## References

### IUpdateProgress

Re-exports [IUpdateProgress](../host/interfaces/IUpdateProgress.md)

***

### IUpdateState

Re-exports [IUpdateState](../host/interfaces/IUpdateState.md)

lib/native/interfaces/ICommandEntry.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ICommandEntry

# Interface: ICommandEntry

Defined in: [lib/native.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L67)

当前 Native 的公开进程入口，不包含 HTTP 连接凭据

## Properties

### args

> **args**: `string`[]

Defined in: [lib/native.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L71)

***

### command

> **command**: `string`

Defined in: [lib/native.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L70)

***

### mcp

> **mcp**: `object`

Defined in: [lib/native.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L73)

#### discovery

> **discovery**: `boolean`

#### enabled

> **enabled**: `boolean`

***

### name

> **name**: `string`

Defined in: [lib/native.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L68)

***

### platform

> **platform**: `string`

Defined in: [lib/native.ts:69](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L69)

***

### startup

> **startup**: `"auto"` \| `"existing"`

Defined in: [lib/native.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L72)

lib/native/interfaces/IMcpInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / IMcpInfo

# Interface: IMcpInfo

Defined in: [lib/native.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L60)

本地 MCP 客户端连接设置

## Properties

### token

> **token**: `string`

Defined in: [lib/native.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L63)

***

### transport

> **transport**: `"streamable-http"`

Defined in: [lib/native.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L61)

***

### url

> **url**: `string`

Defined in: [lib/native.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L62)

lib/native/interfaces/INativeLaunchEvent.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / INativeLaunchEvent

# Interface: INativeLaunchEvent

Defined in: [lib/native/events.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L12)

普通 GUI 启动请求；CLI/stdio 由 Native 单独处理，不投递此事件

## Properties

### args

> **args**: `string`[]

Defined in: [lib/native/events.ts:17](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L17)

去掉可执行文件和开发入口后的业务参数，保留顺序

***

### cwd

> **cwd**: `string`

Defined in: [lib/native/events.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L19)

原生绝对工作目录，参数中的相对路径以此为基准

***

### requestId

> **requestId**: `number`

Defined in: [lib/native/events.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L14)

本进程内请求 ID；同一次启动的文件事件使用相同 ID

***

### source

> **source**: `"startup"` \| `"second-instance"`

Defined in: [lib/native/events.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L15)

lib/native/interfaces/IPermissionScope.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / IPermissionScope

# Interface: IPermissionScope

Defined in: [lib/native.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L33)

宿主权限范围约束，可限定路径、URL、主机端口或业务自定义资源

## Properties

### deny?

> `optional` **deny?**: `string`[]

Defined in: [lib/native.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L38)

***

### hosts?

> `optional` **hosts?**: `string`[]

Defined in: [lib/native.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L36)

***

### paths?

> `optional` **paths?**: `string`[]

Defined in: [lib/native.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L34)

***

### resources?

> `optional` **resources?**: `string`[]

Defined in: [lib/native.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L37)

***

### urls?

> `optional` **urls?**: `string`[]

Defined in: [lib/native.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L35)

lib/native/interfaces/IRegisteredSession.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / IRegisteredSession

# Interface: IRegisteredSession

Defined in: [lib/native.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L51)

任务在 Rust 宿主侧注册后的会话快照

## Properties

### appId

> **appId**: `string`

Defined in: [lib/native.ts:54](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L54)

***

### granted

> **granted**: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]

Defined in: [lib/native.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L55)

***

### pending

> **pending**: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]

Defined in: [lib/native.ts:56](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L56)

***

### sessionToken

> **sessionToken**: `string`

Defined in: [lib/native.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L52)

***

### taskId

> **taskId**: `string`

Defined in: [lib/native.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L53)

lib/native/interfaces/ITrayMenuItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ITrayMenuItem

# Interface: ITrayMenuItem

Defined in: [lib/native.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L77)

托盘菜单项配置

## Properties

### checked?

> `optional` **checked?**: `boolean`

Defined in: [lib/native.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L81)

***

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/native.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L80)

***

### id

> **id**: `string`

Defined in: [lib/native.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L78)

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/native.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L79)

***

### separator?

> `optional` **separator?**: `boolean`

Defined in: [lib/native.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L82)

lib/native/type-aliases/TPermissionRule.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / TPermissionRule

# Type Alias: TPermissionRule

> **TPermissionRule** = `string` \| \{ `allow`: `string`; `scope?`: [`IPermissionScope`](../interfaces/IPermissionScope.md); \} \| \{ `deny`: `string`; `scope?`: [`IPermissionScope`](../interfaces/IPermissionScope.md); \}

Defined in: [lib/native.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L42)

宿主权限规则：支持点分简写字符串（如 net.*、root）或带范围的对象

lib/native/variables/autostart.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / autostart

# Variable: autostart

> `const` **autostart**: `object`

Defined in: [lib/native.ts:906](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L906)

开机自启配置

## Type Declaration

### get

> **get**: (`current`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

### set

> **set**: (`current`, `enabled`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### enabled

`boolean`

#### Returns

`Promise`\<`boolean`\>

lib/native/variables/clipboard.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / clipboard

# Variable: clipboard

> `const` **clipboard**: `object`

Defined in: [lib/native.ts:898](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L898)

系统剪贴板读写

## Type Declaration

### readText

> **readText**: (`current`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`string` \| `null`\>

### writeText

> **writeText**: (`current`, `text`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### text

`string`

#### Returns

`Promise`\<`boolean`\>

lib/native/variables/db.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / db

# Variable: db

> `const` **db**: `object`

Defined in: [lib/native.ts:980](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L980)

本地内置 SQLite（支持按 appId 自动隔离与外部文件）

## Type Declaration

### close

> **close**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### execute

> **execute**: (`current`, `handleId`, `sql`, `params`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[] = `[]`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### openApp

> **openApp**: (`current`, `name`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### name?

`string` = `'default'`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### openFile

> **openFile**: (`current`, `path`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### query

> **query**: (`current`, `handleId`, `sql`, `params`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[] = `[]`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

lib/native/variables/ext.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ext

# Variable: ext

> `const` **ext**: `object`

Defined in: [lib/native.ts:1024](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1024)

开发者自定义 Rust 扩展命令调用入口（ext.<namespace>.<action>）

## Type Declaration

### invoke

> **invoke**: (`current`, `command`, `payload`) => `Promise`\<`any`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### command

`string`

##### payload?

`Record`\<`string`, `any`\> = `{}`

#### Returns

`Promise`\<`any`\>

lib/native/variables/fs.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / fs

# Variable: fs

> `const` **fs**: `object`

Defined in: [lib/native.ts:924](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L924)

本地文件系统、哈希与防抖监听

## Type Declaration

### copyFile

> **copyFile**: (`current`, `from`, `to`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### from

`string`

##### to

`string`

#### Returns

`Promise`\<`boolean`\>

### hash

> **hash**: (`current`, `path`, `algorithm`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### algorithm?

`"sha256"` \| `"blake3"`

#### Returns

`Promise`\<`string` \| `null`\>

### listDir

> **listDir**: (`current`, `path`) => `Promise`\<`Record`\<`string`, `any`\>[] \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Record`\<`string`, `any`\>[] \| `null`\>

### mkdir

> **mkdir**: (`current`, `path`, `recursive`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### recursive?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### readBase64

> **readBase64**: (`current`, `path`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`string` \| `null`\>

### readBytes

> **readBytes**: (`current`, `path`) => `Promise`\<`Uint8Array`\<`ArrayBufferLike`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Uint8Array`\<`ArrayBufferLike`\> \| `null`\>

### readChunk

> **readChunk**: (`current`, `path`, `offset`, `length`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### offset

`number`

##### length

`number`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### readText

> **readText**: (`current`, `path`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`string` \| `null`\>

### remove

> **remove**: (`current`, `path`, `recursive`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### recursive?

`boolean` = `false`

#### Returns

`Promise`\<`boolean`\>

### rename

> **rename**: (`current`, `from`, `to`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### from

`string`

##### to

`string`

#### Returns

`Promise`\<`boolean`\>

### stat

> **stat**: (`current`, `path`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### unwatch

> **unwatch**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### watch

> **watch**: (`current`, `opts`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

###### debounceMs?

`number`

###### ignore?

`string`[]

###### path

`string`

###### recursive?

`boolean`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### writeBase64

> **writeBase64**: (`current`, `path`, `dataBase64`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### dataBase64

`string`

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### writeBytes

> **writeBytes**: (`current`, `path`, `data`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### data

`ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\>

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

### writeText

> **writeText**: (`current`, `path`, `content`, `createParents`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

##### content

`string`

##### createParents?

`boolean` = `true`

#### Returns

`Promise`\<`boolean`\>

lib/native/variables/net.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / net

# Variable: net

> `const` **net**: `object`

Defined in: [lib/native.ts:1000](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1000)

原生网络（绕过 CORS 的 HTTP、流式上传下载、WebSocket 与 TCP）

## Type Declaration

### httpDownload

> **httpDownload**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### httpRequest

> **httpRequest**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### httpUpload

> **httpUpload**: (`current`, `opts`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### tcpClose

> **tcpClose**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### tcpConnect

> **tcpConnect**: (`current`, `addr`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### addr

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### tcpListen

> **tcpListen**: (`current`, `addr`) => `Promise`\<\{ `handleId`: `string`; `localAddr`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### addr

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; `localAddr`: `string`; \} \| `null`\>

### tcpWrite

> **tcpWrite**: (`current`, `handleId`, `text`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### text

`string`

#### Returns

`Promise`\<`boolean`\>

### wsClose

> **wsClose**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### wsConnect

> **wsConnect**: (`current`, `url`, `headers`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### url

`string`

##### headers?

`Record`\<`string`, `string`\> = `{}`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### wsSend

> **wsSend**: (`current`, `handleId`, `payload`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### payload

###### dataBase64?

`string`

###### text?

`string`

#### Returns

`Promise`\<`boolean`\>

lib/native/variables/tray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / tray

# Variable: tray

> `const` **tray**: `object`

Defined in: [lib/native.ts:918](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L918)

系统托盘控制

## Type Declaration

### update

> **update**: (`current`, `opts`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### opts

###### menu?

[`ITrayMenuItem`](../interfaces/ITrayMenuItem.md)[]

###### tooltip?

`string`

#### Returns

`Promise`\<`boolean`\>

lib/secret/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / get

# Function: get()

> **get**(`current`, `key`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/secret.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L52)

读取当前应用的加密字符串，按 config.id 隔离

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`string` \| `false` \| `null`\>

解密后的字符串；未找到为 null；缺少稳定 App ID、宿主不支持或读取失败为 false

lib/secret/functions/isAvailable.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / isAvailable

# Function: isAvailable()

> **isAvailable**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L34)

查询当前宿主是否提供加密密钥存储服务（Native 为系统密钥链，WebOS 可接云端保险箱）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`boolean`\>

是否可以安全保存敏感字符串

lib/secret/functions/remove.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / remove

# Function: remove()

> **remove**(`current`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L89)

删除当前应用的加密记录

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`boolean`\>

是否删除成功

lib/secret/functions/set.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / set

# Function: set()

> **set**(`current`, `key`, `value`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L71)

加密保存敏感字符串，按 config.id 隔离，宿主不支持时不回退明文

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

### value

`string`

敏感字符串

## Returns

`Promise`\<`boolean`\>

是否保存成功

lib/secret/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/secret

# lib/secret

## Functions

- [get](functions/get.md)
- [isAvailable](functions/isAvailable.md)
- [remove](functions/remove.md)
- [set](functions/set.md)

lib/sound/functions/bindMedia.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / bindMedia

# Function: bindMedia()

> **bindMedia**(`media`, `volume?`): [`ISoundMediaBinding`](../interfaces/ISoundMediaBinding.md)

Defined in: [lib/sound.ts:393](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L393)

将原生音频/视频元素绑定到全局 sound.volume，按“媒体相对音量 × 全局音量”自动同步
同一媒体元素重复绑定时会以最新绑定为准，旧句柄自动失效；组件卸载时请调用返回句柄的 unbind 释放引用。

## Parameters

### media

[`ISoundMediaTarget`](../interfaces/ISoundMediaTarget.md)

目标媒体元素（如 audio、video 或 this.refs 媒体节点，须支持 volume 属性）

### volume?

`number` = `DEFAULT_VOLUME`

该媒体自身的相对音量（0 - 1），默认 1

## Returns

[`ISoundMediaBinding`](../interfaces/ISoundMediaBinding.md)

用于更新相对音量或解除绑定的控制句柄

lib/sound/functions/getVolume.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / getVolume

# Function: getVolume()

> **getVolume**(): `number`

Defined in: [lib/sound.ts:342](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L342)

读取当前生效的全局声音音量（0 表示静音关闭）

## Returns

`number`

0 - 1 之间的音量值

lib/sound/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/sound.ts:270](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L270)

初始化音频手势解锁监听，由 ClickGo 启动器调用（幂等）

## Returns

`void`

无返回值

lib/sound/functions/isSupported.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / isSupported

# Function: isSupported()

> **isSupported**(): `boolean`

Defined in: [lib/sound.ts:283](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L283)

检测当前运行环境是否支持 Web Audio 合成发声

## Returns

`boolean`

支持返回 true，不支持返回 false

lib/sound/functions/normalizeVolume.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / normalizeVolume

# Function: normalizeVolume()

> **normalizeVolume**(`volume`): `number`

Defined in: [lib/sound.ts:325](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L325)

将音量值归一化到 0 - 1 区间；非有限数字回退为默认音量

## Parameters

### volume

`unknown`

待归一化音量

## Returns

`number`

限制在 0 - 1 范围内的有效音量

lib/sound/functions/noteToFrequency.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / noteToFrequency

# Function: noteToFrequency()

> **noteToFrequency**(`pitch`): `number` \| `null`

Defined in: [lib/sound.ts:292](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L292)

将频率（Hz）或标准音名（如 C5、F#4、Bb4）解析为有效频率

## Parameters

### pitch

[`TSoundPitch`](../type-aliases/TSoundPitch.md)

频率数值或标准音名

## Returns

`number` \| `null`

20 - 20000 Hz 范围内的频率值；无效返回 null

lib/sound/functions/playChord.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / playChord

# Function: playChord()

> **playChord**(`pitches`, `options?`): `boolean`

Defined in: [lib/sound.ts:450](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L450)

快捷播放和弦或柔和扫弦类和弦，自动按声部数量均衡增益防削波

## Parameters

### pitches

readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

和弦音高数组（支持 Hz 数值或标准音名，如 ['C5', 'E5', 'G5', 'B5']）

### options?

[`ISoundChordOptions`](../interfaces/ISoundChordOptions.md) = `{}`

可选时长、扫弦间隔 strum、波形、微失谐与音量选项

## Returns

`boolean`

已受理并尝试播放返回 true；静音、音高无效或环境不支持返回 false

lib/sound/functions/play.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / play

# Function: play()

> **play**(`preset`, `options?`): `boolean`

Defined in: [lib/sound.ts:426](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L426)

播放框架内置声音预设

## Parameters

### preset

[`TSoundPreset`](../type-aliases/TSoundPreset.md)

预设名：warning（系统级警告）、blocked（禁止操作）、bubble（气泡提示）、brand（ClickGo 品牌音乐）

### options?

[`ISoundPlayOptions`](../interfaces/ISoundPlayOptions.md) = `{}`

可选相对音量、滤波和打断配置

## Returns

`boolean`

已受理并尝试播放返回 true；静音、冷却中、预设无效或环境不支持返回 false

lib/sound/functions/playTone.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / playTone

# Function: playTone()

> **playTone**(`notes`, `options?`): `boolean`

Defined in: [lib/sound.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L476)

播放自定义柔和音符、和弦或音符序列，受全局 sound.volume 约束

## Parameters

### notes

[`ISoundNote`](../interfaces/ISoundNote.md) \| readonly [`ISoundNote`](../interfaces/ISoundNote.md)[]

单个音符/和弦对象或其数组

### options?

[`ISoundPlayOptions`](../interfaces/ISoundPlayOptions.md) = `{}`

可选相对音量、低通截止频率与打断配置

## Returns

`boolean`

已受理并尝试播放返回 true；静音、音符无效或环境不支持返回 false

lib/sound/functions/setVolume.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / setVolume

# Function: setVolume()

> **setVolume**(`volume`): `number`

Defined in: [lib/sound.ts:354](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L354)

设置全局声音音量并写入 core.config['sound.volume']；设为 0 仅将主增益静音，不中止当前正在播放的声音

## Parameters

### volume

`number`

目标音量（0 - 1）

## Returns

`number`

归一化后的实际音量

lib/sound/functions/stop.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / stop

# Function: stop()

> **stop**(): `void`

Defined in: [lib/sound.ts:525](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L525)

柔和中止当前全部正在播放的内置合成音，并使待恢复播放失效

## Returns

`void`

无返回值

lib/sound/functions/syncVolume.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / syncVolume

# Function: syncVolume()

> **syncVolume**(`volume`): `void`

Defined in: [lib/sound.ts:368](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L368)

同步全局音量到当前主增益节点及已绑定媒体元素；音量为 0 时平滑降至静音而不中止当前发声

## Parameters

### volume

`number`

新的全局音量（0 - 1）

## Returns

`void`

无返回值

lib/sound/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/sound

# lib/sound

## Interfaces

- [ISoundChordOptions](interfaces/ISoundChordOptions.md)
- [ISoundMediaBinding](interfaces/ISoundMediaBinding.md)
- [ISoundMediaTarget](interfaces/ISoundMediaTarget.md)
- [ISoundNote](interfaces/ISoundNote.md)
- [ISoundPlayOptions](interfaces/ISoundPlayOptions.md)

## Type Aliases

- [TSoundPitch](type-aliases/TSoundPitch.md)
- [TSoundPreset](type-aliases/TSoundPreset.md)
- [TSoundWave](type-aliases/TSoundWave.md)

## Variables

- [DEFAULT\_VOLUME](variables/DEFAULT_VOLUME.md)

## Functions

- [bindMedia](functions/bindMedia.md)
- [getVolume](functions/getVolume.md)
- [init](functions/init.md)
- [isSupported](functions/isSupported.md)
- [normalizeVolume](functions/normalizeVolume.md)
- [noteToFrequency](functions/noteToFrequency.md)
- [play](functions/play.md)
- [playChord](functions/playChord.md)
- [playTone](functions/playTone.md)
- [setVolume](functions/setVolume.md)
- [stop](functions/stop.md)
- [syncVolume](functions/syncVolume.md)

lib/sound/interfaces/ISoundChordOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundChordOptions

# Interface: ISoundChordOptions

Defined in: [lib/sound.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L66)

和弦快捷播放选项

## Extends

- [`ISoundPlayOptions`](ISoundPlayOptions.md)

## Properties

### attack?

> `optional` **attack?**: `number`

Defined in: [lib/sound.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L76)

淡入时长（秒），默认 0.015

***

### cutoff?

> `optional` **cutoff?**: `number`

Defined in: [lib/sound.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L60)

低通滤波截止频率（Hz），用于柔化高频毛刺

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`cutoff`](ISoundPlayOptions.md#cutoff)

***

### detune?

> `optional` **detune?**: `number`

Defined in: [lib/sound.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L80)

声部间微失谐幅度（音分，0 - 25），默认 4

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/sound.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L68)

和弦持续时间（秒），默认 0.55

***

### gain?

> `optional` **gain?**: `number`

Defined in: [lib/sound.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L74)

整体相对增益（0 - 1），内部会按声部数自动均衡防削波，默认 0.65

***

### interrupt?

> `optional` **interrupt?**: `boolean`

Defined in: [lib/sound.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L62)

是否先柔和中止当前正在播放的内置合成音

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`interrupt`](ISoundPlayOptions.md#interrupt)

***

### release?

> `optional` **release?**: `number`

Defined in: [lib/sound.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L78)

淡出时长（秒），未指定时按 duration 自动柔化

***

### strum?

> `optional` **strum?**: `number`

Defined in: [lib/sound.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L70)

各音依次错开的扫弦间隔（秒），0 为齐奏和弦，建议 0.015 - 0.05 营造类和弦感，默认 0

***

### volume?

> `optional` **volume?**: `number`

Defined in: [lib/sound.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L58)

单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`volume`](ISoundPlayOptions.md#volume)

***

### wave?

> `optional` **wave?**: [`TSoundWave`](../type-aliases/TSoundWave.md)

Defined in: [lib/sound.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L72)

波形类型，默认 sine

lib/sound/interfaces/ISoundMediaBinding.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundMediaBinding

# Interface: ISoundMediaBinding

Defined in: [lib/sound.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L90)

已绑定到全局音量的媒体元素控制句柄

## Properties

### getVolume

> **getVolume**: () => `number`

Defined in: [lib/sound.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L94)

读取该媒体当前记录的相对音量（0 - 1）

#### Returns

`number`

***

### setVolume

> **setVolume**: (`volume`) => `number`

Defined in: [lib/sound.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L92)

更新该媒体自身的相对音量（0 - 1），并按全局 sound.volume 重算实际输出音量

#### Parameters

##### volume

`number`

#### Returns

`number`

***

### unbind

> **unbind**: () => `void`

Defined in: [lib/sound.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L96)

解除与全局音量的绑定并释放引用

#### Returns

`void`

lib/sound/interfaces/ISoundMediaTarget.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundMediaTarget

# Interface: ISoundMediaTarget

Defined in: [lib/sound.ts:84](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L84)

可绑定到全局音量的媒体目标（兼容 HTMLAudioElement、HTMLVideoElement 及 refs 媒体元素）

## Properties

### volume

> **volume**: `number`

Defined in: [lib/sound.ts:86](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L86)

媒体元素的实际输出音量（0 - 1）

lib/sound/interfaces/ISoundNote.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundNote

# Interface: ISoundNote

Defined in: [lib/sound.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L32)

单个合成音符或和弦配置

## Properties

### attack?

> `optional` **attack?**: `number`

Defined in: [lib/sound.ts:46](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L46)

淡入时长（秒），默认 0.012

***

### delay?

> `optional` **delay?**: `number`

Defined in: [lib/sound.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L38)

相对本次播放起点的延迟（秒），默认 0

***

### detune?

> `optional` **detune?**: `number`

Defined in: [lib/sound.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L52)

和弦声部间的微失谐范围（音分，0 - 25），轻微展宽声场与温暖度

***

### duration

> **duration**: `number`

Defined in: [lib/sound.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L40)

持续时间（秒，须大于 0）

***

### frequency

> **frequency**: [`TSoundPitch`](../type-aliases/TSoundPitch.md) \| readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

Defined in: [lib/sound.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L34)

起始音高：单个频率/音名，或数组（同时发声组成和弦并自动做多声部增益均衡）

***

### frequencyEnd?

> `optional` **frequencyEnd?**: [`TSoundPitch`](../type-aliases/TSoundPitch.md) \| readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

Defined in: [lib/sound.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L36)

可选结束音高，用于平滑滑音（数组时按声部下标一一对应）

***

### gain?

> `optional` **gain?**: `number`

Defined in: [lib/sound.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L42)

单音或整组和弦的相对增益（0 - 1），默认 0.5

***

### release?

> `optional` **release?**: `number`

Defined in: [lib/sound.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L48)

淡出时长（秒），未指定时按 duration 自动柔化

***

### strum?

> `optional` **strum?**: `number`

Defined in: [lib/sound.ts:50](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L50)

和弦各声部依次错开的扫弦/琶音间隔（秒），0 为齐奏，建议 0.015 - 0.05 营造柔和类和弦感

***

### wave?

> `optional` **wave?**: [`TSoundWave`](../type-aliases/TSoundWave.md)

Defined in: [lib/sound.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L44)

波形类型，默认 sine

lib/sound/interfaces/ISoundPlayOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundPlayOptions

# Interface: ISoundPlayOptions

Defined in: [lib/sound.ts:56](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L56)

声音播放选项

## Extended by

- [`ISoundChordOptions`](ISoundChordOptions.md)

## Properties

### cutoff?

> `optional` **cutoff?**: `number`

Defined in: [lib/sound.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L60)

低通滤波截止频率（Hz），用于柔化高频毛刺

***

### interrupt?

> `optional` **interrupt?**: `boolean`

Defined in: [lib/sound.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L62)

是否先柔和中止当前正在播放的内置合成音

***

### volume?

> `optional` **volume?**: `number`

Defined in: [lib/sound.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L58)

单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束

lib/sound/type-aliases/TSoundPitch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / TSoundPitch

# Type Alias: TSoundPitch

> **TSoundPitch** = `number` \| `string`

Defined in: [lib/sound.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L29)

音高表达：可直接传频率（Hz）或标准音名（如 C5、F#4、Bb4）

lib/sound/type-aliases/TSoundPreset.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / TSoundPreset

# Type Alias: TSoundPreset

> **TSoundPreset** = `"warning"` \| `"blocked"` \| `"bubble"` \| `"brand"`

Defined in: [lib/sound.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L23)

框架内置声音预设

lib/sound/type-aliases/TSoundWave.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / TSoundWave

# Type Alias: TSoundWave

> **TSoundWave** = `"sine"` \| `"triangle"` \| `"square"` \| `"sawtooth"`

Defined in: [lib/sound.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L26)

Web Audio 波形类型

lib/sound/variables/DEFAULT_VOLUME.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / DEFAULT\_VOLUME

# Variable: DEFAULT\_VOLUME

> `const` **DEFAULT\_VOLUME**: `1` = `1`

Defined in: [lib/sound.ts:144](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L144)

全局声音默认音量

lib/storage/functions/all.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / all

# Function: all()

> **all**(): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/storage.ts:220](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L220)

获取当前宿主中所有应用占用的存储体积映射（appId -> bytes）

## Returns

`Promise`\<`Record`\<`string`, `number`\>\>

应用标识到总字节数的映射

lib/storage/functions/clear.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / clear

# Function: clear()

> **clear**(`appId`): `Promise`\<`number`\>

Defined in: [lib/storage.ts:230](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L230)

经高危确认后清空指定应用的全部 KV 存储

## Parameters

### appId

`string`

应用标识（config.id 或任务路径）

## Returns

`Promise`\<`number`\>

已删除的条目数量

lib/storage/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / get

# Function: get()

> **get**\<`T`\>(`current`, `key`): `Promise`\<`T` \| `null`\>

Defined in: [lib/storage.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L114)

读取当前应用的持久 KV 数据；按 config.id 隔离（无 id 时回退任务路径），自动路由到当前宿主存储驱动

## Type Parameters

### T

`T` *extends* [`TStorageValue`](../type-aliases/TStorageValue.md) = [`TStorageValue`](../type-aliases/TStorageValue.md)

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`T` \| `null`\>

已保存的 JSON 值；未找到或读取失败返回 null

lib/storage/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/storage.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L101)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

无返回值

lib/storage/functions/keys.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / keys

# Function: keys()

> **keys**(`current`): `Promise`\<`string`[]\>

Defined in: [lib/storage.ts:176](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L176)

获取当前应用已保存的所有键名列表

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`string`[]\>

键名数组

lib/storage/functions/list.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / list

# Function: list()

> **list**(`current`): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/storage.ts:196](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L196)

获取当前应用各键占用的字节数映射；宿主驱动未统计体积时以 0 填充

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`Record`\<`string`, `number`\>\>

key 到字节数的映射

lib/storage/functions/remove.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / remove

# Function: remove()

> **remove**(`current`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/storage.ts:160](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L160)

移除当前应用的某个持久 KV 键

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

要移除的键

## Returns

`Promise`\<`boolean`\>

是否移除成功

lib/storage/functions/set.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / set

# Function: set()

> **set**(`current`, `key`, `val`): `Promise`\<`boolean`\>

Defined in: [lib/storage.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L139)

保存当前应用的持久 KV 数据；Web 默认落 localStorage，Native 落本机 JSON，桌面宿主可映射到云端

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

### val

[`TStorageValue`](../type-aliases/TStorageValue.md)

要保存的 JSON 值（不可为 undefined）

## Returns

`Promise`\<`boolean`\>

是否保存成功

lib/storage/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/storage

# lib/storage

## Type Aliases

- [TStorageValue](type-aliases/TStorageValue.md)

## Functions

- [all](functions/all.md)
- [clear](functions/clear.md)
- [get](functions/get.md)
- [initSysId](functions/initSysId.md)
- [keys](functions/keys.md)
- [list](functions/list.md)
- [remove](functions/remove.md)
- [set](functions/set.md)

lib/storage/type-aliases/TStorageValue.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / TStorageValue

# Type Alias: TStorageValue

> **TStorageValue** = [`TJson`](../../tool/type-aliases/TJson.md) \| `Record`\<`string`, `any`\> \| `any`[]

Defined in: [lib/storage.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L26)

KV 持久存储允许保存的可序列化 JSON 值

lib/system/functions/notify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / notify

# Function: notify()

> **notify**(`current`, `title`, `body`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L57)

发送跨宿主通知（Native 走系统通知，WebOS 走通知中心，独立网页回退页内通知）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### title

`string`

通知标题

### body

`string`

通知正文

## Returns

`Promise`\<`boolean`\>

是否发送成功

lib/system/functions/openUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / openUrl

# Function: openUrl()

> **openUrl**(`current`, `url`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L71)

打开外部链接（Native 走默认浏览器，独立网页走新标签，WebOS 可接管路由）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### url

`string`

目标 URL

## Returns

`Promise`\<`boolean`\>

是否打开成功

lib/system/functions/reload.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / reload

# Function: reload()

> **reload**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L152)

重载当前应用（独立网页默认刷新页面；WebOS 等多任务桌面仅在宿主注册 reload 驱动时重启单应用，绝不误刷整个桌面）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`boolean`\>

是否成功触发重载

lib/system/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/system

# lib/system

## Interfaces

- [IUpdatePromptOptions](interfaces/IUpdatePromptOptions.md)
- [IUpdatePromptStatus](interfaces/IUpdatePromptStatus.md)

## Type Aliases

- [TUpdatePromptResult](type-aliases/TUpdatePromptResult.md)

## Variables

- [autostart](variables/autostart.md)
- [clipboard](variables/clipboard.md)
- [update](variables/update.md)

## Functions

- [notify](functions/notify.md)
- [openUrl](functions/openUrl.md)
- [reload](functions/reload.md)

## References

### IUpdateProgress

Re-exports [IUpdateProgress](../host/interfaces/IUpdateProgress.md)

***

### IUpdateState

Re-exports [IUpdateState](../host/interfaces/IUpdateState.md)

lib/system/interfaces/IUpdatePromptOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / IUpdatePromptOptions

# Interface: IUpdatePromptOptions

Defined in: [lib/system/update-prompt.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L38)

内置更新交互流程参数

## Properties

### automatic?

> `optional` **automatic?**: `boolean`

Defined in: [lib/system/update-prompt.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L40)

是否为启动挂载后的自动静默检测（true 时仅发现 available/downloaded 弹窗）；默认 false

***

### beforeInstall?

> `optional` **beforeInstall?**: () => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/system/update-prompt.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L42)

安装前执行的业务检查（如未保存确认）；返回 false 时取消安装

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### onStatus?

> `optional` **onStatus?**: (`info`) => `void`

Defined in: [lib/system/update-prompt.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L44)

状态变化回调，供业务同步状态栏文案、锁定编辑与放行 onClose

#### Parameters

##### info

[`IUpdatePromptStatus`](IUpdatePromptStatus.md)

#### Returns

`void`

lib/system/interfaces/IUpdatePromptStatus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / IUpdatePromptStatus

# Interface: IUpdatePromptStatus

Defined in: [lib/system/update-prompt.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L27)

内置更新交互流程向外同步的实时状态

## Properties

### installing

> **installing**: `boolean`

Defined in: [lib/system/update-prompt.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L30)

***

### progress?

> `optional` **progress?**: [`IUpdateProgress`](../../host/interfaces/IUpdateProgress.md)

Defined in: [lib/system/update-prompt.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L31)

***

### status

> **status**: `"idle"` \| `"checking"` \| `"downloading"` \| `"restarting"`

Defined in: [lib/system/update-prompt.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L28)

***

### text

> **text**: `string`

Defined in: [lib/system/update-prompt.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L29)

lib/system/type-aliases/TUpdatePromptResult.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / TUpdatePromptResult

# Type Alias: TUpdatePromptResult

> **TUpdatePromptResult** = `"restarting"` \| `"up-to-date"` \| `"disabled"` \| `"cancelled"` \| `"error"` \| `"busy"`

Defined in: [lib/system/update-prompt.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L35)

内置更新交互弹窗结果

lib/system/variables/autostart.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / autostart

# Variable: autostart

> `const` **autostart**: `object`

Defined in: [lib/system.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L128)

跨宿主自启设置（Native 为系统开机自启，WebOS 可接管为登录桌面后自动启动）

## Type Declaration

### get

> **get**: (`current`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

### set

> **set**: (`current`, `enabled`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### enabled

`boolean`

#### Returns

`Promise`\<`boolean`\>

lib/system/variables/clipboard.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / clipboard

# Variable: clipboard

> `const` **clipboard**: `object`

Defined in: [lib/system.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L33)

跨宿主剪贴板读写（Native 走系统剪贴板，Web 走 Clipboard API，WebOS 可自定义）

## Type Declaration

### readText

> **readText**: (`current`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`string` \| `null`\>

### writeText

> **writeText**: (`current`, `text`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### text

`string`

#### Returns

`Promise`\<`boolean`\>

lib/system/variables/update.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / update

# Variable: update

> `const` **update**: `object`

Defined in: [lib/system.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L80)

跨宿主软件/应用更新入口（Native 桥接 Rust 更新器，独立网页与 WebOS 可经 host.register({ update }) 接入）

## Type Declaration

### check

> **check**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### download

> **download**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### getState

> **getState**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### install

> **install**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### onState

> **onState**: (`current`, `handler`) => `void`

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handler

(`state`) => `void` \| `Promise`\<`void`\>

#### Returns

`void`

### prompt

> **prompt**: (`current`, `options`) => `Promise`\<[`TUpdatePromptResult`](../type-aliases/TUpdatePromptResult.md)\> = `promptUpdate`

统一的跨宿主更新检测、下载进度、安装确认与失败恢复交互流程（内置 16 语种文案）

#### Parameters

##### current

[`AbstractForm`](../../form/classes/AbstractForm.md)

发起更新检查的业务 Form

##### options?

[`IUpdatePromptOptions`](../interfaces/IUpdatePromptOptions.md) = `{}`

静默模式、安装前未保存钩子与状态栏回调

#### Returns

`Promise`\<[`TUpdatePromptResult`](../type-aliases/TUpdatePromptResult.md)\>

本次更新流程结束结果

lib/task/classes/AbstractThread.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / AbstractThread

# Abstract Class: AbstractThread

Defined in: [lib/task.ts:2006](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2006)

线程抽象类

## Constructors

### Constructor

> **new AbstractThread**(): `AbstractThread`

#### Returns

`AbstractThread`

## Properties

### taskId

> **taskId**: `string` = `''`

Defined in: [lib/task.ts:2015](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2015)

系统会自动设置本项

## Accessors

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/task.ts:2009](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2009)

当前文件在包内的路径

##### Returns

`string`

## Methods

### close()

> **close**(): `void`

Defined in: [lib/task.ts:2044](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2044)

关闭线程

#### Returns

`void`

***

### main()

> `abstract` **main**(`data`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2018](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2018)

线程入口

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnded()

> **onEnded**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2027](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2027)

线程结束事件

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError()

> **onError**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2033](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2033)

报错

#### Parameters

##### e

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMessage()

> **onMessage**(`e`): `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2021](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2021)

线程接收事件

#### Parameters

##### e

`MessageEvent`

#### Returns

`void` \| `Promise`\<`void`\>

***

### send()

> **send**(`data`): `void`

Defined in: [lib/task.ts:2039](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2039)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`

lib/task/enumerations/EIPTYPE.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / EIPTYPE

# Enumeration: EIPTYPE

Defined in: [lib/task.ts:657](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L657)

initProgress 的 type

## Enumeration Members

### APP

> **APP**: `0`

Defined in: [lib/task.ts:658](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L658)

***

### CONTROL

> **CONTROL**: `2`

Defined in: [lib/task.ts:660](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L660)

***

### DONE

> **DONE**: `7`

Defined in: [lib/task.ts:665](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L665)

***

### LOCAL

> **LOCAL**: `1`

Defined in: [lib/task.ts:659](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L659)

***

### PERMISSION

> **PERMISSION**: `5`

Defined in: [lib/task.ts:663](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L663)

***

### START

> **START**: `6`

Defined in: [lib/task.ts:664](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L664)

***

### STYLE

> **STYLE**: `4`

Defined in: [lib/task.ts:662](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L662)

***

### THEME

> **THEME**: `3`

Defined in: [lib/task.ts:661](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L661)

lib/task/functions/activateTray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / activateTray

# Function: activateTray()

> **activateTray**(`current`, `id`, `menuId?`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L247)

当前系统任务栏投递点击/菜单命令到托盘所属 App 和 Form

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前系统任务栏

### id

`string`

托盘 ID

### menuId?

`string`

菜单 ID；省略表示左键点击

## Returns

`Promise`\<`boolean`\>

是否投递；过期、禁用或非系统任务栏的命令返回 false

lib/task/functions/checkPermission.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / checkPermission

# Function: checkPermission()

> **checkPermission**(`taskId`, `vals`, `apply?`, `applyHandler?`): `Promise`\<`boolean`[]\>

Defined in: [lib/task.ts:1286](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1286)

检测应用是否有相应的权限（如果 taskId 是 sysId 则直接成功）

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要检查的 taskId

### vals

`string` \| `string`[]

要检测的权限

### apply?

`boolean` = `false`

如果没有权限是否自动弹出申请，默认为否

### applyHandler?

(`list`) => `void` \| `Promise`\<`void`\>

向用户申请成功的权限列表回调

## Returns

`Promise`\<`boolean`[]\>

lib/task/functions/clearLocaleLang.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / clearLocaleLang

# Function: clearLocaleLang()

> **clearLocaleLang**(`current`): `void`

Defined in: [lib/task.ts:1611](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1611)

清除 task 的语言设置

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

## Returns

`void`

lib/task/functions/clearLocale.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / clearLocale

# Function: clearLocale()

> **clearLocale**(`taskId`): `void`

Defined in: [lib/task.ts:1568](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1568)

清除任务的所有加载的语言包

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要清除的任务 id

## Returns

`void`

lib/task/functions/clearSystem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / clearSystem

# Function: clearSystem()

> **clearSystem**(`taskId`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:1819](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1819)

清除系统任务设定

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

清除的 taskId

## Returns

`Promise`\<`boolean`\>

lib/task/functions/createTimer.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / createTimer

# Function: createTimer()

> **createTimer**(`current`, `fun`, `delay`, `opt?`): `number`

Defined in: [lib/task.ts:1630](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1630)

创建 timer

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属的 taskId

### fun

() => `void` \| `Promise`\<`void`\>

执行函数

### delay

`number`

延迟/间隔，毫秒

### opt?

[`ICreateTimerOptions`](../interfaces/ICreateTimerOptions.md) = `{}`

选项, formId: 可省略，省略代表生命周期为当前整个任务，否则只是当前窗体，immediate: 立即执行，默认 false，count: 执行次数，0 为无限次，默认 0

## Returns

`number`

lib/task/functions/createTray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / createTray

# Function: createTray()

> **createTray**(`current`, `options`): `Promise`\<`string` \| `false`\>

Defined in: [lib/task.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L140)

注册托盘；不依赖当前是否存在任务栏

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务

### options

[`ITrayOptions`](../interfaces/ITrayOptions.md)

图标、提示和菜单

## Returns

`Promise`\<`string` \| `false`\>

托盘 ID，任务已结束时返回 false

lib/task/functions/end.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / end

# Function: end()

> **end**(`taskId`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:1407](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1407)

完全结束任务

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要结束的任务 id

## Returns

`Promise`\<`boolean`\>

lib/task/functions/getFocus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getFocus

# Function: getFocus()

> **getFocus**(`current`): `Promise`\<`string` \| `null`\>

Defined in: [lib/task.ts:414](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L414)

获取当前有焦点的任务 ID

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`string` \| `null`\>

lib/task/functions/getList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getList

# Function: getList()

> **getList**(): [`ITaskInfo`](../interfaces/ITaskInfo.md)[]

Defined in: [lib/task.ts:645](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L645)

获取 task list 的简略情况

## Returns

[`ITaskInfo`](../interfaces/ITaskInfo.md)[]

lib/task/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / get

# Function: get()

> **get**(`taskId`): [`ITaskInfo`](../interfaces/ITaskInfo.md) \| `null`

Defined in: [lib/task.ts:330](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L330)

获取任务及其应用包简略信息

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 id

## Returns

[`ITaskInfo`](../interfaces/ITaskInfo.md) \| `null`

lib/task/functions/getOriginList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getOriginList

# Function: getOriginList()

> **getOriginList**(`current`): `Promise`\<`Record`\<`string`, [`ITask`](../interfaces/ITask.md)\>\>

Defined in: [lib/task.ts:300](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L300)

获取原始 list

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

## Returns

`Promise`\<`Record`\<`string`, [`ITask`](../interfaces/ITask.md)\>\>

lib/task/functions/getOrigin.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getOrigin

# Function: getOrigin()

> **getOrigin**(`taskId`): [`ITask`](../interfaces/ITask.md) \| `null`

Defined in: [lib/task.ts:357](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L357)

获取任务对象

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID

## Returns

[`ITask`](../interfaces/ITask.md) \| `null`

lib/task/functions/getPermissions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getPermissions

# Function: getPermissions()

> **getPermissions**(`current`): `string`[]

Defined in: [lib/task.ts:632](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L632)

获取某个任务的已授权权限列表

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

## Returns

`string`[]

lib/task/functions/getRuntime.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getRuntime

# Function: getRuntime()

> **getRuntime**(`current`, `taskId`): [`IRuntime`](../interfaces/IRuntime.md) \| `null`

Defined in: [lib/task.ts:289](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L289)

获取任务的 runtime 数据，仅系统可以获取

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

### taskId

`string`

任务 ID

## Returns

[`IRuntime`](../interfaces/IRuntime.md) \| `null`

lib/task/functions/getTrayList.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / getTrayList

# Function: getTrayList()

> **getTrayList**(`current`): `Record`\<`string`, [`ITrayInfo`](../interfaces/ITrayInfo.md)\>

Defined in: [lib/task.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L233)

获取托盘快照；系统任务栏/root 可读全部，普通任务只能读自己的

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

调用任务

## Returns

`Record`\<`string`, [`ITrayInfo`](../interfaces/ITrayInfo.md)\>

托盘快照

lib/task/functions/hasUpdateFeedTask.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / hasUpdateFeedTask

# Function: hasUpdateFeedTask()

> **hasUpdateFeedTask**(): `boolean`

Defined in: [lib/task.ts:385](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L385)

**`Internal`**

检查当前运行中的任务是否存在声明了 config.update 的应用（框架宿主层内部使用）

## Returns

`boolean`

lib/task/functions/init.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / init

# Function: init()

> **init**(): `void`

Defined in: [lib/task.ts:1956](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1956)

## Returns

`void`

lib/task/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/task.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L37)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/task/functions/loadLocaleData.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / loadLocaleData

# Function: loadLocaleData()

> **loadLocaleData**(`taskId`, `lang`, `data`, `pre?`): `void`

Defined in: [lib/task.ts:1512](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1512)

加载 locale data 对象到 task

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID

### lang

`string`

语言名，如 sc

### data

`Record`\<`string`, `any`\>

数据

### pre?

`string` = `''`

前置

## Returns

`void`

lib/task/functions/loadLocale.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / loadLocale

# Function: loadLocale()

> **loadLocale**(`taskId`, `lang`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:1539](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1539)

加载 locale 文件 json

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属的 taskId

### lang

`string`

语言名，如 sc

### path

`string`

绝对或者相对 app 路径的地址

## Returns

`Promise`\<`boolean`\>

lib/task/functions/offFrame.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / offFrame

# Function: offFrame()

> **offFrame**(`current`, `ft`): `void`

Defined in: [lib/task.ts:612](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L612)

移除 frame 监听

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

### ft

`number`

监听 ID

## Returns

`void`

lib/task/functions/onFrame.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / onFrame

# Function: onFrame()

> **onFrame**(`current`, `fun`, `opt?`): `number`

Defined in: [lib/task.ts:531](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L531)

创建 frame 监听，formId 存在则为窗体范围，否则为任务级范围

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

### fun

() => `void` \| `Promise`\<`void`\>

监听回调

### opt?

选项,count:执行次数，默认无限次,formId:限定在当前任务的某个窗体

#### count?

`number`

#### formId?

`string`

## Returns

`number`

lib/task/functions/refreshSystemPosition.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / refreshSystemPosition

# Function: refreshSystemPosition()

> **refreshSystemPosition**(): `void`

Defined in: [lib/task.ts:1856](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1856)

刷新系统任务的 form 的位置以及 length

## Returns

`void`

lib/task/functions/removeTimer.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / removeTimer

# Function: removeTimer()

> **removeTimer**(`current`, `timer`): `void`

Defined in: [lib/task.ts:1697](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1697)

移除 timer

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### timer

`number`

ID

## Returns

`void`

lib/task/functions/removeTray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / removeTray

# Function: removeTray()

> **removeTray**(`current`, `id`): `boolean`

Defined in: [lib/task.ts:213](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L213)

删除自己的托盘

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务

### id

`string`

托盘 ID

## Returns

`boolean`

是否删除

lib/task/functions/run.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / run

# Function: run()

> **run**(`current`, `url`, `opt?`): `Promise`\<`string` \| `number`\>

Defined in: [lib/task.ts:675](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L675)

运行一个应用

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 ID

### url

`string` \| [`IApp`](../../core/interfaces/IApp.md)

app 路径（以 .cga 结尾的文件），或 APP 包对象

### opt?

[`ITaskRunOptions`](../interfaces/ITaskRunOptions.md) = `{}`

选项

## Returns

`Promise`\<`string` \| `number`\>

字符串代表成功，否则代表错误代号

lib/task/functions/runThread.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / runThread

# Function: runThread()

> **runThread**(`current`, `cls`, `data?`): [`IThread`](../interfaces/IThread.md)

Defined in: [lib/task.ts:2064](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2064)

运行线程（同一个线程类只能运行一个）
线程类在独立的 Worker 中执行，不能使用主线程中的外部变量或模块。

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### cls

() => [`AbstractThread`](../classes/AbstractThread.md)

线程类

### data?

`Record`\<`string`, `any`\>

线程初始化数据

## Returns

[`IThread`](../interfaces/IThread.md)

lib/task/functions/setFocus.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / setFocus

# Function: setFocus()

> **setFocus**(`id?`): `boolean`

Defined in: [lib/task.ts:401](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L401)

设置 task focus id

## Parameters

### id?

`string`

task id 或 null

## Returns

`boolean`

lib/task/functions/setLocaleLang.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / setLocaleLang

# Function: setLocaleLang()

> **setLocaleLang**(`current`, `lang`): `void`

Defined in: [lib/task.ts:1595](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1595)

设置本 task 的语言 name

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### lang

`string`

语言名，如 sc

## Returns

`void`

lib/task/functions/setLocale.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / setLocale

# Function: setLocale()

> **setLocale**(`taskId`, `lang`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:1585](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1585)

加载全新 locale（老 locale 的所有语言的缓存会被卸载）

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要加载的任务 id

### lang

`string`

语言名，如 sc

### path

`string`

绝对或者相对 app 路径的地址

## Returns

`Promise`\<`boolean`\>

lib/task/functions/setSystem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / setSystem

# Function: setSystem()

> **setSystem**(`taskId`, `formId`): `boolean`

Defined in: [lib/task.ts:1738](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1738)

将任务注册为系统 task

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

task id

### formId

`string`

task bar 的 form id

## Returns

`boolean`

lib/task/functions/sleep.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / sleep

# Function: sleep()

> **sleep**(`current`, `fun`, `delay`): `number`

Defined in: [lib/task.ts:1720](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L1720)

暂停一小段时间

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务 id

### fun

() => `void` \| `Promise`\<`void`\>

回调函数

### delay

`number`

暂停时间

## Returns

`number`

lib/task/functions/updateTray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / updateTray

# Function: updateTray()

> **updateTray**(`current`, `id`, `options`): `Promise`\<`boolean`\>

Defined in: [lib/task.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L171)

更新自己的托盘；并发图标更新以最后发起的一次为准

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务

### id

`string`

托盘 ID

### options

`Partial`\<[`ITrayOptions`](../interfaces/ITrayOptions.md)\>

要修改的字段

## Returns

`Promise`\<`boolean`\>

是否仍拥有该托盘

lib/task/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/task

# lib/task

## Enumerations

- [EIPTYPE](enumerations/EIPTYPE.md)

## Classes

- [AbstractThread](classes/AbstractThread.md)

## Interfaces

- [ICreateTimerOptions](interfaces/ICreateTimerOptions.md)
- [IRuntime](interfaces/IRuntime.md)
- [ISystemTaskInfo](interfaces/ISystemTaskInfo.md)
- [ITask](interfaces/ITask.md)
- [ITaskInfo](interfaces/ITaskInfo.md)
- [ITaskRunOptions](interfaces/ITaskRunOptions.md)
- [IThread](interfaces/IThread.md)
- [ITrayInfo](interfaces/ITrayInfo.md)
- [ITrayMenuItem](interfaces/ITrayMenuItem.md)
- [ITrayOptions](interfaces/ITrayOptions.md)

## Variables

- [systemTaskInfo](variables/systemTaskInfo.md)

## Functions

- [activateTray](functions/activateTray.md)
- [checkPermission](functions/checkPermission.md)
- [clearLocale](functions/clearLocale.md)
- [clearLocaleLang](functions/clearLocaleLang.md)
- [clearSystem](functions/clearSystem.md)
- [createTimer](functions/createTimer.md)
- [createTray](functions/createTray.md)
- [end](functions/end.md)
- [get](functions/get.md)
- [getFocus](functions/getFocus.md)
- [getList](functions/getList.md)
- [getOrigin](functions/getOrigin.md)
- [getOriginList](functions/getOriginList.md)
- [getPermissions](functions/getPermissions.md)
- [getRuntime](functions/getRuntime.md)
- [getTrayList](functions/getTrayList.md)
- [hasUpdateFeedTask](functions/hasUpdateFeedTask.md)
- [init](functions/init.md)
- [initSysId](functions/initSysId.md)
- [loadLocale](functions/loadLocale.md)
- [loadLocaleData](functions/loadLocaleData.md)
- [offFrame](functions/offFrame.md)
- [onFrame](functions/onFrame.md)
- [refreshSystemPosition](functions/refreshSystemPosition.md)
- [removeTimer](functions/removeTimer.md)
- [removeTray](functions/removeTray.md)
- [run](functions/run.md)
- [runThread](functions/runThread.md)
- [setFocus](functions/setFocus.md)
- [setLocale](functions/setLocale.md)
- [setLocaleLang](functions/setLocaleLang.md)
- [setSystem](functions/setSystem.md)
- [sleep](functions/sleep.md)
- [updateTray](functions/updateTray.md)

lib/task/interfaces/ICreateTimerOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ICreateTimerOptions

# Interface: ICreateTimerOptions

Defined in: [lib/task.ts:2267](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2267)

## Properties

### count?

> `optional` **count?**: `number`

Defined in: [lib/task.ts:2271](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2271)

***

### formId?

> `optional` **formId?**: `string`

Defined in: [lib/task.ts:2268](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2268)

***

### immediate?

> `optional` **immediate?**: `boolean`

Defined in: [lib/task.ts:2270](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2270)

lib/task/interfaces/IRuntime.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / IRuntime

# Interface: IRuntime

Defined in: [lib/task.ts:2226](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2226)

## Properties

### dialogCreating

> **dialogCreating**: `number`

Defined in: [lib/task.ts:2229](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2229)

正在异步创建 dialog 的数量，用于防止快速重复调用产生多个 dialog

***

### dialogFormIds

> **dialogFormIds**: `string`[]

Defined in: [lib/task.ts:2227](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2227)

***

### index

> **index**: `number`

Defined in: [lib/task.ts:2231](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2231)

***

### permissions

> **permissions**: `string`[]

Defined in: [lib/task.ts:2230](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2230)

lib/task/interfaces/ISystemTaskInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ISystemTaskInfo

# Interface: ISystemTaskInfo

Defined in: [lib/task.ts:2235](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2235)

系统任务信息

## Properties

### formId

> **formId**: `string`

Defined in: [lib/task.ts:2237](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2237)

***

### length

> **length**: `number`

Defined in: [lib/task.ts:2238](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2238)

***

### taskId

> **taskId**: `string`

Defined in: [lib/task.ts:2236](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2236)

lib/task/interfaces/ITaskInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITaskInfo

# Interface: ITaskInfo

Defined in: [lib/task.ts:2275](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2275)

Task 及其应用包的简略信息，通常在 list 当中

## Properties

### author

> **author**: `string`

Defined in: [lib/task.ts:2285](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2285)

作者

***

### current

> **current**: `string`

Defined in: [lib/task.ts:2291](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2291)

***

### customTheme

> **customTheme**: `boolean`

Defined in: [lib/task.ts:2287](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2287)

***

### formCount

> **formCount**: `number`

Defined in: [lib/task.ts:2288](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2288)

***

### icon

> **icon**: `string`

Defined in: [lib/task.ts:2289](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2289)

***

### id

> **id**: `string`

Defined in: [lib/task.ts:2277](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2277)

任务 ID

***

### locale

> **locale**: `string`

Defined in: [lib/task.ts:2286](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2286)

***

### name

> **name**: `string`

Defined in: [lib/task.ts:2279](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2279)

应用名

***

### path

> **path**: `string`

Defined in: [lib/task.ts:2290](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2290)

***

### ver

> **ver**: `number`

Defined in: [lib/task.ts:2281](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2281)

发行版本

***

### version

> **version**: `string`

Defined in: [lib/task.ts:2283](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2283)

发行版本字符串

lib/task/interfaces/ITask.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITask

# Interface: ITask

Defined in: [lib/task.ts:2185](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2185)

运行中的任务对象

## Properties

### app

> **app**: [`IApp`](../../core/interfaces/IApp.md)

Defined in: [lib/task.ts:2191](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2191)

***

### appId?

> `readonly` `optional` **appId?**: `string`

Defined in: [lib/task.ts:2190](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2190)

启动时确定的固定 App ID，与运行实例 ID 和加载路径无关

***

### class

> **class**: [`AbstractApp`](../../core/classes/AbstractApp.md)

Defined in: [lib/task.ts:2192](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2192)

***

### controls

> **controls**: `Record`\<`string`, \{ `access`: `Record`\<`string`, `any`\>; `computed`: `Record`\<`string`, `any`\>; `config`: [`IControlConfig`](../../control/interfaces/IControlConfig.md); `data`: `Record`\<`string`, `any`\>; `emits`: `Record`\<`string`, `any`\>; `files`: `Record`\<`string`, `Blob` \| `string`\>; `layout`: `string`; `methods`: `Record`\<`string`, `any`\>; `props`: `Record`\<`string`, `any`\>; \}\>

Defined in: [lib/task.ts:2206](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2206)

已解析的控件处理后的对象，任务启动时解析，窗体创建时部分复用

***

### current

> **current**: `string`

Defined in: [lib/task.ts:2201](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2201)

当前 app 运行路径，末尾不含 /

***

### customTheme

> **customTheme**: `boolean`

Defined in: [lib/task.ts:2193](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2193)

***

### ending?

> `optional` **ending?**: `boolean`

Defined in: [lib/task.ts:2187](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2187)

已开始退出；框架释放异步资源期间拒绝新命令

***

### forms

> **forms**: `Record`\<`string`, [`IForm`](../../form/interfaces/IForm.md)\>

Defined in: [lib/task.ts:2204](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2204)

窗体对象列表

***

### id

> **id**: `string`

Defined in: [lib/task.ts:2188](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2188)

***

### locale

> **locale**: `object`

Defined in: [lib/task.ts:2194](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2194)

#### data

> **data**: `Record`\<`string`, `Record`\<`string`, `string`\>\>

#### lang

> **lang**: `string`

***

### path

> **path**: `string`

Defined in: [lib/task.ts:2199](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2199)

当前 app 自己的完整路径，如 /x/xx.cga，或 /x/x，末尾不含 /

***

### threads

> **threads**: `Record`\<`string`, [`IThread`](IThread.md)\>

Defined in: [lib/task.ts:2223](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2223)

文件名 -> thread 控制对象

***

### timers

> **timers**: `Record`\<`string`, `string`\>

Defined in: [lib/task.ts:2221](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2221)

任务中的 timer 列表

lib/task/interfaces/ITaskRunOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITaskRunOptions

# Interface: ITaskRunOptions

Defined in: [lib/task.ts:2241](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2241)

## Properties

### after?

> `optional` **after?**: `string`

Defined in: [lib/task.ts:2254](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2254)

如果是网络加载 cga，则网址后面会附带，如 ?123

***

### data?

> `optional` **data?**: `Record`\<`string`, `any`\>

Defined in: [lib/task.ts:2256](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2256)

给 task 传值

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/task.ts:2242](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2242)

***

### initProgress?

> `optional` **initProgress?**: (`loaded`, `total`, `type`, `msg`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2244](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2244)

初始化进度回调

#### Parameters

##### loaded

`number`

##### total

`number`

##### type

[`EIPTYPE`](../enumerations/EIPTYPE.md)

##### msg

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### notify?

> `optional` **notify?**: `boolean`

Defined in: [lib/task.ts:2250](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2250)

显示 notify 窗口

***

### openFiles?

> `optional` **openFiles?**: `string`[]

Defined in: [lib/task.ts:2258](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2258)

启动后自动通过 onOpenFiles 投递的完整 ClickGo 标准路径列表（需 sysId 或 root 权限）

***

### openFilesAccess?

> `optional` **openFilesAccess?**: `"r"` \| `"w"`

Defined in: [lib/task.ts:2262](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2262)

自动授予目标任务的单文件权限，默认 w（可编辑保存），只读场景传 r

***

### openFilesSource?

> `optional` **openFilesSource?**: [`TOpenFilesSource`](../../host/type-aliases/TOpenFilesSource.md)

Defined in: [lib/task.ts:2260](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2260)

openFiles 请求来源，默认 host

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/task.ts:2264](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2264)

执行文件的基路径，一般在传入 APP 包时使用，以 .cga 结尾

***

### permissions?

> `optional` **permissions?**: `string`[]

Defined in: [lib/task.ts:2252](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2252)

直接赋予此任务相应权限，有 "root" 权限的应用才能设置

***

### perProgress?

> `optional` **perProgress?**: (`per`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2248](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2248)

返回总加载进度百分比（0 - 1）

#### Parameters

##### per

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### progress?

> `optional` **progress?**: (`loaded`, `total`, `type`, `path`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/task.ts:2246](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2246)

加载进度回调（根据 type 分为不同阶段）

#### Parameters

##### loaded

`number`

##### total

`number`

##### type

`"control"` \| `"app"`

##### path

`string`

#### Returns

`void` \| `Promise`\<`void`\>

lib/task/interfaces/IThread.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / IThread

# Interface: IThread

Defined in: [lib/task.ts:2173](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2173)

## Properties

### end

> **end**: () => `Promise`\<`void`\>

Defined in: [lib/task.ts:2181](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2181)

结束线程

#### Returns

`Promise`\<`void`\>

***

### off

> **off**: (`name`, `handler`) => `void`

Defined in: [lib/task.ts:2177](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2177)

移除事件

#### Parameters

##### name

`"message"`

##### handler

(`e`) => `any`

#### Returns

`void`

***

### on

> **on**: (`name`, `handler`) => `void`

Defined in: [lib/task.ts:2175](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2175)

绑定事件

#### Parameters

##### name

`"message"`

##### handler

(`e`) => `any`

#### Returns

`void`

***

### send

> **send**: (`data`) => `void`

Defined in: [lib/task.ts:2179](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L2179)

发送数据

#### Parameters

##### data

`Record`\<`string`, `any`\>

#### Returns

`void`

lib/task/interfaces/ITrayInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITrayInfo

# Interface: ITrayInfo

Defined in: [lib/task.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L94)

提供给任务栏的托盘快照，icon 已解析为跨任务可用的 URL

## Properties

### icon

> **icon**: `string`

Defined in: [lib/task.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L97)

***

### id

> **id**: `string`

Defined in: [lib/task.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L95)

***

### menu

> **menu**: [`ITrayMenuItem`](ITrayMenuItem.md)[]

Defined in: [lib/task.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L99)

***

### taskId

> **taskId**: `string`

Defined in: [lib/task.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L96)

***

### tip

> **tip**: `string`

Defined in: [lib/task.ts:98](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L98)

lib/task/interfaces/ITrayMenuItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITrayMenuItem

# Interface: ITrayMenuItem

Defined in: [lib/task.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L79)

托盘菜单命令；separator 项只显示分隔线

## Properties

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/task.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L82)

***

### id

> **id**: `string`

Defined in: [lib/task.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L80)

***

### label

> **label**: `string`

Defined in: [lib/task.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L81)

***

### separator?

> `optional` **separator?**: `boolean`

Defined in: [lib/task.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L83)

lib/task/interfaces/ITrayOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / ITrayOptions

# Interface: ITrayOptions

Defined in: [lib/task.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L87)

托盘注册数据；包内图标请用 /package/ 开头的路径

## Properties

### icon

> **icon**: `string`

Defined in: [lib/task.ts:88](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L88)

***

### menu?

> `optional` **menu?**: [`ITrayMenuItem`](ITrayMenuItem.md)[]

Defined in: [lib/task.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L90)

***

### tip?

> `optional` **tip?**: `string`

Defined in: [lib/task.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L89)

lib/task/variables/systemTaskInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/task](../index.md) / systemTaskInfo

# Variable: systemTaskInfo

> **systemTaskInfo**: [`ISystemTaskInfo`](../interfaces/ISystemTaskInfo.md)

Defined in: [lib/task.ts:65](https://github.com/maiyun/clickgo/blob/master/dist/lib/task.ts#L65)

当前注册的系统任务栏

lib/theme/functions/applyMode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / applyMode

# Function: applyMode()

> **applyMode**(`current`, `mode`, `themes?`): `Promise`\<`number`\>

Defined in: [lib/theme.ts:304](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L304)

按系统/亮色/暗色语义应用主题，自动适配独占宿主与 WebOS 多应用宿主

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### mode

[`TThemeMode`](../type-aliases/TThemeMode.md)

主题模式：system（跟随系统）、light 或 dark

### themes?

[`IThemeModeTargets`](../interfaces/IThemeModeTargets.md) = `{}`

应用在亮/暗模式下的目标主题对象或路径（不带 .cgt）；传 null 表示默认无主题包基础皮肤

## Returns

`Promise`\<`number`\>

1 成功，0 路径未找到或无效，-1 文件内容无效，-2 解析失败

lib/theme/functions/clearGlobal.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / clearGlobal

# Function: clearGlobal()

> **clearGlobal**(`current?`): `Promise`\<`void`\>

Defined in: [lib/theme.ts:351](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L351)

清除全局主题；多任务桌面宿主（task-only）下仅允许系统级调用

## Parameters

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

可选调用方；task-only 模式下非 sysId 调用自动降级为清除本任务自定主题

## Returns

`Promise`\<`void`\>

lib/theme/functions/clear.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / clear

# Function: clear()

> **clear**(`taskId`): `Promise`\<`void`\>

Defined in: [lib/theme.ts:235](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L235)

清除一个 task 中所有加载的 theme（只能清除自定）

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要清除的任务 id

## Returns

`Promise`\<`void`\>

lib/theme/functions/initSysId.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / initSysId

# Function: initSysId()

> **initSysId**(`id`): `void`

Defined in: [lib/theme.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L32)

初始化系统级 ID，仅能设置一次

## Parameters

### id

`string`

系统级 ID

## Returns

`void`

lib/theme/functions/load.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / load

# Function: load()

> **load**(`taskId`, `theme?`): `Promise`\<`boolean`\>

Defined in: [lib/theme.ts:158](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L158)

加载 theme 给任务

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

要给某任务 ID 加载主题

### theme?

[`ITheme`](../interfaces/ITheme.md)

ITheme 对象，undefined 代表加载全局的默认主题

## Returns

`Promise`\<`boolean`\>

lib/theme/functions/read.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / read

# Function: read()

> **read**(`blob`): `Promise`\<`false` \| [`ITheme`](../interfaces/ITheme.md)\>

Defined in: [lib/theme.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L112)

cgt 文件 blob 转 IThemePkg 对象，会自动创建 object url，请注意释放

## Parameters

### blob

`Blob`

blob 对象

## Returns

`Promise`\<`false` \| [`ITheme`](../interfaces/ITheme.md)\>

lib/theme/functions/releaseTaskTheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / releaseTaskTheme

# Function: releaseTaskTheme()

> **releaseTaskTheme**(`taskId`): `void`

Defined in: [lib/theme.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L82)

**`Internal`**

任务结束时清理其自动跟随系统亮暗色的主题绑定（框架内部调用）

## Parameters

### taskId

`string`

已结束的任务 ID

## Returns

`void`

lib/theme/functions/remove.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / remove

# Function: remove()

> **remove**(`taskId`, `name`): `Promise`\<`void`\>

Defined in: [lib/theme.ts:208](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L208)

移除当前 task 的 theme（只能移除自定的）

## Parameters

### taskId

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID

### name

`string`

要移除的主题

## Returns

`Promise`\<`void`\>

lib/theme/functions/setGlobal.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / setGlobal

# Function: setGlobal()

> **setGlobal**(`theme`, `current?`): `Promise`\<`number`\>

Defined in: [lib/theme.ts:260](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L260)

将 cgt 主题设置到全局所有任务；多任务桌面宿主（task-only）下普通任务调用自动降级为仅对本任务生效

## Parameters

### theme

`string` \| [`ITheme`](../interfaces/ITheme.md)

主题对象或主题路径（不带 .cgt）

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

如果要读包内对象或由任务调用，则传入当前任务

## Returns

`Promise`\<`number`\>

lib/theme/functions/setMain.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / setMain

# Function: setMain()

> **setMain**(`color?`, `hue?`, `current?`): `void`

Defined in: [lib/theme.ts:386](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L386)

设置主色；独占宿主下作用于全局，多任务桌面宿主（task-only）下普通任务调用仅作用于本任务

## Parameters

### color?

`string`

如 oklch(.7 .2 43)，留空为还原

### hue?

`number`

主色的 hue 值，留空为还原

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

可选调用任务，供 task-only 宿主隔离作用域

## Returns

`void`

lib/theme/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/theme

# lib/theme

## Interfaces

- [ITheme](interfaces/ITheme.md)
- [IThemeConfig](interfaces/IThemeConfig.md)
- [IThemeModeTargets](interfaces/IThemeModeTargets.md)

## Type Aliases

- [TThemeMode](type-aliases/TThemeMode.md)

## Variables

- [global](variables/global.md)

## Functions

- [applyMode](functions/applyMode.md)
- [clear](functions/clear.md)
- [clearGlobal](functions/clearGlobal.md)
- [initSysId](functions/initSysId.md)
- [load](functions/load.md)
- [read](functions/read.md)
- [releaseTaskTheme](functions/releaseTaskTheme.md)
- [remove](functions/remove.md)
- [setGlobal](functions/setGlobal.md)
- [setMain](functions/setMain.md)

lib/theme/interfaces/IThemeConfig.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / IThemeConfig

# Interface: IThemeConfig

Defined in: [lib/theme.ts:475](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L475)

主题文件包的 config

## Properties

### author

> **author**: `string`

Defined in: [lib/theme.ts:479](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L479)

***

### files

> **files**: `string`[]

Defined in: [lib/theme.ts:485](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L485)

将要加载的文件

***

### name

> **name**: `string`

Defined in: [lib/theme.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L476)

***

### style

> **style**: `string`

Defined in: [lib/theme.ts:482](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L482)

不带扩展名，系统会在末尾添加 .css

***

### ver

> **ver**: `number`

Defined in: [lib/theme.ts:477](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L477)

***

### version

> **version**: `string`

Defined in: [lib/theme.ts:478](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L478)

lib/theme/interfaces/ITheme.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / ITheme

# Interface: ITheme

Defined in: [lib/theme.ts:466](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L466)

主题对象

## Properties

### config

> **config**: [`IThemeConfig`](IThemeConfig.md)

Defined in: [lib/theme.ts:469](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L469)

主题对象配置文件

***

### files

> **files**: `Record`\<`string`, `Blob` \| `string`\>

Defined in: [lib/theme.ts:471](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L471)

所有已加载的文件内容

***

### type

> **type**: `"theme"`

Defined in: [lib/theme.ts:467](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L467)

lib/theme/interfaces/IThemeModeTargets.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / IThemeModeTargets

# Interface: IThemeModeTargets

Defined in: [lib/theme.ts:460](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L460)

亮/暗模式对应的目标主题（传 null 表示默认无主题包基础皮肤）

## Properties

### dark?

> `optional` **dark?**: `string` \| [`ITheme`](ITheme.md) \| `null`

Defined in: [lib/theme.ts:462](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L462)

***

### light?

> `optional` **light?**: `string` \| [`ITheme`](ITheme.md) \| `null`

Defined in: [lib/theme.ts:461](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L461)

lib/theme/type-aliases/TThemeMode.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / TThemeMode

# Type Alias: TThemeMode

> **TThemeMode** = `"system"` \| `"light"` \| `"dark"`

Defined in: [lib/theme.ts:457](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L457)

应用主题偏好模式

lib/theme/variables/global.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / global

# Variable: global

> **global**: [`ITheme`](../interfaces/ITheme.md) \| `null` = `null`

Defined in: [lib/theme.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L40)

当前全局主题

lib/tool/enumerations/ESTATE.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / ESTATE

# Enumeration: ESTATE

Defined in: [lib/tool.ts:662](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L662)

状态机状态

## Enumeration Members

### COMMENT

> **COMMENT**: `4`

Defined in: [lib/tool.ts:672](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L672)

注释

***

### NORMAL

> **NORMAL**: `0`

Defined in: [lib/tool.ts:664](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L664)

普通

***

### REG

> **REG**: `3`

Defined in: [lib/tool.ts:670](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L670)

正则

***

### STRING

> **STRING**: `2`

Defined in: [lib/tool.ts:668](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L668)

字符串

***

### WORD

> **WORD**: `1`

Defined in: [lib/tool.ts:666](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L666)

单词

lib/tool/functions/blob2ArrayBuffer.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / blob2ArrayBuffer

# Function: blob2ArrayBuffer()

> **blob2ArrayBuffer**(`blob`): `Promise`\<`ArrayBuffer`\>

Defined in: [lib/tool.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L90)

将 blob 对象转换为 ArrayBuffer

## Parameters

### blob

`Blob`

对象

## Returns

`Promise`\<`ArrayBuffer`\>

lib/tool/functions/blob2DataUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / blob2DataUrl

# Function: blob2DataUrl()

> **blob2DataUrl**(`blob`): `Promise`\<`string`\>

Defined in: [lib/tool.ts:563](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L563)

将 blob 对象转换为 base64 url

## Parameters

### blob

`Blob`

对象

## Returns

`Promise`\<`string`\>

base64 URL

lib/tool/functions/blob2Text.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / blob2Text

# Function: blob2Text()

> **blob2Text**(`blob`): `Promise`\<`string`\>

Defined in: [lib/tool.ts:554](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L554)

将 blob 对象转换为 text

## Parameters

### blob

`Blob`

对象

## Returns

`Promise`\<`string`\>

lib/tool/functions/clone.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / clone

# Function: clone()

> **clone**\<`T`\>(`obj`): `T`

Defined in: [lib/tool.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L117)

完整的克隆一份数组/对象

## Type Parameters

### T

`T`

## Parameters

### obj

`T`

要克隆的对象

## Returns

`T`

克隆后的对象

lib/tool/functions/compareVersion.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / compareVersion

# Function: compareVersion()

> **compareVersion**(`a`, `b`): `0` \| `1` \| `-1` \| `null`

Defined in: [lib/tool/version.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L95)

比较两个语义版本号（与 ClickGo Native 更新器规则一致）

## Parameters

### a

`string`

版本 A

### b

`string`

版本 B

## Returns

`0` \| `1` \| `-1` \| `null`

A > B 返回 1，A < B 返回 -1，相等返回 0；任一格式无效返回 null

lib/tool/functions/compar.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / compar

# Function: compar()

> **compar**(`before`, `after`): `object`

Defined in: [lib/tool.ts:576](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L576)

- 对比老值和新值，看看新值中哪些移除了，哪些新增了

## Parameters

### before

(`string` \| `number`)[]

老值

### after

(`string` \| `number`)[]

新值

## Returns

`object`

### add

> **add**: `Record`\<`string`, `number`\>

### length

> **length**: `object`

#### length.add

> **add**: `number`

#### length.remove

> **remove**: `number`

### remove

> **remove**: `Record`\<`string`, `number`\>

lib/tool/functions/compressor.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / compressor

# Function: compressor()

> **compressor**\<`T`\>(`file`, `options?`): `Promise`\<`false` \| `T`\>

Defined in: [lib/tool.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L61)

压缩图片，质量降档复用同一画布，保留方向校正及等比缩放

## Type Parameters

### T

`T` *extends* `File` \| `Blob`

## Parameters

### file

`T`

图片文件或 Blob；File 输入返回 File，转换格式时同步扩展名和 MIME 类型

### options?

[`ICompressorOptions`](../interfaces/ICompressorOptions.md) = `{}`

压缩参数

## Returns

`Promise`\<`false` \| `T`\>

压缩后的图片；参数无效、加载或编码失败、指定格式不受支持或无法满足大小上限时返回 false

## Example

```ts
const image = await clickgo.tool.compressor(file, {
    'mimeType': 'image/jpeg',
    'maxWidth': 2000,
    'quality': [0.9, 0.6, 0.5],
    'maxSize': 2 * 1024 * 1024,
});
```

lib/tool/functions/createDraft.md
---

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

lib/tool/functions/decodeText.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / decodeText

# Function: decodeText()

> **decodeText**(`data`, `encoding?`): `false` \| [`IDecodedText`](../interfaces/IDecodedText.md)

Defined in: [lib/tool/encoding.ts:79](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L79)

严格解码文本；自动模式按 BOM 识别，否则采用 UTF-8，不猜测传统编码

## Parameters

### data

`ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\>

原始字节，Uint8Array 仅处理其视图范围

### encoding?

[`TTextEncoding`](../type-aliases/TTextEncoding.md)

显式编码；省略时自动识别，显式编码与 BOM 冲突时失败

## Returns

`false` \| [`IDecodedText`](../interfaces/IDecodedText.md)

正文与实际采用的编码/BOM；非法字节、不支持的编码或 UTF-32 BOM 为 false

lib/tool/functions/encodeText.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / encodeText

# Function: encodeText()

> **encodeText**(`text`, `options?`): `false` \| `Uint8Array`\<`ArrayBuffer`\>

Defined in: [lib/tool/encoding.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L121)

将正文无损编码为字节，不自动规范化换行

## Parameters

### text

`string`

正文，不含文件头 BOM；正文自身的 U+FEFF 保留

### options?

[`ITextEncoding`](../interfaces/ITextEncoding.md) = `...`

编码及 BOM；默认 UTF-8 且无 BOM，GB18030 不允许 BOM

## Returns

`false` \| `Uint8Array`\<`ArrayBuffer`\>

新字节数组；非法 UTF-16 代理项、无损编码失败或无效选项为 false，不用替代字符

lib/tool/functions/escapeHTML.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / escapeHTML

# Function: escapeHTML()

> **escapeHTML**(`html`): `string`

Defined in: [lib/tool.ts:297](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L297)

转义 HTML

## Parameters

### html

`string`

HTML 字符

## Returns

`string`

lib/tool/functions/eventsAttrWrap.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / eventsAttrWrap

# Function: eventsAttrWrap()

> **eventsAttrWrap**(`layout`): `string`

Defined in: [lib/tool.ts:207](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L207)

对 layout 的 events 事件进行包裹

## Parameters

### layout

`string`

要包裹的 layout

## Returns

`string`

lib/tool/functions/execCommand.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / execCommand

# Function: execCommand()

> **execCommand**(`ac`): `void`

Defined in: [lib/tool.ts:567](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L567)

## Parameters

### ac

`string`

## Returns

`void`

lib/tool/functions/fetch.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / fetch

# Function: fetch()

> **fetch**(`url`, `init?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/tool.ts:396](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L396)

发起 fetch 请求

## Parameters

### url

`string`

网址

### init?

`RequestInit`

选项

## Returns

`Promise`\<`string` \| `Blob` \| `null`\>

文本或二进制数据，失败时返回 null

lib/tool/functions/formatColor.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / formatColor

# Function: formatColor()

> **formatColor**(`color`): `number`[]

Defined in: [lib/tool.ts:313](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L313)

将 rgb 或 hsl 等颜色转换为数字数组

## Parameters

### color

`string`

颜色字符串

## Returns

`number`[]

lib/tool/functions/formatSecond.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / formatSecond

# Function: formatSecond()

> **formatSecond**(`second`): `string`

Defined in: [lib/tool.ts:588](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L588)

将秒数格式化为 0:0:0 的字符串

## Parameters

### second

`number`

## Returns

`string`

lib/tool/functions/formatTime.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / formatTime

# Function: formatTime()

> **formatTime**(`ts`, `tz?`): `object`

Defined in: [lib/tool.ts:597](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L597)

将日期对象或毫秒级时间戳转换为字符串

## Parameters

### ts

`number` \| `Date`

时间戳或日期对象

### tz?

`number`

传入要显示的时区，小时，如 8，默认以当前客户端时区为准

## Returns

`object`

### date

> **date**: `string`

### time

> **time**: `string`

### zone

> **zone**: `string`

lib/tool/functions/getArray.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getArray

# Function: getArray()

> **getArray**(`param`): `any`[]

Defined in: [lib/tool.ts:289](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L289)

根据参数获取最终的数组型，可传入类似 [1,2,3] 或 1,2,3

## Parameters

### param

`string` \| `any`[]

参数

## Returns

`any`[]

lib/tool/functions/getBoolean.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getBoolean

# Function: getBoolean()

> **getBoolean**(`param`): `boolean`

Defined in: [lib/tool.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L273)

根据参数获取最终的布尔值

## Parameters

### param

`string` \| `number` \| `boolean` \| `undefined`

参数

## Returns

`boolean`

lib/tool/functions/getClassPrototype.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getClassPrototype

# Function: getClassPrototype()

> **getClassPrototype**(`obj`, `over?`, `level?`): [`IClassPrototype`](../interfaces/IClassPrototype.md)

Defined in: [lib/tool.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L82)

获取 class 的所有 method 和 get/set

## Parameters

### obj

`object`

实例化 class 对象

### over?

`string`[] = `[]`

不传入此参数

### level?

`number` = `0`

不传入此参数

## Returns

[`IClassPrototype`](../interfaces/IClassPrototype.md)

lib/tool/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / get

# Function: get()

> **get**(`url`, `init?`, `opt?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/tool.ts:407](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L407)

发起 GET 请求

## Parameters

### url

`string`

网址

### init?

`RequestInit`

选项

### opt?

选项

#### retry?

`number`

重试次数，默认 3 次

## Returns

`Promise`\<`string` \| `Blob` \| `null`\>

文本或二进制数据，失败时返回 null

lib/tool/functions/getMimeByPath.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getMimeByPath

# Function: getMimeByPath()

> **getMimeByPath**(`path`): `object`

Defined in: [lib/tool.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L233)

根据后缀、文件名或路径获取 mime 类型（简单版，完整版请使用 @litert/mime.js）

## Parameters

### path

`string`

后缀、文件名或路径

## Returns

`object`

### ext

> **ext**: `string`

### mime

> **mime**: `string`

lib/tool/functions/getNumber.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getNumber

# Function: getNumber()

> **getNumber**(`param`): `number`

Defined in: [lib/tool.ts:281](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L281)

根据参数获取最终的数字型

## Parameters

### param

`string` \| `number`

参数

## Returns

`number`

lib/tool/functions/getResponseJson.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / getResponseJson

# Function: getResponseJson()

> **getResponseJson**(`url`, `init?`): `Promise`\<`any`\>

Defined in: [lib/tool.ts:433](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L433)

发起 GET 请求并解析 JSON 响应

## Parameters

### url

`string`

网址

### init?

`RequestInit`

选项

## Returns

`Promise`\<`any`\>

JSON 数据，失败时返回 null

lib/tool/functions/hex2rgb.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / hex2rgb

# Function: hex2rgb()

> **hex2rgb**(`hex`): `object`

Defined in: [lib/tool.ts:331](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L331)

hex 转换为 rgba，#27ae60ff, 27ae60 #fff

## Parameters

### hex

`string`

hex 字符串，无所谓带不带 #

## Returns

`object`

### a

> **a**: `number`

### b

> **b**: `number`

### g

> **g**: `number`

### r

> **r**: `number`

### rgb

> **rgb**: `string`

lib/tool/functions/hsl2rgb.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / hsl2rgb

# Function: hsl2rgb()

> **hsl2rgb**(`h`, `s?`, `l?`, `a?`, `decimal?`): `object`

Defined in: [lib/tool.ts:369](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L369)

hsl 字符串转 rgb 数组

## Parameters

### h

`string` \| `number`

h 值或 hsl(x, x, x) 或直接 x,x,x

### s?

`string` \| `number`

s 值

### l?

`string` \| `number`

l 值

### a?

`string` \| `number`

a 值

### decimal?

`boolean` = `false`

是否保留小数

## Returns

`object`

### a

> **a**: `number`

### b

> **b**: `number`

### g

> **g**: `number`

### r

> **r**: `number`

### rgb

> **rgb**: `string`

lib/tool/functions/isEscapeChar.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isEscapeChar

# Function: isEscapeChar()

> **isEscapeChar**(`code`, `index`): `boolean`

Defined in: [lib/tool.ts:657](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L657)

判断字符是否是转义字符

## Parameters

### code

`string`

字符串

### index

`number`

字符在字符串中的位置

## Returns

`boolean`

是否是转义字符

lib/tool/functions/isEscaped.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isEscaped

# Function: isEscaped()

> **isEscaped**(`str`, `pos`): `boolean`

Defined in: [lib/tool.ts:637](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L637)

转义字符检查
检查指定位置的字符是否被转义

## Parameters

### str

`string`

字符串

### pos

`number`

检查位置

## Returns

`boolean`

是否被转义

lib/tool/functions/isFalsy.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isFalsy

# Function: isFalsy()

> **isFalsy**(`val`): `val is TFalsy`

Defined in: [lib/tool.ts:782](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L782)

判断一个值是否是虚假的（为 null/undefined/空字符串/false/0）

## Parameters

### val

`any`

要判断的值

## Returns

`val is TFalsy`

lib/tool/functions/isJson.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isJson

# Function: isJson()

> **isJson**(`value`): `value is TJson`

Defined in: [lib/tool.ts:774](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L774)

判断 JS 值是否符合 JSON 数据约束；字符串按数据值接受，不解析其内容

## Parameters

### value

`unknown`

待检查值；仅接受 null、布尔值、有限数、字符串、连续且无额外属性的数组和普通对象

## Returns

`value is TJson`

符合约束返回 true；循环、访问器、Symbol/非枚举属性或深度超过 64（根为 0）返回 false

lib/tool/functions/isMs.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isMs

# Function: isMs()

> **isMs**(`time`): `boolean`

Defined in: [lib/tool.ts:609](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L609)

是否是毫秒

## Parameters

### time

`number`

要判断的时间戳

## Returns

`boolean`

lib/tool/functions/isNewerVersion.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isNewerVersion

# Function: isNewerVersion()

> **isNewerVersion**(`current`, `candidate`): `boolean` \| `null`

Defined in: [lib/tool/version.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L128)

判断候选版本是否高于当前版本

## Parameters

### current

`string`

当前应用版本

### candidate

`string`

更新清单中的候选版本

## Returns

`boolean` \| `null`

候选版本更高返回 true，相等或更旧返回 false；任一格式无效返回 null

lib/tool/functions/isTruthy.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isTruthy

# Function: isTruthy()

> **isTruthy**(`val`): `val is any`

Defined in: [lib/tool.ts:790](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L790)

判断一个值是否是真实的（不为 null/undefined/空字符串/false/0）

## Parameters

### val

`any`

要判断的值

## Returns

`val is any`

lib/tool/functions/layoutAddTagClassAndReTagName.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / layoutAddTagClassAndReTagName

# Function: layoutAddTagClassAndReTagName()

> **layoutAddTagClassAndReTagName**(`layout`, `retagname`): `string`

Defined in: [lib/tool.ts:180](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L180)

给标签增加 tag-tagname 的 class，同时给标签增加 cg- 前导（仅字符串，不是操作真实 dom）

## Parameters

### layout

`string`

layout

### retagname

`boolean`

是否更改 tagname 为 cg-tagname

## Returns

`string`

lib/tool/functions/layoutClassPrepend.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / layoutClassPrepend

# Function: layoutClassPrepend()

> **layoutClassPrepend**(`layout`, `preps`): `string`

Defined in: [lib/tool.ts:199](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L199)

给 class 增加 scope 的随机前缀，给 id 新增前缀

## Parameters

### layout

`string`

layout

### preps

`string`[]

前置标识符列表，特殊字符串 scope 会被替换为随机前缀

## Returns

`string`

lib/tool/functions/layoutInsertAttr.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / layoutInsertAttr

# Function: layoutInsertAttr()

> **layoutInsertAttr**(`layout`, `insert`, `opt?`): `string`

Defined in: [lib/tool.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L190)

给标签追加 attr，即使 attr 存在也会追加上一个新的（非真实 DOM 操作，仅仅是对字符串进行处理）

## Parameters

### layout

`string`

被追加

### insert

`string`

要追加

### opt?

选项, ignore 忽略的标签，include 包含的标签

#### ignore?

`RegExp`[]

#### include?

`RegExp`[]

## Returns

`string`

lib/tool/functions/loadAssets.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadAssets

# Function: loadAssets()

> **loadAssets**(`urls`, `opt?`): `Promise`\<`boolean`\>

Defined in: [lib/tool.ts:755](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L755)

批量并行加载 JS 和 CSS；JS 按列表顺序执行，CSS 按列表顺序插入

## Parameters

### urls

`string`[]

资源网址，忽略查询参数和哈希后以 .css 结尾的按 CSS 加载，其余按 JS 加载

### opt?

loaded 为单个资源加载完成回调，state 为 1-成功、0-失败

#### loaded?

(`url`, `state`) => `void`

## Returns

`Promise`\<`boolean`\>

全部资源成功返回 true，任一资源失败返回 false；空列表返回 true

lib/tool/functions/loadLink.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadLink

# Function: loadLink()

> **loadLink**(`url`, `pos?`): `Promise`\<`boolean`\>

Defined in: [lib/tool.ts:734](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L734)

加载 css 文件

## Parameters

### url

`string`

css 文件网址

### pos?

`"before"` \| `"after"`

## Returns

`Promise`\<`boolean`\>

加载是否成功

lib/tool/functions/loadLinks.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadLinks

# Function: loadLinks()

> **loadLinks**(`urls`, `opt?`): `Promise`\<`void`\>

Defined in: [lib/tool.ts:743](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L743)

批量加载 css 文件

## Parameters

### urls

`string`[]

css 文件列表

### opt?

选项

#### loaded?

(`url`, `state`) => `void`

## Returns

`Promise`\<`void`\>

lib/tool/functions/loadScript.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadScript

# Function: loadScript()

> **loadScript**(`url`, `ordered?`): `Promise`\<`boolean`\>

Defined in: [lib/tool.ts:712](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L712)

加载脚本

## Parameters

### url

`string`

脚本网址

### ordered?

`boolean` = `false`

是否按插入顺序执行，下载仍并行，默认 false

## Returns

`Promise`\<`boolean`\>

加载是否成功

lib/tool/functions/loadScripts.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadScripts

# Function: loadScripts()

> **loadScripts**(`urls`, `opt?`): `Promise`\<`void`\>

Defined in: [lib/tool.ts:721](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L721)

批量加载 js 文件

## Parameters

### urls

`string`[]

js 文件列表

### opt?

选项

#### loaded?

(`url`, `state`) => `void`

#### ordered?

`boolean`

并行下载并按列表顺序执行，默认 false

## Returns

`Promise`\<`void`\>

lib/tool/functions/loadStyle.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / loadStyle

# Function: loadStyle()

> **loadStyle**(`style`): `void`

Defined in: [lib/tool.ts:765](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L765)

加载 css 字符串

## Parameters

### style

`string`

css 字符串

## Returns

`void`

lib/tool/functions/logicalOr.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / logicalOr

# Function: logicalOr()

> **logicalOr**\<`T`, `T2`\>(`v1`, `v2`): \[`T`\] *extends* \[[`TFalsy`](../type-aliases/TFalsy.md)\] ? `T2` : `T`

Defined in: [lib/tool.ts:799](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L799)

类似 || 运算符的效果

## Type Parameters

### T

`T`

### T2

`T2`

## Parameters

### v1

`T`

比对值

### v2

`T2`

比对值

## Returns

\[`T`\] *extends* \[[`TFalsy`](../type-aliases/TFalsy.md)\] ? `T2` : `T`

lib/tool/functions/match.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / match

# Function: match()

> **match**(`str`, `regs`): `boolean`

Defined in: [lib/tool.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L157)

传入正则进行匹配 str 是否有一项满足

## Parameters

### str

`string`

要检测的字符串

### regs

`RegExp`[]

正则列表

## Returns

`boolean`

lib/tool/functions/nextFrame.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / nextFrame

# Function: nextFrame()

> **nextFrame**(): `Promise`\<`void`\>

Defined in: [lib/tool.ts:132](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L132)

等待浏览器帧

## Returns

`Promise`\<`void`\>

lib/tool/functions/parseArrayString.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseArrayString

# Function: parseArrayString()

> **parseArrayString**(`arrayStr`): `string`[]

Defined in: [lib/tool.ts:647](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L647)

数组字符串解析器
解析数组字符串为各元素组成的字符串数组

## Parameters

### arrayStr

`string`

数组字符串

## Returns

`string`[]

解析后的字符串数组

lib/tool/functions/parseUpdateFeed.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseUpdateFeed

# Function: parseUpdateFeed()

> **parseUpdateFeed**(`json`): [`IUpdateFeed`](../interfaces/IUpdateFeed.md) \| `null`

Defined in: [lib/tool/version.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L138)

校验并规范化标准 ClickGo 更新清单 latest.json

## Parameters

### json

`unknown`

解析后的 JSON 值

## Returns

[`IUpdateFeed`](../interfaces/IUpdateFeed.md) \| `null`

规范化后的更新清单；既无合法 cga.version 也无合法顶层 version 时返回 null

lib/tool/functions/parseUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseUrl

# Function: parseUrl()

> **parseUrl**(`url`): [`IUrl`](../interfaces/IUrl.md)

Defined in: [lib/tool.ts:532](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L532)

传输 url 并解析为 IUrl 对象

## Parameters

### url

`string`

url 字符串

## Returns

[`IUrl`](../interfaces/IUrl.md)

lib/tool/functions/parseVersion.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseVersion

# Function: parseVersion()

> **parseVersion**(`raw`): [`IParsedVersion`](../interfaces/IParsedVersion.md) \| `null`

Defined in: [lib/tool/version.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L67)

解析标准语义版本号（X.Y.Z，支持可选前导 v 与 -prerelease），拒绝前导零与不安全整数

## Parameters

### raw

`string`

原始版本字符串

## Returns

[`IParsedVersion`](../interfaces/IParsedVersion.md) \| `null`

解析结果；格式无效返回 null

lib/tool/functions/post.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / post

# Function: post()

> **post**(`url`, `data`, `init?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/tool.ts:421](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L421)

发起 POST 请求（除 FormData 外都会转换为 JSON 提交）

## Parameters

### url

`string`

网址

### data

`Record`\<`string`, `any`\> \| `FormData`

数据

### init?

`RequestInit`

选项

## Returns

`Promise`\<`string` \| `Blob` \| `null`\>

文本或二进制数据，失败时返回 null

lib/tool/functions/postResponseEventStream.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / postResponseEventStream

# Function: postResponseEventStream()

> **postResponseEventStream**(`url`, `data`, `opts?`): `AbortController`

Defined in: [lib/tool.ts:507](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L507)

发起 JSON POST 请求并消费标准 SSE 事件流
正确透传 opts.init（如自定义 X-Session 头、credentials、外部 signal），支持 WHATWG SSE 多行 data、
event/id/retry 字段及注释心跳帧；响应非 2xx 或非 text/event-stream 时触发 onError（兼容回退 onTimeout）。

## Parameters

### url

`string`

请求地址

### data

`Record`\<`string`, `any`\>

JSON 请求体对象

### opts?

[`IPostEventStreamOptions`](../interfaces/IPostEventStreamOptions.md) = `{}`

流事件与请求选项

## Returns

`AbortController`

返回可随时中止连接的 AbortController

lib/tool/functions/postResponseJson.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / postResponseJson

# Function: postResponseJson()

> **postResponseJson**(`url`, `data`, `init?`): `Promise`\<`any`\>

Defined in: [lib/tool.ts:522](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L522)

发起 POST 请求并解析 JSON 响应

## Parameters

### url

`string`

网址

### data

`Record`\<`string`, `any`\> \| `FormData`

数据

### init?

`RequestInit`

选项

## Returns

`Promise`\<`any`\>

JSON 数据，失败时返回 null

lib/tool/functions/purify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / purify

# Function: purify()

> **purify**(`text`): `string`

Defined in: [lib/tool.ts:148](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L148)

去除 html 的空白符、换行以及注释

## Parameters

### text

`string`

要纯净的字符串

## Returns

`string`

lib/tool/functions/queryParse.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / queryParse

# Function: queryParse()

> **queryParse**(`query`): `Record`\<`string`, `string` \| `string`[]\>

Defined in: [lib/tool.ts:626](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L626)

将 query string 转换为对象

## Parameters

### query

`string`

要转换的字符串

## Returns

`Record`\<`string`, `string` \| `string`[]\>

lib/tool/functions/queryStringify.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / queryStringify

# Function: queryStringify()

> **queryStringify**(`query`, `encode?`): `string`

Defined in: [lib/tool.ts:618](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L618)

将对象转换为 query string

## Parameters

### query

`Record`\<`string`, `any`\>

要转换的对象

### encode?

`boolean` = `true`

是否转义

## Returns

`string`

lib/tool/functions/rand.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / rand

# Function: rand()

> **rand**(`min`, `max`, `prec?`): `number`

Defined in: [lib/tool.ts:243](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L243)

生成范围内的随机数

## Parameters

### min

`number`

>= 最小值

### max

`number`

<= 最大值

### prec?

`number` = `0`

保留几位小数

## Returns

`number`

lib/tool/functions/random.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / random

# Function: random()

> **random**(`length?`, `source?`, `block?`): `string`

Defined in: [lib/tool.ts:265](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L265)

生成随机字符串

## Parameters

### length?

`number` = `8`

长度

### source?

`string` = `RANDOM_LN`

字符源

### block?

`string` = `''`

剔除字符

## Returns

`string`

随机字符串

lib/tool/functions/request.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / request

# Function: request()

> **request**(`url`, `opt`): `Promise`\<`any`\>

Defined in: [lib/tool.ts:386](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L386)

发起一个网络请求，若是返回值是 JSON 则自动解析，否则直接返回字符串

## Parameters

### url

`string`

网址

### opt

[`IRequestOptions`](../interfaces/IRequestOptions.md)

选项

## Returns

`Promise`\<`any`\>

lib/tool/functions/rgb2hex.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / rgb2hex

# Function: rgb2hex()

> **rgb2hex**(`r`, `g?`, `b?`, `a?`): `string`

Defined in: [lib/tool.ts:323](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L323)

将 r, g, b 转换为 hex 字符串，不含 #

## Parameters

### r

`string` \| `number`

r 或 rgb 用 , 分隔的字符串

### g?

`string` \| `number`

可留空，g

### b?

`string` \| `number`

可留空，b

### a?

`string` \| `number`

## Returns

`string`

lib/tool/functions/rgb2hsl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / rgb2hsl

# Function: rgb2hsl()

> **rgb2hsl**(`r`, `g?`, `b?`, `a?`, `decimal?`): `object`

Defined in: [lib/tool.ts:349](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L349)

rgb 字符串转 hsl 数组

## Parameters

### r

`string` \| `number`

r 值或 rgb(x, x, x) 或直接 x,x,x

### g?

`string` \| `number`

g 值

### b?

`string` \| `number`

b 值

### a?

`string` \| `number`

a 值

### decimal?

`boolean` = `false`

是否保留小数

## Returns

`object`

### a

> **a**: `number`

### h

> **h**: `number`

### hsl

> **hsl**: `string`

### l

> **l**: `number`

### s

> **s**: `number`

lib/tool/functions/runIife.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / runIife

# Function: runIife()

> **runIife**(`code`): `any`

Defined in: [lib/tool.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L30)

运行 iife 代码

## Parameters

### code

`string`

iife 代码

## Returns

`any`

模块对象

lib/tool/functions/sizeFormat.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / sizeFormat

# Function: sizeFormat()

> **sizeFormat**(`size`, `spliter?`): `string`

Defined in: [lib/tool.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L99)

将文件大小格式化为带单位的字符串

## Parameters

### size

`number`

文件大小

### spliter?

`string` = `' '`

分隔符

## Returns

`string`

lib/tool/functions/sleepFrame.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / sleepFrame

# Function: sleepFrame()

> **sleepFrame**(`count`): `Promise`\<`void`\>

Defined in: [lib/tool.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L140)

等待浏览器帧

## Parameters

### count

`number`

等待帧数最高 10 帧

## Returns

`Promise`\<`void`\>

lib/tool/functions/sleep.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / sleep

# Function: sleep()

> **sleep**(`ms?`): `Promise`\<`boolean`\>

Defined in: [lib/tool.ts:125](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L125)

等待毫秒

## Parameters

### ms?

`number` = `0`

等待的毫秒，默认 0，最大 30 秒

## Returns

`Promise`\<`boolean`\>

lib/tool/functions/stateMachine.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / stateMachine

# Function: stateMachine()

> **stateMachine**(`code`, `start`, `process`): `void`

Defined in: [lib/tool.ts:682](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L682)

源码分段状态机，单词按 ASCII 字母、数字、_ 和 $ 识别

## Parameters

### code

`string`

待扫描源码，CRLF 和 CR 统一为 LF

### start

`number`

归一化后的起始 UTF-16 索引

### process

(`event`) => `boolean`

片段回调，true 继续、false 停止；位置含首尾，bracket 是共享计数对象

## Returns

`void`

无返回值

lib/tool/functions/stylePrepend.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / stylePrepend

# Function: stylePrepend()

> **stylePrepend**(`style`, `prep?`): `object`

Defined in: [lib/tool.ts:225](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L225)

给 class 前部增加唯一标识符

## Parameters

### style

`string`

样式内容

### prep?

`string` = `''`

给 class、font 等增加前置

## Returns

`object`

### prep

> **prep**: `string`

### style

> **style**: `string`

lib/tool/functions/styleUrl2DataUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / styleUrl2DataUrl

# Function: styleUrl2DataUrl()

> **styleUrl2DataUrl**(`path`, `style`, `files`): `Promise`\<`string`\>

Defined in: [lib/tool.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L167)

将 style 中的 url 转换成 base64 data url

## Parameters

### path

`string`

路径基准或以文件的路径为基准，以 / 结尾

### style

`string`

样式表

### files

`Record`\<`string`, `string` \| `Blob`\> \| ((`path`) => `Promise`\<`string` \| `Blob` \| `null`\>)

在此文件列表或读取器中查找

## Returns

`Promise`\<`string`\>

lib/tool/functions/teleportGlue.md
---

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

lib/tool/functions/unescapeHTML.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / unescapeHTML

# Function: unescapeHTML()

> **unescapeHTML**(`html`): `string`

Defined in: [lib/tool.ts:305](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L305)

还原转义后的 HTML

## Parameters

### html

`string`

已转义的 HTML 字符

## Returns

`string`

lib/tool/functions/urlAtom.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / urlAtom

# Function: urlAtom()

> **urlAtom**(`url`): `string`

Defined in: [lib/tool.ts:546](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L546)

处理 URL 中的 .. / . 等

## Parameters

### url

`string`

## Returns

`string`

lib/tool/functions/urlResolve.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / urlResolve

# Function: urlResolve()

> **urlResolve**(`from`, `to`): `string`

Defined in: [lib/tool.ts:541](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L541)

将相对路径根据基准路径进行转换

## Parameters

### from

`string`

基准路径

### to

`string`

相对路径

## Returns

`string`

lib/tool/functions/weightFormat.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / weightFormat

# Function: weightFormat()

> **weightFormat**(`weight`, `spliter?`): `string`

Defined in: [lib/tool.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L108)

将毫克重量格式化为带单位的字符串

## Parameters

### weight

`number`

毫克重量

### spliter?

`string` = `' '`

分隔符

## Returns

`string`

lib/tool/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/tool

# lib/tool

## Enumerations

- [ESTATE](enumerations/ESTATE.md)

## Interfaces

- [IClassPrototype](interfaces/IClassPrototype.md)
- [ICompressorOptions](interfaces/ICompressorOptions.md)
- [IDecodedText](interfaces/IDecodedText.md)
- [IDraft](interfaces/IDraft.md)
- [IDraftOptions](interfaces/IDraftOptions.md)
- [IEventStreamEndInfo](interfaces/IEventStreamEndInfo.md)
- [IEventStreamError](interfaces/IEventStreamError.md)
- [IEventStreamMessage](interfaces/IEventStreamMessage.md)
- [IParsedVersion](interfaces/IParsedVersion.md)
- [IPostEventStreamOptions](interfaces/IPostEventStreamOptions.md)
- [IRequestOptions](interfaces/IRequestOptions.md)
- [ITextEncoding](interfaces/ITextEncoding.md)
- [IUpdateFeed](interfaces/IUpdateFeed.md)
- [IUpdateFeedCga](interfaces/IUpdateFeedCga.md)
- [IUpdateFeedPlatform](interfaces/IUpdateFeedPlatform.md)
- [IUrl](interfaces/IUrl.md)

## Type Aliases

- [TFalsy](type-aliases/TFalsy.md)
- [TJson](type-aliases/TJson.md)
- [TTextEncoding](type-aliases/TTextEncoding.md)

## Variables

- [lang](variables/lang.md)
- [RANDOM\_L](variables/RANDOM_L.md)
- [RANDOM\_LN](variables/RANDOM_LN.md)
- [RANDOM\_LU](variables/RANDOM_LU.md)
- [RANDOM\_LUN](variables/RANDOM_LUN.md)
- [RANDOM\_LUNS](variables/RANDOM_LUNS.md)
- [RANDOM\_N](variables/RANDOM_N.md)
- [RANDOM\_U](variables/RANDOM_U.md)
- [RANDOM\_UN](variables/RANDOM_UN.md)
- [RANDOM\_V](variables/RANDOM_V.md)

## Functions

- [blob2ArrayBuffer](functions/blob2ArrayBuffer.md)
- [blob2DataUrl](functions/blob2DataUrl.md)
- [blob2Text](functions/blob2Text.md)
- [clone](functions/clone.md)
- [compar](functions/compar.md)
- [compareVersion](functions/compareVersion.md)
- [compressor](functions/compressor.md)
- [createDraft](functions/createDraft.md)
- [decodeText](functions/decodeText.md)
- [encodeText](functions/encodeText.md)
- [escapeHTML](functions/escapeHTML.md)
- [eventsAttrWrap](functions/eventsAttrWrap.md)
- [execCommand](functions/execCommand.md)
- [fetch](functions/fetch.md)
- [formatColor](functions/formatColor.md)
- [formatSecond](functions/formatSecond.md)
- [formatTime](functions/formatTime.md)
- [get](functions/get.md)
- [getArray](functions/getArray.md)
- [getBoolean](functions/getBoolean.md)
- [getClassPrototype](functions/getClassPrototype.md)
- [getMimeByPath](functions/getMimeByPath.md)
- [getNumber](functions/getNumber.md)
- [getResponseJson](functions/getResponseJson.md)
- [hex2rgb](functions/hex2rgb.md)
- [hsl2rgb](functions/hsl2rgb.md)
- [isEscapeChar](functions/isEscapeChar.md)
- [isEscaped](functions/isEscaped.md)
- [isFalsy](functions/isFalsy.md)
- [isJson](functions/isJson.md)
- [isMs](functions/isMs.md)
- [isNewerVersion](functions/isNewerVersion.md)
- [isTruthy](functions/isTruthy.md)
- [layoutAddTagClassAndReTagName](functions/layoutAddTagClassAndReTagName.md)
- [layoutClassPrepend](functions/layoutClassPrepend.md)
- [layoutInsertAttr](functions/layoutInsertAttr.md)
- [loadAssets](functions/loadAssets.md)
- [loadLink](functions/loadLink.md)
- [loadLinks](functions/loadLinks.md)
- [loadScript](functions/loadScript.md)
- [loadScripts](functions/loadScripts.md)
- [loadStyle](functions/loadStyle.md)
- [logicalOr](functions/logicalOr.md)
- [match](functions/match.md)
- [nextFrame](functions/nextFrame.md)
- [parseArrayString](functions/parseArrayString.md)
- [parseUpdateFeed](functions/parseUpdateFeed.md)
- [parseUrl](functions/parseUrl.md)
- [parseVersion](functions/parseVersion.md)
- [post](functions/post.md)
- [postResponseEventStream](functions/postResponseEventStream.md)
- [postResponseJson](functions/postResponseJson.md)
- [purify](functions/purify.md)
- [queryParse](functions/queryParse.md)
- [queryStringify](functions/queryStringify.md)
- [rand](functions/rand.md)
- [random](functions/random.md)
- [request](functions/request.md)
- [rgb2hex](functions/rgb2hex.md)
- [rgb2hsl](functions/rgb2hsl.md)
- [runIife](functions/runIife.md)
- [sizeFormat](functions/sizeFormat.md)
- [sleep](functions/sleep.md)
- [sleepFrame](functions/sleepFrame.md)
- [stateMachine](functions/stateMachine.md)
- [stylePrepend](functions/stylePrepend.md)
- [styleUrl2DataUrl](functions/styleUrl2DataUrl.md)
- [teleportGlue](functions/teleportGlue.md)
- [unescapeHTML](functions/unescapeHTML.md)
- [urlAtom](functions/urlAtom.md)
- [urlResolve](functions/urlResolve.md)
- [weightFormat](functions/weightFormat.md)

lib/tool/interfaces/IClassPrototype.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IClassPrototype

# Interface: IClassPrototype

Defined in: [lib/tool.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L66)

类原型信息

## Properties

### access

> **access**: `Record`\<`string`, \{ `get`: `any`; `set`: `any`; \}\>

Defined in: [lib/tool.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L70)

访问器列表，key 为属性名，value 为包含 get 和 set 的对象，例如：{'prop1': { 'get': function() { ... }, 'set': function(v) { ... } }}

***

### method

> **method**: `Record`\<`string`, `any`\>

Defined in: [lib/tool.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L68)

方法列表，key 为方法名，value 为函数体，例如：{'method1': function() { ... }}

lib/tool/interfaces/ICompressorOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / ICompressorOptions

# Interface: ICompressorOptions

Defined in: [lib/tool.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L35)

图片压缩参数，未指定大小上限时仅使用第一档质量

## Properties

### maxHeight?

> `optional` **maxHeight?**: `number`

Defined in: [lib/tool.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L39)

最高高度，默认无限

***

### maxSize?

> `optional` **maxSize?**: `number`

Defined in: [lib/tool.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L45)

文件大小上限，单位字节，须为正有限数；各档都超限时返回 false，不再额外缩小尺寸或降质

***

### maxWidth?

> `optional` **maxWidth?**: `number`

Defined in: [lib/tool.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L37)

最大宽度，默认无限

***

### mimeType?

> `optional` **mimeType?**: `"auto"` \| `"image/jpeg"` \| `"image/png"` \| `"image/webp"`

Defined in: [lib/tool.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L43)

输出格式，默认 auto 保留压缩器的自动选择；JPEG 的透明区域填白

***

### quality?

> `optional` **quality?**: `number` \| readonly `number`[]

Defined in: [lib/tool.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L41)

编码质量，取值 0 至 1，默认 0.8；数组按顺序尝试，仅 JPEG/WebP 支持调节质量

lib/tool/interfaces/IDecodedText.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IDecodedText

# Interface: IDecodedText

Defined in: [lib/tool/encoding.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L19)

严格解码结果，BOM 不计入正文

## Extends

- [`ITextEncoding`](ITextEncoding.md)

## Properties

### bom

> **bom**: `boolean`

Defined in: [lib/tool/encoding.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L15)

#### Inherited from

[`ITextEncoding`](ITextEncoding.md).[`bom`](ITextEncoding.md#bom)

***

### encoding

> **encoding**: [`TTextEncoding`](../type-aliases/TTextEncoding.md)

Defined in: [lib/tool/encoding.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L14)

#### Inherited from

[`ITextEncoding`](ITextEncoding.md).[`encoding`](ITextEncoding.md#encoding)

***

### text

> **text**: `string`

Defined in: [lib/tool/encoding.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L20)

lib/tool/interfaces/IDraft.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IDraft

# Interface: IDraft\<T\>

Defined in: [lib/tool/draft.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L20)

草稿对象（所有可变状态位于自身属性，兼容 ClickGo 窗体 clone 与 Vue 响应式）

## Type Parameters

### T

`T`

## Properties

### commit

> **commit**: (`this`, `value?`) => `T`

Defined in: [lib/tool/draft.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L36)

提交保存成功后同步基准快照（省略参数时以当前 data 为准）

#### Parameters

##### this

`IDraft`\<`T`\>

##### value?

`T`

#### Returns

`T`

***

### data

> **data**: `T`

Defined in: [lib/tool/draft.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L22)

当前可编辑数据，可直接绑定到控件 v-model

***

### discard

> **discard**: (`this`) => `T`

Defined in: [lib/tool/draft.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L34)

一键放弃未保存改动，将 data 恢复为基准快照的独立副本

#### Parameters

##### this

`IDraft`\<`T`\>

#### Returns

`T`

***

### equals?

> `optional` **equals?**: (`current`, `snapshot`) => `boolean`

Defined in: [lib/tool/draft.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L28)

可选自定义相等判定函数

#### Parameters

##### current

`T`

##### snapshot

`T`

#### Returns

`boolean`

***

### ignore

> **ignore**: `string`[]

Defined in: [lib/tool/draft.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L26)

顶层忽略比对的键列表

***

### init

> **init**: (`this`, `value`) => `T`

Defined in: [lib/tool/draft.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L30)

用指定数据重置当前值与基准快照（常用于接口加载完成后回填）

#### Parameters

##### this

`IDraft`\<`T`\>

##### value

`T`

#### Returns

`T`

***

### isDirty

> **isDirty**: (`this`, `current?`) => `boolean`

Defined in: [lib/tool/draft.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L32)

判断当前值（或传入值）相对基准快照是否存在未保存改动

#### Parameters

##### this

`IDraft`\<`T`\>

##### current?

`T`

#### Returns

`boolean`

***

### snapshot

> **snapshot**: `T`

Defined in: [lib/tool/draft.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L24)

最近一次初始化或保存后的基准快照

lib/tool/interfaces/IDraftOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IDraftOptions

# Interface: IDraftOptions\<T\>

Defined in: [lib/tool/draft.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L12)

草稿比对选项

## Type Parameters

### T

`T`

## Properties

### equals?

> `optional` **equals?**: (`current`, `snapshot`) => `boolean`

Defined in: [lib/tool/draft.ts:16](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L16)

自定义相等判定，返回 true 表示与快照一致（未改动）

#### Parameters

##### current

`T`

##### snapshot

`T`

#### Returns

`boolean`

***

### ignore?

> `optional` **ignore?**: readonly keyof `T` & `string`[]

Defined in: [lib/tool/draft.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L14)

顶层对象中不计入脏状态的字段名（如界面临时筛选/展开状态）

lib/tool/interfaces/IEventStreamEndInfo.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamEndInfo

# Interface: IEventStreamEndInfo

Defined in: [lib/tool.ts:466](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L466)

SSE 流结束信息

## Properties

### aborted

> **aborted**: `boolean`

Defined in: [lib/tool.ts:468](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L468)

是否由调用方主动调用 AbortController.abort() 中止

***

### lastEventId

> **lastEventId**: `string`

Defined in: [lib/tool.ts:470](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L470)

流期间收到的最后一条有效事件 ID

lib/tool/interfaces/IEventStreamError.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamError

# Interface: IEventStreamError

Defined in: [lib/tool.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L452)

SSE 请求失败或返回非流式响应时的错误详情

## Properties

### body?

> `optional` **body?**: `string`

Defined in: [lib/tool.ts:458](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L458)

响应文本正文（如有）

***

### contentType

> **contentType**: `string`

Defined in: [lib/tool.ts:456](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L456)

响应 Content-Type 头部

***

### error?

> `optional` **error?**: `unknown`

Defined in: [lib/tool.ts:462](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L462)

原始网络或读取异常（如有）

***

### json?

> `optional` **json?**: `unknown`

Defined in: [lib/tool.ts:460](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L460)

响应正文为合法 JSON 时的解析结果（如业务鉴权错误对象）

***

### status

> **status**: `number`

Defined in: [lib/tool.ts:454](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L454)

HTTP 状态码，网络层异常时为 0

lib/tool/interfaces/IEventStreamMessage.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamMessage

# Interface: IEventStreamMessage

Defined in: [lib/tool.ts:438](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L438)

标准 SSE 帧结构（遵循 WHATWG Server-Sent Events 协议）

## Properties

### data

> **data**: `string`

Defined in: [lib/tool.ts:442](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L442)

拼接后的原始 data 文本（多行 data: 以换行连接）

***

### event

> **event**: `string`

Defined in: [lib/tool.ts:440](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L440)

事件名（对应 event: 字段，未声明时默认 'message'）

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/tool.ts:446](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L446)

事件 ID（对应 id: 字段，用于断线续传）

***

### json?

> `optional` **json?**: `unknown`

Defined in: [lib/tool.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L444)

data 为合法 JSON 时的解析结果，非 JSON 为 undefined

***

### retry?

> `optional` **retry?**: `number`

Defined in: [lib/tool.ts:448](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L448)

服务端建议重连毫秒数（对应 retry: 字段）

lib/tool/interfaces/IParsedVersion.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IParsedVersion

# Interface: IParsedVersion

Defined in: [lib/tool/version.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L22)

解析后的语义版本号

## Properties

### major

> **major**: `number`

Defined in: [lib/tool/version.ts:23](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L23)

***

### minor

> **minor**: `number`

Defined in: [lib/tool/version.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L24)

***

### patch

> **patch**: `number`

Defined in: [lib/tool/version.ts:25](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L25)

***

### prerelease

> **prerelease**: `string`

Defined in: [lib/tool/version.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L26)

lib/tool/interfaces/IPostEventStreamOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IPostEventStreamOptions

# Interface: IPostEventStreamOptions

Defined in: [lib/tool.ts:474](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L474)

postResponseEventStream 选项

## Properties

### init?

> `optional` **init?**: `RequestInit`

Defined in: [lib/tool.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L476)

透传给 fetch 的附加选项（如 headers、credentials、signal）；自定义 headers 会与默认 JSON/SSE 头合并

***

### onData?

> `optional` **onData?**: (`chunk`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:491](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L491)

兼容旧协议：文本数据增量回调

#### Parameters

##### chunk

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnd?

> `optional` **onEnd?**: (`info?`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:493](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L493)

结束事件回调，流自然结束、主动中止或异常均会回调

#### Parameters

##### info?

[`IEventStreamEndInfo`](IEventStreamEndInfo.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError?

> `optional` **onError?**: (`err`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:482](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L482)

非 2xx 或非 text/event-stream 响应、以及网络/读取异常时回调（主动 abort 不触发）

#### Parameters

##### err

[`IEventStreamError`](IEventStreamError.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEvent?

> `optional` **onEvent?**: (`ev`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:480](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L480)

通用标准 SSE 帧回调（每次收到完整事件帧时触发，自动忽略注释心跳行）

#### Parameters

##### ev

[`IEventStreamMessage`](IEventStreamMessage.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onInit?

> `optional` **onInit?**: (`data`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:484](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L484)

兼容旧协议：初始化回调（data 为含 init 字段的 JSON 时触发）

#### Parameters

##### data

###### name

`string`

chat name

###### uid

`string`

chat uid

#### Returns

`void` \| `Promise`\<`void`\>

***

### onStart?

> `optional` **onStart?**: (`res?`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:478](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L478)

连接成功建立且响应为 2xx text/event-stream 时回调

#### Parameters

##### res?

`Response`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTimeout?

> `optional` **onTimeout?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:495](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L495)

连接失败（onStart 前调用，未提供 onError 时非 SSE/非 2xx 也会回退触发）

#### Returns

`void` \| `Promise`\<`void`\>

lib/tool/interfaces/IRequestOptions.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IRequestOptions

# Interface: IRequestOptions

Defined in: [lib/tool.ts:924](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L924)

请求选项

## Properties

### body?

> `optional` **body?**: `FormData`

Defined in: [lib/tool.ts:927](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L927)

***

### credentials?

> `optional` **credentials?**: `boolean`

Defined in: [lib/tool.ts:925](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L925)

***

### end?

> `optional` **end?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:936](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L936)

#### Returns

`void` \| `Promise`\<`void`\>

***

### error?

> `optional` **error?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:939](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L939)

#### Returns

`void` \| `Promise`\<`void`\>

***

### headers?

> `optional` **headers?**: `HeadersInit`

Defined in: [lib/tool.ts:930](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L930)

***

### load?

> `optional` **load?**: (`res`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:938](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L938)

#### Parameters

##### res

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### method?

> `optional` **method?**: `"GET"` \| `"POST"`

Defined in: [lib/tool.ts:926](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L926)

***

### progress?

> `optional` **progress?**: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:937](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L937)

#### Parameters

##### loaded

`number`

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### responseType?

> `optional` **responseType?**: `XMLHttpRequestResponseType`

Defined in: [lib/tool.ts:929](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L929)

***

### start?

> `optional` **start?**: (`total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:935](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L935)

#### Parameters

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/tool.ts:928](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L928)

***

### uploadEnd?

> `optional` **uploadEnd?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:934](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L934)

#### Returns

`void` \| `Promise`\<`void`\>

***

### uploadProgress?

> `optional` **uploadProgress?**: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:933](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L933)

#### Parameters

##### loaded

`number`

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### uploadStart?

> `optional` **uploadStart?**: (`total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:932](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L932)

#### Parameters

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

lib/tool/interfaces/ITextEncoding.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / ITextEncoding

# Interface: ITextEncoding

Defined in: [lib/tool/encoding.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L13)

文本保存编码及是否保留文件头 BOM

## Extended by

- [`IDecodedText`](IDecodedText.md)

## Properties

### bom

> **bom**: `boolean`

Defined in: [lib/tool/encoding.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L15)

***

### encoding

> **encoding**: [`TTextEncoding`](../type-aliases/TTextEncoding.md)

Defined in: [lib/tool/encoding.ts:14](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L14)

lib/tool/interfaces/IUpdateFeedCga.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IUpdateFeedCga

# Interface: IUpdateFeedCga

Defined in: [lib/tool/version.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L36)

标准 latest.json 中 .cga 热更新条目

## Properties

### notes?

> `optional` **notes?**: `string`

Defined in: [lib/tool/version.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L40)

***

### sha256

> **sha256**: `string`

Defined in: [lib/tool/version.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L39)

***

### url

> **url**: `string`

Defined in: [lib/tool/version.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L38)

***

### version

> **version**: `string`

Defined in: [lib/tool/version.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L37)

lib/tool/interfaces/IUpdateFeed.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IUpdateFeed

# Interface: IUpdateFeed

Defined in: [lib/tool/version.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L44)

标准 ClickGo 更新清单 latest.json（独立网页、Native 与 WebOS 共用）

## Properties

### cga?

> `optional` **cga?**: [`IUpdateFeedCga`](IUpdateFeedCga.md)

Defined in: [lib/tool/version.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L48)

***

### notes?

> `optional` **notes?**: `string`

Defined in: [lib/tool/version.ts:46](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L46)

***

### platforms?

> `optional` **platforms?**: `Record`\<`string`, [`IUpdateFeedPlatform`](IUpdateFeedPlatform.md)\>

Defined in: [lib/tool/version.ts:47](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L47)

***

### version?

> `optional` **version?**: `string`

Defined in: [lib/tool/version.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L45)

lib/tool/interfaces/IUpdateFeedPlatform.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IUpdateFeedPlatform

# Interface: IUpdateFeedPlatform

Defined in: [lib/tool/version.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L30)

标准 latest.json 中单平台安装包条目

## Properties

### sha256

> **sha256**: `string`

Defined in: [lib/tool/version.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L32)

***

### url

> **url**: `string`

Defined in: [lib/tool/version.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L31)

lib/tool/interfaces/IUrl.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IUrl

# Interface: IUrl

Defined in: [lib/tool.ts:909](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L909)

网址对象

## Properties

### auth

> **auth**: `string` \| `null`

Defined in: [lib/tool.ts:910](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L910)

***

### hash

> **hash**: `string` \| `null`

Defined in: [lib/tool.ts:911](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L911)

***

### host

> **host**: `string` \| `null`

Defined in: [lib/tool.ts:912](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L912)

***

### hostname

> **hostname**: `string` \| `null`

Defined in: [lib/tool.ts:913](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L913)

***

### pass

> **pass**: `string` \| `null`

Defined in: [lib/tool.ts:914](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L914)

***

### path

> **path**: `string` \| `null`

Defined in: [lib/tool.ts:915](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L915)

***

### pathname

> **pathname**: `string`

Defined in: [lib/tool.ts:916](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L916)

***

### port

> **port**: `string` \| `null`

Defined in: [lib/tool.ts:918](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L918)

***

### protocol

> **protocol**: `string` \| `null`

Defined in: [lib/tool.ts:917](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L917)

***

### query

> **query**: `string` \| `null`

Defined in: [lib/tool.ts:919](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L919)

***

### user

> **user**: `string` \| `null`

Defined in: [lib/tool.ts:920](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L920)

lib/tool/type-aliases/TFalsy.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / TFalsy

# Type Alias: TFalsy

> **TFalsy** = `false` \| `""` \| `0` \| `null` \| `undefined` \| *typeof* `NaN`

Defined in: [lib/tool.ts:946](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L946)

虚假值类型

lib/tool/type-aliases/TJson.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / TJson

# Type Alias: TJson

> **TJson** = `null` \| `boolean` \| `number` \| `string` \| `TJson`[] \| \{\[`key`: `string`\]: `TJson`; \}

Defined in: [lib/tool.ts:943](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L943)

JSON 数据值，不包含 undefined、BigInt、函数和非有限数

lib/tool/type-aliases/TTextEncoding.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / TTextEncoding

# Type Alias: TTextEncoding

> **TTextEncoding** = `"utf-8"` \| `"utf-16le"` \| `"utf-16be"` \| `"gb18030"`

Defined in: [lib/tool/encoding.ts:10](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/encoding.ts#L10)

共享文本编码；GB18030 不使用 BOM

lib/tool/variables/lang.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / lang

# Variable: lang

> `const` **lang**: `object`

Defined in: [lib/tool.ts:804](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L804)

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

lib/tool/variables/RANDOM_L.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_L

# Variable: RANDOM\_L

> `const` **RANDOM\_L**: `"abcdefghijklmnopqrstuvwxyz"` = `'abcdefghijklmnopqrstuvwxyz'`

Defined in: [lib/tool.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L249)

lib/tool/variables/RANDOM_LN.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_LN

# Variable: RANDOM\_LN

> `const` **RANDOM\_LN**: `string`

Defined in: [lib/tool.ts:252](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L252)

lib/tool/variables/RANDOM_LU.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_LU

# Variable: RANDOM\_LU

> `const` **RANDOM\_LU**: `string`

Defined in: [lib/tool.ts:253](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L253)

lib/tool/variables/RANDOM_LUN.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_LUN

# Variable: RANDOM\_LUN

> `const` **RANDOM\_LUN**: `string`

Defined in: [lib/tool.ts:254](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L254)

lib/tool/variables/RANDOM_LUNS.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_LUNS

# Variable: RANDOM\_LUNS

> `const` **RANDOM\_LUNS**: `string`

Defined in: [lib/tool.ts:256](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L256)

lib/tool/variables/RANDOM_N.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_N

# Variable: RANDOM\_N

> `const` **RANDOM\_N**: `"0123456789"` = `'0123456789'`

Defined in: [lib/tool.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L247)

lib/tool/variables/RANDOM_U.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_U

# Variable: RANDOM\_U

> `const` **RANDOM\_U**: `"ABCDEFGHIJKLMNOPQRSTUVWXYZ"` = `'ABCDEFGHIJKLMNOPQRSTUVWXYZ'`

Defined in: [lib/tool.ts:248](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L248)

lib/tool/variables/RANDOM_UN.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_UN

# Variable: RANDOM\_UN

> `const` **RANDOM\_UN**: `string`

Defined in: [lib/tool.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L251)

lib/tool/variables/RANDOM_V.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / RANDOM\_V

# Variable: RANDOM\_V

> `const` **RANDOM\_V**: `"ACEFGHJKLMNPRSTWXY34567"` = `'ACEFGHJKLMNPRSTWXY34567'`

Defined in: [lib/tool.ts:255](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L255)

lib/zip/classes/Zip.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / Zip

# Class: Zip

Defined in: [lib/zip.ts:5](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L5)

## Constructors

### Constructor

> **new Zip**(`zip`): `Zip`

Defined in: [lib/zip.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L13)

#### Parameters

##### zip

`JSZip`

#### Returns

`Zip`

## Methods

### cd()

> **cd**(`dir`): `string`

Defined in: [lib/zip.ts:322](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L322)

进入一个目录（不存在也能进入，需要自行判断）
返回进入后的路径值

#### Parameters

##### dir

`string`

相对路径或绝对路径

#### Returns

`string`

***

### generate()

> **generate**\<`T`\>(`options?`): `Promise`\<[`IZipOutputByType`](../interfaces/IZipOutputByType.md)\[`T`\]\>

Defined in: [lib/zip.ts:334](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L334)

打包 zip

#### Type Parameters

##### T

`T` *extends* keyof [`IZipOutputByType`](../interfaces/IZipOutputByType.md)

#### Parameters

##### options?

选项

###### level?

`number`

###### onUpdate?

(`percent`, `currentFile`) => `void`

###### type?

`T`

#### Returns

`Promise`\<[`IZipOutputByType`](../interfaces/IZipOutputByType.md)\[`T`\]\>

***

### getContent()

读取完整文件

#### Param

文件路径

#### Param

返回类型

#### Call Signature

> **getContent**(`path`): `Promise`\<`string` \| `null`\>

Defined in: [lib/zip.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L18)

##### Parameters

###### path

`string`

##### Returns

`Promise`\<`string` \| `null`\>

#### Call Signature

> **getContent**\<`T`\>(`path`, `type`): `Promise`\<[`IZipOutputByType`](../interfaces/IZipOutputByType.md)\[`T`\] \| `null`\>

Defined in: [lib/zip.ts:19](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L19)

##### Type Parameters

###### T

`T` *extends* keyof [`IZipOutputByType`](../interfaces/IZipOutputByType.md)

##### Parameters

###### path

`string`

###### type

`T`

##### Returns

`Promise`\<[`IZipOutputByType`](../interfaces/IZipOutputByType.md)\[`T`\] \| `null`\>

***

### getList()

> **getList**(): `Promise`\<`Record`\<`string`, `string` \| `Blob`\>\>

Defined in: [lib/zip.ts:359](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L359)

获取 path 和 string/Blob 对应的文件列表

#### Returns

`Promise`\<`Record`\<`string`, `string` \| `Blob`\>\>

***

### isDir()

> **isDir**(`path`): `false` \| [`IZipStats`](../interfaces/IZipStats.md)

Defined in: [lib/zip.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L131)

判断是否是目录或目录是否存在，是的话返回 stats

#### Parameters

##### path

`string`

判断路径

#### Returns

`false` \| [`IZipStats`](../interfaces/IZipStats.md)

***

### isFile()

> **isFile**(`path`): `false` \| [`IZipStats`](../interfaces/IZipStats.md)

Defined in: [lib/zip.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L143)

判断是否是文件或文件是否存在，是的话返回 stats

#### Parameters

##### path

`string`

判断路径

#### Returns

`false` \| [`IZipStats`](../interfaces/IZipStats.md)

***

### putContent()

> **putContent**\<`T`\>(`path`, `data`, `options?`): `void`

Defined in: [lib/zip.ts:47](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L47)

写入文件内容

#### Type Parameters

##### T

`T` *extends* keyof [`IZipInputByType`](../interfaces/IZipInputByType.md)

#### Parameters

##### path

`string`

文件路径

##### data

[`IZipInputByType`](../interfaces/IZipInputByType.md)\[`T`\]

要写入的内容

##### options?

选项

###### base64?

`boolean`

###### binary?

`boolean`

###### date?

`Date`

#### Returns

`void`

***

### pwd()

> **pwd**(): `string`

Defined in: [lib/zip.ts:313](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L313)

获取当前目录，末尾不带 /

#### Returns

`string`

string

***

### readDir()

获取文件夹下文件列表

#### Param

文件夹路径

#### Param

选项

#### Call Signature

> **readDir**(`path?`, `opt?`): [`IZipItem`](../interfaces/IZipItem.md)[]

Defined in: [lib/zip.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L152)

读取目录，hasChildren: false, hasDir: true, pathAsKey: false

##### Parameters

###### path?

`string`

###### opt?

###### hasChildren?

`boolean`

###### hasDir?

`boolean`

###### pathAsKey?

`false`

##### Returns

[`IZipItem`](../interfaces/IZipItem.md)[]

#### Call Signature

> **readDir**(`path?`, `opt?`): `Record`\<`string`, [`IZipItem`](../interfaces/IZipItem.md)\>

Defined in: [lib/zip.ts:153](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L153)

读取目录，hasChildren: false, hasDir: true, pathAsKey: false

##### Parameters

###### path?

`string`

###### opt?

###### hasChildren?

`boolean`

###### hasDir?

`boolean`

###### pathAsKey

`true`

##### Returns

`Record`\<`string`, [`IZipItem`](../interfaces/IZipItem.md)\>

***

### stats()

> **stats**(`path`): [`IZipStats`](../interfaces/IZipStats.md) \| `null`

Defined in: [lib/zip.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L71)

获取对象是否存在，存在则返回 stats 对象，否则返回 null

#### Parameters

##### path

`string`

对象路径

#### Returns

[`IZipStats`](../interfaces/IZipStats.md) \| `null`

***

### unlink()

> **unlink**(`path`): `void`

Defined in: [lib/zip.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L61)

删除一个文件/文件夹（深度删除）

#### Parameters

##### path

`string`

要删除的文件路径

#### Returns

`void`

lib/zip/functions/get.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / get

# Function: get()

> **get**(`data?`): `Promise`\<[`Zip`](../classes/Zip.md) \| `null`\>

Defined in: [lib/zip.ts:414](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L414)

获取 zip 对象

## Parameters

### data?

[`TZipInputFileFormat`](../type-aliases/TZipInputFileFormat.md)

对象数据

## Returns

`Promise`\<[`Zip`](../classes/Zip.md) \| `null`\>

lib/zip/index.md
---

[**Documents for clickgo**](../../index.md)

***

[Documents for clickgo](../../index.md) / lib/zip

# lib/zip

## Classes

- [Zip](classes/Zip.md)

## Interfaces

- [IZipInputByType](interfaces/IZipInputByType.md)
- [IZipItem](interfaces/IZipItem.md)
- [IZipMetadata](interfaces/IZipMetadata.md)
- [IZipOutputByType](interfaces/IZipOutputByType.md)
- [IZipStats](interfaces/IZipStats.md)

## Type Aliases

- [TZipInputFileFormat](type-aliases/TZipInputFileFormat.md)
- [TZipInputType](type-aliases/TZipInputType.md)
- [TZipOutputType](type-aliases/TZipOutputType.md)

## Functions

- [get](functions/get.md)

lib/zip/interfaces/IZipInputByType.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / IZipInputByType

# Interface: IZipInputByType

Defined in: [lib/zip.ts:458](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L458)

## Properties

### array

> **array**: `number`[]

Defined in: [lib/zip.ts:461](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L461)

***

### arraybuffer

> **arraybuffer**: `ArrayBuffer`

Defined in: [lib/zip.ts:463](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L463)

***

### base64

> **base64**: `string`

Defined in: [lib/zip.ts:459](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L459)

***

### blob

> **blob**: `Blob`

Defined in: [lib/zip.ts:464](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L464)

***

### string

> **string**: `string`

Defined in: [lib/zip.ts:460](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L460)

***

### uint8array

> **uint8array**: `Uint8Array`

Defined in: [lib/zip.ts:462](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L462)

lib/zip/interfaces/IZipItem.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / IZipItem

# Interface: IZipItem

Defined in: [lib/zip.ts:429](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L429)

## Properties

### compressedSize

> **compressedSize**: `number`

Defined in: [lib/zip.ts:431](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L431)

***

### date

> **date**: `Date`

Defined in: [lib/zip.ts:433](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L433)

***

### isDirectory

> **isDirectory**: `boolean`

Defined in: [lib/zip.ts:435](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L435)

***

### isFile

> **isFile**: `boolean`

Defined in: [lib/zip.ts:434](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L434)

***

### name

> **name**: `string`

Defined in: [lib/zip.ts:430](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L430)

***

### path

> **path**: `string`

Defined in: [lib/zip.ts:436](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L436)

***

### uncompressedSize

> **uncompressedSize**: `number`

Defined in: [lib/zip.ts:432](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L432)

lib/zip/interfaces/IZipMetadata.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / IZipMetadata

# Interface: IZipMetadata

Defined in: [lib/zip.ts:471](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L471)

## Properties

### currentFile

> **currentFile**: `string` \| `null`

Defined in: [lib/zip.ts:473](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L473)

***

### percent

> **percent**: `number`

Defined in: [lib/zip.ts:472](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L472)

lib/zip/interfaces/IZipOutputByType.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / IZipOutputByType

# Interface: IZipOutputByType

Defined in: [lib/zip.ts:447](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L447)

## Properties

### array

> **array**: `number`[]

Defined in: [lib/zip.ts:450](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L450)

***

### arraybuffer

> **arraybuffer**: `ArrayBuffer`

Defined in: [lib/zip.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L452)

***

### base64

> **base64**: `string`

Defined in: [lib/zip.ts:448](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L448)

***

### blob

> **blob**: `Blob`

Defined in: [lib/zip.ts:453](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L453)

***

### string

> **string**: `string`

Defined in: [lib/zip.ts:449](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L449)

***

### uint8array

> **uint8array**: `Uint8Array`

Defined in: [lib/zip.ts:451](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L451)

lib/zip/interfaces/IZipStats.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / IZipStats

# Interface: IZipStats

Defined in: [lib/zip.ts:439](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L439)

## Properties

### compressedSize

> **compressedSize**: `number`

Defined in: [lib/zip.ts:440](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L440)

***

### date

> **date**: `Date`

Defined in: [lib/zip.ts:442](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L442)

***

### isDirectory

> **isDirectory**: `boolean`

Defined in: [lib/zip.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L444)

***

### isFile

> **isFile**: `boolean`

Defined in: [lib/zip.ts:443](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L443)

***

### uncompressedSize

> **uncompressedSize**: `number`

Defined in: [lib/zip.ts:441](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L441)

lib/zip/type-aliases/TZipInputFileFormat.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / TZipInputFileFormat

# Type Alias: TZipInputFileFormat

> **TZipInputFileFormat** = [`IZipInputByType`](../interfaces/IZipInputByType.md)\[keyof [`IZipInputByType`](../interfaces/IZipInputByType.md)\]

Defined in: [lib/zip.ts:469](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L469)

lib/zip/type-aliases/TZipInputType.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / TZipInputType

# Type Alias: TZipInputType

> **TZipInputType** = keyof [`IZipInputByType`](../interfaces/IZipInputByType.md)

Defined in: [lib/zip.ts:467](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L467)

lib/zip/type-aliases/TZipOutputType.md
---

[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/zip](../index.md) / TZipOutputType

# Type Alias: TZipOutputType

> **TZipOutputType** = keyof [`IZipOutputByType`](../interfaces/IZipOutputByType.md)

Defined in: [lib/zip.ts:456](https://github.com/maiyun/clickgo/blob/master/dist/lib/zip.ts#L456)
