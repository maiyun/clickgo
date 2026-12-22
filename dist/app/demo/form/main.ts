import * as clickgo from 'clickgo';

import caccordionFrm from './control/accordion/accordion';
import calayout2Frm from './control/alayout2/alayout2';
import cgridFrm from './control/grid/grid';
import cboxFrm from './control/box/box';
import ccaptchaFrm from './control/captcha/captcha';
import cchatFrm from './control/chat/chat';
import cbuttonFrm from './control/button/button';
import cbreadcrumbFrm from './control/breadcrumb/breadcrumb';
import ccheckFrm from './control/check/check';
import ccircleFrm from './control/circle/circle';
import cdatepanelFrm from './control/datepanel/datepanel';
import ccalendarFrm from './control/calendar/calendar';
import cdateFrm from './control/date/date';
import cdaterangeFrm from './control/daterange/daterange';
import cdialogFrm from './control/dialog/dialog';
import cdockFrm from './control/dock/dock';
import cdrawerFrm from './control/drawer/drawer';
import cfileFrm from './control/file/file';
import cformFrm from './control/form/form';
import cgroupFrm from './control/group/group';
import chtmlFrm from './control/html/html';
import cprogressFrm from './control/progress/progress';
import calertFrm from './control/alert/alert';
import canchorFrm from './control/anchor/anchor';
import cfloatbarFrm from './control/floatbar/floatbar';
import csettingFrm from './control/setting/setting';
import cdesktopFrm from './control/desktop/desktop';
import ctaskFrm from './control/task/task';
import ciconviewFrm from './control/iconview/iconview';
import clinkFrm from './control/link/link';
import clabelFrm from './control/label/label';
import cpaletteFrm from './control/palette/palette';
import clayoutFrm from './control/layout/layout';
import chskeFrm from './control/hske/hske';
import clistFrm from './control/list/list';
import cmapFrm from './control/map/map';
import cmarqueeFrm from './control/marquee/marquee';
import cmenuFrm from './control/menu/menu';
import cmonacoFrm from './control/monaco/monaco';
import cdescFrm from './control/desc/desc';
import cnavFrm from './control/nav/nav';
import cotpFrm from './control/otp/otp';
import cpageFrm from './control/page/page';
import ctagFrm from './control/tag/tag';
import ctipFrm from './control/tip/tip';
import cpanelFrm from './control/panel/panel';
import cflowFrm from './control/flow/flow';
import cpropertyFrm from './control/property/property';
import cqrcodeFrm from './control/qrcode/qrcode';
import cradioFrm from './control/radio/radio';
import cswitchFrm from './control/switch/switch';
import cswiperFrm from './control/swiper/swiper';
import cscrollFrm from './control/scroll/scroll';
import cselectFrm from './control/select/select';
import csliderFrm from './control/slider/slider';
import cstatusbarFrm from './control/statusbar/statusbar';
import ctoolbarFrm from './control/toolbar/toolbar';
import ctoolboxFrm from './control/toolbox/toolbox';
import cuploaderFrm from './control/uploader/uploader';
import csvgFrm from './control/svg/svg';
import ctabFrm from './control/tab/tab';
import ctableFrm from './control/table/table';
import ctextFrm from './control/text/text';
import ctimelineFrm from './control/timeline/timeline';
import cvflowFrm from './control/vflow/vflow';
import cvideoFrm from './control/video/video';
import cmpegtsFrm from './control/mpegts/mpegts';
import cimgviewerFrm from './control/imgviewer/imgviewer';
import cpanzoomFrm from './control/panzoom/panzoom';
import cstabFrm from './control/stab/stab';
import cstepFrm from './control/step/step';
import cxtermFrm from './control/xterm/xterm';
import cechartsFrm from './control/echarts/echarts';
import cfabricFrm from './control/fabric/fabric';
import cemptyFrm from './control/empty/empty';
import cjoditFrm from './control/jodit/jodit';
import cmdeditorFrm from './control/mdeditor/mdeditor';
import ckonvaFrm from './control/konva/konva';
import carteditorFrm from './control/arteditor/arteditor';
import ccontentFrm from './control/content/content';
import cdeleteFrm from './control/delete/delete';
import cpdfFrm from './control/pdf/pdf';
import cwebFrm from './control/web/web';
import cnovncFrm from './control/novnc/novnc';
import cobjviewerFrm from './control/objviewer/objviewer';
import cmarkedFrm from './control/marked/marked';
import cwaterfallFrm from './control/waterfall/waterfall';

