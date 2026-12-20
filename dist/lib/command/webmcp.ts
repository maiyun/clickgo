import { copy } from './data';
import type { IMetadata, ISchema, TJson, TResult, TWebMcpRegistrationStatus } from './types';

/** --- 浏览器发布所需的命令身份与元数据，不持有业务执行函数 --- */
export interface ICommand {
    /** --- 每次注册使用不同标识，旧工具不能转向同名的新命令 --- */
    'id': number;
    'metadata': IMetadata;
}

/** --- 浏览器提供的工具注册能力；撤销信号只作用于本次工具发布 --- */
export interface IContext {
    'registerTool': (tool: {
        'name': string;
        'description': string;
        'inputSchema': ISchema;
        'execute': (args: Record<string, TJson>, options?: { 'signal'?: AbortSignal; }) => Promise<string>;
        'annotations'?: {
            'readOnlyHint'?: boolean;
            'consequentialHint'?: boolean;
            'untrustedContentHint'?: boolean;
        };
    }, options: { 'signal': AbortSignal; }) => void | Promise<void>;
}

/** --- 运行时提供的命令选择、注册身份判断和统一执行入口 --- */
export interface IRuntime<T extends ICommand> {
    /** --- 当前允许代理发现的命令，由调用方按 exposed 筛选 --- */
    'getCommands': (taskId: string) => T[];
    /** --- 当前注册表仍持有同一个命令实例；不能只比较名称 --- */
    'isCurrent': (taskId: string, command: T) => boolean;
    /** --- 使用 executeAgent，重新检查权限、可用性、并发和取消 --- */
    'execute': (taskId: string, command: T, args: Record<string, TJson>,
        options?: { 'signal'?: AbortSignal; }) => Promise<TResult>;
}

/** --- 单个 App 的发布记录，与页面接入状态分开 --- */
export interface IPublication<T extends ICommand> {
    'context': IContext;
    'tools': Map<T, AbortController>;
    /** --- 最新一次串行同步的结果；撤销或注册失败为 false --- */
    'pending': Promise<boolean>;
    'status': TWebMcpRegistrationStatus;
}

/** --- 所选 App 的发布诊断；不触发注册，不读取其他 App --- */
export interface IDiagnostics {
    /** --- 失败优先于进行中，其余按已发布或空闲报告 --- */
    'registrationStatus': TWebMcpRegistrationStatus;
    'publishedTaskIds': string[];
}

/** --- 按 App 隔离并串行同步工具，撤销后拒绝迟到注册及旧工具调用 --- */
export interface IPublisher<T extends ICommand> {
    /**
     * --- 发布或重同步；浏览器接口改变时先撤销旧发布 ---
     * @param taskId 运行时已确认仍存活的 App
     * @param context 当前浏览器注册能力
     * @returns 发布记录，pending 表示本轮同步是否成功
     */
    'publish': (taskId: string, context: IContext) => IPublication<T>;
    /**
     * --- 按注册表最新内容排队同步，失败工具可重试 ---
     * @param taskId 所属 App
     * @returns 无返回值；未发布过的 App 不处理
     */
    'refresh': (taskId: string) => void;
    /**
     * --- 撤销 App 工具及待完成发布，不改变页面级接入状态 ---
     * @param taskId 所属 App
     * @returns 无返回值
     */
    'disconnect': (taskId: string) => void;
    /**
     * --- 汇总所选 App 的工具发布状态 ---
     * @param taskIds 所选 App 标识
     * @returns 发布诊断
     */
    'describe': (taskIds: string[]) => IDiagnostics;
}

/**
 * --- 创建浏览器发布器，内部组织同步队列、撤销信号和迟到结果处理 ---
 * @param runtime 运行时提供的公开命令选择、身份校验和执行能力
 * @returns 独立发布器；不持有页面状态或决定业务授权
 */
