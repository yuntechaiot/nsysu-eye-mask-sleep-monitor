# LINE 綁定管理：本機交付

日期：2026-11-20。新增功能尚未推送 GitHub、套用雲端 migration 或部署正式站。

## 操作

1. 開啟 <http://127.0.0.1:64711/?view=line-members>，或在管理者登入後點側欄「LINE 綁定管理」。
2. 查看 LINE 暱稱、對應 Docter+ 帳號、綁定狀態；可搜尋、篩選及重新整理。
3. 選擇要解除的會員，核對暱稱、帳號與識別碼末碼，勾選確認後按「確認強制解除綁定」。
4. 成功後重新載入名單，顯示未綁定。解除釋放 Docter+ 帳號，保留已填日誌與管理者操作紀錄。

本機服務保持執行。隔離測試帳密入口：<http://127.0.0.1:64710/review>。目前畫面僅為合成會員，未匯入真實會員或一般聊天中的名單。正式版實作會查詢雲端綁定及 LINE profile，不寫死暱稱或人數；名單顯示更新時間，由「重新整理 LINE 名單」取得最新資料。LINE 暱稱無法取得時保留帳號與識別碼，顯示明確提示。

## 權限與資料一致性

- 使用既有 DocterCloud 管理者登入；新增入口仍由伺服器保護。
- Edge Function 透過 Auth 服務驗證 bearer token 與管理角色，並從資料庫確認未撤銷的 Auth 工作階段及有效 DocterCloud 授權。
- LINE channel token 僅在雲端函式使用；前端與 Streamlit 不持有 channel token 或 service-role key。API 不回傳帳密、驗證雜湊或日誌邀請連結。
- 強制解除必須確認會員、Docter+ 帳號及精確綁定時間。資料若已變更，回傳 409，要求重新整理再核對。
- 沿用既有 LINE 使用者／帳號交易鎖，將解除、歷史紀錄、管理者稽核、驗證流程失效與待發工作取消放在同一交易。
- 取消該 LINE 待發／重試／結果不確定的工作，結束尚未完成的舊互動，防止舊綁定成功訊息或測試連結延後送出。
- 維持原一個 Docter+ 帳號只能綁定一個 LINE 的唯一約束；不修改研究計算、日誌或提醒時段規則。
- 解除後不再發送這筆綁定的新提醒。已交給 LINE 處理的訊息無法收回，可能稍後才送達；解除本身不額外推播訊息。
- 新增 private schema 函式僅授權 backend role 執行，並未開放 public REST 名單；稽核表開啟 RLS，backend 只有讀取與新增權限。

## 實際驗收

| 項目 | 結果 |
| --- | --- |
| 完整 Python 回歸（使用 CI 既有合成設定） | 268 項通過 |
| 完整 JavaScript 回歸與隔離 PostgreSQL | 106 項通過 |
| 新增管理者 API／PostgreSQL 測試 | 未登入、非管理者、外來來源、過期或撤銷授權均拒絕；確認／綁定版本檢查通過 |
| 交易一致性 | 模擬稽核寫入失敗會整筆回復；不產生部分解除 |
| 提醒與資料保留 | 待發工作取消、舊驗證失效、日誌保留、帳號可換 LINE 綁定且維持唯一限制 |
| 原生 Streamlit 實際瀏覽器操作 | 直接開啟未登入入口、登入、名單、搜尋、換選會員重設確認、解除一筆合成綁定及更新名單通過 |
| 登出保護 | 名單移除；重新整理仍要求登入，再登入重新查詢名單 |
| 響應式 | 1440×900 與 390×844 操作；375、414、768、1024、1440 寬度未發現整頁水平溢出 |
| 編譯與靜態檢查 | Deno check、Ruff、mypy（33 個來源檔）、build、lint、git diff 空白檢查通過 |
| 真實會員／研究資料 | 未修改；未發送 LINE；本機 `line_calls=0` |

手機為 Chrome 模擬視窗，未宣稱 iOS／Android 實機或鍵盤驗收。正式 Edge Function 與新資料庫結構尚未部署，尚未在正式環境操作強制解除。

瀏覽器截圖均為合成資料：

- `artifacts/line-admin/directory-desktop.jpg`
- `artifacts/line-admin/directory-mobile.jpg`
- `artifacts/line-admin/confirm-mobile.jpg`
- `artifacts/line-admin/released-search-mobile.jpg`

## 修改位置與發布依賴

- `backend/nsysu/line_management.py`：管理名單、搜尋、篩選及確認解除 UI。
- `backend/nsysu/cloud.py`、`dashboard_flow.py`、`research_navigation.py`：受保護路由、管理側欄、登出清除名單與確認狀態。
- `supabase/functions/nsysu-line/gateway.mjs`、`store.mjs`、`index.ts`：安全的管理查詢、即時暱稱查詢與交易解除端點。
- `supabase/migrations/20261120075341_line_staff_management.sql`：private 授權橋接及解除稽核表。僅經隔離 PostgreSQL 驗證，尚未套用雲端。
- `tests/web_platform/line_admin.test.cjs`、`test_line_management.py`：API、權限、資料庫交易與 UI 回歸測試。
- `tools/line_management_preview.py`、`preview_research_ux.py`：只供明確隔離驗收使用的合成資料服務。

實際沿用技能：Supabase、Frontend Responsive Design Standards、computer-use。LINE profile 查詢依 [Messaging API 官方文件](https://developers.line.biz/en/reference/messaging-api/#get-profile)；Edge Function 認證依 [Supabase 官方文件](https://supabase.com/docs/guides/functions/auth)。

正式使用需先經使用者本機驗收，再分別發布經審查的 migration、`nsysu-line` 函式與 Streamlit 程式；僅推送 GitHub 不會自動完成資料庫及函式部署。本次沒有 staging、commit、push 或部署，也未套用其他尚待驗收的 migration。
