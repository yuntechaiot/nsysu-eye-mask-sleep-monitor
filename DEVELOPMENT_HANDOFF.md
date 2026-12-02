# DEVELOPMENT_HANDOFF — NSYSU 睡眠研究平台

更新日期：2026-12-02（Asia/Taipei）。本次只做盤點、重跑檢查、交接文件與本機 Git Checkpoint；沒有新增功能、推送、部署、讀寫正式研究資料庫或發送 LINE。

## 新 Codex Task 先讀

1. 確認工作目錄、`git worktree list`、`git remote -v`、`git status --short`。
2. 讀取本目錄 `AGENTS.md`、本文件、`docs/DESIGN.md`、`.agents/skills/nsysu-web-design-flow/SKILL.md`、`docs/SKILL_TRACKING.md`。
3. 以本機 checkpoint 分支作為交接起點。不可把另一個 worktree 全部複製覆蓋此目錄，也不可重設或清除未知修改。
4. 使用者尚未核准整體本機驗收。交接與本機測試成功不等於發布授權；不得自行 push、合併遠端、部署 Streamlit／Supabase、套用正式 migration 或向真實受試者推播。
5. 開發工作暫停。接到新的明確需求後才繼續；先保留現況並說明仍待人工驗收的項目。

## Repository 與三個 worktrees

