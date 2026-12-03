/**
 * --- Native 系统事件类型与串行分发调度器 ---
 */
// ================
// --- 公开 API ---
// ================
/**
 * --- 创建串行拉取并分发 Native 系统事件的触发器，避免并发重入 ---
 * @param options 就绪判断、事件读取、分发与错误回调
 * @returns 唤醒事件消费循环的无参函数
 */
export function createNativeEventDispatcher(options) {
    let running = false;
    let requested = false;
    const resume = () => {
        requested = true;
        if (running || !options.ready()) {
            return;
        }
        running = true;
        void (async () => {
            try {
                while (requested && options.ready()) {
                    requested = false;
                    const events = await options.read();
                    if (events === null || events === false) {
                        break;
                    }
                    for (const event of events) {
                        await options.dispatch(event);
                    }
                    if (events.length) {
                        requested = true;
                    }
                }
            }
            catch (error) {
                requested = false;
                options.error(error);
            }
            finally {
                running = false;
                if (requested && options.ready()) {
                    resume();
                }
            }
        })().catch(options.error);
    };
    return resume;
}