export function create<T extends ICommand>(runtime: IRuntime<T>): IPublisher<T> {
    const publications = new Map<string, IPublication<T>>();
    const scheduledRefreshes = new Set<string>();

    function disconnect(taskId: string): void {
        const publication = publications.get(taskId);
        publications.delete(taskId);
        scheduledRefreshes.delete(taskId);
        for (const controller of publication?.tools.values() ?? []) {
            controller.abort();
        }
        publication?.tools.clear();
    }

    function refresh(taskId: string): void {
        const publication = publications.get(taskId);
        if (!publication) {
            return;
        }
        if (scheduledRefreshes.has(taskId)) {
            return;
        }
        scheduledRefreshes.add(taskId);
        publication.status = 'registering';
        const pending: Promise<boolean> = publication.pending.then(async () => {
            scheduledRefreshes.delete(taskId);
            if (publications.get(taskId) !== publication) {
                return false;
            }
            const entries = runtime.getCommands(taskId);
            const selected = new Set(entries);
            for (const [entry, controller] of publication.tools) {
                if (!selected.has(entry)) {
                    controller.abort();
                    publication.tools.delete(entry);
                }
            }
            let registered = true;
            for (const entry of entries) {
                if (publications.get(taskId) !== publication) {
                    return false;
                }
                if (publication.tools.has(entry) || !runtime.isCurrent(taskId, entry)) {
                    continue;
                }
                const controller = new AbortController();
                publication.tools.set(entry, controller);
                try {
                    await publication.context.registerTool({
                        'name': `cg_${taskId}_${entry.id}_${entry.metadata.name}`.slice(0, 128),
                        'description': entry.metadata.description,
                        'inputSchema': copy(entry.metadata.inputSchema),
                        'annotations': {
                            'readOnlyHint': entry.metadata.annotations?.readOnlyHint ?? false,
                            'consequentialHint': entry.metadata.annotations?.consequentialHint ??
                                entry.metadata.annotations?.destructiveHint ?? false,
                            'untrustedContentHint': entry.metadata.annotations?.untrustedContentHint ?? false,
                        },
                        'execute': async (args, options) => {
                            if (publications.get(taskId) !== publication || controller.signal.aborted ||
                                !runtime.isCurrent(taskId, entry)) {
                                return JSON.stringify({
                                    'ok': false,
                                    'error': { 'code': 'not-found', 'message': 'Command was not found' },
                                });
                            }
                            return JSON.stringify(await runtime.execute(taskId, entry, args, options));
                        },
                    }, { 'signal': controller.signal });
                    if (publications.get(taskId) !== publication || !runtime.isCurrent(taskId, entry)) {
                        controller.abort();
                        publication.tools.delete(entry);
                        registered = false;
                    }
                }
                catch {
                    controller.abort();
                    publication.tools.delete(entry);
                    registered = false;
                }
            }
            if (publications.get(taskId) === publication && publication.pending === pending) {
                if (!registered) {
                    publication.status = 'failed';
                }
                else if (publication.tools.size) {
                    publication.status = 'ready';
                }
                else {
                    publication.status = 'idle';
                }
            }
            return registered;
        });
        publication.pending = pending;
    }

    function publish(taskId: string, context: IContext): IPublication<T> {
        let publication = publications.get(taskId);
        if (publication && publication.context !== context) {
            disconnect(taskId);
            publication = undefined;
        }
        if (!publication) {
            publication = {
                'context': context,
                'tools': new Map(),
                'pending': Promise.resolve(true),
                'status': 'idle',
            };
            publications.set(taskId, publication);
        }
        refresh(taskId);
        return publication;
    }

    function describe(taskIds: string[]): IDiagnostics {
        let status: IDiagnostics['registrationStatus'] = 'idle';
        const publishedTaskIds: string[] = [];
        for (const taskId of taskIds) {
            const publication = publications.get(taskId);
            if (!publication) {
                continue;
            }
            if (publication.status === 'failed') {
                status = 'failed';
            }
            else if (status !== 'failed' && publication.status === 'registering') {
                status = 'registering';
            }
            else if (status === 'idle' && publication.tools.size) {
                status = 'ready';
            }
            if (publication.status === 'ready' && publication.tools.size) {
                publishedTaskIds.push(taskId);
            }
        }
        return { 'registrationStatus': status, 'publishedTaskIds': publishedTaskIds };
    }

    return {
        'publish': publish,
        'refresh': refresh,
        'disconnect': disconnect,
        'describe': describe,
    };
}
