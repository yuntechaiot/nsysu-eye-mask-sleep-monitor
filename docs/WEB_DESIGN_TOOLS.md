# 網頁設計工具與版本證據

核對日期：2026-12-01（Asia/Taipei）。用途是選擇本機工作流程，不以熱門度排序。以下連結固定於當日實際取得的上游 commit；來源版本、已安裝版本與實際跑過的功能分開記錄。完整 SHA、commit 日期與 README 內容雜湊在 [來源清單](../.agents/skills/nsysu-web-design-flow/references/upstream-sources.json)。安裝成功不代表整條流程已驗證。

## 本專案採用方式

使用現有 EGM 0.1.1、UI/UX Pro Max、Impeccable 4.10.0 及 frontend-design skill；不再裝功能重疊的設計套件。設計技能負責方向與批評，瀏覽器、axe 與既有回歸負責可重現的檢查。人工視覺判斷與實機驗收仍有獨立欄位。

本機已確認 Node 22.23.3、Python 3.12.16、Python Playwright 1.55.0、Streamlit 1.66.0、pytest 9.1.1。瀏覽器引擎與 Python 套件分開記錄；較新 Chromium 可透過明確 executable 路徑啟動，不代表 Playwright 1.55.0 所需三引擎皆已就緒。axe-core 4.14.1 與 Lighthouse 13.6.0 是本輪指定的專案 devDependency，實際安裝與執行以 `package-lock.json` 及本輪報告為準。沿用 Python Playwright，不為這次驗收另裝 Node Playwright 或 Playwright CLI。

## 官方來源核對

