# NSYSU 本機網站驗收規格

本文件是每輪沿用的驗收規格，不是本輪通過報告。執行結果、原始輸出及截圖置於 `artifacts/web-design/`；以執行時間、實際命令與當前工作樹識別結果，不沿用舊文件的測試數字。

## 範圍與資料

驗收只使用 loopback 預覽、隔離資料庫與合成管理者／受試者。不要登入正式 DocterCloud、讀取真實研究資料、套用雲端 migration、發 LINE 訊息、push 或 deploy。不可在報告、網址列截圖、console、trace、HTML report 或聊天列出密碼、token、session、可用個人 capability URL；必要證據以遮罩或不含憑證的同情境畫面呈現，原始敏感檔留在忽略版控的私有目錄。

先盤點實際 route 與既有未提交修改，記錄基準 revision、diff 指紋、服務與 fixtures。既有預覽入口 `tools/preview_research_ux.py` 使用 synthetic adapters；執行前閱讀當前腳本及其參數，確認 loopback、輸出目錄與外部連線阻擋仍生效。不要因舊文件顯示某個 port 就假定目前服務仍是該版本。

## 行為與視覺案例

| 項目 | 可觀察的通過條件 | 證據 |
|---|---|---|
| 公開首頁與角色 | 研究人員主入口明確；受試者由個人日誌連結進入；未登入不出現名冊／歷史／研究數值 | 桌面／手機截圖與未授權請求 |
| 管理者登入／登出 | 既有有效 session 切換功能不重複登入；完整重新整理的 session 限制明確；登出、返回、延遲回應不恢復受保護資料 | 真實本機 UI 流程與權限回歸 |
| 受試者與期間 | 切換後標題、圖表、明細、匯出對象一致；導覽、重新整理與合法直連保留適當上下文 | 不同合成樣本、前導零／邊界樣本 |
| 日誌 | 原四步驟、驗證、醒來日期、確認提交與重試語意保留；開啟不算完成，不能把刷新後未知收據說成提交成功 | 完整 synthetic 提交、失敗與重試情境 |
| 研究功能 | 既有研究分類、圖表、明細、QR／管理及下載仍可到達；沒有為了窄版刪功能 | route／control 對照與瀏覽器操作 |
| 計算一致 | HRV、睡眠／睡眠效率、時區與跨日處理、門檻、單位及缺值語意保留；沒有把缺值變成 0 | 既有演算法測試與同 fixture 前後輸出 |
| 權限／隱私 | 受試者入口不授予管理／名冊／歷史權限；API 與伺服器核對角色，沒有以 CSS 隱藏取代授權 | 既有 auth/capability/RLS 隔離測試及截圖 |
| 資料狀態 | loading、empty、error、partial、success、disabled 可辨識；錯誤不保留前一人資料，重試不重複提交 | 合成空資料、失敗、慢回應與成功 |
| 響應式 | 依 [尺寸矩陣](RESPONSIVE_DESIGN.md)，無整頁水平溢出／無意義雙捲動，表格保留資訊與明確捲動範圍 | 尺寸與 route 對應截圖／量測 |
| 無障礙 | label、heading、focus、keyboard、對比、reduced motion 可用；axe violations/incomplete 逐項處理 | axe JSON、鍵盤與人工觀察 |
| 效能 | Lighthouse HTML/JSON 與版本／preset／throttling 一起保存；解釋主要退化與預算 | 同環境前後比較；不以單一總分證明所有狀態 |
| 設計品質 | 層級、任務順序、字體、色彩、密度、圖表／空資料符合研究用途；沒有偽造研究數字或裝飾性狀態 | agent 看圖紀錄及獨立的人類視覺決定 |

## 執行與記錄

先執行現有相應 Python／JavaScript／隔離資料庫回歸，再跑受影響頁的瀏覽器。依實際修改決定是否需要完整回歸；小改動不新增只鏡射 CSS／文案的測試。公式未改仍需保留既有公式檢查，不能以視覺測試取代。

axe 注入專案 `node_modules/axe-core/axe.min.js`，避免 CDN。對實際可互動狀態執行並保存 `violations`、`incomplete`、適用 URL／frame 範圍；incomplete 表示需判讀，不是自動通過。無法進入的 frame／登入狀態要列入限制。iframe 外框掃描不能冒充內部研究 UI 也掃過。

Lighthouse 僅連本機、採明確 mobile／desktop 設定並關閉 error reporting。保存 browser 與工具版本及報告；登入前後是不同範圍。服務端未完成、冷啟動、WebSocket、extension、快取及 throttling 都可能影響結果；失敗須保存原因，不能略過後列為通過。分數門檻在跑前依基準與任務寫入本輪計畫，不能看完結果再調整成剛好過關。

每個結果至少記錄：case ID、route/state、合成 fixture、寬高／browser、命令、exit code、起訖時間、status、artifact、限制。畫面檢查寫出實際觀察；「已截圖」與「已看圖」為不同動作。before 必須來自可識別的前版，after 必須來自當前 candidate；找不到舊版就記錄 baseline 不可取得。

## 分離的交付狀態

| 門檻 | 誰／什麼證據決定 | 未有證據的狀態 |
|---|---|---|
| 本機行為／回歸 | 實際命令與原始結果 | pending；工具或環境缺項寫 blocked |
| agent 視覺檢視 | 實際渲染畫面、尺寸與修正紀錄 | pending，不用自動分數補填 |
| Goldfish 審查 | fresh-context reviewer 完成、必要檔案已讀、原始報告 | pending；無隔離能力寫 blocked |
| 人類視覺核准 | 使用者／指定設計審核人的明確決定與日期 | **pending** |
| 實機 | [實機驗收紀錄](REAL_DEVICE_ACCEPTANCE.md) | **pending** |
| 正式資料／LINE／部署 | 另行授權、實際整合驗收／發布收據 | **not executed；不在本輪授權範圍** |

統一使用 `passed`、`failed`、`pending`、`blocked`、`not applicable`，附範圍與理由。synthetic/local 通過只能寫成 `passed (synthetic/local)`；「not executed」是範圍說明，對應 pending 或 not applicable。已完成程式與本機檢查可交付可驗收候選，但不能在人工／實機待確認時宣稱全流程正式驗收通過。

## 本輪結果索引

由執行者填入 `artifacts/web-design/reports/` 的實際檔名、執行時間與 revision/diff 指紋。交付須包含：已改內容、原始測試輸出、前後畫面、發現到修正的追蹤表、未解決問題，以及人類視覺／實機仍待確認的明確狀態。本規格不預填任何成功數字。
