# NSYSU Web Design Flow 本機交付

2026-12-01。本機流程與改版已可操作；**整體人工驗收尚未通過**。未 push、未部署 Streamlit／Supabase、未修改正式資料庫、未對真實受試者發 LINE。

## 立即驗收與再次啟動

目前服務保持執行：<http://127.0.0.1:64711/>。安全的本機合成帳密及個人日誌入口：<http://127.0.0.1:64710/review>。不要把該頁帳密或個人能力連結貼入報告／截圖。

工作目錄為 `C:\Users\User\Desktop\yuntech\HRV_Smart_EyeMask\NSYSU_line_acceptance`。停止後重新啟動：

```powershell
..\NSYSU_apple_design\.venv\Scripts\python.exe tools/preview_research_ux.py
```

此服務沿用正式入口及原始碼，僅替換明確隔離的身分與資料供應者；不是另外製作的展示網站。受試者頁仍由既有日誌原始碼和個人 invitation 檢查提供。網頁／服務端測試均阻擋真實外部供應者。

## 前後對照

| 改善前 | 改善後 | 證據 |
| --- | --- | --- |
| 大圓角、陰影、半透明頁首，樣式分散 | 白／灰、低飽和藍、小圓角、無裝飾陰影；兩個學術樣式層維持共通 token 方向 | 三類裝置 before／after 實際截圖 |
| 八個量測各包大型卡片 | 原生數值與來源／時間改為緊湊、無獨立邊框的量測區 | research.png、原數值回歸 |
| 側欄重複研究入口 | 研究主頁不再重複同一目的地；管理頁保留返回研究資料 | native sidebar 操作 |
| 窄版小字、表單容器多層，觸控範圍不一致 | 日誌線性段落、16px本文、14px輔助字、44px主要控制、清楚焦點 | 37 個補充 UI 狀態及45尺寸／瀏覽器案例 |
| 平板已收起側欄仍留300px空白 | 明確的 collapsed state 寬度限制，恢復內容可用寬度 | 獨立審查實際看圖，verified Chromium 768 |
| 缺值可能混淆取得失敗；變異摘要未顯示訊號 | 部分來源失敗明確說明未知總數／資料未完整；PPG／PRV、ECG／HRV及演算法版本可辨識 | 來源狀態、版本與公式回歸 |
| 等待輔助 iframe 無文件標題與語言 | 補上標題與 zh-Hant，不隱藏 axe 規則 | axe 原始與修正後結果 |

## 流程與實際使用工具

完整入口是 [.agents/skills/nsysu-web-design-flow/SKILL.md](../.agents/skills/nsysu-web-design-flow/SKILL.md)，[AGENTS.md](../AGENTS.md) 指定未來網頁、表單與 UI/UX 工作使用該流程。原 GUI 工作目錄也新增路由入口，延續既有 acceptance worktree，不覆寫另一邊尚未提交的修改。

- EGM plugin 0.1.1：需求／設計文件及真正 fresh-context Goldfish。三位初審與一位最終審查者均不是主實作者；有標明同一 reviewer 的多個 lens 不等於多位 reviewer。
- UI UX Pro Max：執行設計系統搜尋；兩次結果中的行銷／portfolio 模式與遠端拉丁字體不適合本案，未盲目套用。保留 raw search。
- Frontend Design：依既有 Streamlit 與日誌結構實作。
- Impeccable：簡化、排版、狀態與補充瀏覽器檢查；未啟動全域 hooks 或更新已安裝版本。
- skill-creator：建立並驗證專案 Skill；響應式規範與 computer-use：裝置、操作與人工工具邊界。
- Hallmark：查讀固定官方來源並實際執行 app scope static/render checker，未宣稱 clean pass。
- Python Playwright 1.55.0、Streamlit 1.66.0、pytest 9.1.1；Python 3.12.16、Node 22.23.3、npm10.9.9。重用既有 Chromium；僅補上缺少的 Firefox／WebKit runtime。無重複安裝 Playwright CLI。
- 新增專案範圍固定 devDependencies：axe-core4.14.1、Lighthouse13.6.0。無全域安裝。

完整來源／版本／職責／安裝及權限紀錄見 [WEB_DESIGN_TOOLS.md](WEB_DESIGN_TOOLS.md) 與 Skill references/upstream-sources.json；11 個官方專案皆有固定 commit 證據。Codex Desktop、瀏覽器與原生子代理工具實際可用；GUI build 未能從檔案版本資訊核實，不捏造版本。Supabase MCP 在工具目錄中可用，本輪未讀寫正式資料庫。

## 自動驗收結果

| 項目 | 實際結果 |
| --- | --- |
| 完整 pytest／Streamlit AppTest／公式與授權 | 最終270通過，包含新增PPG／PRV與來源失敗狀態；先前268與定向6項結果也保留 |
| 完整 JavaScript／隔離PostgreSQL | 106通過 |
| Playwright矩陣 | 最終選定45／45功能案例通過；保留先前失敗及被取代的執行 |
| 引擎版本 | Chromium156.0.8078.4、Chrome158.0.8127.38、Edge158.0.4370.45、Firefox141.0、WebKit26.0 |
| 尺寸 | 320×568、360×800、390×844、430×932、768×1024、1024×768、1280×720、1440×900、1920×1080 |
| 狀態／提交／匯出 | 6個專用瀏覽器案例通過：必填錯誤、503保留內容、重試成功與收據、受試者數值切換、CSV帳號與日期內容、登出與重新整理 |
| axe | 選定結果0 violation；41筆 color-contrast incomplete，屬原生頁籤pseudo-element背景無法自動判定，仍需人工確認，不能算完整無障礙通過 |
| Lighthouse desktop | Performance92、Accessibility100、Best Practices100 |
| Lighthouse mobile模擬 | Performance90、Accessibility100、Best Practices100 |
| 其他 | build、lint、Ruff、mypy33來源檔通過；Skill格式與連結驗證通過 |