| 工具／固定來源 | 上游版本或識別 | Codex 支援證據與本案用途 |
|---|---|---|
| [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model/blob/d306fb1fe813115d2ee5da11abb3fc949f4962ee/README.md) | plugin 0.1.1；`d306fb1`，12/01 | README 與 `docs/codex.md` 明列 Codex；本機安裝 revision 相同。負責 brief、設計審查與獨立 Goldfish；不能用安裝紀錄代替原生審查完成證據。 |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/a45cc5703bdfaa7899fa09143892b563eb1c7ccc/README.md) | CLI source 2.5.0；`a45cc57`，12/01 | README 明列 `uipro init --ai codex`。既有搜尋 skill 用於研究介面、字級、對比、表格與操作模式；本機 skill 未宣告版本，不能直接寫成 CLI 2.5.0。 |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable/blob/d0a9235405a0e7878f6dc674679806d580fd5d8e/README.md) | source 4.12.1；`d0a9235`，12/01 | README 明列 Codex `$impeccable`。本機 skill 是 4.10.0，沿用現有版本作 critique／audit／polish；未升級、未啟用新 hooks 或 live mode。 |
| [nutlope/hallmark](https://github.com/nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/README.md) | skill 2.0.0；`04977e1`，11/11 | README 明列 Codex CLI。既有頁面須明確指定 Hallmark 才啟動其 audit/redesign；本案僅借用可核對的 app 審查項目，完整安裝不是門檻。 |
| [anthropics/skills](https://github.com/anthropics/skills/blob/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/README.md) | 無 repo 統一語意版本；`e4bb5d9`，11/16 | README 安裝說明針對 Claude，未據此證實 Codex 原生相容。本機已有 frontend-design，直接使用可讀取的技能內容；不複製整包文件工具。 |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/README.md) | README taste skill 2.5.1；`952435f`，11/26 | README 有 Codex 插件／技能用法。需要 Node 22+ 及 Chrome/Edge/Chromium；本案已有方向與瀏覽器流程，僅作選用參考，不加裝。 |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/README.md) | 無 repo 統一語意版本；`5a37a63`，11/20 | README 提供 skills 安裝入口，但不把通用格式當成本機每個 skill 的相容性保證。挑選適用的 Web Interface Guidelines；不套用 React 規則到非 React 主流程。 |
| [microsoft/playwright](https://github.com/microsoft/playwright/blob/f0d64ab8bfb9f6854bb26766d7b6d1beae705f0c/README.md) | repo 1.66.0-next；`f0d64ab`，11/30 | 瀏覽器測試工具，並非設計 skill；Codex 可透過 shell 使用已安裝 Python API。本案用的是 Python 1.55.0，不能把 repo 開發版本寫成安裝版本。 |
| [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli/blob/bca79d3697a752a0b7fbfaeb09bcff18b9dab0a2/README.md) | source 0.1.25；`bca79d3`，11/30 | README 允許 coding agents，需 Node 20+；未在本機執行，不宣稱此 session 的 CLI 整合已驗證。保留作未來互動式檢查的替代入口。 |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core/blob/32d9bd503128d4b52d818ca89140c1debe5d70d5/README.md) | source 4.14.1；`32d9bd5`，11/23 | 瀏覽器內無障礙檢測函式庫；由現有 Playwright 注入本機檔案。處理 violations 及 incomplete，不能把零 violations 說成完整無障礙認證。 |
| [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse/blob/ed5eb559f5bb2422df28ec5f80766909acc3a460/readme.md) | source 13.6.0；`ed5eb55`，11/25 | Node CLI；package engine 為 Node >=22.19，本機符合。檢查本機頁的效能、可用性相關指標與最佳實務；分數不等於真實手機或人工視覺通過。 |

版本欄來自固定 commit 的 manifest／README，未聲稱是 npm 當日最新穩定版；以 SHA 識別沒有版本的 repo。未記錄或推測 stars。

## 安裝入口與權限

以下為上游文件提供的重建入口，**不是本輪已執行的指令清單**。先查已安裝項目與 lockfile；真有缺項再依授權安裝，版本須固定並留下收據。

| 工具 | 官方入口 | 寫入／執行範圍及本案決定 |
|---|---|---|
| EGM | `codex plugin marketplace add google/elephant-goldfish-model`，再 `codex plugin add egm@egm` | 寫使用者插件設定與快取；需要新 session 探索技能。本機完整插件已存在，不重裝。 |
| UI/UX Pro Max | `npm install -g ui-ux-pro-max-cli`，再 `uipro init --ai codex` | npm 下載執行程式；init 寫 skill。搜尋腳本只需 Python 標準庫、可離線；沿用既有 skill，不全域重裝。上游指出舊 `uipro-cli` 已過時。 |
| Impeccable | `npx impeccable install` | 可寫技能、設定、hooks，首次 launcher 可下載 engine；目前只使用既有技能。官方 live Apply 在無輪詢 agent 時可能啟動繞過 approval/sandbox 的 CLI，因此不啟動此模式。 |
| Hallmark | `npx skills add nutlope/hallmark` | 省略 `-g` 為專案範圍；會取得第三方技能。render 另需 Chrome 與 puppeteer-core。本案不為相同檢查再安裝一套瀏覽器客戶端。 |
| Anthropic skills | README 提供 Claude plugin 安裝 | 不是 Codex 安裝保證；保留現有 frontend-design，不照抄 Claude 命令。 |
| Taste | `npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"` | 寫技能、執行本機 Node/browser 腳本；照片／圖示下載可連網。不在本輪加入。 |
| Vercel agent-skills | `npx skills add vercel-labs/agent-skills` | 寫所選技能；部署相關技能不在本機設計授權範圍。不批次安裝整組。 |
| Playwright | 上游 Node 入口 `npm init playwright@latest`；本案使用既有 Python 套件 | 安裝套件與引擎會下載可執行檔，瀏覽器可存取網路／寫檔；測試僅連 synthetic localhost，明列引擎缺項。 |
| Playwright CLI | `npm install -g @playwright/cli@latest` | 全域 Node 工具及可持續 browser session；cookies、trace、snapshot 可能含資料。現有 Python API 足夠，略過。 |
| axe | `npm install axe-core --save-dev` | 寫專案 package/lockfile/node_modules；不使用 CDN。測試頁與報告只含合成資料。 |
| Lighthouse | README 為 `npm install -g lighthouse`；本案採專案 devDependency | browser/profile 與 HTML/JSON 報告可能含網址及截圖；僅 localhost、關閉 error reporting、不上傳 viewer、不啟動公開分享。 |

不要為了工具便捷改動 production CSP、開啟全域自動 hook、安裝 browser extension，或取得額外帳號權限。現有本機授權涵蓋必要的缺項套件；不代表授權部署或接真實資料。Impeccable 如需新設計 catalog，依其官方設定使用 `DO_NOT_TRACK=1` 避免 telemetry/catalog/update 請求，並記錄設定。

## Hallmark 的實際適用檢查

已讀取上述固定 commit 的 `skills/hallmark/SKILL.md`、`references/redesign.md`、`references/flow.md`、`references/gates.md` 與 checker 原始碼。對研究介面使用 app scope：保留路由、欄位、事件、資料呼叫與文字事實；不導入行銷頁的 hero／字數／章節限制。

可用且已查讀的 checker 指令形式為 `node <hallmark-dir>/scripts/sloplint.mjs <target> --scope app --url http://127.0.0.1:<port>/<route> --render`；framework 需檢查運行中的 route，不能把空的 shell HTML 當渲染結果。缺少 render 相依套件時，記錄 static/manual 範圍，不聲稱完整 Hallmark 通過，也不因此停止其他驗收。

實際檢視：首屏任務是否明確；表格／圖表的層級與容器是否清楚；字級、對比、focus-visible、觸控區及 reduced motion 是否可用；所有 control 狀態是否真實；窄版是否完整保留操作；是否出現空框、無根據數字、裝飾性徽章、過多卡片或不合研究任務的動畫。檢查 overflow 根因，不能靠頁面裁切隱藏欄位來清零。自動規則與既定研究需求衝突時，保留原始發現並寫具體適用性判斷。
