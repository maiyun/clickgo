# ClickGo

<p align="center"><img src="../dist/icon.png" width="68" height="68" alt="ClickGo"></p>
<p align="center">
    <a href="https://github.com/maiyun/clickgo/blob/master/LICENSE">
        <img alt="License" src="https://img.shields.io/github/license/maiyun/clickgo?color=blue" />
    </a>
    <a href="https://www.npmjs.com/package/clickgo">
        <img alt="NPM stable version" src="https://img.shields.io/npm/v/clickgo?color=brightgreen&logo=npm" />
    </a>
    <a href="https://github.com/maiyun/clickgo/releases">
        <img alt="GitHub releases" src="https://img.shields.io/github/v/release/maiyun/clickgo?color=brightgreen&logo=github" />
    </a>
    <a href="https://github.com/maiyun/clickgo/issues">
        <img alt="GitHub issues" src="https://img.shields.io/github/issues/maiyun/clickgo?color=blue&logo=github" />
    </a>
</p>

使用 HTML + CSS 建構 Web、Native 應用程式。

應用程式可編譯為 cga 單一檔案，可以在 Web 中執行，也可以藉助 [ClickGo Native](https://github.com/maiyun/clickgo-native) 在本機系統執行。可編寫影像編輯器、資料庫管理工具、檔案瀏覽器等應用軟體，也可編寫後台管理面板。

> 專案聲明：本專案於 2016 年 11 月 1 日首次提交到 GitHub，於 2026 年正式引入 AI 進行輔助開發並進行 AI 適配改造，但專案依然由軟體工程師主導、審查、驗證與測試，並不是許願式 AI 自動生成。

> GitHub 的發行版本可能不全，3.0.0 之後的版本以 NPM 為準：[NPM](https://www.npmjs.com/package/clickgo?activeTab=versions)

<p align="center">
    <img src="./pic3.jpg" alt="ClickGo">
    <img src="./pic.jpg" alt="ClickGo">
    <img src="./pic2.jpg" alt="ClickGo">
</p>

## 安裝

首先，設定 ClickGo 模組的載入路徑，然後匯入您的入口檔案。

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

也可以攜帶參數與全域變數。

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

## 使用

需要藉助 [ClickGo Compiler](https://github.com/maiyun/clickgo-compiler) 將 app 資料夾編譯為 cga 檔案，然後編譯入口檔案，並在瀏覽器中引用入口檔案。

大型軟體的 Form 拆分請參考[局部應用元件與 Dock](./sc/local-component.md)。

應用程式可透過[通用命令](./sc/commands.md)將按鈕、選單、快速鍵、命令面板與 AI 介面接入同一業務執行邏輯。桌面軟體的完整命令註冊、HTTP MCP、stdio 和 CLI 接入流程見 [ClickGo Native 簡體中文文件](https://github.com/maiyun/clickgo-native/blob/master/doc/README.sc.md)。

**index.html**

```html
<script type="module" src="index.pack.js"></script>
```

**index.js**

```typescript
import * as clickgo from 'clickgo';
class Boot extends clickgo.AbstractBoot {
    public async main(): Promise<void> {
        await clickgo.task.run(this._sysId, 'xxx.cga');
    }
}
clickgo.launcher(new Boot());
```

### NPM

TypeScript 環境下，在使用 NPM 安裝後，您將獲得程式碼提示。

```sh
$ npm i clickgo --save-dev
$ npm i jszip --save-dev
$ npm i vue --save-dev
```

## 注意

ClickGo 會自動載入 Vue、jszip 程式庫，所以**請勿**引用這些程式庫的 JS 和 CSS 檔案。

## 範例

Clone 程式碼並造訪 "dist/test/index.html"。

[點此線上瀏覽](https://maiyun.github.io/clickgo/dist/test/)

## 授權

ClickGo 採用 [Apache-2.0](../LICENSE) 授權條款釋出。

第三方授權與署名見[第三方授權](../THIRD-PARTY-LICENSES.md)。
