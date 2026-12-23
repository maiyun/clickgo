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
