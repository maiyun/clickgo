import * as clickgo from 'clickgo';

type TTagType = 'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';

/** --- 正文 marked 补充排版样式（保留 ClickGo marked 主题色链接与新窗口图标） --- */
const MARKED_CSS = [
    '*{box-sizing:border-box}',
    'p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6{margin:0 0 10px}',
    'p:last-child,ul:last-child,ol:last-child,pre:last-child,blockquote:last-child,table:last-child{margin-bottom:0}',
    'p{line-height:1.7;word-break:break-word;white-space:pre-wrap}',
    'li{line-height:1.7;word-break:break-word;white-space:normal}',
    'pre{padding:10px 12px;border-radius:var(--g-radius);overflow:auto}',
    'table{width:100%;border-collapse:collapse}',
    'th,td{padding:6px 10px;border:1px solid var(--g-border-color);text-align:start}',
].join('\n');

/** --- 思考过程 marked 样式 --- */
const REASONING_MARKED_CSS = [
    '*{box-sizing:border-box}',
    'p,ul,ol,blockquote{margin:0 0 6px}',
    'p:last-child,ul:last-child,ol:last-child,blockquote:last-child{margin-bottom:0}',
    'p,li{font-size:13px;line-height:1.55;word-break:break-word;color:var(--g-color-tip)}',
].join('\n');

/** --- 格式化工具参数或返回结果为可读多行 JSON，非 JSON 原样保留 --- */
function formatCodeText(raw?: string): string {
    if (!raw?.trim()) {
        return '';
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const rec = { ...(parsed as Record<string, unknown>) };
            if (typeof rec['params'] === 'string' && rec['params'].trim()) {
                try {
                    rec['params'] = JSON.parse(rec['params']);
                }
                catch {
                    // --- 非 JSON params 原样保留 ---
                }
            }
            return JSON.stringify(rec, null, 2);
        }
        return JSON.stringify(parsed, null, 2);
    }
    catch {
        return raw;
    }
}

/** --- 估算文本视觉行数，用于判断超长折叠或切换固定高度滚动框 --- */
function estimateVisualLines(text: string, charsPerLine: number): number {
    if (!text) {
        return 0;
    }
    let lines = 0;
    let start = 0;
    while (true) {
        const idx = text.indexOf('\n', start);
        const len = idx === -1 ? text.length - start : idx - start;
        lines += len <= charsPerLine ? 1 : Math.ceil(len / charsPerLine);
        if (idx === -1) {
            break;
        }
        start = idx + 1;
    }
    return lines;
}

/** --- 空附件分组复用对象，避免无附件消息重复分配数组 --- */
const EMPTY_ATTACHMENT_SPLIT: {
    'images': clickgo.control.IChatAttachment[];
    'files': clickgo.control.IChatAttachment[];
} = {
    'images': [],
    'files': [],
};

