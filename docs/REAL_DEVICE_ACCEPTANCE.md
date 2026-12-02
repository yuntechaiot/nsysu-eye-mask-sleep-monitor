# 真實裝置與人類視覺驗收

狀態：**pending，尚無本文件所要求的實機簽認證據**。這是可重複使用的檢查表；由實際操作的人員填寫。desktop viewport、touch emulation、Lighthouse mobile 與 desktop WebKit 均不得填為 iPhone／Android／LINE 內建瀏覽器通過。

本輪候選仍限本機 synthetic 資料，不因此授權公開預覽、正式部署、真實 LINE 發送或研究資料操作。手機若無法連到 loopback，不要假稱已測；先記錄連線限制。需要 LAN、USB relay 或私有 tunnel 時，先明列實際網路暴露與資料範圍並取得相應授權；可繼續完成桌面獨立檢查。

## 環境收據

| 欄位 | 實際內容 |
|---|---|
| 日期／時間／時區 | pending |
| 操作人員 | pending |
| candidate revision + diff 指紋 | pending |
| 裝置廠牌／型號 | pending |
| OS 與版本 | pending |
| Browser／版本；LINE App 版本（若適用） | pending |
| 可到達的候選網址／連線方式 | pending；不把可用憑證 URL 寫入公開文件 |
| 合成 fixture／測試模式 | pending |
| 截圖／錄影位置 | pending；先遮罩任何憑證與個人入口 |

## 實機操作

| ID | 操作與觀察重點 | iPhone Safari | Android Chrome | LINE 內建瀏覽器 |
|---|---|---|---|---|
| D01 | portrait／landscape、地址列收放、safe area，首頁主操作可到達 | pending | pending | pending |
| D02 | 文字縮放／頁面 zoom，長標題與繁中英數混排不截斷操作 | pending | pending | pending |
| D03 | 點擊、長頁捲動、表格橫捲、下拉選單；無 sticky hover／非必要雙捲動 | pending | pending | pending |
| D04 | 管理者輸入鍵盤、密碼管理、自動填寫、原生日期／時間選擇器；欄位與錯誤不被鍵盤遮住 | pending | pending | pending |
| D05 | 登入後切換受試者／日期、圖表與明細，結果對象一致 | pending | pending | pending |
| D06 | 個人 synthetic 日誌四步驟、返回、失敗／重試與提交完成，不進管理者流程 | pending | pending | pending |
| D07 | 返回／重新整理／切到背景再回來，保留允許的上下文且不假稱恢復登入或送出收據 | pending | pending | pending |
| D08 | 登出與系統返回不恢復受保護資料；前後分頁狀態明確 | pending | pending | pending |
| D09 | QR 顯示／連結複製、下載與開新頁的真實 browser 行為；若 App 限制需明確替代操作 | pending | pending | pending |
| D10 | reduced motion；需要時 VoiceOver／TalkBack 的 label、焦點順序與結果公告 | pending | pending | pending |

每一列填 `passed`／`failed`／`blocked`／`not applicable`，附實際畫面或重現步驟。只有不適用的功能可用 not applicable；未拿到裝置是 blocked 或 pending，不是 not applicable。LINE 欄可只驗 synthetic route 的 WebView 操作；真正 follow、LIFF 身分、綁定或推播需另外授權及整合證據。

## 人類視覺決定

| 項目 | 決定與收據 |
|---|---|
| 首頁／研究頁的方向、資訊層級、文字與密度 | pending；需審核人、日期、候選版本及明確決定 |
| 窄版表單、表格與圖表的可讀性 | pending |
| loading／empty／error／success 的理解與用詞 | pending |
| 已知例外是否可接受 | pending；列出例外 ID 與理由 |
| 最終結論 | pending：可接受／需修改／拒絕；不得由 agent 代簽 |

操作人員可一次回報裝置、版本、案例 ID、結果與問題；開發者依具體發現修正並只重測受影響範圍。沒有回覆或等待時間經過，不算核准。
