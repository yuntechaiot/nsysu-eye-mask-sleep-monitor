# nsysu-eye-mask-sleep-monitor · 深睡體驗營

## EGM Web Design Flow 本機候選版（2026-12-01）

網頁／表單修改依 [專案 Skill](.agents/skills/nsysu-web-design-flow/SKILL.md) 與 [AGENTS.md](AGENTS.md) 執行。設計依據為 [DESIGN.md](docs/DESIGN.md)；本輪 [完整交付與限制](docs/WEB_DESIGN_DELIVERY.md) 包含各裝置截圖、45個瀏覽器／尺寸案例、axe及Lighthouse原始結果。人工作業與實機驗收仍待完成，不代表已授權發布。沿用下方隔離預覽啟動方式。

## 本機驗收候選版（2026-11-19，尚未發布）

2026-11-20 另新增管理者「LINE 綁定管理」：可查看暱稱／Docter+ 帳號／狀態、搜尋與重新整理，並經確認強制解除綁定及停止後續提醒。先於本機隔離資料驗收：`http://127.0.0.1:64711/?view=line-members`；尚未部署正式站、函式或新權限 migration。詳見 [操作、權限及驗收紀錄](docs/LINE_ADMIN_MANAGEMENT.md)。

公開首頁改為唯一「查看研究資料」入口；管理者從既有 Streamlit 表單登入並查看資料，受試者繼續由 LINE 個人連結直接填寫。舊版首頁本人 QR Code／LINE／重複管理入口的規格由本次需求取代。研究計算、資料來源與 LINE 提醒規則保留。

在 `NSYSU_line_acceptance` 工作目錄執行 `..\NSYSU_apple_design\.venv\Scripts\python.exe tools/preview_research_ux.py`，即可啟動同一應用的隔離資料驗收：網站 `http://127.0.0.1:64711/`，本機隨機測試帳密與個人日誌入口 `http://127.0.0.1:64710/review`。目前已啟動，不必重複執行；此模式不連真實 DocterCloud、不寫正式紀錄、不發 LINE。管理者憑證保留在伺服器工作階段，不寫瀏覽器儲存空間；完整重新整理研究頁需再登入，網址保留查詢上下文。

詳見 [本機交付、改善對照與逐項驗收](docs/RESEARCH_UX_LOCAL_ACCEPTANCE.md)。本次程式與新名冊權限 SQL 都只留在本機；須使用者明確回覆「驗收通過，可以推送 GitHub」才可發布。以下 11/18 的段落記錄當時版本，不代表本次首頁或驗收結果。

## 雲端 LINE 與帳號入口（2026-11-18）

最新架構使用既有 Supabase 與 Streamlit 雲端：受試者從 LINE 選單綁定、隔日 09:00 開始收到個人日誌連結，未填每兩小時提醒，正式提交後停止當日提醒。真實 LINE 本機後端與 Windows Demo 工作已停用，正式運作不依賴使用者電腦；使用者另行手動啟動的隔離網頁驗收只模擬 LINE。

LINE 已接通既有 Supabase 雲端，開放既有有效研究名冊帳號自行綁定；成功後立即送出本人日誌測試連結，正式提醒從台灣隔日 09:00 開始，保留兩小時提醒及填完當日停發。研究帳號與 LINE 採一對一綁定，原 LINE 確認取消後才可換綁；帳號交易鎖與資料庫唯一約束共同處理同時搶綁。使用者已在手機完成雲端綁定，原首次提醒為台灣 2026/11/19 09:00。本版另依使用者要求統一 DocterCloud 管理者登入、移除重複連線表單、提供首頁本人 QR Code 登入，並補上官方 LINE 入口。圖文選單保留全體預設，另在加入好友／綁定操作後背景同步個人設定。既有 238 個 Python、五種寬度 QR UI、型別檢查通過；最新 92 個 JavaScript／隔離 PostgreSQL 測試、Deno check、lint 通過，先前 build 已驗證。真正 DocterCloud 上游成功登入及首次排程送達仍須各自驗收；詳見 [雲端實作文件](docs/CLOUD_LINE_IMPLEMENTATION.md) 與 [登入／本人 QR Code](docs/UNIFIED_LOGIN_AND_PERSONAL_QR.md)。

