import type * as lCore from '../core';

/** --- 通用 UI 自动化原子动作类型 --- */
export type TAction =
    | 'click'
    | 'dblclick'
    | 'rightclick'
    | 'hover'
    | 'type'
    | 'press'
    | 'drag'
    | 'scroll'
    | 'wait';

/** --- 滚动方向 --- */
export type TScrollDirection = 'up' | 'down' | 'left' | 'right';

/** --- 元素在视口中的矩形坐标 --- */
export interface IRect {
    'x': number;
    'y': number;
    'width': number;
    'height': number;
}

/** --- 当前活动 Panel 作用域信息 --- */
export interface ISnapshotPanel {
    /** --- Panel 实例 ID --- */
    'panelId': string;
    /** --- Panel 文件或模块路径 --- */
    'path': string;
    /** --- 当前 Panel 路由查询参数 --- */
    'qs': Record<string, string>;
}

/** --- 动作执行或快照采集到的前端提示/弹窗反馈 --- */
export interface IAutomationNotice {
    /** --- 反馈来源：toast 提示或模态弹窗 --- */
    'kind': 'alert' | 'dialog';
    /** --- 可选提示语义类型（如 warning/danger/primary） --- */
    'type'?: string;
    /** --- 提示或报错正文 --- */
    'message': string;
}

/** --- 通用 DOM / Shadow DOM 快照中的单个可见可交互节点 --- */
export interface ISnapshotNode {
    /** --- 本轮快照分配的确定性引用（如 e1、e2） --- */
    'ref': string;
    /** --- 通用语义角色（button / link / textbox / password / combobox / option / checkbox / switch / radio / tab / menuitem / treeitem / slider / scrollbar / row / scrollarea / generic） --- */
    'role': string;
    /** --- 自动推导或显式覆盖的可读名称 --- */
    'name': string;
    /** --- 可选 ClickGo 控件名或 HTML 标签名（辅助参考，不用于硬编码分支） --- */
    'tag'?: string;
    /** --- 可选补充说明（aria-description / title） --- */
    'desc'?: string;
    /** --- 若位于活动 Panel 内，记录所属 Panel ID --- */
    'panelId'?: string;
    /** --- 若位于活动 Panel 内，记录所属 Panel 路径 --- */
    'panelPath'?: string;
    /** --- 元素当前值（password 自动脱敏为 "***"） --- */
    'value'?: string;
    /** --- 输入占位提示文案 --- */
    'placeholder'?: string;
    /** --- 勾选/开关控件的布尔状态 --- */
    'checked'?: boolean;
    /** --- 选项/页签/列表行的选中状态 --- */
    'selected'?: boolean;
    /** --- 折叠分组/下拉触发器的展开状态 --- */
    'expanded'?: boolean;
    /** --- 是否必填（require / required / 相邻 .must 标签） --- */
    'required'?: boolean;
    /** --- 最大字符数（若声明） --- */
    'maxlength'?: number;
    /** --- 是否禁用 --- */
    'disabled': boolean;
    /** --- 是否只读 --- */
    'readonly': boolean;
    /** --- 是否标记为高危操作（触发时强制弹出不可绕过的人工确认框） --- */
    'danger': boolean;
    /** --- 可选的高危确认提示文案 --- */
    'dangerMessage'?: string;
    /** --- 是否位于当前展开的系统浮层（下拉列表、右键菜单、子菜单等）内 --- */
    'inPopup'?: boolean;
    /** --- 元素在视口中的边界框 --- */
    'rect': IRect;
}

/** --- 窗体通用交互快照结果 --- */
export interface ISnapshotResult {
    /** --- 快照递增版本号，用于检测引用陈旧 --- */
    'version': number;
    /** --- 所属 App 任务 ID --- */
    'taskId': string;
    /** --- 目标窗体 ID --- */
    'formId': string;
    /** --- 窗体标题 --- */
    'title': string;
    /** --- 窗体当前 formHash --- */
    'hash': string;
    /** --- 当前是否存在模态遮罩/弹窗锁定 --- */
    'modal': boolean;
    /** --- 当前窗体是否处于全局 loading 状态 --- */
    'loading': boolean;
    /** --- 当前视口尺寸（辅助坐标点击与拖拽） --- */
    'viewport': { 'width': number; 'height': number; };
    /** --- 当前窗体中全部处于激活状态的 Panel 清单 --- */
    'panels': ISnapshotPanel[];
    /** --- 当前 App 已公开的业务命令名（不含框架保留 UI 命令） --- */
    'commands': string[];
    /** --- 当前可见的可交互节点列表（含已展开的系统浮层与 Shadow DOM） --- */
    'nodes': ISnapshotNode[];
    /** --- 面向大模型的紧凑文本序列化视图 --- */
    'tree': string;
    /** --- 最近几秒内弹出的提示或报错反馈（如前端校验 alert / 后端错误 dialog） --- */
    'notices'?: IAutomationNotice[];
}

