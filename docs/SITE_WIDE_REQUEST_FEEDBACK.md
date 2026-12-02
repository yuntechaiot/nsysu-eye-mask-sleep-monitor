# 全站請求等待提示：本機驗收

更新日期：2026-11-19。這次全站版本僅在本機修改，未提交、推送 GitHub 或部署正式網站。

## 行為

| 改善前 | 改善後 |
| --- | --- |
| 部分前端請求只有區域提示，原生 Streamlit 請求缺少一致回饋 | 登入、研究查詢、管理操作、LINE 綁定頁及日誌前端共用等待視窗 |
| 長表單底部的提示可能不在使用者視野中 | 嵌入日誌將忙碌狀態傳到外層，提示出現在可視畫面中央 |
| 等待時可能再次點擊或按 Enter | 等待期間阻擋重複點擊、表單送出及 Enter／空白鍵觸發背景控制項 |
| 收到 HTTP 標頭便可能提早恢復操作 | 等待資料內容讀取完畢；同時多筆請求全部完成才解除 |

提示為「正在處理，請稍候…」「請勿重複點擊或送出，完成後會自動恢復操作。」等待超過八秒會補充回應較慢的說明。成功或失敗均解除等待，不自動重送請求；原有錯誤訊息繼續由各頁處理。

原生 Streamlit 使用頁面執行的開始／結束標記處理 WebSocket 請求。監看器建立於持續存在的外層視窗，避免輔助 iframe 重繪後失去完成通知，並監看標記屬性更新。等待介面不改寫原有按鈕的權限或 disabled 狀態。跨 iframe 訊息核對來源、實際視窗及文件 scope。

## 實際驗收

- Python：264 項通過。
- JavaScript：96 項通過；含重複送出、同時請求、回應內容尚未完成、JSON 解析失敗、原生標記及 iframe 來源／生命週期。
- Ruff、mypy（32 個來源檔）、前端建置、JavaScript 語法及 git diff 空白檢查通過。
- 瀏覽器：以隔離研究資料操作真正 Streamlit 登入與研究查詢，在 1440×900、390×844 確認提示顯示、完成後解除及按鈕可再操作。
- 日誌：實際日誌來源與嵌入容器搭配隔離服務，模擬延遲及 HTTP 503。等待期間重複按 Enter，服務僅收到一次送出；失敗後提示解除、資料保留、可再次操作。此服務不儲存送出內容。
- 等待視窗另在 375、390、768、1024、1440 像素寬度確認位於可視範圍。
- 未向正式 DocterCloud 或 LINE 發送測試請求；未寫入真實研究紀錄。隔離服務確認 `line_calls = 0`。
- 手機僅為 Chrome 視窗模擬；未執行 iOS／Android 實機與真實鍵盤測試。未將本次測試當成正式 LINE 串接驗收。

截圖（均為合成資料）：

- `artifacts/page-feedback/research-reload-desktop.jpg`
- `artifacts/page-feedback/research-reload-mobile.jpg`
- `artifacts/page-feedback/diary-request-mobile.jpg`
- `artifacts/page-feedback/diary-request-error.jpg`

## 本機操作

網站保持執行：<http://127.0.0.1:64711/>。安全測試入口與隔離帳號資訊：<http://127.0.0.1:64710/review>。

1. 開啟網站，使用安全測試入口提供的隔離管理者帳號登入。
2. 選擇合成受試者，切換日期或按「重新載入資料」。
3. 確認等待期間不能重複送出，回應後恢復操作。

此本機預覽透過測試專用 `NSYSU_PREVIEW_DELAY=2` 延遲每筆本機 API，方便觀察提示；正式程式沒有增加請求延遲。隔離服務不使用真實帳密與正式後端。

## 主要檔案

- `backend/nsysu/request_feedback.py`：原生 Streamlit 請求生命週期與安全靜態腳本安裝。
- `backend/nsysu/cloud.py`、`dashboard_flow.py`、`cloud_line_page.py`：既有入口接入共用回饋。
- `frontend/web/page-feedback.js`：共用等待視窗、重複操作阻擋及 iframe 協調。
- `frontend/web/request-status.js`：前端請求與回應內容讀取的生命週期。
- `frontend/streamlit_shell/index.html`、`frontend/web/embed-layout.js`：嵌入頁面忙碌及導覽完成通知。
- `frontend/web/diary.js`、`workspace.js`、日誌來源 HTML、`frontend/line/index.html`：接入既有操作流程。
- `tests/web_platform/page_feedback.test.cjs`、`request_status.test.cjs`、`test_request_feedback.py` 等：關鍵行為回歸測試。

實際使用技能：Frontend Responsive Design Standards、computer-use；延續先前已使用的 mobile-native 指引。保留既有資料服務、授權及研究計算；本次沒有改動提醒規則。
