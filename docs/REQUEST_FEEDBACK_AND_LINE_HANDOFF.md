# 網頁等待提示與 LINE 手機導頁（本機驗收紀錄）

2026/11/19。本頁記錄本機驗收。使用者隨後授權推送，等待提示與 LINE 同分頁確認已獨立提交至 GitHub main（faa25f5）；首頁及研究資料介面改版未包含。此為 Streamlit 網頁修改，不需重新部署 Supabase 提醒函式；已發布的 LINE 溫和文案與雲端提醒維持原設定。

## 改善內容

| 改善前 | 改善後 |
| --- | --- |
| 部分網頁請求只有按鈕變化，等待狀態不明顯。 | 在操作控制項附近顯示「正在處理，請稍候…」；超過 8 秒提示連線較慢。多個請求同時進行時，最後一個結束才解除提示，錯誤照原流程呈現，不自動重送。 |
| LINE 帳密核對期間沒有明確文字。 | 開始請求前顯示「正在核對研究帳號，請稍候…請勿重複送出。」成功或失敗後解除。 |
| 「回 LINE 完成綁定」使用會另開分頁的 Streamlit link button。 | 改為一般 HTTPS 連結，在目前分頁進入 LINE 官方 Account Linking 網址，不強制跳出到其他瀏覽器，也不依 User-Agent 猜測裝置。 |
| 重新核對時，Streamlit 的舊確認區塊可能暫時殘留。 | 使用單一 HTML 狀態區塊取代舊內容；瀏覽器確認等待期間舊按鈕隱藏。 |

LINE 官方確認網址仍限定 HTTPS、access.line.me 及指定路徑；linkToken 必須符合本次請求、nonce 格式正確且不可重複。只在 LINE 官方成功 callback 後由原服務完成綁定。本次未更動研究帳密、綁定紀錄、提醒起日、排程或停發規則。

## 本機開啟方式

- 既有隔離研究網頁：<http://127.0.0.1:64711/>。
- LINE 綁定導頁示範：<http://127.0.0.1:64713/>，目前仍在執行。
- 示範頁請將兩個帳密欄位留空，按「核對帳號」。約 4 秒後會顯示確認按鈕，可勾選慢速回應觀察 15 秒等待。
- 點確認按鈕只開啟本機示範收據；不是正式 LINE 綁定，也不會傳送訊息。
- 示範程式是既有 `nsysu.cloud_line_page` 的隔離 adapter；所有外部 requests 均封鎖，沒有另外建立正式 LINE 後端。

若需重新啟動，在 NSYSU_line_acceptance 目錄執行：

```powershell
..\NSYSU_apple_design\.venv\Scripts\python.exe -m streamlit run tools/preview_line_handoff.py --server.address 127.0.0.1 --server.port 64713 --server.headless true --browser.gatherUsageStats false
```

127.0.0.1 網址供目前這台電腦使用，不能當成 Android 手機上的正式 LINE 綁定連結。

## 實際驗證與限制

- Python 全套回歸 263 項、JavaScript 全套 90 項通過；後續狀態區塊調整再跑 12 項 LINE 頁測試通過，研究頁相關 44 項也通過。
- Ruff、mypy（31 個來源檔）、build、前端語法與 git diff --check 通過；順便補齊既有兩處型別檢查，未改變資料權限或計算。
- Chrome 桌面 1440×900、手機尺寸 390×844 實際瀏覽：等待提示、確認按鈕、同分頁開啟本機收據均確認。綁定頁 documentWidth 與 viewportWidth 一致。
- 用真正日誌 HTML／JS 與隔離 HTTP fixture 驗證送出期間提示、8 秒慢速提示、模擬 503 後解除等待與按鈕可再次使用；該 fixture 不保存送出內容，也不接正式資料服務。
- 全程未輸入真實帳密、未新增研究紀錄、未變更真實 LINE 綁定、未發送 LINE。
- **尚未驗證 Android／iOS 實機的官方 Account Linking。** 目前的調整針對使用者回報「Android 核對後無法返回 LINE」，改善另開分頁造成的切換風險；本機導頁成功不能視為 Android 正式串接成功。
- 正式綁定頁更新後，須用 Android 從官方聊天室取得新連結 → 核對研究帳密 → 點回 LINE → 確認聊天室綁定成功；同時回歸 iOS。若仍失敗，再提供錯誤文字、LINE 與 Android 版本，不提供完整 token 網址或密碼。

## 檔案與畫面

- `frontend/web/request-status.js`：共用請求提示及並行請求管理；`responsive.css` 為提示樣式，支援減少動態效果。
- `frontend/source/睡眠日誌表單.html`、`backend/nsysu/cloud.py`：將提示接進原網頁與 Streamlit 嵌入頁。
- `backend/nsysu/cloud_line_page.py`：核對等待、同分頁官方確認、URL 檢查與狀態切換。
- `tests/web_platform/request_status.test.cjs`、`test_cloud_line_page.py`：並行、慢速、失敗、網址與工作階段相關驗證。
- `tools/preview_line_handoff.py`：不連 LINE 的本機驗收入口。
- 圖片保存在忽略 Git 的 `artifacts/request-feedback/`：line-desktop-waiting.jpg、line-mobile-waiting.jpg、line-desktop-confirm.jpg、line-mobile-confirm.jpg、line-mobile-same-tab.jpg，以及 diary-desktop-request.jpg、diary-mobile-request.jpg、diary-desktop-slow-request.jpg。
- 實際使用 skills：mobile-native、computer-use，並以 CUA 操作瀏覽器。

官方行為依據：[Streamlit link button 會另開分頁](https://docs.streamlit.io/develop/api-reference/widgets/st.link_button)、[LINE 官方 Account Linking 流程](https://developers.line.biz/en/docs/messaging-api/linking-accounts/)。
