# 研究資料單一入口：本機交付與驗收

日期：2026/11/19（Asia/Taipei）。狀態：本機可操作的隔離驗收版，尚未 push、合併或部署正式站，也未套用雲端 migration。

## 開啟與啟動

- 網站：http://127.0.0.1:64711/
- 本機測試帳密與個人日誌入口：http://127.0.0.1:64710/review
- 帳密面板預設收起；只在本機頁面展開，不在此文件或聊天列出密碼。這是隨機建立的隔離管理者，不是真實 DocterCloud 帳號。
- 合成受試者 01、50 有不同量測；02 是空資料；03 模擬取得失敗。
- 服務僅監聽 127.0.0.1，使用 private/research-ux 的隔離 SQLite；不是正式 LINE 後端。

在本次實作工作樹 NSYSU_line_acceptance 中重新啟動：

```powershell
..\NSYSU_apple_design\.venv\Scripts\python.exe tools/preview_research_ux.py
```

目前已保持服務運行；不必再執行一次。若需停止，終止這個啟動程序；它會一併結束子 Streamlit。重啟前確認這兩個連接埠已釋放，避免開到舊版本。資料服務與子 Streamlit 的輸出位於 private/research-ux，請勿提交該資料夾。

## 專案核對與執行邊界

核對了實際 origin：yuntechaiot/nsysu-eye-mask-sleep-monitor.git；README 指定的正式站及入口 streamlit_app.py → nsysu.cloud.main 與頁面內容一致。基準提交 35e6802；目前仍停在該提交，變更留在本機工作樹，未 commit 或 push。

原 NSYSU_apple_design 工作區有既有未提交修改；本次改在先前同一專案的 NSYSU_line_acceptance 工作樹完成，沒有覆蓋原目錄的程式。已檢查工作樹及父目錄，未找到適用的 AGENTS.md。保留原 Streamlit、日誌 RPC、DocterCloud broker、研究資料解析、圖表及研究計算。

正式公開頁實際觀察仍有兩張卡片、重複管理入口、首頁本人 QR 登入、登入前的 51 個受試者代碼、矛盾的「無需登入」文案與根目錄不更新的內嵌導覽。51 是觀察當時的清單數量，不是程式常數；本次沒有據此認定健康紀錄外洩。第三方登入後的圖表、正式 LINE 送出與實機鍵盤不列為已重現故障。

## 改善前 → 改善後

| 原本 | 現在 | 解決的操作問題 |
|---|---|---|
| 日誌、QR Code 與研究資料並列，主要按鈕偏向 QR | 公開首頁一個研究資料區塊、一個「查看研究資料」主按鈕 | 研究人員有明確入口，受試者改由個人連結進入 |
| 頂部與下方多組管理入口 | 日誌、受試者、QR 管理集中登入後導覽 | 角色與功能不再混在公開首頁 |
| 大型宣傳標題與月亮圖 | 保留深睡體驗營／睡眠與生理研究名稱，縮為精簡研究入口 | 桌面及手機首屏可見主按鈕 |
| 管理者先進入口選擇工作區，再開資料分頁 | 首頁直接接既有 Streamlit 管理者登入與資料頁 | 少一次入口選擇與跨分頁憑證交接 |
| 管理憑證由 sessionStorage 與跨分頁傳遞恢復 | 管理者主流程保留在同一伺服器工作階段；管理工具只取當次記憶體授權 | 切換功能不需再次輸入密碼，憑證不寫 Web Storage 或網址 |
| 未登入先取得受試者清單 | UI、Flask API 與本機 SQL 候選變更都要求管理授權 | 先登入，再選人；資料仍由伺服器權限與 RLS 核對 |
| 無有效日誌連結時跳管理者登入／選人 | 清楚顯示「請從官方 LINE 的個人日誌連結開啟」及既有返回連結 | 受試者不會被導進研究人員流程 |
| 內嵌路由只改 JS 變數、頂層網址不變 | 雙向 Streamlit 元件只回傳允許的路由／帳號／日期參數 | 重新整理或直接開合法連結保留頁面上下文 |
| 固定高度 iframe 造成內外雙捲動 | 依實際內容回報元件高度，由 Streamlit 主頁捲動 | 不用超大固定高度或裁切內容掩蓋問題 |
| 切換受試者／日期需另按查詢，可能看到舊資料待更新 | 新上下文自動查詢；失敗不顯示舊圖表 | 標題、期間、量測與明細一致 |
| 送出後可能被舊路由回傳切回表單 | 路由事件需伺服器確認後才接受後續導覽 | 已送出畫面不被過期狀態覆蓋 |

## 驗收結果

「通過（隔離）」代表實際本機瀏覽與測試資料；不等同 DocterCloud 或 LINE 正式串接驗收。

