/** --- 窗体系统共享的身份、创建顺序和焦点状态 --- */
export const state = {
    'sysId': '',
    'index': -1,
    'focusId': null,
};
const MAX_NOTICE_HISTORY = 20;
let noticeSeq = 0;
const noticeHistory = [];
/** --- 记录一条前端 alert 或 dialog 文本反馈 --- */
export function recordFormNotice(entry) {
    const text = entry.message.replace(/\s+/g, ' ').trim();
    if (!text) {
        return;
    }
    noticeHistory.push({
        'seq': ++noticeSeq,
        'kind': entry.kind,
        ...(entry.type ? { 'type': entry.type } : {}),
        ...(entry.taskId ? { 'taskId': entry.taskId } : {}),
        'message': text.length > 500 ? `${text.slice(0, 500)}...` : text,
        'time': Date.now(),
    });
    if (noticeHistory.length > MAX_NOTICE_HISTORY) {
        noticeHistory.splice(0, noticeHistory.length - MAX_NOTICE_HISTORY);
    }
}
/** --- 获取当前反馈通知游标序号 --- */
export function getFormNoticeSeq() {
    return noticeSeq;
}
/** --- 读取指定游标之后新产生的反馈通知 --- */
export function getFormNoticesSince(sinceSeq, taskId) {
    return noticeHistory.filter(item => item.seq > sinceSeq && (!item.taskId || !taskId || item.taskId === taskId));
}
/** --- 读取最近指定毫秒内产生的反馈通知 --- */
export function getRecentFormNotices(withinMs, taskId) {
    const cutoff = Date.now() - Math.max(0, withinMs);
    return noticeHistory.filter(item => item.time >= cutoff && (!item.taskId || !taskId || item.taskId === taskId));
}
/** --- form 相关信息 --- */
export const info = {
    'bottomLastZIndex': 999,
    'lastZIndex': 999999,
    'topLastZIndex': 99999999,
    'locale': {
        'en': {
            'ok': 'OK',
            'yes': 'Yes',
            'no': 'No',
            'cancel': 'Cancel',
            'search': 'Search',
            'confirmExitStep': 'This operation will exit the current process. Are you sure you want to exit?'
        },
        'sc': {
            'ok': '好',
            'yes': '是',
            'no': '否',
            'cancel': '取消',
            'search': '搜索',
            'confirmExitStep': '此操作将退出当前流程，确定退出吗？'
        },
        'tc': {
            'ok': '好',
            'yes': '是',
            'no': '否',
            'cancel': '取消',
            'search': '檢索',
            'confirmExitStep': '此操作將結束目前的流程，確定退出嗎？'
        },
        'ja': {
            'ok': '好',
            'yes': 'はい',
            'no': 'いいえ',
            'cancel': 'キャンセル',
            'search': '検索',
            'confirmExitStep': 'この操作は現在のプロセスを終了します。本当に終了しますか？'
        },
        'ko': {
            'ok': '확인',
            'yes': '예',
            'no': '아니오',
            'cancel': '취소',
            'search': '검색',
            'confirmExitStep': '이 작업은 현재 프로세스를 종료합니다. 종료하시겠습니까?'
        },
        'th': {
            'ok': 'ตกลง',
            'yes': 'ใช่',
            'no': 'ไม่',
            'cancel': 'ยกเลิก',
            'search': 'ค้นหา',
            'confirmExitStep': 'การดำเนินการนี้จะออกจากกระบวนการปัจจุบัน ยืนยันที่จะออกไหม？'
        },
        'es': {
            'ok': 'Aceptar',
            'yes': 'Sí',
            'no': 'No',
            'cancel': 'Cancelar',
            'search': 'Buscar',
            'confirmExitStep': 'Esta operación cerrará el proceso actual. ¿Estás seguro de que quieres salir?'
        },
        'de': {
            'ok': 'OK',
            'yes': 'Ja',
            'no': 'Nein',
            'cancel': 'Abbrechen',
            'search': 'Suchen',
            'confirmExitStep': 'Diese Aktion beendet den aktuellen Prozess. Möchten Sie wirklich beenden?'
        },
        'fr': {
            'ok': 'OK',
            'yes': 'Oui',
            'no': 'Non',
            'cancel': 'Annuler',
            'search': 'Rechercher',
            'confirmExitStep': 'Cette opération va quitter le processus en cours. Êtes-vous sûr de vouloir quitter ?'
        },
        'pt': {
            'ok': 'OK',
            'yes': 'Sim',
            'no': 'Não',
            'cancel': 'Cancelar',
            'search': 'Buscar',
            'confirmExitStep': 'Esta operação encerrará o processo atual. Você tem certeza de que deseja sair?'
        },
        'ru': {
            'ok': 'OK',
            'yes': 'Да',
            'no': 'Нет',
            'cancel': 'Отмена',
            'search': 'Поиск',
            'confirmExitStep': 'Эта операция завершит текущий процесс. Вы уверены, что хотите выйти?'
        },
        'vi': {
            'ok': 'OK',
            'yes': 'Có',
            'no': 'Không',
            'cancel': 'Hủy bỏ',
            'search': 'Tìm kiếm',
            'confirmExitStep': 'Thao tác này sẽ thoát khỏi quy trình hiện tại. Bạn có chắc chắn muốn thoát không?'
        },
        'ar': {
            'ok': 'موافق',
            'yes': 'نعم',
            'no': 'لا',
            'cancel': 'إلغاء',
            'search': 'بحث',
            'confirmExitStep': 'ستؤدي هذه العملية إلى إنهاء الإجراء الحالي. هل تريد المتابعة؟'
        },
        'id': {
            'ok': 'OK',
            'yes': 'Ya',
            'no': 'Tidak',
            'cancel': 'Batal',
            'search': 'Cari',
            'confirmExitStep': 'Tindakan ini akan mengakhiri proses saat ini. Yakin ingin keluar?'
        },
        'it': {
            'ok': 'OK',
            'yes': 'Sì',
            'no': 'No',
            'cancel': 'Annulla',
            'search': 'Cerca',
            'confirmExitStep': 'Questa operazione terminerà il processo corrente. Vuoi uscire?'
        },
        'tr': {
            'ok': 'Tamam',
            'yes': 'Evet',
            'no': 'Hayır',
            'cancel': 'İptal',
            'search': 'Ara',
            'confirmExitStep': 'Bu işlem mevcut süreci sonlandıracak. Çıkmak istiyor musunuz?'
        }
    }
};
/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 */
export function initSysId(id) {
    if (state.sysId) {
        return;
    }
    state.sysId = id;
}
/** --- 为窗体保留其所在层的下一个位置 --- */
export function nextZIndex(topMost, bottomMost) {
    if (topMost) {
        return ++info.topLastZIndex;
    }
    if (bottomMost) {
        return ++info.bottomLastZIndex;
    }
    return ++info.lastZIndex;
}