/** --- 工具代码滚动判定缓存上限 --- */
const MAX_SCROLLABLE_CACHE = 256;

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'update:modelValue': null,
        'update:attachments': null,
        'send': null,
        'cancel': null,
        'load-more': null,
        'retry': null,
        'system-action': null,
        'attachment-click': null,
        'attachment-remove': null,
        'message-contextmenu': null,
        'link-click': null,
        'paste-files': null,
        'attach-click': null,
        'interaction-submit': null,
        'interaction-cancel': null,
    };

    public props: {
        'messages': clickgo.control.IChatMessage[];
        'modelValue': string;
        'attachments': clickgo.control.IChatAttachment[];
        'peerVariant': 'bubble' | 'flat';
        'showAvatar': boolean | string;
        'showName': boolean | string;
        'showTime': boolean | string;
        'toolMode': 'full' | 'compact' | 'hidden';
        'showReasoning': boolean | string;
        'showMeta': boolean | string;
        'collapseLines': number | string;
        'collapseProcess': boolean | string;
        'streamThrottle': number | string;
        'interaction': clickgo.control.IChatInteraction | null;
        'loading': boolean | string;
        'loadingMore': boolean | string;
        'hasMore': boolean | string;
        'pending': boolean | string;
        'pendingTitle': string;
        'pendingText': string;
        'sending': boolean | string;
        'showCancel': boolean | string;
        'cancelling': boolean | string;
        'disabled': boolean | string;
        'readonly': boolean | string;
        'placeholder': string;
        'emptyText': string;
        'hint': string;
        'attach': boolean | string;
        'accept': string;
        'multiple': boolean | string;
        'maxWidth': number | string;
        'selectable': boolean | string;
    } = {
            'messages': [],
            'modelValue': '',
            'attachments': [],
            'peerVariant': 'bubble',
            'showAvatar': false,
            'showName': false,
            'showTime': true,
            'toolMode': 'full',
            'showReasoning': true,
            'showMeta': true,
            'collapseLines': 8,
            'collapseProcess': true,
            'streamThrottle': 60,
            'interaction': null,
            'loading': false,
            'loadingMore': false,
            'hasMore': false,
            'pending': false,
            'pendingTitle': '',
            'pendingText': '',
            'sending': false,
            'showCancel': false,
            'cancelling': false,
            'disabled': false,
            'readonly': false,
            'placeholder': '',
            'emptyText': '',
            'hint': '',
            'attach': true,
            'accept': '',
            'multiple': true,
            'maxWidth': 820,
            'selectable': true,
        };

    /** --- 16 语种内置文案 --- */
    public localeData = {
        'sc': {
            'loading': '正在加载对话内容...',
            'empty': '暂无对话内容',
            'loadMore': '加载更早消息',
            'loadingMore': '正在加载...',
            'placeholder': '输入消息，按 Enter 发送，Shift + Enter 换行',
            'send': '发送',
            'sending': '发送中',
            'cancel': '终止',
            'cancelling': '终止中',
            'retry': '重试',
            'sendFailed': '发送失败',
            'reasoning': '思考过程',
            'expand': '展开',
            'collapse': '收起',
            'expandAll': '展开全文',
            'viewDetail': '查看详情',
            'hideDetail': '收起详情',
            'toolDone': '已完成',
            'toolRunning': '执行中',
            'toolWaiting': '等待回传',
            'toolError': '调用失败',
            'toolIncomplete': '未返回',
            'toolBuiltin': '内置工具',
            'submit': '提交',
            'requestParams': '请求参数',
            'response': '返回',
            'responseResult': '返回结果',
            'responseError': '工具返回异常',
            'responseWaiting': '正在等待工具返回结果...',
            'responseMissing': '本次调用未收到返回结果',
            'noParams': '(无参数)',
            'emptyResult': '(空返回)',
            'moderated': '审核拦截',
            'callFailed': '调用失败',
            'tokenInput': '输入',
            'tokenCache': '缓存',
            'tokenOutput': '输出',
            'tokenReasoning': '思考',
            'tokenTotal': '总计',
            'tokenCost': '成本',
            'attachmentsUnit': '个附件',
            'removeAttachment': '移除附件',
            'uploading': '上传中',
            'uploadError': '上传失败',
            'pendingDefault': '正在生成回复',
            'addAttachment': '添加附件',
            'dropToAttach': '松开鼠标以添加附件',
            'processRunning': '思考与处理中',
            'processDone': '思考过程',
            'toolsUnit': '项工具',
            'confirm': '确认',
            'reject': '取消',
            'submitAction': '提交',
            'otherOption': '其他',
            'otherPlaceholder': '请输入其他内容',
            'highRisk': '高危操作',
            'prevStep': '上一题',
            'nextStep': '下一题',
            'copy': '复制',
            'selectAll': '全选',
        },
        'tc': {
            'loading': '正在載入對話內容...',
            'empty': '暫無對話內容',
            'loadMore': '載入較早訊息',
            'loadingMore': '正在載入...',
            'placeholder': '輸入訊息，按 Enter 傳送，Shift + Enter 換行',
            'send': '傳送',
            'sending': '傳送中',
            'cancel': '終止',
            'cancelling': '終止中',
            'retry': '重試',
            'sendFailed': '傳送失敗',
            'reasoning': '思考過程',
            'expand': '展開',
            'collapse': '收合',
            'expandAll': '展開全文',
            'viewDetail': '檢視詳情',
            'hideDetail': '收合詳情',
            'toolDone': '已完成',
            'toolRunning': '執行中',
            'toolWaiting': '等待回傳',
            'toolError': '呼叫失敗',
            'toolIncomplete': '未返回',
            'toolBuiltin': '內建工具',
            'submit': '提交',
            'requestParams': '請求參數',
            'response': '返回',
            'responseResult': '返回結果',
            'responseError': '工具返回異常',
            'responseWaiting': '正在等待工具返回結果...',
            'responseMissing': '本次呼叫未收到返回結果',
            'noParams': '(無參數)',
            'emptyResult': '(空返回)',
            'moderated': '審核攔截',
            'callFailed': '呼叫失敗',
            'tokenInput': '輸入',
            'tokenCache': '快取',
            'tokenOutput': '輸出',
            'tokenReasoning': '思考',
            'tokenTotal': '總計',
            'tokenCost': '成本',
            'attachmentsUnit': '個附件',
            'removeAttachment': '移除附件',
            'uploading': '上傳中',
            'uploadError': '上傳失敗',
            'pendingDefault': '正在產生回覆',
            'addAttachment': '新增附件',
            'dropToAttach': '放開滑鼠以新增附件',
            'processRunning': '思考與處理中',
            'processDone': '思考過程',
            'toolsUnit': '項工具',
            'confirm': '確認',
            'reject': '取消',
            'submitAction': '提交',
            'otherOption': '其他',
            'otherPlaceholder': '請輸入其他內容',
            'highRisk': '高危操作',
            'prevStep': '上一題',
            'nextStep': '下一題',
            'copy': '複製',
            'selectAll': '全選',
        },
        'ja': {
            'loading': 'メッセージを読み込み中...',
            'empty': 'メッセージはありません',
            'loadMore': '以前のメッセージを読み込む',
            'loadingMore': '読み込み中...',
            'placeholder': 'メッセージを入力（Enter で送信、Shift + Enter で改行）',
            'send': '送信',
            'sending': '送信中',
            'cancel': '停止',
            'cancelling': '停止中',
            'retry': '再試行',
            'sendFailed': '送信失敗',
            'reasoning': '思考プロセス',
            'expand': '展開',
            'collapse': '折りたたむ',
            'expandAll': '全文を表示',
            'viewDetail': '詳細を表示',
            'hideDetail': '詳細を閉じる',
            'toolDone': '完了',
            'toolRunning': '実行中',
            'toolWaiting': '待機中',
            'toolError': '失敗',
            'toolIncomplete': '応答なし',
            'toolBuiltin': '組み込み',
            'submit': '入力',
            'requestParams': 'リクエスト引数',
            'response': '出力',
            'responseResult': '返却結果',
            'responseError': 'ツールエラー',
            'responseWaiting': 'ツール結果を待機中...',
            'responseMissing': '返却結果がありません',
            'noParams': '(引数なし)',
            'emptyResult': '(空の結果)',
            'moderated': 'モデレーション遮断',
            'callFailed': '呼び出し失敗',
            'tokenInput': '入力',
            'tokenCache': 'キャッシュ',
            'tokenOutput': '出力',
            'tokenReasoning': '思考',
            'tokenTotal': '合計',
            'tokenCost': 'コスト',
            'attachmentsUnit': '件の添付',
            'removeAttachment': '添付を削除',
            'uploading': 'アップロード中',
            'uploadError': 'アップロード失敗',
            'pendingDefault': '応答を生成中',
            'addAttachment': '添付ファイルを追加',
            'dropToAttach': 'ドロップしてファイルを添付',
            'processRunning': '思考・処理中',
            'processDone': '思考プロセス',
            'toolsUnit': '件のツール',
            'confirm': '確認',
            'reject': 'キャンセル',
            'submitAction': '送信',
            'otherOption': 'その他',
            'otherPlaceholder': 'その他の内容を入力',
            'highRisk': '高リスク操作',
            'prevStep': '前へ',
            'nextStep': '次へ',
            'copy': 'コピー',
            'selectAll': 'すべて選択',
        },
        'ko': {
            'loading': '대화를 불러오는 중...',
            'empty': '메시지가 없습니다',
            'loadMore': '이전 메시지 불러오기',
            'loadingMore': '불러오는 중...',
            'placeholder': '메시지 입력 (Enter 전송, Shift + Enter 줄바꿈)',
            'send': '전송',
            'sending': '전송 중',
            'cancel': '중지',
            'cancelling': '중지 중',
            'retry': '재시도',
            'sendFailed': '전송 실패',
            'reasoning': '추론 과정',
            'expand': '펼치기',
            'collapse': '접기',
            'expandAll': '전체 보기',
            'viewDetail': '상세 보기',
            'hideDetail': '상세 접기',
            'toolDone': '완료',
            'toolRunning': '실행 중',
            'toolWaiting': '대기 중',
            'toolError': '실패',
            'toolIncomplete': '응답 없음',
            'toolBuiltin': '내장 도구',
            'submit': '요청',
            'requestParams': '요청 매개변수',
            'response': '응답',
            'responseResult': '반환 결과',
            'responseError': '도구 오류',
            'responseWaiting': '도구 결과를 기다리는 중...',
            'responseMissing': '반환 결과가 없습니다',
            'noParams': '(매개변수 없음)',
            'emptyResult': '(빈 결과)',
            'moderated': '검토 차단',
            'callFailed': '요청 실패',
            'tokenInput': '입력',
            'tokenCache': '캐시',
            'tokenOutput': '출력',
            'tokenReasoning': '추론',
            'tokenTotal': '합계',
            'tokenCost': '비용',
            'attachmentsUnit': '개 첨부',
            'removeAttachment': '첨부 제거',
            'uploading': '업로드 중',
            'uploadError': '업로드 실패',
            'pendingDefault': '응답 생성 중',
            'addAttachment': '첨부 파일 추가',
            'dropToAttach': '놓아서 파일 첨부',
            'processRunning': '생각 및 처리 중',
            'processDone': '사고 과정',
            'toolsUnit': '개 도구',
            'confirm': '확인',
            'reject': '취소',
            'submitAction': '제출',
            'otherOption': '기타',
            'otherPlaceholder': '직접 입력',
            'highRisk': '고위험 작업',
            'prevStep': '이전',
            'nextStep': '다음',
            'copy': '복사',
            'selectAll': '모두 선택',
        },
        'th': {
            'loading': 'กำลังโหลดข้อความ...',
            'empty': 'ยังไม่มีข้อความ',
            'loadMore': 'โหลดข้อความก่อนหน้า',
            'loadingMore': 'กำลังโหลด...',
            'placeholder': 'พิมพ์ข้อความ กด Enter เพื่อส่ง Shift + Enter ขึ้นบรรทัดใหม่',
            'send': 'ส่ง',
            'sending': 'กำลังส่ง',
            'cancel': 'หยุด',
            'cancelling': 'กำลังหยุด',
            'retry': 'ลองใหม่',
            'sendFailed': 'ส่งไม่สำเร็จ',
            'reasoning': 'กระบวนการคิด',
            'expand': 'ขยาย',
            'collapse': 'ย่อ',
            'expandAll': 'แสดงทั้งหมด',
            'viewDetail': 'ดูรายละเอียด',
            'hideDetail': 'ซ่อนรายละเอียด',
            'toolDone': 'เสร็จสิ้น',
            'toolRunning': 'กำลังทำงาน',
            'toolWaiting': 'รอผลลัพธ์',
            'toolError': 'ล้มเหลว',
            'toolIncomplete': 'ไม่มีผลลัพธ์',
            'toolBuiltin': 'เครื่องมือในตัว',
            'submit': 'ส่งค่า',
            'requestParams': 'พารามิเตอร์คำขอ',
            'response': 'ผลลัพธ์',
            'responseResult': 'ผลลัพธ์ที่ได้รับ',
            'responseError': 'เครื่องมือผิดพลาด',
            'responseWaiting': 'กำลังรอผลลัพธ์จากเครื่องมือ...',
            'responseMissing': 'ไม่ได้รับผลลัพธ์',
            'noParams': '(ไม่มีพารามิเตอร์)',
            'emptyResult': '(ผลลัพธ์ว่าง)',
            'moderated': 'ถูกระงับเนื้อหา',
            'callFailed': 'คำขอล้มเหลว',
            'tokenInput': 'อินพุต',
            'tokenCache': 'แคช',
            'tokenOutput': 'เอาต์พุต',
            'tokenReasoning': 'การคิด',
            'tokenTotal': 'รวม',
            'tokenCost': 'ค่าใช้จ่าย',
            'attachmentsUnit': 'ไฟล์แนบ',
            'removeAttachment': 'ลบไฟล์แนบ',
            'uploading': 'กำลังอัปโหลด',
            'uploadError': 'อัปโหลดล้มเหลว',
            'pendingDefault': 'กำลังสร้างคำตอบ',
            'addAttachment': 'เพิ่มไฟล์แนบ',
            'dropToAttach': 'ปล่อยเพื่อแนบไฟล์',
            'processRunning': 'กำลังคิดและประมวลผล',
            'processDone': 'กระบวนการคิด',
            'toolsUnit': 'เครื่องมือ',
            'confirm': 'ยืนยัน',
            'reject': 'ยกเลิก',
            'submitAction': 'ส่ง',
            'otherOption': 'อื่นๆ',
            'otherPlaceholder': 'ระบุคำตอบเพิ่มเติม',
            'highRisk': 'การทำงานเสี่ยงสูง',
            'prevStep': 'ก่อนหน้า',
            'nextStep': 'ถัดไป',
            'copy': 'คัดลอก',
            'selectAll': 'เลือกทั้งหมด',
        },
        'vi': {
            'loading': 'Đang tải cuộc trò chuyện...',
            'empty': 'Chưa có tin nhắn',
            'loadMore': 'Tải tin nhắn cũ hơn',
            'loadingMore': 'Đang tải...',
            'placeholder': 'Nhập tin nhắn, Enter để gửi, Shift + Enter để xuống dòng',
            'send': 'Gửi',
            'sending': 'Đang gửi',
            'cancel': 'Dừng',
            'cancelling': 'Đang dừng',
            'retry': 'Thử lại',
            'sendFailed': 'Gửi thất bại',
            'reasoning': 'Quá trình suy luận',
            'expand': 'Mở rộng',
            'collapse': 'Thu gọn',
            'expandAll': 'Xem toàn bộ',
            'viewDetail': 'Xem chi tiết',
            'hideDetail': 'Ẩn chi tiết',
            'toolDone': 'Hoàn thành',
            'toolRunning': 'Đang chạy',
            'toolWaiting': 'Đang chờ',
            'toolError': 'Thất bại',
            'toolIncomplete': 'Không có kết quả',
            'toolBuiltin': 'Tích hợp',
            'submit': 'Gửi',
            'requestParams': 'Tham số yêu cầu',
            'response': 'Kết quả',
            'responseResult': 'Kết quả trả về',
            'responseError': 'Lỗi công cụ',
            'responseWaiting': 'Đang chờ kết quả từ công cụ...',
            'responseMissing': 'Không nhận được kết quả',
            'noParams': '(Không có tham số)',
            'emptyResult': '(Kết quả trống)',
            'moderated': 'Bị kiểm duyệt',
            'callFailed': 'Yêu cầu thất bại',
            'tokenInput': 'Đầu vào',
            'tokenCache': 'Bộ đệm',
            'tokenOutput': 'Đầu ra',
            'tokenReasoning': 'Suy luận',
            'tokenTotal': 'Tổng',
            'tokenCost': 'Chi phí',
            'attachmentsUnit': 'tệp đính kèm',
            'removeAttachment': 'Xóa tệp đính kèm',
            'uploading': 'Đang tải lên',
            'uploadError': 'Tải lên thất bại',
            'pendingDefault': 'Đang tạo phản hồi',
            'addAttachment': 'Thêm tệp đính kèm',
            'dropToAttach': 'Thả tệp vào đây để đính kèm',
            'processRunning': 'Đang suy nghĩ và xử lý',
            'processDone': 'Quá trình suy nghĩ',
            'toolsUnit': 'công cụ',
            'confirm': 'Xác nhận',
            'reject': 'Hủy',
            'submitAction': 'Gửi',
            'otherOption': 'Khác',
            'otherPlaceholder': 'Nhập nội dung khác',
            'highRisk': 'Thao tác rủi ro cao',
            'prevStep': 'Trước',
            'nextStep': 'Tiếp',
            'copy': 'Sao chép',
            'selectAll': 'Chọn tất cả',
        },
        'ar': {
            'loading': 'جارٍ تحميل المحادثة...',
            'empty': 'لا توجد رسائل بعد',
            'loadMore': 'تحميل رسائل أقدم',
            'loadingMore': 'جارٍ التحميل...',
            'placeholder': 'اكتب رسالة، Enter للإرسال، Shift + Enter لسطر جديد',
            'send': 'إرسال',
            'sending': 'جارٍ الإرسال',
            'cancel': 'إيقاف',
            'cancelling': 'جارٍ الإيقاف',
            'retry': 'إعادة المحاولة',
            'sendFailed': 'فشل الإرسال',
            'reasoning': 'مسار التفكير',
            'expand': 'توسيع',
            'collapse': 'طي',
            'expandAll': 'عرض الكل',
            'viewDetail': 'عرض التفاصيل',
            'hideDetail': 'إخفاء التفاصيل',
            'toolDone': 'مكتمل',
            'toolRunning': 'قيد التنفيذ',
            'toolWaiting': 'بانتظار الرد',
            'toolError': 'فشل',
            'toolIncomplete': 'لا توجد نتيجة',
            'toolBuiltin': 'أداة مدمجة',
            'submit': 'إدخال',
            'requestParams': 'معاملات الطلب',
            'response': 'إخراج',
            'responseResult': 'النتيجة',
            'responseError': 'خطأ في الأداة',
            'responseWaiting': 'بانتظار نتيجة الأداة...',
            'responseMissing': 'لم يتم استلام نتيجة',
            'noParams': '(بدون معاملات)',
            'emptyResult': '(نتيجة فارغة)',
            'moderated': 'محظور بالمراجعة',
            'callFailed': 'فشل الطلب',
            'tokenInput': 'إدخال',
            'tokenCache': 'ذاكرة مؤقتة',
            'tokenOutput': 'إخراج',
            'tokenReasoning': 'تفكير',
            'tokenTotal': 'الإجمالي',
            'tokenCost': 'التكلفة',
            'attachmentsUnit': 'مرفقات',
            'removeAttachment': 'إزالة المرفق',
            'uploading': 'جارٍ الرفع',
            'uploadError': 'فشل الرفع',
            'pendingDefault': 'جارٍ إنشاء الرد',
            'addAttachment': 'إضافة مرفق',
            'dropToAttach': 'أفلت الملفات هنا للإرفاق',
            'processRunning': 'جارٍ التفكير والمعالجة',
            'processDone': 'عملية التفكير',
            'toolsUnit': 'أدوات',
            'confirm': 'تأكيد',
            'reject': 'إلغاء',
            'submitAction': 'إرسال',
            'otherOption': 'أخرى',
            'otherPlaceholder': 'أدخل إجابة مخصصة',
            'highRisk': 'إجراء عالي الخطورة',
            'prevStep': 'السابق',
            'nextStep': 'التالي',
            'copy': 'نسخ',
            'selectAll': 'تحديد الكل',
        },
        'id': {
            'loading': 'Memuat percakapan...',
            'empty': 'Belum ada pesan',
            'loadMore': 'Muat pesan sebelumnya',
            'loadingMore': 'Memuat...',
            'placeholder': 'Ketik pesan, Enter untuk kirim, Shift + Enter baris baru',
            'send': 'Kirim',
            'sending': 'Mengirim',
            'cancel': 'Hentikan',
            'cancelling': 'Menghentikan',
            'retry': 'Coba lagi',
            'sendFailed': 'Gagal mengirim',
            'reasoning': 'Proses penalaran',
            'expand': 'Bentangkan',
            'collapse': 'Ciutkan',
            'expandAll': 'Tampilkan semua',
            'viewDetail': 'Lihat detail',
            'hideDetail': 'Sembunyikan detail',
            'toolDone': 'Selesai',
            'toolRunning': 'Berjalan',
            'toolWaiting': 'Menunggu',
            'toolError': 'Gagal',
            'toolIncomplete': 'Tanpa hasil',
            'toolBuiltin': 'Bawaan',
            'submit': 'Masukan',
            'requestParams': 'Parameter permintaan',
            'response': 'Keluaran',
            'responseResult': 'Hasil keluaran',
            'responseError': 'Kesalahan alat',
            'responseWaiting': 'Menunggu hasil alat...',
            'responseMissing': 'Tidak ada hasil diterima',
            'noParams': '(Tanpa parameter)',
            'emptyResult': '(Hasil kosong)',
            'moderated': 'Dimoderasi',
            'callFailed': 'Permintaan gagal',
            'tokenInput': 'Masukan',
            'tokenCache': 'Tembolok',
            'tokenOutput': 'Keluaran',
            'tokenReasoning': 'Penalaran',
            'tokenTotal': 'Total',
            'tokenCost': 'Biaya',
            'attachmentsUnit': 'lampiran',
            'removeAttachment': 'Hapus lampiran',
            'uploading': 'Mengunggah',
            'uploadError': 'Gagal mengunggah',
            'pendingDefault': 'Sedang membuat balasan',
            'addAttachment': 'Tambah lampiran',
            'dropToAttach': 'Lepaskan untuk melampirkan file',
            'processRunning': 'Berpikir dan memproses',
            'processDone': 'Proses berpikir',
            'toolsUnit': 'alat',
            'confirm': 'Konfirmasi',
            'reject': 'Batal',
            'submitAction': 'Kirim',
            'otherOption': 'Lainnya',
            'otherPlaceholder': 'Masukkan jawaban lainnya',
            'highRisk': 'Tindakan berisiko tinggi',
            'prevStep': 'Sebelumnya',
            'nextStep': 'Berikutnya',
            'copy': 'Salin',
            'selectAll': 'Pilih semua',
        },
        'en': {
            'loading': 'Loading messages...',
            'empty': 'No messages yet',
            'loadMore': 'Load earlier messages',
            'loadingMore': 'Loading...',
            'placeholder': 'Type a message, Enter to send, Shift + Enter for new line',
            'send': 'Send',
            'sending': 'Sending',
            'cancel': 'Stop',
            'cancelling': 'Stopping',
            'retry': 'Retry',
            'sendFailed': 'Failed to send',
            'reasoning': 'Reasoning',
            'expand': 'Expand',
            'collapse': 'Collapse',
            'expandAll': 'Show more',
            'viewDetail': 'Details',
            'hideDetail': 'Hide details',
            'toolDone': 'Done',
            'toolRunning': 'Running',
            'toolWaiting': 'Waiting',
            'toolError': 'Failed',
            'toolIncomplete': 'No output',
            'toolBuiltin': 'Built-in',
            'submit': 'Input',
            'requestParams': 'Request parameters',
            'response': 'Output',
            'responseResult': 'Response result',
            'responseError': 'Tool error',
            'responseWaiting': 'Waiting for tool result...',
            'responseMissing': 'No result received',
            'noParams': '(No parameters)',
            'emptyResult': '(Empty result)',
            'moderated': 'Moderated',
            'callFailed': 'Request failed',
            'tokenInput': 'Input',
            'tokenCache': 'Cache',
            'tokenOutput': 'Output',
            'tokenReasoning': 'Reasoning',
            'tokenTotal': 'Total',
            'tokenCost': 'Cost',
            'attachmentsUnit': 'attachments',
            'removeAttachment': 'Remove attachment',
            'uploading': 'Uploading',
            'uploadError': 'Upload failed',
            'pendingDefault': 'Generating reply',
            'addAttachment': 'Add attachment',
            'dropToAttach': 'Drop files here to attach',
            'processRunning': 'Thinking & working',
            'processDone': 'Thought process',
            'toolsUnit': 'tools',
            'confirm': 'Confirm',
            'reject': 'Cancel',
            'submitAction': 'Submit',
            'otherOption': 'Other',
            'otherPlaceholder': 'Enter custom answer',
            'highRisk': 'High-risk action',
            'prevStep': 'Previous',
            'nextStep': 'Next',
            'copy': 'Copy',
            'selectAll': 'Select all',
        },
        'es': {
            'loading': 'Cargando mensajes...',
            'empty': 'Aún no hay mensajes',
            'loadMore': 'Cargar mensajes anteriores',
            'loadingMore': 'Cargando...',
            'placeholder': 'Escribe un mensaje, Enter para enviar, Shift + Enter nueva línea',
            'send': 'Enviar',
            'sending': 'Enviando',
            'cancel': 'Detener',
            'cancelling': 'Deteniendo',
            'retry': 'Reintentar',
            'sendFailed': 'Error al enviar',
            'reasoning': 'Razonamiento',
            'expand': 'Expandir',
            'collapse': 'Contraer',
            'expandAll': 'Mostrar todo',
            'viewDetail': 'Ver detalles',
            'hideDetail': 'Ocultar detalles',
            'toolDone': 'Completado',
            'toolRunning': 'Ejecutando',
            'toolWaiting': 'Esperando',
            'toolError': 'Error',
            'toolIncomplete': 'Sin respuesta',
            'toolBuiltin': 'Integrada',
            'submit': 'Entrada',
            'requestParams': 'Parámetros de solicitud',
            'response': 'Salida',
            'responseResult': 'Resultado',
            'responseError': 'Error de herramienta',
            'responseWaiting': 'Esperando resultado de herramienta...',
            'responseMissing': 'No se recibió resultado',
            'noParams': '(Sin parámetros)',
            'emptyResult': '(Resultado vacío)',
            'moderated': 'Moderado',
            'callFailed': 'Error de solicitud',
            'tokenInput': 'Entrada',
            'tokenCache': 'Caché',
            'tokenOutput': 'Salida',
            'tokenReasoning': 'Razonamiento',
            'tokenTotal': 'Total',
            'tokenCost': 'Costo',
            'attachmentsUnit': 'adjuntos',
            'removeAttachment': 'Quitar adjunto',
            'uploading': 'Subiendo',
            'uploadError': 'Error al subir',
            'pendingDefault': 'Generando respuesta',
            'addAttachment': 'Adjuntar archivo',
            'dropToAttach': 'Suelta los archivos para adjuntar',
            'processRunning': 'Pensando y procesando',
            'processDone': 'Proceso de pensamiento',
            'toolsUnit': 'herramientas',
            'confirm': 'Confirmar',
            'reject': 'Cancelar',
            'submitAction': 'Enviar',
            'otherOption': 'Otro',
            'otherPlaceholder': 'Escribe otra respuesta',
            'highRisk': 'Acción de alto riesgo',
            'prevStep': 'Anterior',
            'nextStep': 'Siguiente',
            'copy': 'Copiar',
            'selectAll': 'Seleccionar todo',
        },
        'de': {
            'loading': 'Nachrichten werden geladen...',
            'empty': 'Noch keine Nachrichten',
            'loadMore': 'Ältere Nachrichten laden',
            'loadingMore': 'Wird geladen...',
            'placeholder': 'Nachricht eingeben, Enter zum Senden, Shift + Enter neue Zeile',
            'send': 'Senden',
            'sending': 'Senden',
            'cancel': 'Stoppen',
            'cancelling': 'Wird gestoppt',
            'retry': 'Erneut versuchen',
            'sendFailed': 'Senden fehlgeschlagen',
            'reasoning': 'Gedankengang',
            'expand': 'Ausklappen',
            'collapse': 'Einklappen',
            'expandAll': 'Mehr anzeigen',
            'viewDetail': 'Details',
            'hideDetail': 'Details ausblenden',
            'toolDone': 'Fertig',
            'toolRunning': 'Läuft',
            'toolWaiting': 'Wartet',
            'toolError': 'Fehlgeschlagen',
            'toolIncomplete': 'Keine Antwort',
            'toolBuiltin': 'Integriert',
            'submit': 'Eingabe',
            'requestParams': 'Anfrageparameter',
            'response': 'Ausgabe',
            'responseResult': 'Ergebnis',
            'responseError': 'Werkzeugfehler',
            'responseWaiting': 'Warte auf Werkzeugergebnis...',
            'responseMissing': 'Kein Ergebnis erhalten',
            'noParams': '(Keine Parameter)',
            'emptyResult': '(Leeres Ergebnis)',
            'moderated': 'Moderiert',
            'callFailed': 'Anfrage fehlgeschlagen',
            'tokenInput': 'Eingabe',
            'tokenCache': 'Cache',
            'tokenOutput': 'Ausgabe',
            'tokenReasoning': 'Denken',
            'tokenTotal': 'Gesamt',
            'tokenCost': 'Kosten',
            'attachmentsUnit': 'Anhänge',
            'removeAttachment': 'Anhang entfernen',
            'uploading': 'Wird hochgeladen',
            'uploadError': 'Upload fehlgeschlagen',
            'pendingDefault': 'Antwort wird erstellt',
            'addAttachment': 'Anhang hinzufügen',
            'dropToAttach': 'Dateien zum Anhängen hier ablegen',
            'processRunning': 'Denkt und verarbeitet',
            'processDone': 'Denkprozess',
            'toolsUnit': 'Werkzeuge',
            'confirm': 'Bestätigen',
            'reject': 'Abbrechen',
            'submitAction': 'Absenden',
            'otherOption': 'Sonstiges',
            'otherPlaceholder': 'Eigene Antwort eingeben',
            'highRisk': 'Riskante Aktion',
            'prevStep': 'Zurück',
            'nextStep': 'Weiter',
            'copy': 'Kopieren',
            'selectAll': 'Alles auswählen',
        },
        'fr': {
            'loading': 'Chargement des messages...',
            'empty': 'Aucun message',
            'loadMore': 'Charger les messages précédents',
            'loadingMore': 'Chargement...',
            'placeholder': 'Écrire un message, Entrée pour envoyer, Maj + Entrée nouvelle ligne',
            'send': 'Envoyer',
            'sending': 'Envoi',
            'cancel': 'Arrêter',
            'cancelling': 'Arrêt',
            'retry': 'Réessayer',
            'sendFailed': 'Échec de l’envoi',
            'reasoning': 'Raisonnement',
            'expand': 'Déplier',
            'collapse': 'Replier',
            'expandAll': 'Tout afficher',
            'viewDetail': 'Détails',
            'hideDetail': 'Masquer',
            'toolDone': 'Terminé',
            'toolRunning': 'En cours',
            'toolWaiting': 'En attente',
            'toolError': 'Échec',
            'toolIncomplete': 'Sans réponse',
            'toolBuiltin': 'Intégré',
            'submit': 'Entrée',
            'requestParams': 'Paramètres de requête',
            'response': 'Sortie',
            'responseResult': 'Résultat',
            'responseError': 'Erreur d’outil',
            'responseWaiting': 'En attente du résultat de l’outil...',
            'responseMissing': 'Aucun résultat reçu',
            'noParams': '(Aucun paramètre)',
            'emptyResult': '(Résultat vide)',
            'moderated': 'Modéré',
            'callFailed': 'Échec de la requête',
            'tokenInput': 'Entrée',
            'tokenCache': 'Cache',
            'tokenOutput': 'Sortie',
            'tokenReasoning': 'Réflexion',
            'tokenTotal': 'Total',
            'tokenCost': 'Coût',
            'attachmentsUnit': 'pièces jointes',
            'removeAttachment': 'Retirer la pièce jointe',
            'uploading': 'Téléversement',
            'uploadError': 'Échec du téléversement',
            'pendingDefault': 'Génération de la réponse',
            'addAttachment': 'Ajouter une pièce jointe',
            'dropToAttach': 'Déposez les fichiers pour les joindre',
            'processRunning': 'Réflexion et traitement',
            'processDone': 'Processus de réflexion',
            'toolsUnit': 'outils',
            'confirm': 'Confirmer',
            'reject': 'Annuler',
            'submitAction': 'Envoyer',
            'otherOption': 'Autre',
            'otherPlaceholder': 'Saisir une autre réponse',
            'highRisk': 'Action à haut risque',
            'prevStep': 'Précédent',
            'nextStep': 'Suivant',
            'copy': 'Copier',
            'selectAll': 'Tout sélectionner',
        },
        'pt': {
            'loading': 'Carregando mensagens...',
            'empty': 'Nenhuma mensagem ainda',
            'loadMore': 'Carregar mensagens anteriores',
            'loadingMore': 'Carregando...',
            'placeholder': 'Digite uma mensagem, Enter para enviar, Shift + Enter nova linha',
            'send': 'Enviar',
            'sending': 'Enviando',
            'cancel': 'Parar',
            'cancelling': 'Parando',
            'retry': 'Tentar novamente',
            'sendFailed': 'Falha ao enviar',
            'reasoning': 'Raciocínio',
            'expand': 'Expandir',
            'collapse': 'Recolher',
            'expandAll': 'Mostrar tudo',
            'viewDetail': 'Detalhes',
            'hideDetail': 'Ocultar detalhes',
            'toolDone': 'Concluído',
            'toolRunning': 'Executando',
            'toolWaiting': 'Aguardando',
            'toolError': 'Falhou',
            'toolIncomplete': 'Sem resposta',
            'toolBuiltin': 'Integrada',
            'submit': 'Entrada',
            'requestParams': 'Parâmetros da solicitação',
            'response': 'Saída',
            'responseResult': 'Resultado',
            'responseError': 'Erro da ferramenta',
            'responseWaiting': 'Aguardando resultado da ferramenta...',
            'responseMissing': 'Nenhum resultado recebido',
            'noParams': '(Sem parâmetros)',
            'emptyResult': '(Resultado vazio)',
            'moderated': 'Moderado',
            'callFailed': 'Falha na solicitação',
            'tokenInput': 'Entrada',
            'tokenCache': 'Cache',
            'tokenOutput': 'Saída',
            'tokenReasoning': 'Raciocínio',
            'tokenTotal': 'Total',
            'tokenCost': 'Custo',
            'attachmentsUnit': 'anexos',
            'removeAttachment': 'Remover anexo',
            'uploading': 'Enviando',
            'uploadError': 'Falha no envio',
            'pendingDefault': 'Gerando resposta',
            'addAttachment': 'Adicionar anexo',
            'dropToAttach': 'Solte os arquivos para anexar',
            'processRunning': 'Pensando e processando',
            'processDone': 'Processo de raciocínio',
            'toolsUnit': 'ferramentas',
            'confirm': 'Confirmar',
            'reject': 'Cancelar',
            'submitAction': 'Enviar',
            'otherOption': 'Outro',
            'otherPlaceholder': 'Digite outra resposta',
            'highRisk': 'Ação de alto risco',
            'prevStep': 'Anterior',
            'nextStep': 'Próximo',
            'copy': 'Copiar',
            'selectAll': 'Selecionar tudo',
        },
        'ru': {
            'loading': 'Загрузка сообщений...',
            'empty': 'Сообщений пока нет',
            'loadMore': 'Загрузить ранние сообщения',
            'loadingMore': 'Загрузка...',
            'placeholder': 'Введите сообщение, Enter — отправить, Shift + Enter — перенос',
            'send': 'Отправить',
            'sending': 'Отправка',
            'cancel': 'Остановить',
            'cancelling': 'Остановка',
            'retry': 'Повторить',
            'sendFailed': 'Ошибка отправки',
            'reasoning': 'Ход мыслей',
            'expand': 'Развернуть',
            'collapse': 'Свернуть',
            'expandAll': 'Показать полностью',
            'viewDetail': 'Подробнее',
            'hideDetail': 'Скрыть',
            'toolDone': 'Готово',
            'toolRunning': 'Выполняется',
            'toolWaiting': 'Ожидание',
            'toolError': 'Ошибка',
            'toolIncomplete': 'Нет ответа',
            'toolBuiltin': 'Встроенный',
            'submit': 'Запрос',
            'requestParams': 'Параметры запроса',
            'response': 'Ответ',
            'responseResult': 'Результат',
            'responseError': 'Ошибка инструмента',
            'responseWaiting': 'Ожидание результата инструмента...',
            'responseMissing': 'Результат не получен',
            'noParams': '(Нет параметров)',
            'emptyResult': '(Пустой результат)',
            'moderated': 'Заблокировано модерацией',
            'callFailed': 'Ошибка запроса',
            'tokenInput': 'Вход',
            'tokenCache': 'Кэш',
            'tokenOutput': 'Выход',
            'tokenReasoning': 'Мысли',
            'tokenTotal': 'Всего',
            'tokenCost': 'Стоимость',
            'attachmentsUnit': 'вложений',
            'removeAttachment': 'Удалить вложение',
            'uploading': 'Загрузка',
            'uploadError': 'Ошибка загрузки',
            'pendingDefault': 'Формирование ответа',
            'addAttachment': 'Добавить вложение',
            'dropToAttach': 'Отпустите файлы, чтобы прикрепить',
            'processRunning': 'Обдумывание и обработка',
            'processDone': 'Процесс размышления',
            'toolsUnit': 'инстр.',
            'confirm': 'Подтвердить',
            'reject': 'Отмена',
            'submitAction': 'Отправить',
            'otherOption': 'Другое',
            'otherPlaceholder': 'Введите свой вариант',
            'highRisk': 'Опасное действие',
            'prevStep': 'Назад',
            'nextStep': 'Далее',
            'copy': 'Копировать',
            'selectAll': 'Выделить всё',
        },
        'it': {
            'loading': 'Caricamento messaggi...',
            'empty': 'Nessun messaggio',
            'loadMore': 'Carica messaggi precedenti',
            'loadingMore': 'Caricamento...',
            'placeholder': 'Scrivi un messaggio, Invio per inviare, Shift + Invio a capo',
            'send': 'Invia',
            'sending': 'Invio',
            'cancel': 'Ferma',
            'cancelling': 'Arresto',
            'retry': 'Riprova',
            'sendFailed': 'Invio non riuscito',
            'reasoning': 'Ragionamento',
            'expand': 'Espandi',
            'collapse': 'Comprimi',
            'expandAll': 'Mostra tutto',
            'viewDetail': 'Dettagli',
            'hideDetail': 'Nascondi',
            'toolDone': 'Completato',
            'toolRunning': 'In esecuzione',
            'toolWaiting': 'In attesa',
            'toolError': 'Fallito',
            'toolIncomplete': 'Nessuna risposta',
            'toolBuiltin': 'Integrato',
            'submit': 'Input',
            'requestParams': 'Parametri richiesta',
            'response': 'Output',
            'responseResult': 'Risultato',
            'responseError': 'Errore strumento',
            'responseWaiting': 'In attesa del risultato dello strumento...',
            'responseMissing': 'Nessun risultato ricevuto',
            'noParams': '(Nessun parametro)',
            'emptyResult': '(Risultato vuoto)',
            'moderated': 'Moderato',
            'callFailed': 'Richiesta fallita',
            'tokenInput': 'Input',
            'tokenCache': 'Cache',
            'tokenOutput': 'Output',
            'tokenReasoning': 'Ragionamento',
            'tokenTotal': 'Totale',
            'tokenCost': 'Costo',
            'attachmentsUnit': 'allegati',
            'removeAttachment': 'Rimuovi allegato',
            'uploading': 'Caricamento',
            'uploadError': 'Caricamento fallito',
            'pendingDefault': 'Generazione risposta',
            'addAttachment': 'Aggiungi allegato',
            'dropToAttach': 'Rilascia i file per allegarli',
            'processRunning': 'Elaborazione in corso',
            'processDone': 'Processo di ragionamento',
            'toolsUnit': 'strumenti',
            'confirm': 'Conferma',
            'reject': 'Annulla',
            'submitAction': 'Invia',
            'otherOption': 'Altro',
            'otherPlaceholder': 'Inserisci risposta personalizzata',
            'highRisk': 'Azione ad alto rischio',
            'prevStep': 'Indietro',
            'nextStep': 'Avanti',
            'copy': 'Copia',
            'selectAll': 'Seleziona tutto',
        },
        'tr': {
            'loading': 'Mesajlar yükleniyor...',
            'empty': 'Henüz mesaj yok',
            'loadMore': 'Önceki mesajları yükle',
            'loadingMore': 'Yükleniyor...',
            'placeholder': 'Mesaj yazın, göndermek için Enter, yeni satır için Shift + Enter',
            'send': 'Gönder',
            'sending': 'Gönderiliyor',
            'cancel': 'Durdur',
            'cancelling': 'Durduruluyor',
            'retry': 'Tekrar dene',
            'sendFailed': 'Gönderilemedi',
            'reasoning': 'Düşünme süreci',
            'expand': 'Genişlet',
            'collapse': 'Daralt',
            'expandAll': 'Tümünü göster',
            'viewDetail': 'Detaylar',
            'hideDetail': 'Gizle',
            'toolDone': 'Tamamlandı',
            'toolRunning': 'Çalışıyor',
            'toolWaiting': 'Bekliyor',
            'toolError': 'Başarısız',
            'toolIncomplete': 'Yanıt yok',
            'toolBuiltin': 'Yerleşik',
            'submit': 'Girdi',
            'requestParams': 'İstek parametreleri',
            'response': 'Çıktı',
            'responseResult': 'Yanıt sonucu',
            'responseError': 'Araç hatası',
            'responseWaiting': 'Araç sonucu bekleniyor...',
            'responseMissing': 'Sonuç alınamadı',
            'noParams': '(Parametre yok)',
            'emptyResult': '(Boş sonuç)',
            'moderated': 'Denetlendi',
            'callFailed': 'İstek başarısız',
            'tokenInput': 'Girdi',
            'tokenCache': 'Önbellek',
            'tokenOutput': 'Çıktı',
            'tokenReasoning': 'Düşünme',
            'tokenTotal': 'Toplam',
            'tokenCost': 'Maliyet',
            'attachmentsUnit': 'ek',
            'removeAttachment': 'Eki kaldır',
            'uploading': 'Yükleniyor',
            'uploadError': 'Yükleme başarısız',
            'pendingDefault': 'Yanıt oluşturuluyor',
            'addAttachment': 'Ek ekle',
            'dropToAttach': 'Eklemek için dosyaları bırakın',
            'processRunning': 'Düşünüyor ve işliyor',
            'processDone': 'Düşünme süreci',
            'toolsUnit': 'araç',
            'confirm': 'Onayla',
            'reject': 'İptal',
            'submitAction': 'Gönder',
            'otherOption': 'Diğer',
            'otherPlaceholder': 'Özel yanıt girin',
            'highRisk': 'Yüksek riskli işlem',
            'prevStep': 'Önceki',
            'nextStep': 'Sonraki',
            'copy': 'Kopyala',
            'selectAll': 'Tümünü seç',
        },
    };

    /** --- 思考过程展开状态表 --- */
    public reasoningOpen: Record<string, boolean> = {};

    /** --- 聚合过程块手动展开/折叠状态表 --- */
    public processOpen: Record<string, boolean> = {};

    /** --- 工具卡片详情展开状态表 --- */
    public toolOpen: Record<string, boolean> = {};

    /** --- 超长用户消息展开状态表 --- */
    public textExpanded: Record<string, boolean> = {};

    /** --- 流式消息渲染节流快照表 --- */
    public streamSnapshots: Record<string, { 'content': string; 'reasoning': string; }> = {};

    /** --- 底部内联交互卡片草稿状态 --- */
    public interactionDraft: {
        'id': string;
        'step': number;
        'values': Record<string, string | string[]>;
        'customText': Record<string, string>;
        'customSelected': Record<string, boolean>;
    } = {
            'id': '',
            'step': 0,
            'values': {},
            'customText': {},
            'customSelected': {},
        };

    /** --- 右键菜单当前目标消息 --- */
    public activeMenuMessage: clickgo.control.IChatMessage | null = null;

    /** --- 纯文本内置右键菜单当前是否存在有效选区 --- */
    public textMenuHasSelection: boolean = false;

    /** --- 纯文本内置右键菜单当前目标是否存在可选内容 --- */
    public textMenuHasContent: boolean = false;

    /** --- marked 模块是否就绪 --- */
    public markedReady: boolean = false;

    /** --- 文件拖拽悬停遮罩是否激活 --- */
    public dropActive: boolean = false;

    /** --- 拖拽嵌套层数计数，避免子节点进出触发遮罩闪烁 --- */
    private _dragDepth: number = 0;

    /** --- 非响应式运行缓存，避免按键或流式输出时重复解析与分配 --- */
    public access: {
        'toolInputCache'?: WeakMap<object, { 'raw': string | undefined; 'text': string; }>;
        'toolOutputCache'?: WeakMap<object, { 'raw': string | undefined; 'text': string; }>;
        'collapsibleCache'?: WeakMap<object, { 'content': string; 'limit': number; 'value': boolean; }>;
        'attachmentCache'?: WeakMap<object, {
            'length': number;
            'images': clickgo.control.IChatAttachment[];
            'files': clickgo.control.IChatAttachment[];
        }>;
        'scrollableCache'?: Map<string, boolean>;
        'streamTimerId'?: number;
        'streamLastSync'?: number;
        'textMenuTarget'?: HTMLElement | null;
        'textMenuSelection'?: { 'text': string; 'range': Range; } | null;
    } = {};

    /** --- 消息流最大宽度样式 --- */
    public get streamStyle(): Record<string, string> {
        const mw = this.props.maxWidth;
        if (typeof mw === 'number') {
            return mw > 0 ? { 'max-width': `${mw}px` } : {};
        }
        return mw ? { 'max-width': mw } : {};
    }

    /** --- 输入占位文案 --- */
    public get composerPlaceholder(): string {
        return this.props.placeholder || this.l('placeholder');
    }

    /** --- 空态提示文案 --- */
    public get emptyMessageText(): string {
        return this.props.emptyText || this.l('empty');
    }

    /** --- 是否允许点击发送 --- */
    public get canSend(): boolean {
        if (this.propBoolean('disabled') || this.propBoolean('sending')) {
            return false;
        }
        const hasText = Boolean((this.props.modelValue ?? '').trim());
        const hasAttach = Array.isArray(this.props.attachments) && this.props.attachments.length > 0;
        return hasText || hasAttach;
    }

    /** --- 正文 marked 补充排版样式 --- */
    public readonly markedCss: string = MARKED_CSS;

    /** --- 思考过程 marked 样式 --- */
    public readonly reasoningMarkedCss: string = REASONING_MARKED_CSS;

    /** --- 计算单条消息展示形态（bubble / flat） --- */
    public resolveVariant(msg: clickgo.control.IChatMessage): 'bubble' | 'flat' {
        if (msg.variant) {
            return msg.variant;
        }
        if (msg.side === 'self') {
            return 'bubble';
        }
        return this.props.peerVariant === 'flat' ? 'flat' : 'bubble';
    }

    /** --- 是否为居中系统消息 --- */
    public isSystemMessage(msg: clickgo.control.IChatMessage): boolean {
        return msg.side === 'center' || msg.type === 'system';
    }

    /** --- 是否显示该条消息头像 --- */
    public shouldShowAvatar(msg: clickgo.control.IChatMessage): boolean {
        if (this.isSystemMessage(msg)) {
            return false;
        }
        if (msg.showAvatar !== undefined) {
            return msg.showAvatar;
        }
        return this.propBoolean('showAvatar');
    }

    /** --- 是否显示该条消息昵称/角色标 --- */
    public shouldShowName(msg: clickgo.control.IChatMessage): boolean {
        if (this.isSystemMessage(msg)) {
            return false;
        }
        if (msg.showName !== undefined) {
            return msg.showName;
        }
        const hasLabel = Boolean(msg.sender?.name) || Boolean(msg.sender?.tag);
        if (this.propBoolean('showName')) {
            return hasLabel;
        }
        return this.resolveVariant(msg) === 'flat' && hasLabel;
    }

    /** --- 头像首字兜底 --- */
    public senderInitial(msg: clickgo.control.IChatMessage): string {
        const name = (msg.sender?.name ?? '').trim();
        if (!name) {
            return msg.side === 'self' ? 'U' : 'A';
        }
        return name.charAt(0).toUpperCase();
    }

    /** --- 是否显示时间戳 --- */
    public hasTime(msg: clickgo.control.IChatMessage): boolean {
        return this.propBoolean('showTime') && msg.time !== undefined && msg.time !== '' && msg.time !== 0;
    }

    /** --- 时间是否为 Unix 秒时间戳 --- */
    public isNumericTime(msg: clickgo.control.IChatMessage): boolean {
        return typeof msg.time === 'number' && msg.time > 0;
    }

    /** --- 判断该条消息正文是否应以超长折叠态显示 --- */
    public isMessageCollapsible(msg: clickgo.control.IChatMessage): boolean {
        if (msg.side !== 'self' || msg.collapsible === false) {
            return false;
        }
        const limit = this.propNumber('collapseLines') || 0;
        if (limit <= 0) {
            return false;
        }
        const content = msg.content ?? '';
        const cached = this.access.collapsibleCache?.get(msg);
        if (cached?.content === content && cached.limit === limit) {
            return cached.value;
        }
        const value = estimateVisualLines(content, 44) > limit;
        (this.access.collapsibleCache ??= new WeakMap()).set(msg, {
            'content': content,
            'limit': limit,
            'value': value,
        });
        return value;
    }

    /** --- 单条超长消息是否已展开 --- */
    public isTextExpanded(id: string): boolean {
        return Boolean(this.textExpanded[id]);
    }

    /** --- 切换超长消息展开态 --- */
    public toggleTextExpand(id: string): void {
        this.textExpanded[id] = !this.textExpanded[id];
    }

    /** --- 按附件数组引用缓存图片与文件分组 --- */
    private _splitAttachments(msg: clickgo.control.IChatMessage): {
        'images': clickgo.control.IChatAttachment[];
        'files': clickgo.control.IChatAttachment[];
    } {
        const list = msg.attachments;
        if (!list?.length) {
            return EMPTY_ATTACHMENT_SPLIT;
        }
        const cached = this.access.attachmentCache?.get(list);
        if (cached?.length === list.length) {
            return cached;
        }
        const images: clickgo.control.IChatAttachment[] = [];
        const files: clickgo.control.IChatAttachment[] = [];
        for (const item of list) {
            if (item.type === 'image') {
                images.push(item);
            }
            else {
                files.push(item);
            }
        }
        const entry = {
            'length': list.length,
            'images': images,
            'files': files,
        };
        (this.access.attachmentCache ??= new WeakMap()).set(list, entry);
        return entry;
    }

    /** --- 提取消息中的图片附件 --- */
    public imageAttachments(msg: clickgo.control.IChatMessage): clickgo.control.IChatAttachment[] {
        return this._splitAttachments(msg).images;
    }

    /** --- 提取消息中的非图片文件附件 --- */
    public fileAttachments(msg: clickgo.control.IChatMessage): clickgo.control.IChatAttachment[] {
        return this._splitAttachments(msg).files;
    }

    /** --- 格式化附件字节大小为易读文本 --- */
    public formatSize(size?: number): string {
        if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) {
            return '';
        }
        if (size < 1024) {
            return `${Math.round(size)} B`;
        }
        if (size < 1024 * 1024) {
            return `${(size / 1024).toFixed(1)} KB`;
        }
        return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    }

    /** --- 思考过程展开态（流式思考且尚未产出正文时自动展开，用户手动切换后优先尊重手动状态） --- */
    public isReasoningOpen(key: string, msg?: clickgo.control.IChatMessage): boolean {
        if (this.reasoningOpen[key] !== undefined) {
            return Boolean(this.reasoningOpen[key]);
        }
        if (msg?.streaming && !msg.content) {
            return true;
        }
        return false;
    }

    /** --- 切换思考过程展开态 --- */
    public toggleReasoning(key: string, msg?: clickgo.control.IChatMessage): void {
        this.reasoningOpen[key] = !this.isReasoningOpen(key, msg);
    }

    /** --- 过程内独立思考步骤展开态（单步纯思考或运行中末步默认展开，多步历史默认折叠，手动切换后优先尊重手动状态） --- */
    public isProcessReasoningOpen(
        msg: clickgo.control.IChatMessage,
        step: clickgo.control.IChatProcessStep,
        idx: number
    ): boolean {
        if (this.reasoningOpen[step.id] !== undefined) {
            return Boolean(this.reasoningOpen[step.id]);
        }
        const steps = this.processSteps(msg);
        if (steps.length <= 1) {
            return true;
        }
        return msg.process?.status === 'running' && idx === steps.length - 1;
    }

    /** --- 切换过程内独立思考步骤展开态 --- */
    public toggleProcessReasoning(
        msg: clickgo.control.IChatMessage,
        step: clickgo.control.IChatProcessStep,
        idx: number
    ): void {
        this.reasoningOpen[step.id] = !this.isProcessReasoningOpen(msg, step, idx);
    }

    /** --- 经过过程聚合后的展示消息流（开启 collapseProcess 时将同回合内最终回复前的思考、工具与中间过渡说明统一归组） --- */
    public get displayMessages(): clickgo.control.IChatMessage[] {
        const list = Array.isArray(this.props.messages) ? this.props.messages : [];
        if (!this.propBoolean('collapseProcess')) {
            return list;
        }
        const showReasoning = this.propBoolean('showReasoning');
        const toolMode = this.props.toolMode;
        const result: clickgo.control.IChatMessage[] = [];
        let turnBuf: clickgo.control.IChatMessage[] = [];

        const isProcessCarrier = (item: clickgo.control.IChatMessage): boolean =>
            item.type === 'reasoning' || item.type === 'tool' || item.type === 'process';

        const flushTurn = (isAtEnd: boolean): void => {
            if (!turnBuf.length) {
                return;
            }
            const turn = turnBuf;
            turnBuf = [];

            let lastProcessIdx = -1;
            for (let i = turn.length - 1; i >= 0; --i) {
                if (isProcessCarrier(turn[i])) {
                    lastProcessIdx = i;
                    break;
                }
            }
            if (lastProcessIdx === -1) {
                for (const item of turn) {
                    result.push(item);
                }
                return;
            }

            const head = turn.slice(0, lastProcessIdx + 1);
            const tail = turn.slice(lastProcessIdx + 1);
            const tailHasStreaming = tail.some(item => Boolean(item.streaming));

            let steps: clickgo.control.IChatProcessStep[] = [];
            let firstId = '';
            let hasRunning = false;
            let hasError = false;

            const emitSegment = (segAtEnd: boolean): void => {
                if (!steps.length) {
                    return;
                }
                const isRunning = hasRunning || (segAtEnd && (this.propBoolean('pending') || tailHasStreaming));
                result.push({
                    'id': `proc_${firstId}`,
                    'side': 'peer',
                    'type': 'process',
                    'process': {
                        'status': isRunning ? 'running' : (hasError ? 'error' : 'done'),
                        'steps': steps,
                    },
                });
                steps = [];
                firstId = '';
                hasRunning = false;
                hasError = false;
            };

            for (const item of head) {
                if (item.type === 'reasoning') {
                    if (!firstId) {
                        firstId = item.id;
                    }
                    if (item.streaming) {
                        hasRunning = true;
                    }
                    if (showReasoning && (item.content || item.streaming)) {
                        steps.push({
                            'id': item.id,
                            'type': 'reasoning',
                            'content': item.content ?? '',
                            'token': item.token,
                        });
                    }
                    continue;
                }
                if (item.type === 'tool') {
                    if (!firstId) {
                        firstId = item.id;
                    }
                    if (item.streaming) {
                        hasRunning = true;
                    }
                    const tools = item.tools ?? [];
                    for (const t of tools) {
                        if (t.status === 'running' || t.status === 'waiting') {
                            hasRunning = true;
                        }
                        else if (t.status === 'error') {
                            hasError = true;
                        }
                    }
                    const hasVisibleReasoning = showReasoning && Boolean(item.reasoning);
                    const hasVisibleTools = toolMode !== 'hidden' && tools.length > 0;
                    if (hasVisibleReasoning || hasVisibleTools) {
                        steps.push({
                            'id': item.id,
                            'type': 'tool',
                            'tools': hasVisibleTools ? tools : [],
                            'reasoning': hasVisibleReasoning ? item.reasoning : undefined,
                            'token': item.token,
                        });
                    }
                    continue;
                }
                if (item.type === 'process') {
                    if (!firstId) {
                        firstId = item.id;
                    }
                    if (item.process?.status === 'running') {
                        hasRunning = true;
                    }
                    else if (item.process?.status === 'error') {
                        hasError = true;
                    }
                    for (const step of (item.process?.steps ?? [])) {
                        if (step.type === 'reasoning' && !showReasoning) {
                            continue;
                        }
                        if (step.type === 'tool') {
                            for (const t of (step.tools ?? [])) {
                                if (t.status === 'running' || t.status === 'waiting') {
                                    hasRunning = true;
                                }
                                else if (t.status === 'error') {
                                    hasError = true;
                                }
                            }
                        }
                        steps.push(step);
                    }
                    continue;
                }
                // --- 同一回合内位于后续工具/思考之前的纯文本过渡说明：运行中在过程块内可见，结束后一同折叠 ---
                if ((item.type === 'markdown' || item.type === 'text') && !(item.attachments?.length)) {
                    if (!firstId) {
                        firstId = item.id;
                    }
                    if (item.streaming) {
                        hasRunning = true;
                    }
                    if (showReasoning && item.reasoning) {
                        steps.push({
                            'id': `rs_${item.id}`,
                            'type': 'reasoning',
                            'content': item.reasoning,
                            'token': item.token,
                        });
                    }
                    if (item.content?.trim() || item.streaming) {
                        steps.push({
                            'id': item.id,
                            'type': 'text',
                            'content': item.content ?? '',
                            'markdown': item.type === 'markdown',
                            'token': item.token,
                            'cost': item.cost,
                        });
                    }
                    continue;
                }
                // --- 含附件或自定义卡片的中间消息保持独立展示，避免吞掉附件 ---
                emitSegment(false);
                result.push(item);
            }

            emitSegment(isAtEnd);
            for (const item of tail) {
                result.push(item);
            }
        };

        for (const msg of list) {
            if (msg.side === 'self' || msg.side === 'center' || msg.type === 'system' || msg.type === 'error') {
                flushTurn(false);
                result.push(msg);
            }
            else {
                turnBuf.push(msg);
            }
        }
        flushTurn(true);
        return result;
    }

    /** --- 返回 process 或独立 tool 消息的步骤列表，共用同一套步骤卡片渲染 --- */
    public processSteps(msg: clickgo.control.IChatMessage): clickgo.control.IChatProcessStep[] {
        if (msg.type === 'process') {
            return msg.process?.steps ?? [];
        }
        if (msg.type === 'tool') {
            return [{
                'id': msg.id,
                'type': 'tool',
                'tools': msg.tools ?? [],
                'reasoning': msg.reasoning,
                'token': msg.token,
            }];
        }
        return [];
    }

    /** --- 判断过程块是否展开（进行中默认展开，完成后自动收起；用户手动切换后优先尊重手动状态） --- */
    public isProcessOpen(msg: clickgo.control.IChatMessage): boolean {
        if (this.processOpen[msg.id] !== undefined) {
            return Boolean(this.processOpen[msg.id]);
        }
        return msg.process?.status === 'running';
    }

    /** --- 切换过程块展开/折叠态 --- */
    public toggleProcess(msg: clickgo.control.IChatMessage): void {
        this.processOpen[msg.id] = !this.isProcessOpen(msg);
    }

    /** --- 生成过程块标题摘要（展示运行态或已完成工具数与耗时） --- */
    public processSummary(msg: clickgo.control.IChatMessage): string {
        const proc = msg.process;
        if (!proc) {
            return this.l('processDone');
        }
        if (proc.title) {
            return proc.title;
        }
        let toolCount = 0;
        let activeTool = '';
        for (const step of proc.steps) {
            if (step.type === 'tool' && step.tools?.length) {
                toolCount += step.tools.length;
                for (const t of step.tools) {
                    if (t.status === 'running' || t.status === 'waiting') {
                        activeTool = this.props.toolMode === 'compact'
                            ? (t.display && t.display.length > 0 ? t.display : t.name)
                            : t.name;
                    }
                }
            }
        }
        const parts: string[] = [
            proc.status === 'running' ? this.l('processRunning') : this.l('processDone'),
        ];
        if (proc.status === 'running' && activeTool) {
            parts.push(activeTool);
        }
        else if (toolCount > 0) {
            parts.push(`${toolCount} ${this.l('toolsUnit')}`);
        }
        if (proc.duration) {
            parts.push(proc.duration);
        }
        return parts.join(' · ');
    }

    /** --- 获取正文展示文本（流式消息走节流快照避免高频重解析 Markdown） --- */
    public renderedContent(msg: clickgo.control.IChatMessage): string {
        if (!msg.streaming) {
            return msg.content ?? '';
        }
        const snap = this.streamSnapshots[msg.id];
        return snap ? snap.content : (msg.content ?? '');
    }

    /** --- 获取思考过程展示文本（流式消息走节流快照） --- */
    public renderedReasoning(msg: clickgo.control.IChatMessage): string {
        if (!msg.streaming) {
            return msg.reasoning ?? '';
        }
        const snap = this.streamSnapshots[msg.id];
        return snap ? snap.reasoning : (msg.reasoning ?? '');
    }

    /** --- 立即将所有活跃流式消息同步到渲染快照，并清理已结束消息的旧快照 --- */
    private _flushStreamingSnapshots(): void {
        const list = Array.isArray(this.props.messages) ? this.props.messages : [];
        const activeIds = new Set<string>();
        for (const msg of list) {
            if (!msg.streaming) {
                continue;
            }
            activeIds.add(msg.id);
            const nextContent = msg.content ?? '';
            const nextReasoning = msg.reasoning ?? '';
            const prev = this.streamSnapshots[msg.id];
            if (prev?.content !== nextContent || prev.reasoning !== nextReasoning) {
                this.streamSnapshots[msg.id] = {
                    'content': nextContent,
                    'reasoning': nextReasoning,
                };
            }
        }
        for (const id of Object.keys(this.streamSnapshots)) {
            if (!activeIds.has(id)) {
                delete this.streamSnapshots[id];
            }
        }
        this.access.streamLastSync = Date.now();
    }

    /** --- 按 streamThrottle 毫秒节流同步流式消息快照 --- */
    public syncStreamingMessages(): void {
        const list = Array.isArray(this.props.messages) ? this.props.messages : [];
        const hasStreaming = list.some(item => item.streaming);
        if (!hasStreaming) {
            if (Object.keys(this.streamSnapshots).length) {
                this._flushStreamingSnapshots();
            }
            this._clearStreamTimer();
            return;
        }
        const throttleMs = Math.max(0, this.propNumber('streamThrottle'));
        const now = Date.now();
        const last = this.access.streamLastSync ?? 0;
        const hasUnsyncedFirst = list.some(item => item.streaming && !this.streamSnapshots[item.id]);
        if (throttleMs === 0 || hasUnsyncedFirst || now - last >= throttleMs || !clickgo.task?.createTimer) {
            this._clearStreamTimer();
            this._flushStreamingSnapshots();
            return;
        }
        if (this.access.streamTimerId === undefined) {
            const waitMs = Math.max(16, throttleMs - (now - last));
            const timerId = clickgo.task.createTimer(this, () => {
                this.access.streamTimerId = undefined;
                this._flushStreamingSnapshots();
            }, waitMs, { 'formId': this.formId, 'count': 1 });
            if (timerId > 0) {
                this.access.streamTimerId = timerId;
            }
            else {
                this._flushStreamingSnapshots();
            }
        }
    }

    /** --- 取消未触发的流式渲染节流定时器 --- */
    private _clearStreamTimer(): void {
        if (this.access.streamTimerId !== undefined) {
            clickgo.task?.removeTimer?.(this, this.access.streamTimerId);
            this.access.streamTimerId = undefined;
        }
    }

    /** --- 同步初始化底部内联交互卡片草稿状态 --- */
    public syncInteractionDraft(interaction?: clickgo.control.IChatInteraction | null): void {
        const target = interaction === undefined ? this.props.interaction : interaction;
        if (!target) {
            if (this.interactionDraft.id) {
                this.interactionDraft = {
                    'id': '',
                    'step': 0,
                    'values': {},
                    'customText': {},
                    'customSelected': {},
                };
            }
            return;
        }
        if (this.interactionDraft.id === target.id) {
            const total = target.fields?.length ?? 0;
            if (total > 0 && this.interactionDraft.step >= total) {
                this.interactionDraft.step = total - 1;
            }
            return;
        }
        const values: Record<string, string | string[]> = {};
        const customText: Record<string, string> = {};
        const customSelected: Record<string, boolean> = {};
        for (const field of target.fields ?? []) {
            if (field.type === 'checkbox') {
                values[field.key] = Array.isArray(field.defaultValue) ? [...field.defaultValue] : [];
            }
            else {
                values[field.key] = typeof field.defaultValue === 'string' ? field.defaultValue : '';
            }
            customText[field.key] = '';
            customSelected[field.key] = false;
        }
        this.interactionDraft = {
            'id': target.id,
            'step': 0,
            'values': values,
            'customText': customText,
            'customSelected': customSelected,
        };
    }

    /** --- 当前交互卡片是否处于多题分步模式 --- */
    public get isInteractionStepped(): boolean {
        const interaction = this.props.interaction;
        if (interaction?.kind !== 'form' || interaction.layout === 'all') {
            return false;
        }
        return (interaction.fields?.length ?? 0) > 1;
    }

    /** --- 当前交互卡片的总步数 --- */
    public get interactionTotalSteps(): number {
        return this.props.interaction?.fields?.length ?? 0;
    }

    /** --- 当前步索引（0 开始） --- */
    public get interactionStepIndex(): number {
        this.syncInteractionDraft();
        const total = this.interactionTotalSteps;
        if (total <= 0) {
            return 0;
        }
        return Math.min(Math.max(0, this.interactionDraft.step), total - 1);
    }

    /** --- 是否位于第一步 --- */
    public get isFirstInteractionStep(): boolean {
        return this.interactionStepIndex <= 0;
    }

    /** --- 是否位于最后一步 --- */
    public get isLastInteractionStep(): boolean {
        const total = this.interactionTotalSteps;
        return total <= 1 || this.interactionStepIndex >= total - 1;
    }

    /** --- 当前应展示的交互字段列表（分步模式仅展示当前题，全展开模式展示全部） --- */
    public get interactionActiveFields(): clickgo.control.IChatInteractionField[] {
        const interaction = this.props.interaction;
        const fields = interaction?.fields ?? [];
        if (!fields.length) {
            return [];
        }
        if (!this.isInteractionStepped) {
            return fields;
        }
        return [fields[this.interactionStepIndex]];
    }

    /** --- 按选项文案密度选择自适应网格密度类（带描述或长选项用宽格，短标签用紧凑格） --- */
    public interactionOptionGridClass(field: clickgo.control.IChatInteractionField): string {
        const opts = field.options ?? [];
        const hasRichOption = opts.some(opt => Boolean(opt.desc) || opt.label.length > 16);
        return hasRichOption ? 'cols-wide' : 'cols-compact';
    }

    /** --- 校验单个交互字段是否满足必填条件并计算最终值 --- */
    private _resolveInteractionField(
        field: clickgo.control.IChatInteractionField
    ): { 'valid': boolean; 'value': string | string[]; } {
        if (field.type === 'checkbox') {
            const raw = this.interactionDraft.values[field.key];
            const list = Array.isArray(raw) ? [...raw] : [];
            if (field.allowCustom && this.interactionDraft.customSelected[field.key]) {
                const extra = (this.interactionDraft.customText[field.key] ?? '').trim();
                if (extra) {
                    list.push(extra);
                }
            }
            return {
                'valid': !field.required || list.length > 0,
                'value': list,
            };
        }
        if (field.type === 'radio') {
            const val = field.allowCustom && this.interactionDraft.customSelected[field.key]
                ? (this.interactionDraft.customText[field.key] ?? '').trim()
                : String(this.interactionDraft.values[field.key] ?? '').trim();
            return {
                'valid': !field.required || Boolean(val),
                'value': val,
            };
        }
        const val = String(this.interactionDraft.values[field.key] ?? '').trim();
        return {
            'valid': !field.required || Boolean(val),
            'value': val,
        };
    }

    /** --- 当前步骤是否满足必填校验，允许进入下一题 --- */
    public get canNextInteractionStep(): boolean {
        const interaction = this.props.interaction;
        if (!interaction || interaction.submitting || !this.isInteractionStepped || this.isLastInteractionStep) {
            return false;
        }
        this.syncInteractionDraft(interaction);
        const current = interaction.fields?.[this.interactionStepIndex];
        return current ? this._resolveInteractionField(current).valid : false;
    }

    /** --- 切换至上一题 --- */
    public prevInteractionStep(): void {
        if (!this.isInteractionStepped || this.isFirstInteractionStep) {
            return;
        }
        this.interactionDraft.step = this.interactionStepIndex - 1;
    }

    /** --- 切换至下一题（校验当前题必填） --- */
    public nextInteractionStep(): void {
        if (!this.canNextInteractionStep) {
            return;
        }
        this.interactionDraft.step = this.interactionStepIndex + 1;
    }

    /** --- 按下标跳转步骤（允许向前回看；向后跳转前校验当前题必填） --- */
    public goInteractionStep(index: number): void {
        if (!this.isInteractionStepped) {
            return;
        }
        const total = this.interactionTotalSteps;
        if (index < 0 || index >= total || index === this.interactionStepIndex) {
            return;
        }
        if (index > this.interactionStepIndex && !this.canNextInteractionStep) {
            return;
        }
        this.interactionDraft.step = index;
    }

    /** --- 单行输入框按 Enter 自动推进下一题或提交 --- */
    public onInteractionInputKeydown(e: KeyboardEvent): void {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) {
            return;
        }
        e.preventDefault();
        if (this.isInteractionStepped && !this.isLastInteractionStep) {
            this.nextInteractionStep();
        }
        else {
            this.submitInteraction();
        }
    }

    /** --- 读取内联交互卡片当前字段文本或单选值 --- */
    public interactionSingleValue(key: string): string {
        this.syncInteractionDraft();
        const val = this.interactionDraft.values[key];
        return typeof val === 'string' ? val : '';
    }

    /** --- 判断内联交互卡片多选或单选某选项是否选中 --- */
    public isInteractionOptionSelected(field: clickgo.control.IChatInteractionField, value: string): boolean {
        this.syncInteractionDraft();
        if (field.type === 'checkbox') {
            const list = this.interactionDraft.values[field.key];
            return Array.isArray(list) && list.includes(value);
        }
        return !this.interactionDraft.customSelected[field.key] &&
            this.interactionDraft.values[field.key] === value;
    }

    /** --- 判断内联交互卡片的“其他”自定义项是否激活 --- */
    public isInteractionCustomActive(key: string): boolean {
        this.syncInteractionDraft();
        return Boolean(this.interactionDraft.customSelected[key]);
    }

    /** --- 选择单选选项 --- */
    public selectInteractionRadio(key: string, value: string): void {
        this.syncInteractionDraft();
        this.interactionDraft.customSelected[key] = false;
        this.interactionDraft.values[key] = value;
    }

    /** --- 激活单选“其他”自定义项 --- */
    public selectInteractionRadioCustom(key: string): void {
        this.syncInteractionDraft();
        this.interactionDraft.customSelected[key] = true;
        this.interactionDraft.values[key] = '';
    }

    /** --- 切换多选选项 --- */
    public toggleInteractionCheckbox(key: string, value: string): void {
        this.syncInteractionDraft();
        const raw = this.interactionDraft.values[key];
        const list = Array.isArray(raw) ? [...raw] : [];
        const idx = list.indexOf(value);
        if (idx >= 0) {
            list.splice(idx, 1);
        }
        else {
            list.push(value);
        }
        this.interactionDraft.values[key] = list;
    }

    /** --- 切换多选“其他”自定义项 --- */
    public toggleInteractionCheckboxCustom(key: string): void {
        this.syncInteractionDraft();
        this.interactionDraft.customSelected[key] = !this.interactionDraft.customSelected[key];
    }

    /** --- 更新文本或自定义输入框草稿 --- */
    public updateInteractionText(key: string, val: string, isCustom: boolean = false): void {
        this.syncInteractionDraft();
        if (isCustom) {
            this.interactionDraft.customText[key] = val;
            if (val.trim()) {
                this.interactionDraft.customSelected[key] = true;
            }
        }
        else {
            this.interactionDraft.values[key] = val;
        }
    }

    /** --- 计算内联交互卡片最终提交值并检查必填项 --- */
    private _buildInteractionPayload(
        interaction: clickgo.control.IChatInteraction
    ): { 'valid': boolean; 'values': Record<string, string | string[]>; } {
        this.syncInteractionDraft(interaction);
        const values: Record<string, string | string[]> = {};
        if (interaction.kind === 'confirm') {
            return { 'valid': true, 'values': values };
        }
        let valid = true;
        for (const field of interaction.fields ?? []) {
            const resolved = this._resolveInteractionField(field);
            values[field.key] = resolved.value;
            if (!resolved.valid) {
                valid = false;
            }
        }
        return { 'valid': valid, 'values': values };
    }

    /** --- 当前内联交互卡片是否允许提交 --- */
    public get canSubmitInteraction(): boolean {
        const interaction = this.props.interaction;
        if (!interaction || interaction.submitting) {
            return false;
        }
        return this._buildInteractionPayload(interaction).valid;
    }

    /** --- 提交底部内联交互卡片 --- */
    public submitInteraction(): void {
        const interaction = this.props.interaction;
        if (!interaction || interaction.submitting) {
            return;
        }
        const payload = this._buildInteractionPayload(interaction);
        if (!payload.valid) {
            return;
        }
        this.emit('interaction-submit', {
            'detail': {
                'interaction': interaction,
                'confirmed': true,
                'values': payload.values,
            },
        });
    }

    /** --- 取消/拒绝底部内联交互卡片 --- */
    public cancelInteraction(): void {
        const interaction = this.props.interaction;
        if (!interaction || interaction.submitting || interaction.cancellable === false) {
            return;
        }
        this.emit('interaction-cancel', {
            'detail': {
                'interaction': interaction,
            },
        });
    }

    /** --- 思考过程标题 --- */
    public reasoningLabel(token?: clickgo.control.IChatToken): string {
        const count = Number(token?.reasoning ?? 0);
        if (count > 0) {
            return `${this.l('reasoning')} · ${count} Token`;
        }
        return this.l('reasoning');
    }

    /** --- 是否有真实 Token 消耗 --- */
    public hasToken(token?: clickgo.control.IChatToken): boolean {
        return Boolean(token) && Number(token?.total ?? 0) > 0;
    }

    /** --- Token 总数 --- */
    public tokenTotal(token?: clickgo.control.IChatToken): number {
        return Number(token?.total ?? 0);
    }

    /** --- 思考 Token 数 --- */
    public tokenReasoning(token?: clickgo.control.IChatToken): number {
        return Number(token?.reasoning ?? 0);
    }

    /** --- 工具卡片详情展开态 --- */
    public isToolOpen(key: string): boolean {
        return Boolean(this.toolOpen[key]);
    }

    /** --- 切换工具卡片详情展开态 --- */
    public toggleTool(key: string): void {
        this.toolOpen[key] = !this.toolOpen[key];
    }

    /** --- 工具状态标签文案 --- */
    public toolStatusText(tool: clickgo.control.IChatToolCall): string {
        if (tool.builtin || tool.status === 'builtin') {
            return this.l('toolBuiltin');
        }
        switch (tool.status) {
            case 'running': {
                return this.l('toolRunning');
            }
            case 'waiting': {
                return this.l('toolWaiting');
            }
            case 'error': {
                return this.l('toolError');
            }
            case 'incomplete': {
                return this.l('toolIncomplete');
            }
            default: {
                return this.l('toolDone');
            }
        }
    }

    /** --- 工具状态圆点样式类（compact 简洁态：绿灯完成、黄灯进行中/未返回、红灯失败） --- */
    public toolStatusDotClass(tool: clickgo.control.IChatToolCall): string {
        if (tool.builtin || tool.status === 'builtin') {
            return 'done';
        }
        switch (tool.status) {
            case 'running':
            case 'waiting': {
                return 'running';
            }
            case 'error': {
                return 'error';
            }
            case 'incomplete': {
                return 'warning';
            }
            default: {
                return 'done';
            }
        }
    }

    /** --- 工具状态标签语义色 --- */
    public toolStatusTagType(tool: clickgo.control.IChatToolCall): TTagType {
        if (tool.builtin || tool.status === 'builtin') {
            return 'default';
        }
        switch (tool.status) {
            case 'running':
            case 'waiting': {
                return 'info';
            }
            case 'error': {
                return 'danger';
            }
            case 'incomplete': {
                return 'warning';
            }
            default: {
                return 'primary';
            }
        }
    }

    /** --- 工具返回区状态色 --- */
    public toolResultTagType(tool: clickgo.control.IChatToolCall): TTagType {
        if (tool.status === 'error') {
            return 'danger';
        }
        if (tool.status === 'running' || tool.status === 'waiting') {
            return 'info';
        }
        if (tool.status === 'incomplete' || (tool.output === undefined && tool.status !== 'done')) {
            return 'warning';
        }
        return 'primary';
    }

    /** --- 工具返回区说明文案 --- */
    public toolResultStatusText(tool: clickgo.control.IChatToolCall): string {
        if (tool.status === 'running' || tool.status === 'waiting') {
            return this.l('responseWaiting');
        }
        if (tool.status === 'incomplete') {
            return this.l('responseMissing');
        }
        if (tool.status === 'error') {
            return this.l('responseError');
        }
        return this.l('responseResult');
    }

    /** --- 格式化后的工具提交参数文本 --- */
    public toolInputText(tool: clickgo.control.IChatToolCall): string {
        const raw = tool.input;
        const cached = this.access.toolInputCache?.get(tool);
        if (cached && cached.raw === raw) {
            return cached.text || this.l('noParams');
        }
        const text = formatCodeText(raw);
        (this.access.toolInputCache ??= new WeakMap()).set(tool, { 'raw': raw, 'text': text });
        return text || this.l('noParams');
    }

    /** --- 格式化后的工具返回结果文本 --- */
    public toolOutputText(tool: clickgo.control.IChatToolCall): string {
        const raw = tool.output;
        const cached = this.access.toolOutputCache?.get(tool);
        if (cached && cached.raw === raw) {
            return cached.text || this.l('emptyResult');
        }
        const text = formatCodeText(raw);
        (this.access.toolOutputCache ??= new WeakMap()).set(tool, { 'raw': raw, 'text': text });
        return text || this.l('emptyResult');
    }

    /** --- 判断工具 JSON 文本是否需使用固定高度 eflow 滚动容器 --- */
    public isCodeScrollable(text: string): boolean {
        if (!text) {
            return false;
        }
        const cache = this.access.scrollableCache ??= new Map<string, boolean>();
        const cached = cache.get(text);
        if (cached !== undefined) {
            return cached;
        }
        const value = estimateVisualLines(text, 64) >= 14;
        if (cache.size >= MAX_SCROLLABLE_CACHE) {
            cache.clear();
        }
        cache.set(text, value);
        return value;
    }

    /** --- 输入变更双向同步 --- */
    public onInputUpdate(val: string): void {
        this.emit('update:modelValue', val);
    }

    /** --- 输入框按键：Enter 发送，Shift + Enter 换行 --- */
    public onInputKeydown(e: KeyboardEvent): void {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            this.triggerSend();
        }
    }

    /** --- 当前是否允许文件选择与拖拽添加 --- */
    public get canAttach(): boolean {
        return this.propBoolean('attach') && !this.propBoolean('disabled') && !this.propBoolean('readonly');
    }

    /** --- 监听粘贴文件/图片（兼容 clipboardData.files 与 clipboardData.items） --- */
    public onInputPaste(e: ClipboardEvent): void {
        if (this.propBoolean('disabled') || this.propBoolean('readonly')) {
            return;
        }
        const rawFiles = e.clipboardData?.files;
        const files: File[] = rawFiles && rawFiles.length > 0 ? Array.from(rawFiles) : [];
        if (!files.length && e.clipboardData?.items) {
            for (const item of Array.from(e.clipboardData.items)) {
                if (item.kind !== 'file') {
                    continue;
                }
                const f = item.getAsFile();
                if (f) {
                    files.push(f);
                }
            }
        }
        if (files.length > 0) {
            const plain = e.clipboardData?.getData('text/plain') ?? '';
            if (!plain) {
                e.preventDefault();
            }
            this.emit('paste-files', {
                'detail': { 'files': files, 'source': 'paste' },
            });
        }
    }

    /** --- 转发输入框右键菜单粘贴的文件或图片 --- */
    public onInputPasteFiles(e: { 'detail'?: { 'files'?: File[]; }; }): void {
        if (this.propBoolean('disabled') || this.propBoolean('readonly')) {
            return;
        }
        const files = e?.detail?.files;
        if (Array.isArray(files) && files.length > 0) {
            this.emit('paste-files', {
                'detail': { 'files': files, 'source': 'paste' },
            });
        }
    }

    /** --- 判断拖拽事件是否包含文件载荷 --- */
    private _hasFileDrag(e: DragEvent): boolean {
        const types = e.dataTransfer?.types;
        if (!types) {
            return false;
        }
        return Array.from(types).includes('Files');
    }

    /** --- 文件拖入对话面板任意区域，激活悬停遮罩 --- */
    public onDragEnter(e: DragEvent): void {
        if (!this.canAttach || !this._hasFileDrag(e)) {
            return;
        }
        e.preventDefault();
        ++this._dragDepth;
        this.dropActive = true;
    }

    /** --- 文件悬停在对话面板上方 --- */
    public onDragOver(e: DragEvent): void {
        if (!this.canAttach || !this._hasFileDrag(e)) {
            return;
        }
        e.preventDefault();
        if (e.dataTransfer) {
            e.dataTransfer.dropEffect = 'copy';
        }
        this.dropActive = true;
    }

    /** --- 文件移出对话面板 --- */
    public onDragLeave(e: DragEvent): void {
        if (!this.dropActive) {
            return;
        }
        e.preventDefault();
        this._dragDepth = Math.max(0, this._dragDepth - 1);
        if (this._dragDepth === 0) {
            this.dropActive = false;
        }
    }

    /** --- 文件释放到对话面板，关闭悬停遮罩并抛给业务侧 --- */
    public onPanelDrop(e: DragEvent): void {
        this._dragDepth = 0;
        this.dropActive = false;
        if (!this.canAttach) {
            return;
        }
        const files = e.dataTransfer?.files;
        if (files && files.length > 0) {
            e.preventDefault();
            this.emit('paste-files', {
                'detail': { 'files': Array.from(files), 'source': 'drop' },
            });
        }
    }

    /** --- 点击底部 + 按钮：允许业务通过 attach-click 拦截自定义菜单，默认拉起系统文件选择器 --- */
    public onAttachClick(): void {
        if (!this.canAttach) {
            return;
        }
        let prevented = false;
        this.emit('attach-click', {
            'go': true,
            preventDefault(): void {
                prevented = true;
            },
        });
        if (prevented) {
            return;
        }
        const input = this.refs.fileInput as unknown as HTMLInputElement | undefined;
        if (input) {
            input.value = '';
            input.click();
        }
    }

    /** --- 系统文件选择器完成选择 --- */
    public onFileInputChange(e: Event): void {
        const input = e.target as HTMLInputElement | null;
        const files = input?.files;
        if (files && files.length > 0) {
            this.emit('paste-files', {
                'detail': { 'files': Array.from(files), 'source': 'select' },
            });
        }
        if (input) {
            input.value = '';
        }
    }

    /** --- 触发发送事件 --- */
    public triggerSend(): void {
        if (!this.canSend) {
            return;
        }
        const text = (this.props.modelValue ?? '').trim();
        const attachments = Array.isArray(this.props.attachments) ? [...this.props.attachments] : [];
        this.emit('send', {
            'detail': {
                'text': text,
                'attachments': attachments,
            },
        });
    }

    /** --- 触发终止事件 --- */
    public triggerCancel(): void {
        if (this.propBoolean('cancelling')) {
            return;
        }
        this.emit('cancel');
    }

    /** --- 触发加载更早历史消息 --- */
    public triggerLoadMore(): void {
        if (this.propBoolean('loadingMore') || !this.propBoolean('hasMore')) {
            return;
        }
        this.emit('load-more');
    }

    /** --- 触发重发失败消息 --- */
    public triggerRetry(msg: clickgo.control.IChatMessage): void {
        this.emit('retry', { 'detail': { 'message': msg } });
    }

    /** --- 触发居中系统消息行内动作 --- */
    public triggerSystemAction(msg: clickgo.control.IChatMessage, action: string): void {
        this.emit('system-action', {
            'detail': {
                'message': msg,
                'action': action,
            },
        });
    }

    /** --- 点击消息内附件或图片，统一返回该附件在 msg.attachments 中的原始下标 --- */
    public onAttachmentClick(
        msg: clickgo.control.IChatMessage,
        att: clickgo.control.IChatAttachment,
        idx: number = -1
    ): void {
        const rawIndex = Array.isArray(msg.attachments) ? msg.attachments.indexOf(att) : -1;
        this.emit('attachment-click', {
            'detail': {
                'message': msg,
                'attachment': att,
                'index': rawIndex >= 0 ? rawIndex : idx,
            },
        });
    }

    /** --- 移除输入区待发送附件 --- */
    public onRemovePendingAttachment(att: clickgo.control.IChatAttachment, idx: number): void {
        const list = Array.isArray(this.props.attachments) ? [...this.props.attachments] : [];
        list.splice(idx, 1);
        this.emit('update:attachments', list);
        this.emit('attachment-remove', {
            'detail': {
                'attachment': att,
                'index': idx,
            },
        });
    }

    /** --- 拦截消息内链接点击，支持业务按需改为应用内跳转（穿透 Shadow DOM 查找 <cg-marked> 内 <a>） --- */
    public onContentClick(msg: clickgo.control.IChatMessage, e: MouseEvent): void {
        let anchor: HTMLAnchorElement | null = null;
        if (typeof e.composedPath === 'function') {
            for (const node of e.composedPath()) {
                if (node instanceof HTMLAnchorElement) {
                    anchor = node;
                    break;
                }
                if (node instanceof HTMLElement && node.tagName === 'A') {
                    anchor = node as HTMLAnchorElement;
                    break;
                }
            }
        }
        if (!anchor) {
            const target = e.target as HTMLElement | null;
            anchor = target?.closest?.('a') ?? null;
        }
        if (!anchor) {
            return;
        }
        let prevented = false;
        const detail = {
            'href': anchor.getAttribute('href') ?? '',
            'target': anchor.getAttribute('target') ?? '',
            'message': msg,
            'event': e,
        };
        const ev = {
            'detail': detail,
            preventDefault(): void {
                prevented = true;
                e.preventDefault();
            },
        };
        this.emit('link-click', ev);
        if (prevented) {
            e.preventDefault();
        }
    }

    /** --- 消息右键交互：保留局部划选优先权，支持外抛事件、业务右键菜单插槽与纯文本内置复制菜单 --- */
    public onMessagePointerDown(msg: clickgo.control.IChatMessage, e: PointerEvent): void {
        if (e.pointerType === 'touch') {
            return;
        }
        clickgo.modules.pointer.menu(e, (me) => {
            const selectedText = window.getSelection()?.toString().trim() ?? '';
            this.emit('message-contextmenu', {
                'detail': {
                    'message': msg,
                    'event': me,
                    'clientX': me.clientX,
                    'clientY': me.clientY,
                    'selectedText': selectedText,
                },
            });
            if (this.slots['message-menu'] && !selectedText && this.refs.msgMenu) {
                this.activeMenuMessage = msg;
                if (this.element.dataset.cgPopOpen !== undefined) {
                    clickgo.form.hidePop();
                }
                clickgo.form.showPop(this.element, this.refs.msgMenu, me);
                return;
            }
            if (!this.propBoolean('selectable') || !this.refs.textMenu) {
                return;
            }
            const textTarget = this._resolvePlainTextTarget(me.target);
            if (!textTarget) {
                return;
            }
            this._openPlainTextMenu(textTarget, me);
        });
    }

    /**
     * --- 执行纯文本内置右键菜单命令（复制选中内容或全选当前消息文本） ---
     * @param ac 命令类型
     */
    public async execTextMenuCmd(ac: 'copy' | 'selectAll'): Promise<void> {
        const target = this.access.textMenuTarget;
        const snapshot = this.access.textMenuSelection;
        if (!this.propBoolean('selectable') || !target) {
            this.closeMenu();
            return;
        }
        if (ac === 'selectAll') {
            const selection = window.getSelection();
            if (selection && (target.textContent ?? '').length > 0) {
                const range = document.createRange();
                range.selectNodeContents(target);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            this.closeMenu();
            return;
        }
        const live = this._getPlainTextSelection(target);
        const text = live?.text ?? snapshot?.text ?? '';
        this.closeMenu();
        if (!text) {
            return;
        }
        if (navigator.clipboard) {
            try {
                await navigator.clipboard.writeText(text);
                return;
            }
            catch {
                // --- 剪贴板 API 不可用或被拒时回退到 execCommand ---
            }
        }
        if (!live && snapshot) {
            const selection = window.getSelection();
            if (selection) {
                selection.removeAllRanges();
                selection.addRange(snapshot.range.cloneRange());
            }
        }
        clickgo.tool.execCommand('copy');
    }

    /** --- 关闭已打开的消息右键菜单 --- */
    public closeMenu(): void {
        this.activeMenuMessage = null;
        this.textMenuHasSelection = false;
        this.textMenuHasContent = false;
        this.access.textMenuTarget = null;
        this.access.textMenuSelection = null;
        if (this.element?.dataset?.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
    }

    /**
     * --- 根据右键事件目标解析所属纯文本消息节点（避免干扰 Markdown、工具代码块与附件区） ---
     * @param target 原始事件目标
     * @returns 匹配的纯文本节点；未命中返回 null
     */
    private _resolvePlainTextTarget(target: EventTarget | null): HTMLElement | null {
        if (!target || typeof target !== 'object') {
            return null;
        }
        const node = target as { 'nodeType'?: number; 'parentElement'?: HTMLElement | null; };
        const el = node.nodeType === 1 ? target as HTMLElement : (node.parentElement ?? null);
        if (!el || typeof el.closest !== 'function') {
            return null;
        }
        const direct = el.closest<HTMLElement>('[data-cg-chat-text]');
        if (direct) {
            return direct;
        }
        const surface = el.closest<HTMLElement>('[data-cg-chat-surface]');
        if (!surface) {
            return null;
        }
        return surface.querySelector<HTMLElement>('[data-cg-chat-text]');
    }

    /**
     * --- 读取落在目标纯文本消息内的有效选区快照 ---
     * @param target 纯文本消息节点
     * @returns 选区文本与克隆范围；无有效选区时返回 null
     */
    private _getPlainTextSelection(target: HTMLElement): { 'text': string; 'range': Range; } | null {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
            return null;
        }
        const range = selection.getRangeAt(0);
        const intersects = target.contains(range.startContainer)
            || target.contains(range.endContainer)
            || (typeof range.intersectsNode === 'function' && range.intersectsNode(target));
        if (!intersects) {
            return null;
        }
        const text = selection.toString();
        if (!text) {
            return null;
        }
        return {
            'text': text,
            'range': range.cloneRange(),
        };
    }

    /**
     * --- 同步选区状态并弹出纯文本内置右键菜单 ---
     * @param target 纯文本消息节点
     * @param me 指针菜单事件
     */
    private _openPlainTextMenu(target: HTMLElement, me: PointerEvent | MouseEvent): void {
        const scoped = this._getPlainTextSelection(target);
        this.access.textMenuTarget = target;
        this.access.textMenuSelection = scoped;
        this.textMenuHasSelection = scoped !== null;
        this.textMenuHasContent = (target.textContent ?? '').length > 0;
        if (this.element.dataset.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
        clickgo.form.showPop(this.element, this.refs.textMenu, me);
    }

    /** --- 滚动消息流至底部 --- */
    public toBottom(smooth: boolean = true): void {
        const flow = this.refs.flow as unknown as {
            'toBottom'?: (s?: boolean) => void;
        } | undefined;
        flow?.toBottom?.(smooth);
    }

    public async onMounted(): Promise<void> {
        this.watch('interaction', (val: clickgo.control.IChatInteraction | null) => {
            this.syncInteractionDraft(val);
        }, { 'immediate': true });
        this.watch('messages', () => {
            this.syncStreamingMessages();
        }, { 'immediate': true, 'deep': true });
        const mod = await clickgo.core.getModule('marked');
        if (mod) {
            this.markedReady = true;
        }
    }

    public onBeforeUnmount(): void {
        this._clearStreamTimer();
        this.closeMenu();
        this.access.toolInputCache = undefined;
        this.access.toolOutputCache = undefined;
        this.access.collapsibleCache = undefined;
        this.access.attachmentCache = undefined;
        this.access.scrollableCache?.clear();
        this.access.scrollableCache = undefined;
    }

}