| 項目 | 結果 | 證據／限制 |
|---|---|---|
| 首頁僅一個研究資料主要入口 | 通過 | 公開首頁沒有日誌卡、QR、LINE、歷史或管理入口並列 |
| 桌面與手機首屏可見主按鈕 | 通過 | 1440×900、390×844 實際瀏覽與截圖；其他寬度亦檢查布局 |
| 未登入進正確管理者登入，成功直達資料 | 通過（隔離）；正式登入受阻 | 使用實際 Streamlit 管理表單與本機隔離身分服務；未使用真實 DocterCloud 密碼 |
| 同一有效工作階段切換功能不重複登入 | 通過（隔離） | 資料類別、量測表、日誌管理、QR 工具及返回首頁再進入；伺服器仍核對角色 |
| 切換受試者、日期後標題／圖表／明細一致 | 通過（隔離） | 01 心率 63、50 心率 72 bpm；結束日期改為 11/18 後移除 11/19 量測；14 項新路由／工作階段測試包含返回恢復 |
| 有效 LINE 個人連結直接進正確日誌 | 通過（隔離）；正式 LINE 未執行 | 同格式合成連結進 50、醒來日期 11/19，無管理者登入；未發真實推播 |
| 無效連結及適用狀態提示 | 通過（隔離） | 缺少／無效／不符不顯示管理登入或全體清單；PostgreSQL 檢查舊連結期限、固定連結、移除／還原、緊急停用及身分不符 |
| 重新整理、返回、合法直連的上下文 | 通過，含明確限制 | 個人連結重整保留帳號與日期；研究頁保留 query。管理頁完整重新整理需重新登入；登入後回原查詢。草稿不跨重新整理保存 |
| 登出後不能繼續使用受保護資料 | 通過（隔離） | 原生研究頁登出、內嵌 QR 管理頁登出、返回上一頁皆不恢復清單／圖表；後端撤銷與失效角色測試通過 |
| 無整頁水平溢出／不必要雙層縱向捲動 | 通過（模擬視窗） | 日誌內容高度自適應；390 寬日誌內層無獨立捲動容器。研究表格保持原有明確邊界，原生側欄獨立捲動保留 |
| 載入、空資料、錯誤可辨識，缺值非 0 | 通過（隔離） | 既有 spinner；02 顯示「—／無量測」，03 明確錯誤與重新載入；失敗不保留前一人的圖表 |
| 不寫真實研究資料、不發 LINE、不曝光憑證 | 通過 | 隔離 SQLite 合成提交、外部 requests 阻擋、RecordingLine 呼叫數 0；截圖未包含密碼或真實個人連結；Git 未更新 |
| 真實手機、LINE 內建瀏覽器及實機鍵盤 | 未執行 | 已做的是 Chrome 模擬視窗，未宣稱真實觸控、鍵盤遮擋或 LINE WebView 驗收通過 |
| 正式 DocterCloud、正式個人連結與雲端提醒 | 受阻／未執行 | 本次隔離版本不接受真實 DocterCloud 密碼，也不發 LINE；待使用者驗收發布後，另依安全登入與正式連結驗證 |

## 日誌授權與日期邊界

沿用既有固定 capability：有效個人連結可新增指定帳號的日誌，不能因此查詢全體清單或本人歷史；查看／修改歷史仍需授權管理者。沒有新增前端有效期限，也未把帳號格式改成 yc。

原 RPC 允許同日新增紀錄，並以 request ID 避免同次重試重複寫入；本次沒有把它改成匿名讀取既有紀錄或覆寫日誌。已填日期再次開啟仍依原新增規則處理。是否已填與研究開始日的提醒判斷仍由原 LINE 雲端服務負責，沒有改動 09:00／每兩小時／提交後當日停發規則。

本機完整走完四步、送出成功並核對隔離資料庫；修正了伺服器舊路由回傳覆蓋完成畫面的問題。送出頁完整重新整理時，因沒有恢復可驗證收據，會明確顯示「確認日誌送出結果」，不假稱重新送出成功；此時請依送出當下回饋或聯絡研究團隊確認。