/** --- 启动可视化自动化会话选项 --- */
export interface IStartOptions {
    /** --- 顶部状态条显示的场景说明 --- */
    'label'?: string;
    /** --- 无新动作后自动退出并隐藏指针的空闲毫秒数；0 表示不自动超时，默认 0（MCP 自动启动默认 15000） --- */
    'idleTimeout'?: number;
    /** --- 是否展示顶部状态条与 Esc 接管按钮，默认 true --- */
    'showStatus'?: boolean;
    /** --- 外部取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 单步通用 UI 动作配置 --- */
export interface IActOptions {
    /** --- 原子动作类型；默认根据参数自动推断（传 text -> type、传 key -> press、传 toRef/toX/dx/dy -> drag、传 direction -> scroll，其余 -> click） --- */
    'action'?: TAction;
    /** --- 快照分配的元素引用（优先，如 "e12"） --- */
    'ref'?: string;
    /** --- 按可读名称定位元素（ref 的替代方式，支持精确与忽略大小写匹配） --- */
    'name'?: string;
    /** --- 视口 X 坐标（可选，配合 y 直接基于坐标执行 click/dblclick/rightclick/hover/drag/scroll） --- */
    'x'?: number;
    /** --- 视口 Y 坐标 --- */
    'y'?: number;
    /** --- action="type" 时要输入的文本 --- */
    'text'?: string;
    /** --- action="type" 时是否在输入前先清空原内容，默认 true --- */
    'clear'?: boolean;
    /** --- action="type" 时输入完成后是否按下 Enter 键，默认 false --- */
    'enter'?: boolean;
    /** --- action="press" 时按下的键名（如 Enter、Escape、Tab、ArrowDown、Control+a） --- */
    'key'?: string;
    /** --- action="drag" 时的目标元素引用 --- */
    'toRef'?: string;
    /** --- action="drag" 时的目标元素名称 --- */
    'toName'?: string;
    /** --- action="drag" 时的目标视口 X 坐标 --- */
    'toX'?: number;
    /** --- action="drag" 时的目标视口 Y 坐标 --- */
    'toY'?: number;
    /** --- action="drag" 时的相对横向位移（像素） --- */
    'dx'?: number;
    /** --- action="drag" 时的相对纵向位移（像素） --- */
    'dy'?: number;
    /** --- action="scroll" 时的滚动方向，默认 down --- */
    'direction'?: TScrollDirection;
    /** --- action="scroll" 时的滚动像素距离，默认 320 --- */
    'distance'?: number;
    /** --- action="wait" 时的等待超时毫秒数（默认 5000）或纯延时毫秒数 --- */
    'timeout'?: number;
    /** --- 命中 ai-danger 时附加在确认框中的业务原因说明 --- */
    'reason'?: string;
    /** --- 是否展示虚拟指针移动与高亮框，默认 true --- */
    'showPointer'?: boolean;
    /** --- 虚拟指针移动动画时长（毫秒），默认 380；0 表示无动画立即执行 --- */
    'duration'?: number;
    /** --- 外部取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 单步 UI 动作执行结果 --- */
export interface IActResult {
    'action': TAction;
    'ref'?: string;
    'role'?: string;
    'name'?: string;
    'x'?: number;
    'y'?: number;
    'value'?: string;
    'checked'?: boolean;
    'selected'?: boolean;
    /** --- 命中 ai-danger 且经用户亲自确认后为 true --- */
    'confirmed'?: boolean;
    /** --- 本步执行期间新产生的前端提示或后端报错弹窗文案 --- */
    'notices'?: IAutomationNotice[];
}

/** --- 批量顺序执行的单条指令 --- */
export type IBatchStep = IActOptions;

/** --- 批量顺序执行结果（遇错、取消或 Esc 接管即停，保留已完成步骤与中断位置） --- */
export interface IBatchResult {
    /** --- 指令总条数 --- */
    'total': number;
    /** --- 已成功完成的步数 --- */
    'completed': number;
    /** --- 是否全部执行完成 --- */
    'done': boolean;
    /** --- 已完成步骤的逐条执行结果 --- */
    'results': IActResult[];
    /** --- 提前停止时的步骤索引、错误码与说明（done=false 时存在） --- */
    'stoppedAt'?: {
        'index': number;
        'code': string;
        'message': string;
    };
}

/** --- 窗体截屏选项 --- */
export interface ICaptureOptions {
    /** --- 是否把当前可见虚拟指针与高亮框叠入截图，默认 false --- */
    'includePointer'?: boolean;
    /** --- 输出图片格式，默认 'png' --- */
    'format'?: 'png' | 'jpeg' | 'webp';
    /** --- 有损格式压缩质量（0.1-1），默认 0.92 --- */
    'quality'?: number;
    /** --- 输出缩放倍率（0.5-2），默认跟随 DPR --- */
    'scale'?: number;
    /** --- 是否附带 dataUrl（便于页面预览），默认 true --- */
    'includeDataUrl'?: boolean;
}

/** --- 窗体截屏结果 --- */
export interface ICaptureResult {
    'blob': Blob;
    'dataUrl': string;
    'width': number;
    'height': number;
    'mimeType': string;
}

/** --- 等待元素出现的选项 --- */
export interface IWaitOptions {
    /** --- 超时毫秒数，默认 5000 --- */
    'timeout'?: number;
    /** --- 轮询间隔毫秒数，默认 100 --- */
    'interval'?: number;
    /** --- 外部取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 自动化统一返回结构（与 clickgo.command 失败编码体系保持一致） --- */
export type TAutomationResult<T> =
    | { 'ok': true; 'data': T; }
    | { 'ok': false; 'error': { 'code': string; 'message': string; 'details'?: unknown; }; };

/** --- 高危操作自定义确认请求（供应用内嵌 AI 聊天面板渲染内联确认卡片） --- */
export interface IDangerConfirmRequest {
    /** --- 所属 App 任务 ID --- */
    'taskId': string;
    /** --- 目标窗体 ID --- */
    'formId': string;
    /** --- 触发高危确认的目标节点信息 --- */
    'node': ISnapshotNode;
    /** --- 拟执行的动作标识 --- */
    'action': TAction;
    /** --- 拟执行动作的本地化展示文案 --- */
    'actionLabel': string;
    /** --- 高危确认框标题 --- */
    'title': string;
    /** --- 高危警示说明（优先取 ai-danger 文案） --- */
    'message': string;
    /** --- 可选：调用方附带的业务原因 --- */
    'reason'?: string;
    /** --- 确认按钮本地化文案 --- */
    'okText': string;
    /** --- 取消按钮本地化文案 --- */
    'cancelText': string;
    /** --- 取消信号（用户按 Esc 接管或会话结束时触发） --- */
    'signal'?: AbortSignal;
}

/** --- 高危元素确认处理器：返回 true 放行、false 拒绝；返回 null/undefined 时回退框架默认确认框 --- */
export type TDangerConfirmHandler = (
    req: IDangerConfirmRequest
) => boolean | null | undefined | Promise<boolean | null | undefined>;

/** --- 自动化操作目标：支持 Form、Panel、formId、taskId 或 Control --- */
export type TTarget = lCore.TCurrent;

/** --- 会话内 act 重载签名（支持单步或批量顺序指令） --- */
export interface ISessionAct {
    (options: IActOptions): Promise<TAutomationResult<IActResult>>;
    (steps: IBatchStep[], options?: { 'signal'?: AbortSignal; }): Promise<TAutomationResult<IBatchResult>>;
}

/** --- 可视化自动化会话句柄 --- */
export interface ISession {
    readonly 'taskId': string;
    readonly 'formId': string;
    readonly 'signal': AbortSignal;
    isActive(): boolean;
    snapshot(): TAutomationResult<ISnapshotResult>;
    'act': ISessionAct;
    capture(options?: ICaptureOptions): Promise<TAutomationResult<ICaptureResult>>;
    waitFor(name: string, options?: IWaitOptions): Promise<TAutomationResult<ISnapshotNode>>;
    stop(): void;
}
