# NSYSU 響應式設計要求

適用研究資料、日誌、管理及錯誤／空資料畫面。這是重複使用的規格；實際通過狀態放在 `artifacts/web-design/reports/`，不能由本文件推定。

## 版面與閱讀

以內容能正常使用為 breakpoint 判準。從窄版建立單欄，使用 fluid container、`min-width: 0`、`minmax(0, 1fr)`、可換行的按鈕與欄位；桌面增加密度而非無限制拉長文字。保留繁體中文與英數長字串的閱讀節奏。一般文字以 16px 為起點，適度行高；iOS 表單輸入避免因小字觸發 zoom，仍保留瀏覽器縮放權利。

主要任務與當前受試者／期間必須在小畫面可辨識。窄版將次要操作折入可見且可鍵盤使用的選單，不刪除查詢、下載、返回、登出等功能。導覽折疊狀態、焦點及返回上下文須一致。

整頁不可出現無意義的水平捲動。多欄研究表格可在有標題／可辨識邊界的獨立容器橫向捲動，保留欄頭、單位與資料；不能藏掉欄位、把整頁 `overflow-x: hidden/clip` 當修復，或用固定高度裁切內容。圖表需保留圖例、座標、單位與不只靠顏色的辨識；放大／明細操作需能以觸控與鍵盤使用。

Streamlit iframe／嵌入元件依內容回報高度，正常內容以主頁捲動，避免沒有必要的雙層縱向捲動。原生側欄、資料表等刻意獨立捲動區需記錄理由與觸控測試。不要用巨大固定高度掩蓋內外高度不同步。

## 輸入、狀態與手機

- 操作目標以至少 44×44 CSS px 為設計目標；小型密集表格控件如需例外，須確保間距、可操作性並記錄原因。這是本專案目標，不宣稱每個 44px 皆為 WCAG 最低規定。
- hover 只作輔助；tap、keyboard、focus-visible 均能完成同一任務。`hover` 樣式限定有 hover 能力的裝置，避免手機 sticky hover。
- 表單有可見 label、錯誤靠近欄位、送出中防重送、成功／失敗可感知。開啟表單不代表完成提交，載入失敗不可沿用上一位受試者的資料。
- sticky header／footer 不遮內容、焦點或送出按鈕。全螢幕區使用相容的動態 viewport 與 safe-area inset，測試地址列收放與橫向。不能只靠 desktop `100vh` 推定手機可用。
- 所有非必要動作支援 `prefers-reduced-motion`；內容不依賴動畫才出現。不得把正確數值、密碼、token 放在動畫提示或 debug 面板。
- 手機鍵盤出現後，焦點欄位、附近錯誤與下一步仍可到達；原生日期／時間選擇器、返回與頁面縮放列入實機檢查。

## 必測矩陣

| 層次 | 尺寸／模式 | 檢查 |
|---|---|---|
| 窄版邊界 | 320、360 CSS px | 最長文字、導覽、日期、表單、QR 與表格容器 |
| 常見手機 viewport | 390、430 CSS px | portrait／landscape、長頁、sticky controls |
| 平板／轉折 | 768、1024 CSS px，並檢查實際 breakpoint 前後 | 欄位換行、側欄、圖表及工具列 |
| 桌面 | 1440、1920 CSS px | 容器上限、閱讀長度、密度及對齊 |
| 可及性 | 200% browser zoom、鍵盤、reduced motion、長文字 | 無遺失操作／焦點；不足以取代 screen reader 人工測試 |
| 瀏覽器 | 實際可啟動的 Chromium、Firefox、WebKit | 記錄引擎與版本；不能把 desktop WebKit 寫成 iOS Safari |
| 真實硬體 | iPhone Safari、Android Chrome、LINE 內建瀏覽器 | 依 [實機表](REAL_DEVICE_ACCEPTANCE.md) 由人員測試並簽認 |

每項保留 route、登入狀態、合成資料情境、viewport 的寬高、device scale、browser/version、截圖及觀察。尺寸不是裝置型號；模擬 viewport 也不是實機。