## 隔離本機網頁驗收

本輪從 GitHub `origin/main` 的 `7e2deb8897a29e3cdd677b19ba41b88dbe704022` 建立獨立 worktree，完整保留原工作目錄。使用者已手動開啟隔離本機驗收工具，可查看測試登入資料、模擬 follow、設定台灣時鐘與執行提醒，不發送真實 LINE；此工具不是雲端版的執行依賴。

管理者以已授權的 DocterCloud 帳密登入一次後，工作區提供「產生受試者日誌 QR Code」與「查看研究資料」，直接接續同一次平台授權。一般頁面只保留真實官方 LINE ID 與加入連結。技術設定在 [LINE 設定文件](docs/LINE_SETUP.md)，驗收與限制見 [本輪交付報告](docs/ACCEPTANCE_REPORT.md)，審查與修正見 [EGM 審查報告](docs/goldfish_review_report.md)，進度見 [PROGRESS](docs/PROGRESS.md)。


獨立的 Apple 風格、手機優先版本。原始專案 `../NSYSU` 與原網站 https://eye-mask-sleep-monitor.streamlit.app/ 不受此版本部署影響。

- Repository: https://github.com/yuntechaiot/nsysu-eye-mask-sleep-monitor
- Streamlit: https://nsysu-eye-mask-sleep-monitor.streamlit.app/
- Branch: `main` · 入口: `streamlit_app.py` · Python: `3.12`

## 功能

保留原專案的四步驟睡眠日誌、送出前確認、台灣日期與 24 小時時間、三態問項、授權歷史查詢與編輯／刪除、受試者搜尋／新增／改名／移除／還原、固定 QR／邀請連結、CSV 匯出。Dashboard 保留日誌與 DocterCloud 登入、18 類平台資料、原始紀錄、HRV、睡眠分析、圖表模式、JSON 匯出、研究資料管理與匯入／同步。

沿用原有資料來源、授權與研究公式；此版本部署不會執行資料庫 migration。兩個網站連接同一研究資料來源，使用者實際儲存或管理資料時會反映在共用資料中。

## 設計

系統字體、灰白表面、藍色主要操作、寬鬆的卡片與清楚的文字層次。手機上表單單欄、日期與時間上下排列、評分按鈕至少 48px，導覽允許換行。浮動導覽與表單操作區使用霧面材質。

`apple-motion.js` 使用 requestAnimationFrame 與解析解的臨界阻尼 Spring（response 0.32s、damping 1）。按下、拖離、返回與釋放時重新設定目標，保留目前位置／速度，不攔截 click 或延遲送出。鍵盤操作同樣有回饋，並支援減少動態、減少透明度及高對比偏好。Dashboard 原生元件保留原互動行為。

## 本機啟動

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
.\.venv\Scripts\python.exe -m streamlit run streamlit_app.py
```

依 `.streamlit/secrets.toml.example` 設定本機 Secrets 或環境變數。不要提交實際金鑰、帳密、匯出或研究資料。

## 驗證

```powershell
python -m pytest -q
npm ci --ignore-scripts
npm run build
npm run lint
npm test
python tools/verify_cloud.py
python tools/verify_apple_ui.py
```

測試設定使用 CI workflow 中的合成公開金鑰。瀏覽器回歸攔截資料庫請求，所有測試寫入只存在記憶體，不使用真實研究資料。

詳見 [設計分析](docs/APPLE_DESIGN.md) 與 [獨立部署設定](GITHUB_STREAMLIT_SETUP.md)。

## 定時開啟網站

GitHub Actions 每 2 小時用 Playwright 開啟原版與 Apple 版的公開首頁，必要時按下 Streamlit 喚醒按鈕，確認原生應用執行完成並維持有效連線，另記錄首頁是否顯示。排程不登入或提交表單，也不修改原有網頁功能。使用方式、手動執行與限制見 [定時訪問說明](docs/STREAMLIT_BROWSER_VISIT.md)。