矩陣原始資料：`artifacts/web-design/reports/final-matrix.json`。每個 cohort 有瀏覽器版本、來源hash、時間、參數及執行狀態。WebKit原390案例曾因 Material icon字型尚未就緒而觸發label mismatch；原失敗未刪除，加入 fonts.ready 等待後，該尺寸單獨重跑通過。不要將所有原始執行都寫成exit0。

Lighthouse原始HTML／JSON在 `artifacts/web-design/reports/lighthouse-*.report.*`，只代表本機公開首頁，非登入後圖表或實機。採desktop preset與mobile模擬；未捕捉改版前Lighthouse基準，不宣稱效能提升幅度。沒有為提高分數刪除必要功能。

## Hallmark／人工項目與未通過範圍

保留 static112個FAIL、render114個FAIL的原始結果。多數為色碼未全部抽成token（85／86個重複）、白色面板（25個）、缺少Hallmark品牌stamp，以及disabled cursor／原生wrapper焦點。白色是使用者指定風格，不為工具分數改成不合需求的配色；不加工具品牌stamp冒充設計核准。literal token集中化是後續維護項，原生wrapper鍵盤焦點須人工核對。不可把這些報告宣稱為Hallmark通過。

200%真正browser zoom及完整鍵盤流程目前未驗證：Chrome extension快捷鍵未改變viewport／devicePixelRatio，另外headless profile縮放嘗試也未證實生效，故沒有把縮小viewport或CSS zoom冒充實際放大。也未宣稱螢幕閱讀器、iOS／Android鍵盤、真實LINE WebView通過。[REAL_DEVICE_ACCEPTANCE.md](REAL_DEVICE_ACCEPTANCE.md) 和 [RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md) 保留最短實機與本機人工檢查程序。

晚間日間警覺量表、指定六大健康指標與每週有效資料分母規格未找到足夠依據，保持待補研究規格；月額度目前有原有操作用API查詢，未虛構整合完成的管理畫面。DocterCloud真實登入及資料串接本輪沒有使用正式憑證驗證。這些與已存在日誌及資料檢視功能分開列示，沒有假圖表替代。

## EGM審查與核定

[DESIGN.md](DESIGN.md)、[USER_FLOW.md](USER_FLOW.md)、[RFC](designs/nsysu-web-design-flow.md)、[驗收標準](WEB_ACCEPTANCE.md) 是維護依據。初審／修正trace在 `artifacts/web-design/reports/egm-review-record.md`，最終獨立審查另存 final-goldfish.md。

本次為user-authorized本機實作下的adapted EGM：未宣稱原生互動Brainstorm／Draft逐段核定已完成；人類視覺核准、研究規格核定、實機相容性仍pending。三輪完整修正上限內保留每輪發現及定向重試；未把主實作者自評當Goldfish。

## 截圖與檔案

前版桌面／手機／平板：`artifacts/web-design/before/chromium-{1440,390,768}/`；後版對應：`artifacts/web-design/after/verified-chromium/chromium-{1440,390,768}/`，包含home、login、research、LINE名單與diary；收據另在reports。各frame axe結果與圖片同資料夾。僅合成資料，登入截圖在輸入帳密之前取得。

本輪主要修改：兩個academic CSS、HTML載入、`apple_theme.py`、`cloud.py`、`dashboard_flow.py`、`dashboard_summary.py`、`request_feedback.py`；新增兩個Playwright腳本、專案Skill、AGENTS及設計／驗收文件；`package.json`及lockfile固定新增測試工具。完整檔案邊界見 DESIGN，沒有刪除或改算公式模組、研究紀錄或提醒邏輯。

## 未來重跑與最短人工驗收

1. 依Skill選small或full模式，保存新baseline，再按DESIGN實作與獨立review。
2. 啟動隔離預覽；`..\NSYSU_apple_design\.venv\Scripts\python.exe tools/web_design_acceptance.py --phase after --axe`；專用狀態案例為 `tools/web_design_scenarios.py`。每次使用新的run-id，保留失敗回合。
3. 執行既有pytest／npm test與變更相關檢查；Lighthouse／Hallmark使用專案固定版本並保留原始分數及非零exit。
4. 現在可從review頁開啟日誌；首頁登入後選擇合成受試者、切換期間、開圖表／日誌／LINE管理，手機／平板再檢查同流程。
5. 人工以瀏覽器真正200%放大、Tab／Shift+Tab／Enter／Esc驗收，再用實機Safari／Chrome／LINE WebView測鍵盤、日期輸入、直橫向與送出。
6. 取得明確本機驗收與另行發布授權後才處理GitHub／雲端。此文件不代表部署許可。