管理者工作階段保留在 Streamlit 伺服器；在同一工作階段切換頁面不需再次輸入密碼。完整重新整理建立新的 Streamlit 工作階段時需再登入，網址保留受試者／日期，沒有用前端儲存憑證規避此限制。[Streamlit Session State 官方說明](https://docs.streamlit.io/develop/api-reference/caching-and-state/st.session_state) 說明其與 WebSocket 工作階段的關係。

## 實際檢查

- Python：完整回歸 252 passed；最後另新增 3 項無效日期文案測試，相關 test_cloud.py 的 13 項重跑通過。新增路由／工作階段測試為 14 項。
- JavaScript：86 passed。包含來源／視窗驗證、舊路由確認競態、內容高度增減、登出後延遲回應不恢復資料。
- 隔離 PostgreSQL：61 項通過，使用 PGlite，不連正式資料庫；包含原日誌權限與個人連結邊界、新名冊權限。
- npm build、前端語法 lint、修改 Python 的 Ruff、git diff --check 通過。
- 原本舊 Demo 的一項測試有背景 sender 與 tick 的競態；測試現在等待 mocked executor 完成再斷言。沒有更動正式提醒程式。
- 詳細輸出與 JPEG 截圖在 artifacts/research-ux。合成測試資料與隨機帳密在 private/research-ux，不提交 Git。

## 修改檔案與用途

| 檔案 | 用途 |
|---|---|
| backend/nsysu/cloud.py、research_navigation.py | 保護管理路由；單一 Streamlit 入口；allowlist 路由與事件確認；不在 URL 放管理憑證 |
| backend/nsysu/dashboard_flow.py | 原生管理者登入、錯誤分類、同工作階段導覽、查詢上下文、自動更新與失敗清除舊畫面 |
| frontend/streamlit_shell/index.html、frontend/web/embed-layout.js | 內容高度、路由事件及舊訊息防護；不是另建研究網站 |
| frontend/source/睡眠日誌表單.html、frontend/web/research-entry.css | 精簡首頁、登入後導覽及無效個人連結提示 |
| frontend/web/diary.js、workspace.js、invitations.js | 個人日誌直達、伺服器工作階段導覽、移除前端持久管理憑證、送出完成與登出 |
| frontend/web/participants.js、history.js、cloud-transport.js、backend/nsysu/server.py | 清單需登入；登出清除清單；保留伺服器與 RLS 檢查 |
| frontend/web/responsive-dashboard.css | 精簡側欄標題與間距，保留原生可操作內容 |
| tools/preview_research_ux.py、research_ux_streamlit.py、backend/nsysu/acceptance_adapter.py | 同一應用的隔離身分／資料來源，阻擋外部請求；01／50 不同數值、02 空、03 錯誤 |
| supabase/migrations/20261118181231_research_directory_requires_staff.sql | 名冊 SELECT 限當前研究管理權限；只建立與隔離驗證，沒有套用雲端 |
| tools/pg_integration.mjs、tests/web_platform/test_research_navigation.py、auth_return.test.cjs | 資料庫與關鍵新流程的行為測試；取代不再使用的跨分頁 token 恢復測試 |
| tests/web_platform/cloud_transport.test.cjs、session_continuity.test.cjs、test_api_and_ui.py、test_cloud.py、test_dashboard_summary.py、test_platform_all_data.py、test_sleep_presentation.py、test_live_demo.py | 更新既有流程期待與 mocked sender 同步，保留原研究與授權斷言 |

## 技能與參考

實際使用已安裝的 frontend-design、Frontend Responsive Design Standards、computer-use（透過 CUA 瀏覽器工具）、supabase:supabase、supabase-postgres-best-practices。EGM-Lite 及其 Codex 整合說明已閱讀；沒有宣稱完成 EGM 多代理審查，也沒有啟用需要分階段核准的協議。本次依使用者要求直接實作並停在本機驗收。

已核對 Streamlit 官方自訂元件／工作階段文件、Supabase changelog 與本機 RLS 指南；沒有升級 CLI 或更動雲端服務。

## 最短手動驗收

1. 開啟 64710/review，展開本機帳密面板，取得隔離管理者登入資料。
2. 開啟 64711 首頁 → 查看研究資料 → 用上述隔離帳密登入。選 01／50 比較量測，選 02 看空資料、03 看錯誤；切換日期及量測表。
3. 在登入後導覽開啟日誌管理／QR 工具，再返回研究資料；確認不重複登入。登出後按返回或重新開研究路由，應要求管理者登入。
4. 回 64710/review 點 50 的日誌連結。核對帳號與醒來日期，填四步並送出；只會寫入隔離資料。也可點缺少／無效連結測試提示。
5. 本輪請先確認本機版。只有明確回覆「驗收通過，可以推送 GitHub」，才處理遠端發布；正式站、資料庫政策及 LINE 設定目前沒有發布變更。

## 已核對的交付截圖

下列為 Chrome 1440×900 與 390×844 模擬視窗，不是真實手機。只交付以下已核對圖檔；artifacts 其他圖片是中途檢查記錄。

| 畫面 | 桌面 | 手機模擬 |
|---|---|---|
| 首頁 | ![桌面首頁](../artifacts/research-ux/delivery/home-desktop.jpg) | ![手機首頁](../artifacts/research-ux/delivery/home-mobile.jpg) |
| 管理者登入 | ![桌面管理者登入](../artifacts/research-ux/delivery/login-desktop.jpg) | ![手機管理者登入](../artifacts/research-ux/delivery/login-mobile.jpg) |
| 研究資料 | ![桌面研究資料](../artifacts/research-ux/delivery/research-desktop.jpg) | ![手機研究資料](../artifacts/research-ux/delivery/research-mobile.jpg) |
| 個人日誌 | ![桌面個人日誌](../artifacts/research-ux/delivery/diary-desktop.jpg) | ![手機個人日誌](../artifacts/research-ux/delivery/diary-mobile.jpg) |
| 送出完成 | ![桌面送出完成](../artifacts/research-ux/delivery/submitted-desktop.jpg) | ![手機送出完成](../artifacts/research-ux/delivery/submitted-mobile.jpg) |