Remote：`https://github.com/yuntechaiot/nsysu-eye-mask-sleep-monitor.git`。正式網站：[NSYSU Streamlit](https://nsysu-eye-mask-sleep-monitor.streamlit.app/)。本次未重新驗證正式站或遠端目前內容。

| 目錄 | 交接前 HEAD／分支 | 用途與保存方式 |
| --- | --- | --- |
| `../NSYSU_line_acceptance` | `35e6802`；`codex/line-diary-acceptance-20261117` | **目前主要本機候選版**。本次另建 `codex/handoff-20261202-acceptance` 保存來源、規範及經檢查的追蹤證據。 |
| `../NSYSU_apple_design` | `7e2deb8`；`main` | GUI 原始工作目錄，含較早且不同的未提交開發版本。本次另建 `codex/handoff-20261202-root` 保存可提交來源；不是目前候選版。 |
| `../NSYSU_line_copy_publish` | `faa25f5`；`codex/request-feedback-line-handoff-20261119` | 較早發布準備版本；盤點時乾淨，本次不變更。不能據此認定正式 Supabase／Streamlit 已同步所有候選功能。 |

盤點時候選版有 89 個修改／未追蹤檔案，原始工作目錄 163 個，發布工作目錄 0 個。完整路徑／狀態／內容 hash 見本次 Skill Run 的 `git-inventory-before.json`；這些是盤點時間點，交接文件與稽核產物會增加檔案數。

本機 checkpoint 的實際 commit hash 由 `git log -1 --oneline` 或上述固定分支查詢；本機 `artifacts/skill-usage/CHECKPOINT_RECEIPT.md` 另外記錄提交後結果，避免在 commit 內自我引用尚不存在的 hash。此次沒有 stash、清除檔案、合併工作目錄或重寫既有提交。

## 專案架構

- `streamlit_app.py`：既有正式 Streamlit 入口。
- `backend/nsysu/cloud.py`：首頁、頁面路由、綁定及嵌入頁面整合。
- `dashboard_flow.py`、`research_navigation.py`：DocterCloud 管理登入、研究頁上下文、管理導覽及登出。
- `platform.py`、`platform_data.py`、`dashboard_summary.py`：DocterCloud 資料取得／正規化、來源與單位、摘要。
- `sleep.py`、`sleep_parameters.py` 及既有分析模組：研究／日誌睡眠計算；不得因 UI 改版更動公式、門檻或分母。
- `store.py`：Supabase 存取與身分／授權；`server.py` 提供既有 Flask API／本機服務整合。
- `line_management.py`：管理者 LINE 綁定名單及確認解除；`request_feedback.py`：原生頁等待狀態。
- `frontend/source/睡眠日誌表單.html`、`frontend/web/`：既有四步日誌與嵌入管理工具。academic CSS 是既有樣式的最後覆寫層，不是新建的靜態網站。
- `frontend/streamlit_shell/`、`frontend/auth_bridge/`：嵌入高度／導覽與工作階段橋接。
- `supabase/functions/nsysu-line/`：雲端 LINE webhook、官方 Account Linking、名冊驗證、提醒排程及管理 gateway。
- `supabase/migrations/`：SQL 版本檔。檔案存在不代表已在正式資料庫套用。
- `tools/preview_research_ux.py`、`research_ux_streamlit.py`：沿用正式入口的明確隔離驗收；`tests/web_platform/` 包含 Python、AppTest、JavaScript 與資料庫測試。
- `docs/`、`.agents/skills/`：設計、工作流程、授權限制與維護指引。

## 已有功能與驗證邊界

| 功能 | 本機候選版狀態 |
| --- | --- |
| 公開首頁 | 只保留「查看研究資料」主要入口；不在公開首頁列出全體受試者、日誌或 QR 管理入口。 |
| 管理者流程 | DocterCloud 研究管理者登入後直接進研究資料；同一有效伺服器工作階段切換管理功能沿用授權。 |
| 工作階段 | 完整重新整理／重建 Streamlit WebSocket 工作階段可能要求重新登入；查詢上下文保留。不把管理憑證放入網址或前端儲存空間。不能宣稱固定閒置多久一定登出，須依工作階段與上游 token 實際有效性判定。 |
| 研究資料 | 受試者與期間篩選、來源標籤、摘要／圖表／明細、匯出及空資料／取得失敗的區分。 |
| 日誌 | 既有四步表單、必填與授權檢查、適用日期、提交回饋、歷史功能；個人 LINE capability 直接進入對應日誌，不要求管理者登入。 |
| 受試者管理／QR | 收進登入後管理導覽；個人連結、QR 與伺服器授權保留。 |
| 等待提示 | 網頁 request 與原生流程已有 pending／錯誤／重試回饋及重複送出防護；仍應按真實裝置驗收。 |
| LINE 綁定管理 | 顯示暱稱／對應帳號／狀態，搜尋、更新、確認強制解除及後續提醒取消；本機隔離 API／交易測試完成，正式 migration／函式／網站發布仍未完成。 |
| iOS／Android 綁定交接 | 既有改動保留；沒有把桌面 WebKit 或模擬手機當成真實 LINE WebView 驗收。 |
| 月額度 | 已有操作用查詢能力；本機候選版尚無完整管理者月額度畫面。本次沒有查詢正式剩餘額度或確認當天實際送達。 |

Docter+ 與 DocterCloud 保留各自既有憑證及授權邊界，不可因 UI 想簡化便合併身分或移除驗證。舊版 README／LINE 歷史文件記錄不同日期狀態；本文件及 DESIGN 的候選版範圍優先，歷史敘述不是本次正式環境查核。

## 資料庫、LINE 與研究功能限制

### 資料與安全設定

正式架構沿用既有 Supabase：研究日誌／名冊、Auth／RLS 及雲端 LINE 私有狀態，DocterCloud 則是獨立上游資料來源。設定名稱包括 `SUPABASE_URL`、`SUPABASE_EXPECTED_REF`、publishable key、LINE channel 與後端權限設定；實際值只從既有安全設定讀取，不寫進本文件。

本機驗收只用 `private/research-ux/` 的隔離 SQLite、隨機驗收帳密及合成紀錄。該目錄、實際 Secrets、環境檔、匯出及 capability URL 不進 Git。測試使用 CI 的合成公開設定；成功不能替代正式 DocterCloud 登入或資料庫驗收。

`20261118181231_research_directory_requires_staff.sql`、`20261120075341_line_staff_management.sql` 等候選 migration 有隔離驗證，先前交付仍標示未部署。本次未讀取正式 migration history；不得把檔名當正式已套用清單。

### LINE

既有雲端流程：官方聊天室選單 → 研究帳密核對 → 官方 Account Linking callback → 綁定成功測試日誌連結。有效綁定後台灣隔日 09:00 開始；未填每兩小時提醒，現行預設時段為 09、11、13、15、17、19、21 時，受原研究期間規則限制。完成當日日誌即停止當日後續提醒。

一個 Docter+ 研究帳號與一個 LINE 帳號採雙向唯一綁定。取消／管理者強制解除會取消尚未發送的工作、釋放綁定，日誌保留；已交付 LINE 的訊息不能撤回。舊獨立本機 Demo 發送器曾造成取消後收到通知，歷史文件記錄已停用；不可在新 Task 重新啟用舊 worker／自動化。本次沒有重新讀取排程或雲端狀態。

正式運作依賴 Supabase Edge Function／Cron、LINE channel、有效額度及上游可用性，不依賴使用者電腦。本機驗收與雲端是兩個環境。本次僅確認本機 `isolated=true`、`line_calls=0`；不保證正式當天排程、額度或手機送達。額度不足／429 需依既有送出結果處理，API accepted 不等同手機已讀。

### 睡眠計算與缺少的規格

- `sleep.py` 現有版本 `vtca-sleep-2.0.0`，醒來日為日誌日期，使用 `Asia/Taipei`。
- `sleep_parameters.py` 有獨立八參數及版本 `sleep-parameters-20261020-diary-fallback-sol-attempt-v2`；不得把它等同尚缺規格的「指定六大睡眠健康指標」。
- 保留 TST、SOL、WASO、SE 等原有公式、原始欄位、缺值及來源語意；未取得資料不能當作 0。
- SDNN／RMSSD 必須保留 PPG／PRV 與 ECG／HRV 區別、裝置／來源／單位／演算法版本；不能當成可直接互換。
- 指定六大健康指標、每週有效資料天數的分母／判定規格及晚間日間警覺量表，尚無足夠核定依據。不得發明量表或門檻來補齊。
- 早晨主觀睡眠品質題已有，並非晚間警覺量表。
- DocterCloud 的 step／activity／sports 正規化存在步數欄位映射；個別手錶是否有上傳、上游是否回傳及實際顯示，需有授權的真實資料另行確認。本次未查詢。

## 本次重跑結果與歷史證據

本次交接 Run：`20261202T032409Z-7098df236c`，位於 `artifacts/skill-usage/runs/`。時間為 UTC Run ID；本文件日期為台灣時間。

| 本次執行（2026-12-02） | 結果 |
| --- | --- |
| 候選版完整 pytest／AppTest／研究公式與授權回歸 | **278 passed** |
| 候選版 JavaScript `node --test` | **106 passed** |
| 隔離 PostgreSQL／PGlite | exit 0；遷移、交易、名冊權限等測試通過 |
| 候選版 build／前端 JavaScript 語法 lint | 皆 exit 0；不是完整 CI 驗證 |
| 原始工作目錄 pytest | **221 passed**；不是候選版功能數量 |
| Chromium 本機操作 | 390×844、1440×900 兩個案例通過；含首頁／登入／研究篩選／日誌／LINE 名單及無效連結。均為合成環境。 |
| 本機 health | Streamlit 與 API 可用；隔離服務回報沒有 LINE 呼叫。 |
| 全瀏覽器／平板矩陣、axe、Lighthouse、真實裝置 | 本次未重跑，保持下面的歷史結果及人工待驗收狀態。 |
| Python Ruff／mypy、Deno check | 本次未重跑；不能把 npm lint 當作這些檢查通過。 |

2026-12-01 歷史驗收：45 個指定引擎／尺寸案例通過、axe 0 violations 但 41 incomplete、Lighthouse desktop 92／100／100、mobile 模擬 90／100／100。Hallmark static 112 FAIL／render 114 FAIL **仍未通過**；多數為 token／白面板／工具 stamp 類發現，仍有需人工看待的焦點等項目。這些數字不是本次重跑結果，詳見 `docs/WEB_DESIGN_DELIVERY.md` 及原始產物。

## 啟動與測試

在 `NSYSU_line_acceptance` 執行：

```powershell
..\NSYSU_apple_design\.venv\Scripts\python.exe tools/preview_research_ux.py
```

網站：`http://127.0.0.1:64711/`。本機安全驗收入口：`http://127.0.0.1:64710/review`。這裡展開測試帳密、開啟合成個人日誌；不要將展開後畫面或完整個人連結截圖／貼入交接。隔離健康檢查：`http://127.0.0.1:64710/review/health`。

交接時服務保持運行；若端口已被占用，不要重複啟動或任意終止其他程序。需重新啟動時先確認原服務身分，再在原終端 Ctrl+C。這個預覽僅綁定 loopback，手機不能直接用手機自己的 127.0.0.1 存取；實機測試須另行核准安全的測試網路／測試站方案，不能直接把私密 review 頁公開。

```powershell
# 先使用 CI workflow 的合成設定，勿載入正式 Secrets
..\NSYSU_apple_design\.venv\Scripts\python.exe -m pytest -q
npm test
npm run test:db
npm run build
npm run lint
..\NSYSU_apple_design\.venv\Scripts\python.exe tools/web_design_acceptance.py --phase after --browsers chromium --sizes 390x844,1440x900 --run-id YOUR_UNIQUE_RUN_ID
..\NSYSU_apple_design\.venv\Scripts\python.exe -m pytest tests/web_platform/test_skill_audit.py -q
```

CI 合成環境設定位置：`.github/workflows/ci.yml`。上面列的是測試入口，不要在有正式設定的 shell 直接逐條執行。以下可執行 wrapper 只變更子程序環境，不清除 PowerShell 原始設定，也不輸出設定值：

```powershell
@'
from pathlib import Path
import os, re, subprocess, sys
ci = Path('.github/workflows/ci.yml').read_text(encoding='utf8')
env = dict(os.environ)
for key in list(env):
    if key.startswith(('SUPABASE_', 'LINE_', 'DOCTER', 'VTCA_', 'NSYSU_')):
        env.pop(key)
settings = dict(re.findall(r'^      ([A-Z_]+): (.+)$', ci, re.M))
required = {'SUPABASE_URL', 'SUPABASE_EXPECTED_REF', 'SUPABASE_PUBLISHABLE_KEY', 'PUBLIC_APP_URL'}
if not required.issubset(settings) or 'SYNTHETIC' not in settings['SUPABASE_PUBLISHABLE_KEY']:
    raise SystemExit('CI synthetic settings missing; do not use real settings')
env.update(settings)
commands = [
    [sys.executable, '-m', 'pytest', '-q'],
    ['node', '--test', *map(str, Path('tests/web_platform').glob('*.test.cjs'))],
    ['node', 'tools/pg_integration.mjs'],
    ['npm.cmd', 'run', 'build'],
    ['npm.cmd', 'run', 'lint'],
]
for command in commands:
    subprocess.run(command, env=env, check=True)
'@ | ..\NSYSU_apple_design\.venv\Scripts\python.exe -
```

這個 wrapper 刻意只解析目前 CI env 格式；格式改變或合成標記缺失即停止，不回退正式設定。測試仍以既有 mocks／隔離資料庫為邊界，不要對不明資料庫執行 SQL。瀏覽器測試只連隔離 localhost，先核對 `/review/health` 的 `isolated=true`。

既有環境：Python 3.12.16、Streamlit 1.66.0、pytest 9.1.1、Playwright 1.55.0、Node 22.23.3。沿用 `requirements-lock.txt`、`requirements-dev.txt`、`package-lock.json`。既有 venv 沒有 pip／PyYAML；Skill schema validator 可使用既有 system Python 的 UTF-8 模式與 YAML 套件。未安裝新套件，也未重複安裝 Skills。

## Skills、EGM 與追蹤

- Codex 本次提供的 53 個 Skill 項目已重新核對檔案；連同檔案掃描共 79 個項目。只有檔案不代表 host 可辨識。完整來源、已知版本、路徑、hash 與取捨在 run manifest／catalog。
- EGM plugin 0.1.1 已安裝。使用原生 fresh-context 子代理做真正獨立審查；這是 adapted／focused 流程，不冒充完整原生 Brainstorm／Draft 人工核定。
- UI UX Pro Max、Frontend Design、Impeccable、responsive、Web Design Guidelines 等既有設計工具本次未使用，因為只交接、不改版；不增加無關 Skills 數量。
- `AGENTS.md`、`docs/DESIGN.md`、`docs/USER_FLOW.md`、響應式／實機規範、專案專屬 Skill 及 upstream-sources 均列入本機 checkpoint。
- `tools/skill_audit.py` 支援每任務獨立 Run ID、八種狀態、exact-path 身分、階段起訖、產物／證據 hash、歷史保留與報告重產去重。完整規則見 `docs/SKILL_TRACKING.md`。
- `artifacts/skill-usage/SKILL_USAGE_REPORT.md` 是最新報告，global JSONL 追加保留歷史，每個 `runs/<id>/` 有獨立紀錄。本次經檢查的追蹤文字產物另以指定路徑納入 checkpoint；不是把整個 artifacts 資料夾全部提交。
- 稽核證據的 Git 換行轉換由 `.gitattributes` 關閉，保留原始 hash；紀錄內的絕對路徑以原機／原 worktree 為準，搬家時需另記可追溯的路徑對照，不可默默改寫歷史。
- 這些是代理建立的紀錄，並非 GUI 自動攔截或平台原生 tool-call export；無完整原生匯出時要繼續標示限制。不得為了符合狀態而偽造紀錄。
- 本輪提交前安全檢查、獨立審查及最終結果另見 `docs/HANDOFF_CHECKPOINT_REPORT.md`；原始紀錄在本次 Run。

## 未完成／已知問題與下一步

1. **等待人工驗收**：整體視覺、完整鍵盤、實際 browser 200% zoom、對比 incomplete、iOS／Android／LINE WebView 鍵盤與直橫向。沒有真實裝置測試成功證據。
2. **研究規格待核定**：指定六大健康指標、每週有效天數分母、晚間警覺量表。不可自行定義。
3. **正式整合待驗收／發布**：候選管理解除綁定 migration、Edge Function、Streamlit；真實 DocterCloud 登入與來源資料；LINE 正式月額度／送達不由本次 mock 證明。
4. **工作階段限制**：完整 refresh 可能重登，不能只為免登入將管理憑證放回前端。
5. **維護負擔**：多層 CSS 與 Hallmark 尚未清理，這次不做重構。原始 worktree 的較早 preview 文案有可見編碼異常，未修復；目前主要候選版不依賴該舊 preview。
6. **本機外部資源**：venv、node_modules、瀏覽器 runtime、plugin cache、private 隔離資料均不是 Git 備份；新電腦需按鎖檔與工具文件重建。未審查的原始截圖／資料仍保留在原機，不納入 checkpoint。
7. **接手最短操作**：確認分支 → 讀本文件與 AGENTS → 開啟現有 localhost → 用 review 合成資料查看首頁、管理登入、受試者／日期切換及個人日誌 → 先回報剩餘人工驗收，再依新授權工作。