import eformFrm from './event/form/form';
import eotherFrm from './event/other/other';
import escreenFrm from './event/screen/screen';
import etaskFrm from './event/task/task';

import aformFrm from './method/aform/aform';
import acontrolFrm from './method/acontrol/acontrol';
import mautomationFrm from './method/automation/automation';
import mcoreFrm from './method/core/core';
import mcommandFrm from './method/command/command';
import mdbFrm from './method/db/db';
import mdomFrm from './method/dom/dom';
import mformFrm from './method/form/form';
import mfsFrm from './method/fs/fs';
import mhostFrm from './method/host/host';
import mnativeFrm from './method/native/native';
import msecretFrm from './method/secret/secret';
import msoundFrm from './method/sound/sound';
import mstorageFrm from './method/storage/storage';
import msystemFrm from './method/system/system';
import mtaskFrm from './method/task/task';
import mthemeFrm from './method/theme/theme';
import mtoolFrm from './method/tool/tool';
import mzipFrm from './method/zip/zip';

import sbackpanelFrm from './solution/backpanel/backpanel';
import scomponentFrm from './solution/component/component';
import sdesktopFrm from './solution/desktop/desktop';

export default class extends clickgo.form.AbstractForm {

    public ntab = '';

    public adata: any = {};

    public async openForm(name: string, data?: Record<string, string>): Promise<void> {
        this.loading = true;
        let frm: clickgo.form.AbstractForm;
        switch (name) {
            case 'cblock': {
                frm = await clickgo.form.create(this, 'control/block/block', undefined, {
                    'path': this.filename
                });
                break;
            }
            case 'calayout2': {
                frm = await clickgo.form.create(this, calayout2Frm);
                break;
            }
            case 'cgrid': {
                frm = await clickgo.form.create(this, cgridFrm);
                break;
            }
            case 'cbox': {
                frm = await clickgo.form.create(this, cboxFrm);
                break;
            }
            case 'cbutton': {
                frm = await clickgo.form.create(this, cbuttonFrm);
                break;
            }
            case 'ccheck': {
                frm = await clickgo.form.create(this, ccheckFrm);
                break;
            }
            case 'cchat': {
                frm = await clickgo.form.create(this, cchatFrm);
                break;
            }
            case 'cdatepanel': {
                frm = await clickgo.form.create(this, cdatepanelFrm);
                break;
            }
            case 'ccalendar': {
                frm = await clickgo.form.create(this, ccalendarFrm);
                break;
            }
            case 'cdate': {
                frm = await clickgo.form.create(this, cdateFrm);
                break;
            }
            case 'cdaterange': {
                frm = await clickgo.form.create(this, cdaterangeFrm);
                break;
            }
            case 'cdesc': {
                frm = await clickgo.form.create(this, cdescFrm);
                break;
            }
            case 'ctask': {
                frm = await clickgo.form.create(this, ctaskFrm);
                break;
            }
            case 'cdesktop': {
                frm = await clickgo.form.create(this, cdesktopFrm);
                break;
            }
            case 'cdialog': {
                frm = await clickgo.form.create(this, cdialogFrm);
                break;
            }
            case 'cdock': {
                frm = await clickgo.form.create(this, cdockFrm);
                break;
            }
            case 'cdrawer': {
                frm = await clickgo.form.create(this, cdrawerFrm);
                break;
            }
            case 'cecharts': {
                frm = await clickgo.form.create(this, cechartsFrm);
                break;
            }
            case 'cfabric': {
                frm = await clickgo.form.create(this, cfabricFrm);
                break;
            }
            case 'cempty': {
                frm = await clickgo.form.create(this, cemptyFrm);
                break;
            }
            case 'cfile': {
                frm = await clickgo.form.create(this, cfileFrm);
                break;
            }
            case 'cform': {
                frm = await clickgo.form.create(this, cformFrm);
                break;
            }
            case 'cgroup': {
                frm = await clickgo.form.create(this, cgroupFrm);
                break;
            }
            case 'chtml': {
                frm = await clickgo.form.create(this, chtmlFrm);
                break;
            }
            case 'cprogress': {
                frm = await clickgo.form.create(this, cprogressFrm);
                break;
            }
            case 'ciconview': {
                frm = await clickgo.form.create(this, ciconviewFrm);
                break;
            }
            case 'cvflow': {
                frm = await clickgo.form.create(this, cvflowFrm);
                break;
            }
            case 'cimgviewer': {
                frm = await clickgo.form.create(this, cimgviewerFrm);
                break;
            }
            case 'cpanzoom': {
                frm = await clickgo.form.create(this, cpanzoomFrm);
                break;
            }
            case 'cvideo': {
                frm = await clickgo.form.create(this, cvideoFrm);
                break;
            }
            case 'cmpegts': {
                frm = await clickgo.form.create(this, cmpegtsFrm);
                break;
            }
            case 'cstab': {
                frm = await clickgo.form.create(this, cstabFrm);
                break;
            }
            case 'cstep': {
                frm = await clickgo.form.create(this, cstepFrm);
                break;
            }
            case 'ctag': {
                frm = await clickgo.form.create(this, ctagFrm);
                break;
            }
            case 'csgroup': {
                frm = await clickgo.form.create(this, '/form/control/sgroup/sgroup');
                break;
            }
            case 'canchor': {
                frm = await clickgo.form.create(this, canchorFrm);
                break;
            }
            case 'cfloatbar': {
                frm = await clickgo.form.create(this, cfloatbarFrm);
                break;
            }
            case 'csetting': {
                frm = await clickgo.form.create(this, csettingFrm);
                break;
            }
            case 'ctip': {
                frm = await clickgo.form.create(this, ctipFrm);
                break;
            }
            case 'cxterm': {
                frm = await clickgo.form.create(this, cxtermFrm);
                break;
            }
            case 'cimg': {
                frm = await clickgo.form.create(this, 'control/img/img', undefined, {
                    'path': this.filename
                });
                break;
            }
            case 'ccircle': {
                frm = await clickgo.form.create(this, ccircleFrm);
                break;
            }
            case 'ccontent': {
                frm = await clickgo.form.create(this, ccontentFrm);
                break;
            }
            case 'calert': {
                frm = await clickgo.form.create(this, calertFrm);
                break;
            }
            case 'clink': {
                frm = await clickgo.form.create(this, clinkFrm);
                break;
            }
            case 'clabel': {
                frm = await clickgo.form.create(this, clabelFrm);
                break;
            }
            case 'cpalette': {
                frm = await clickgo.form.create(this, cpaletteFrm);
                break;
            }
            case 'clayout': {
                frm = await clickgo.form.create(this, clayoutFrm);
                break;
            }
            case 'chske': {
                frm = await clickgo.form.create(this, chskeFrm);
                break;
            }
            case 'clist': {
                frm = await clickgo.form.create(this, clistFrm);
                break;
            }
            case 'cloading': {
                frm = await clickgo.form.create(this, 'control/loading/loading', undefined, {
                    'path': this.filename
                });
                break;
            }
            case 'cicon': {
                frm = await clickgo.form.create(this, 'control/icon/icon', undefined, {
                    'path': this.filename
                });
                break;
            }
            case 'cmap': {
                frm = await clickgo.form.create(this, cmapFrm);
                break;
            }
            case 'cmarquee': {
                frm = await clickgo.form.create(this, cmarqueeFrm);
                break;
            }
            case 'cmenu': {
                frm = await clickgo.form.create(this, cmenuFrm);
                break;
            }
            case 'cmonaco': {
                frm = await clickgo.form.create(this, cmonacoFrm);
                break;
            }
            case 'cnav': {
                frm = await clickgo.form.create(this, cnavFrm);
                break;
            }
            case 'caccordion': {
                frm = await clickgo.form.create(this, caccordionFrm);
                break;
            }
            case 'cbreadcrumb': {
                frm = await clickgo.form.create(this, cbreadcrumbFrm);
                break;
            }
            case 'cotp': {
                frm = await clickgo.form.create(this, cotpFrm);
                break;
            }
            case 'cpage': {
                frm = await clickgo.form.create(this, cpageFrm);
                break;
            }
            case 'cpanel': {
                frm = await clickgo.form.create(this, cpanelFrm);
                break;
            }
            case 'cflow': {
                frm = await clickgo.form.create(this, cflowFrm);
                break;
            }
            case 'cproperty': {
                frm = await clickgo.form.create(this, cpropertyFrm);
                break;
            }
            case 'cqrcode': {
                frm = await clickgo.form.create(this, cqrcodeFrm);
                break;
            }
            case 'cradio': {
                frm = await clickgo.form.create(this, cradioFrm);
                break;
            }
            case 'cswiper': {
                frm = await clickgo.form.create(this, cswiperFrm);
                break;
            }
            case 'cswitch': {
                frm = await clickgo.form.create(this, cswitchFrm);
                break;
            }
            case 'cscroll': {
                frm = await clickgo.form.create(this, cscrollFrm);
                break;
            }
            case 'cselect': {
                frm = await clickgo.form.create(this, cselectFrm);
                break;
            }
            case 'cslider': {
                frm = await clickgo.form.create(this, csliderFrm);
                break;
            }
            case 'cstatusbar': {
                frm = await clickgo.form.create(this, cstatusbarFrm);
                break;
            }
            case 'ctoolbar': {
                frm = await clickgo.form.create(this, ctoolbarFrm);
                break;
            }
            case 'ctoolbox': {
                frm = await clickgo.form.create(this, ctoolboxFrm);
                break;
            }
            case 'cuploader': {
                frm = await clickgo.form.create(this, cuploaderFrm);
                break;
            }
            case 'csvg': {
                frm = await clickgo.form.create(this, csvgFrm);
                break;
            }
            case 'ctab': {
                frm = await clickgo.form.create(this, ctabFrm);
                break;
            }
            case 'ctable': {
                frm = await clickgo.form.create(this, ctableFrm);
                break;
            }
            case 'ctext': {
                frm = await clickgo.form.create(this, ctextFrm);
                break;
            }
            case 'ctimeline': {
                frm = await clickgo.form.create(this, ctimelineFrm);
                break;
            }
            case 'cjodit': {
                frm = await clickgo.form.create(this, cjoditFrm);
                break;
            }
            case 'cmdeditor': {
                frm = await clickgo.form.create(this, cmdeditorFrm);
                break;
            }
            case 'ckonva': {
                frm = await clickgo.form.create(this, ckonvaFrm);
                break;
            }
            case 'carteditor': {
                frm = await clickgo.form.create(this, carteditorFrm);
                break;
            }
            case 'cdelete': {
                frm = await clickgo.form.create(this, cdeleteFrm);
                break;
            }
            case 'cpdf': {
                frm = await clickgo.form.create(this, cpdfFrm);
                break;
            }
            case 'cweb': {
                frm = await clickgo.form.create(this, cwebFrm);
                break;
            }
            case 'cnovnc': {
                frm = await clickgo.form.create(this, cnovncFrm);
                break;
            }
            case 'ccaptcha': {
                frm = await clickgo.form.create(this, ccaptchaFrm);
                break;
            }
            case 'cobjviewer': {
                frm = await clickgo.form.create(this, cobjviewerFrm);
                break;
            }
            case 'cmarked': {
                frm = await clickgo.form.create(this, cmarkedFrm);
                break;
            }
            case 'cwaterfall': {
                frm = await clickgo.form.create(this, cwaterfallFrm);
                break;
            }

            case 'eform': {
                frm = await clickgo.form.create(this, eformFrm);
                break;
            }
            case 'eother': {
                frm = await clickgo.form.create(this, eotherFrm);
                break;
            }
            case 'escreen': {
                frm = await clickgo.form.create(this, escreenFrm);
                break;
            }
            case 'etask': {
                frm = await clickgo.form.create(this, etaskFrm);
                break;
            }

            case 'aform': {
                frm = await clickgo.form.create(this, aformFrm);
                break;
            }
            case 'acontrol': {
                frm = await clickgo.form.create(this, acontrolFrm);
                break;
            }
            case 'mautomation': {
                frm = await clickgo.form.create(this, mautomationFrm);
                break;
            }
            case 'mcore': {
                frm = await clickgo.form.create(this, mcoreFrm);
                break;
            }
            case 'mcommand': {
                frm = await clickgo.form.create(this, mcommandFrm);
                break;
            }
            case 'mdb': {
                frm = await clickgo.form.create(this, mdbFrm);
                break;
            }
            case 'mdom': {
                frm = await clickgo.form.create(this, mdomFrm);
                break;
            }
            case 'mform': {
                frm = await clickgo.form.create(this, mformFrm);
                break;
            }
            case 'mfs': {
                frm = await clickgo.form.create(this, mfsFrm);
                break;
            }
            case 'mhost': {
                frm = await clickgo.form.create(this, mhostFrm);
                break;
            }
            case 'mnative': {
                frm = await clickgo.form.create(this, mnativeFrm);
                break;
            }
            case 'msecret': {
                frm = await clickgo.form.create(this, msecretFrm);
                break;
            }
            case 'msound': {
                frm = await clickgo.form.create(this, msoundFrm);
                break;
            }
            case 'mstorage': {
                frm = await clickgo.form.create(this, mstorageFrm);
                break;
            }
            case 'msystem': {
                frm = await clickgo.form.create(this, msystemFrm);
                break;
            }
            case 'mtask': {
                frm = await clickgo.form.create(this, mtaskFrm);
                break;
            }
            case 'mtheme': {
                frm = await clickgo.form.create(this, mthemeFrm);
                break;
            }
            case 'mtool': {
                frm = await clickgo.form.create(this, mtoolFrm);
                break;
            }
            case 'mzip': {
                frm = await clickgo.form.create(this, mzipFrm);
                break;
            }
            case 'sbackpanel': {
                frm = await clickgo.form.create(this, sbackpanelFrm, data);
                break;
            }
            case 'sdesktop': {
                frm = await clickgo.form.create(this, sdesktopFrm, {
                    'returnFormId': this.formId,
                    'parametersForm': cdesktopFrm
                });
                break;
            }
            case 'scomponent': {
                frm = await clickgo.form.create(this, scomponentFrm);
                break;
            }
            default: {
                frm = await clickgo.form.create(this, 'solution/hue/hue', undefined, {
                    'path': this.filename
                });
            }
        }
        this.loading = false;
        await frm.show();
    }

    public get language(): string {
        return clickgo.core.config.locale;
    }

    public onMounted(data: Record<string, any>): void {
        this.adata = data;
    }

    public changeToEn(): void {
        clickgo.core.config.locale = 'en';
    }

}
