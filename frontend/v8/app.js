"use strict";

const $ = selector => document.querySelector(selector);
const e = api.escape;
const endpoint = "/v8-api/";
const sections = {
  overview: "健康總覽", metrics: "生理數據", sleep: "睡眠分析", parameters: "睡眠參數",
  diaries: "睡眠日誌", stress: "壓力與疲倦", comparison: "研究比較", raw: "原始資料與下載",
  weekly: "每週睡眠健康", roster: "受試者名冊", reminders: "人工提醒", line: "LINE 研究管理",
};
const dateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" });
const clockFormat = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", hour12: false, timeStyle: "medium" });
const wide = matchMedia("(min-width:960px)");
const dataSources = { diaries: "主觀日誌", sessions: "客觀睡眠", metrics: "生理量測" };
let selected = new URLSearchParams(location.search);
let work = Object.hasOwn(sections, selected.get("work")) ? selected.get("work") : "overview";
let signedIn = false;
let roster = [];
let today = dateFormat.format(new Date());
let currentDownload = null;
let requestGeneration = 0;
let viewGeneration = 0;
let activeQuery;
let activeQueryKey;
let chartObserver;
let backgroundEnabled = true;

const logo = '<a class="brand" href="/"><span class="brand-mark" aria-hidden="true"></span><span>NSYSU 睡眠與生理研究平台</span></a>';
const status = () => $("#operation-status");
const panel = () => $("#results");
const empty = () => '<p class="empty">此查詢區間沒有符合條件的資料。可以調整日期或篩選條件。</p>';
const dateOffset = days => dateFormat.format(new Date(Date.now() + days * 86400000));

function heading(title, subtitle = "") {
  return '<div class="page-title"><div><h1>' + e(title) + '</h1>' +
    (subtitle ? '<p>' + e(subtitle) + '</p>' : '') + '</div></div>';
}

function option(value, label, current) {
  return '<option value="' + e(value) + '"' + (value === current ? ' selected' : '') + '>' + e(label) + '</option>';
}

function notice(text) {
  return '<p class="method">' + e(text) + '</p>';
}

function table(caption, headings, rows) {
  if (!rows.length) return empty();
  return '<div class="table-frame" tabindex="0" role="region" aria-label="' + e(caption) + '，可橫向捲動"><table><thead><tr>' +
    headings.map(label => '<th scope="col">' + e(label) + '</th>').join("") + '</tr></thead><tbody>' +
    rows.map(row => '<tr>' + row.map((html, index) => index ? '<td>' + html + '</td>' : '<th scope="row">' + html + '</th>').join("") + '</tr>').join("") +
    '</tbody></table></div>';
}

function renderValue(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "是" : "否";
  if (typeof value === "number") return '<span class="number">' + e(value.toLocaleString("zh-TW", { maximumFractionDigits: 3 })) + '</span>';
  if (typeof value === "string" && /^(?:\d{4}-\d{2}-\d{2}(?:(?:T| )\d{2}:\d{2}.*)?|\d{2}:\d{2}(?::\d{2})?)$/.test(value)) {
    return '<span class="number">' + e(value) + '</span>';
  }
  return e(typeof value === "object" ? JSON.stringify(value) : value);
}

function dataTable(caption, rows, fields) {
  const columns = fields || Object.keys(rows[0] || {}).map(key => [key, key]);
  return table(caption, columns.map(([, title]) => title),
    rows.map(row => columns.map(([key]) => renderValue(row[key]))));
}

function workUrl(key) {
  const params = new URLSearchParams(selected);
  params.set("view", "dashboard");
  params.set("work", key);
  return "/?" + params;
}

function nav(keys) {
  return keys.map(key => '<a href="' + e(workUrl(key)) + '" data-work="' + key + '"' +
    (key === work ? ' aria-current="page"' : '') + '>' + e(sections[key]) + '</a>').join("");
}

function displayApp(html) {
  $("#app").innerHTML = html;
  $("#initial").hidden = true;
  $("#surface").hidden = false;
  $("#surface").dataset.signedIn = String(signedIn);
}

function publicPage(login = false, message = "", statusTone = "") {
  signedIn = false;
  roster = [];
  document.body.dataset.design = "c";
  const v9Home = !login && window.NSYSU_V9;
  const main = login ?
    '<section class="auth-card" aria-labelledby="login-heading"><header class="auth-heading">' +
    '<h1 id="login-heading">管理者登入</h1><p>使用 DocterCloud 研究管理者帳號。</p></header>' +
    '<form id="login" aria-labelledby="login-heading"><label>管理者帳號<input name="account" autocomplete="username" spellcheck="false" required></label>' +
    '<label>管理者密碼<input name="password" type="password" autocomplete="current-password" required></label>' +
    '<button class="action" type="submit">登入並查看研究資料</button></form>' +
    '<p role="status" id="operation-status" data-tone="' + e(statusTone) + '">' + e(message) + '</p></section>' :
    v9Home ? heading("NSYSU 睡眠與生理研究平台") +
    '<div class="home-grid"><article><h2>研究管理</h2><p>登入後查看已授權的研究資料。</p>' +
    '<a class="action" href="/?view=login">管理者登入</a></article>' +
    '<article><h2>官方 LINE</h2><p>@823bciot</p>' +
    '<a class="quiet" rel="noreferrer" href="https://line.me/R/ti/p/%40823bciot">加入官方 LINE</a></article></div>' +
    '<div id="operation-status" role="status"></div>' +
    '<button id="retry-home" class="quiet" type="button" hidden>重新連線</button>' :
    heading("NSYSU 睡眠與生理研究平台") +
    '<div class="home-grid"><article><h2>研究管理</h2><p>使用研究管理者帳號查看已授權的研究資料。</p>' +
    '<a class="action" href="/?view=login">管理者登入</a></article><article><h2>受試者填寫</h2>' +
    '<p>加入官方 LINE，綁定 Docter+ 研究帳號後，從個人連結填寫睡眠日誌或晚間評估。</p>' +
    '<a class="text-link" rel="noreferrer" href="https://line.me/R/ti/p/%40823bciot">加入官方 LINE @823bciot</a>' +
    '<button class="quiet" id="self-qr" type="button">查詢本人固定 QR Code</button></article></div>' +
    '<dialog id="self-qr-dialog" aria-labelledby="self-qr-title"><h2 id="self-qr-title">查詢本人固定 QR Code</h2>' +
    '<form class="stack" id="self-qr-form"><label>研究帳號<input name="account" autocomplete="username" required></label>' +
    '<label>研究帳號密碼<input type="password" name="password" autocomplete="current-password" required></label>' +
    '<button class="action" type="submit">驗證並顯示 QR Code</button><button type="button" class="quiet" data-close>關閉</button>' +
    '<p role="status" id="operation-status"></p><div id="self-qr-result"></div></form></dialog>';
  displayApp('<header class="health-chrome">' + logo + '</header><main id="main" tabindex="-1"' +
    (login ? ' class="auth-page"' : v9Home ? ' class="public-home"' : '') + '>' + main + '</main>');
  if (login) $("#login").addEventListener("submit", loginForm);
  else if (v9Home) $("#retry-home").addEventListener("click", boot);
  else {
    const dialog = $("#self-qr-dialog");
    $("#self-qr").onclick = () => dialog.showModal();
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.addEventListener("close", () => { $("#self-qr-form").reset(); $("#self-qr-result").replaceChildren(); });
    $("#self-qr-form").onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('[type=submit]');
      const finish = api.progress(status(), "正在驗證研究帳號。");
      button.disabled = true;
      try {
        const result = await api.request(endpoint + "participant-access", { method: "POST", data: Object.fromEntries(new FormData(form)) });
        if (dialog.open) await qr($("#self-qr-result"), result.diary_url);
        form.elements.password.value = "";
        finish();
      } catch (error) {
        finish(api.error(error));
      } finally {
        button.disabled = false;
      }
    };
  }
}

async function loginForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  const feedback = status();
  feedback.dataset.tone = "";
  const finish = api.progress(feedback, "正在驗證您的登入資訊。");
  button.disabled = true;
  try {
    await api.request(endpoint + "session", { method: "POST", data: Object.fromEntries(new FormData(form)) });
    const result = await api.request(endpoint + "roster");
    roster = result.rows;
    signedIn = true;
    selected.set("view", "dashboard");
    history.replaceState(null, "", workUrl(work));
    workspace();
  } catch (error) {
    finish(api.error(error));
  } finally {
    form.elements.password.value = "";
    button.disabled = false;
  }
}

function clearResearch(message, statusTone) {
  viewGeneration++;
  requestGeneration++;
  activeQuery?.abort();
  currentDownload?.abort();
  selected = new URLSearchParams("view=login");
  history.replaceState(null, "", "/?view=login");
  publicPage(true, message, statusTone);
  $("#main").focus();
}

async function logout(button) {
  button.disabled = true;
  const finish = api.progress(status(), "正在登出。");
  try {
    await api.request(endpoint + "session", { method: "DELETE" });
    clearResearch("您已登出。", "success");
  } catch (error) {
    finish(api.error(error));
    button.disabled = false;
  }
}

function controls() {
  const members = roster.filter(row => row.active);
  const member = members.some(row => row.member === selected.get("member")) ? selected.get("member") : members[0]?.member;
  const field = (name, type, label, value) => '<label>' + label + '<input type="' + type + '" name="' + name + '" value="' + e(value) + '" required></label>';
  const choices = [["", "全部來源"], ["doctercloud", "DocterCloud"], ["SYNTHETIC", "合成資料"]];
  if (window.NSYSU_V9) choices.push(["DOCTERCLOUD_FIXTURE", "DocterCloud 合成同步"]);
  const sources = choices
    .map(([key, label]) => option(key, label, selected.get("source"))).join("");
  const devices = option("", "全部裝置", selected.get("device")) + option("SYNTHETIC_DEVICE", "合成手錶", selected.get("device"));
  let filters = '<label>受試者<select name="member">' + members.map(row => option(row.member, row.name ? row.member + " · " + row.name : row.member, member)).join("") + '</select></label>';
  if (work === "weekly") {
    filters += '<label>研究週次<select name="basis">' + [["study", "研究週"], ["calendar", "日曆週（週一開始）"], ["custom", "自訂七天"]]
      .map(([key, label]) => option(key, label, selected.get("basis") || "calendar")).join("") +
      '</select></label>' + field("week", "date", "週內日期（自訂時為首日）", selected.get("week") || today);
  } else {
    filters += field("start", "date", "開始日期", selected.get("start") || dateOffset(-6)) +
      field("end", "date", "結束日期", selected.get("end") || today) +
      '<label>資料來源<select name="source">' + sources + '</select></label><label>裝置<select name="device">' + devices + '</select></label>';
  }
  if (work === "metrics") {
    const metrics = ["", "HR", "SDNN", "RMSSD", "LF/HF", "SpO2", "SBP", "DBP", "Steps"];
    filters += '<label>資料類別<select name="metric">' +
      metrics.map(key => option(key, key === "Steps" ? "走路步數" : key || "全部類別", selected.get("metric"))).join("") +
      '</select></label>';
  }
  if (work === "comparison") {
    for (const [name, label] of [["wore_watch", "配戴手錶"], ["sleep_medication", "助眠藥物"], ["drank_alcohol", "飲酒"]]) {
      filters += '<label>' + label + '<select name="' + name + '">' +
        [["", "全部"], ["true", "是"], ["false", "否"]].map(([value, title]) => option(value, title, selected.get(name))).join("") + '</select></label>';
    }
  }
  return '<form id="controls" class="filters control-bar">' + filters +
    '<div class="control-actions"><button type="submit" class="quiet">重新查詢</button>' +
    '<label><input type="checkbox" id="auto-refresh"' + (backgroundEnabled ? " checked" : "") + '>自動更新</label>' +
    '</div></form>';
}

function workspace(focus = false) {
  viewGeneration++;
  requestGeneration++;
  activeQuery?.abort();
  chartObserver?.disconnect();
  const desktop = wide.matches;
  document.body.dataset.design = desktop ? "a" : "c";
  const links = Object.keys(sections);
  const logoutButton = '<button id="logout" type="button" class="quiet">登出</button>';
  const chrome = desktop ?
    '<aside class="rail">' + logo + '<p class="rail-title">研究管理</p><nav aria-label="研究工作區">' + nav(links) + '</nav></aside>' +
      '<header class="chrome"><span class="crumb">研究工作台 / ' + e(sections[work]) + '</span>' + logoutButton + '</header>' :
    '<header class="health-chrome">' + logo + logoutButton + '<nav aria-label="研究快速導覽" class="health-nav">' +
      nav(["overview", "sleep", "weekly", "roster"]) + '</nav></header>';
  const menu = desktop ? "" : '<details id="manage-navigation"><summary>所有研究工作區</summary><nav class="mobile-menu" aria-label="所有研究工作區">' + nav(links) + '</nav></details>';
  const management = ["roster", "line", "reminders"].includes(work);
  displayApp(chrome + '<main id="main" tabindex="-1">' + heading(sections[work]) + (work === 'overview' ? '<div class="overview-links">' + nav(['weekly', 'raw', 'diaries']) + '</div>' : '') + menu +
    (management ? "" : (desktop ? controls() : '<details id="mobile-controls"><summary>查詢條件</summary>' + controls() + '</details>') + '<p id="update-time"></p>') + '<p role="status" id="operation-status"></p><div role="status" id="query-status"></div>' +
    '<div class="work-content" id="results" data-auto-refresh="' + backgroundEnabled + '"></div></main>');
  $("#logout").onclick = event => logout(event.currentTarget);
  $("#app").querySelectorAll("[data-work]").forEach(link => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    work = link.dataset.work;
    history.pushState(null, "", workUrl(work));
    workspace(true);
  }));
  if (management) loadManagement();
  else {
    const form = $("#controls");
    form.addEventListener("submit", event => { event.preventDefault(); queryData(); });
    form.addEventListener("change", event => {
      if (event.target.id === "auto-refresh") {
        backgroundEnabled = event.target.checked;
        panel().dataset.autoRefresh = String(backgroundEnabled);
      } else if (form.reportValidity()) queryData();
    });
    queryData();
  }
  if (focus) $("#main").focus();
}

function requestParameters() {
  const next = new URLSearchParams(selected);
  for (const [key, value] of new FormData($("#controls"))) next.set(key, value);
  next.set("work", work);
  if (work !== "metrics") next.delete("metric");
  return next;
}

function showProblem(error, retry) {
  if (error.code === 401) {
    clearResearch(api.error(error));
    return;
  }
  const node = $("#query-status");
  node.textContent = api.error(error);
  if (retry) {
    const button = document.createElement("button");
    button.className = "quiet";
    button.textContent = "重試";
    button.onclick = retry;
    node.append(button);
  }
}

async function queryData(background = false, cohort = false) {
  const params = requestParameters();
  if (!params.get("member")) { panel().innerHTML = notice("請先新增或還原受試者。"); return; }
  if (cohort) params.set("cohort", "1");
  else params.delete("cohort");
  if (!background) {
    selected = new URLSearchParams(params);
    history.replaceState(null, "", workUrl(work));
    $("#app").querySelectorAll("[data-work]").forEach(link => { link.href = workUrl(link.dataset.work); });
  }
  const queryKey = params.toString();
  if (window.NSYSU_V9 && activeQuery && !activeQuery.signal.aborted && activeQueryKey === queryKey) return;
  activeQuery?.abort();
  const controller = new AbortController();
  activeQuery = controller;
  activeQueryKey = queryKey;
  const generation = ++requestGeneration;
  const node = $("#query-status");
  const message = background ? "背景更新中…" : work === "weekly" ? "正在計算每週睡眠健康指標。" :
    ["metrics", "sleep", "stress", "raw"].includes(work) ? "正在取得客觀睡眠與生理數據。" : "正在讀取受試者研究資料。";
  const loading = window.NSYSU_V9 && !background ? "正在讀取研究資料。" : message;
  const complete = api.progress(node, loading, background ? null : () => controller.abort());
  if (!background && !cohort) panel().replaceChildren();
  try {
    const data = await api.request(endpoint + "research?" + params, { signal: controller.signal });
    if (generation !== requestGeneration) return;
    const output = panel();
    const interacting = output.contains(document.activeElement) || output.querySelector("details[open]");
    if (background && interacting) {
      complete();
      return;
    }
    renderData(data);
    const missing = data.unavailable.map(key => dataSources[key]);
    complete(missing.length ? "部分來源暫時無法取得／" + missing.join("、") : "");
    const checked = new Date();
    $("#update-time").innerHTML = '最後更新 <time class="number" datetime="' +
      checked.toISOString() + '">' + e(clockFormat.format(checked)) + '</time>';
  } catch (error) {
    if (generation !== requestGeneration) return;
    complete(error.name === "AbortError" ? "已取消查詢。" : "");
    if (error.name !== "AbortError") showProblem(error, () => queryData(false, cohort));
  } finally {
    if (generation === requestGeneration) activeQuery = null;
  }
}

const measures = [["measured_at", "時間"], ["metric", "指標"], ["value", "數值"], ["unit", "單位"],
  ["signal_type", "訊號來源"], ["source", "資料來源"], ["device_external_id", "裝置"], ["algorithm_version", "演算法"], ["quality_status", "品質"]];
const sleep = [["sleep_date", "醒來日期"], ["tst_minutes", "總睡眠分鐘"], ["light_minutes", "淺眠"], ["deep_minutes", "深眠"],
  ["rem_minutes", "REM"], ["waso_minutes", "夜醒分鐘"], ["source", "來源"], ["quality_status", "品質"]];
const diaries = [["date", "日期"], ["name", "姓名"], ["sleep_quality", "品質"], ["sleep_onset_min", "入睡分鐘"],
  ["wakeup_count", "夜醒次數"], ["bedtime_at", "上床時間"], ["final_wake_at", "最後醒來"], ["out_of_bed_at", "離床時間"], ["date_definition", "日期定義"]];

function downloadButton(kind, label, filename, sheet, unavailable = false) {
  return '<button class="quiet" type="button" data-download="' + e(kind) + '" data-filename="' + e(filename) +
    '" data-sheet="' + e(sheet || "") + '"' + (unavailable ? ' disabled' : '') + '>' + e(label) + '</button>';
}

function group(title, contents) {
  return '<section><h2>' + e(title) + '</h2>' + contents + '</section>';
}

const sleepParameters = [
  ["tst_minutes", "總睡眠時間（TST）", "分鐘"],
  ["sol_minutes", "睡眠潛伏期（SOL）", "分鐘"],
  ["se_percent", "睡眠效率（SE）", "%"],
  ["tib_minutes", "總躺床時數", "分鐘"],
  ["awakening_count", "夜間醒來次數", "次"],
  ["waso_minutes", "入睡後醒來時間（WASO）", "分鐘"],
  ["rise_minutes", "賴床時間", "分鐘"],
  ["pre_attempt_bed_minutes", "嘗試入睡前躺床時間", "分鐘"],
];

const parameterClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Taipei", dateStyle: "short", timeStyle: "medium",
});

function parameterTime(value) {
  const instant = Date.parse(value);
  return Number.isFinite(instant) ? parameterClock.format(instant).replace("T", " ") : value;
}

function parameterContent(records) {
  if (!records.length) return empty();
  const dates = new Map();
  for (const record of records) dates.set(record.date, (dates.get(record.date) || 0) + 1);
  const seenDates = new Map();
  return '<section class="parameter-register"><h2>每日睡眠紀錄</h2>' +
    notice("展開日期可查看來源與缺值。此處 TST 依本工作區定義計算，日誌估算僅用於此處。") +
    records.slice().reverse().map(record => {
      const index = (seenDates.get(record.date) || 0) + 1;
      seenDates.set(record.date, index);
      const measurement = ([key, , unit]) => record.values[key] == null
        ? '<span class="parameter-missing">缺資料</span>'
        : '<span class="parameter-value">' + renderValue(record.values[key]) + ' <small>' + e(unit) + '</small></span>';
      const quick = sleepParameters.slice(0, 3).map(field =>
        '<span class="parameter-reading"><span>' + e(field[1].split("（")[0]) + '</span><strong>' +
        measurement(field) + '</strong></span>').join("");
      const measures = sleepParameters.map(field => {
        const [key, label] = field;
        return '<div><dt>' + e(label) + '</dt><dd>' + measurement(field) +
          '<small>' + e(record.sources[key] || record.reasons[key]) + '</small></dd></div>';
      }).join("");
      const timeRows = [["bed", "上床"], ["attempt", "嘗試入睡"], ["onset", "採用入睡時間"],
        ["watch_onset", "手錶入睡時間"], ["sol_onset", "SOL 採用入睡時間"], ["wake", "最後醒來"], ["out", "離床"]]
        .map(([key, label]) => [label, parameterTime(record.times[key])]);
      const metadata = [["日誌紀錄", record.diary_id], ["手錶紀錄", record.session_id],
        ["手錶來源", record.watch_source], ...timeRows, ["採用入睡依據", record.onset_basis],
        ["手錶入睡依據", record.watch_onset_basis], ["SOL 入睡依據", record.sol_onset_basis],
        ["入睡前時窗（分鐘）", record.window_minutes], ["時窗開始", parameterTime(record.window_start)],
        ["時窗結束", parameterTime(record.window_end)], ["定義版本", record.definition_version]]
        .map(([label, value]) => '<div><dt>' + e(label) + '</dt><dd>' + renderValue(value) + '</dd></div>').join("");
      const beforeSleep = record.pre_sleep.length ? group("入睡前壓力與疲倦",
        '<dl class="parameter-grid">' + record.pre_sleep.map(row => '<div><dt>' +
          e(row.metric === "stress" ? "壓力" : "疲倦") + '</dt><dd>' + renderValue(row.mean) + ' ' + e(row.unit) +
          '<small>' + e(row.source) + '／' + e(row.device) + '／' + renderValue(row.count) + ' 筆</small>' +
          '<small>訊號 ' + renderValue(row.signal_type) + '／量尺 ' + renderValue(row.scale_definition) +
          '／演算法 ' + renderValue(row.algorithm_version) + '</small><small>' +
          renderValue(parameterTime(row.first_at)) + ' 至 ' + renderValue(parameterTime(row.last_at)) + '</small></dd></div>').join("") + '</dl>') : "";
      const date = record.date ? '<time datetime="' + e(record.date) + '">' + e(record.date) + '</time>' : '日期未確認';
      return '<details class="parameter-record"><summary><span class="parameter-date">' +
        date + (dates.get(record.date) > 1 ? '<small>第 ' + index + ' 筆</small>' : '') +
        '</span><span class="parameter-preview">' + quick + '</span><span class="parameter-chevron" aria-hidden="true">›</span></summary>' +
        '<div class="parameter-detail"><p class="method parameter-refresh-note">查看明細期間已暫停自動更新。</p>' +
        '<dl class="parameter-grid">' + measures + '</dl>' + beforeSleep +
        group("時間與來源（台灣時間）", '<dl class="parameter-grid">' + metadata + '</dl>') +
        (record.notes.length ? '<ul>' + record.notes.map(note => '<li>' + e(note) + '</li>').join("") + '</ul>' : '') + '</div></details>';
    }).join("") + '</section>';
}

function renderData(data) {
  const missing = source => data.unavailable.includes(source);
  chartObserver?.disconnect();
  let content = "";
  let metricSeries = [];
  const stepView = work === "metrics" && selected.get("metric") === "Steps";
  if (work === "weekly") {
    content = weeklyContent(data);
  } else if (work === "overview") {
    const latest = data.sessions.at(-1);
    const summary = data.overview;
    const manualTone = window.NSYSU_V9 ? (summary.manual > 0 ? "attention" : "") : "accent";
    const recent = data.metrics.slice(-5);
    const tasks = ["reminders", "weekly", "diaries"];
    const taskList = wide.matches
      ? table("今天的研究工作", ["工作項目", "操作"], tasks.map(key => [e(sections[key]), nav([key])]))
      : '<ul class="overview-tasks">' + tasks.map(key => '<li>' + nav([key]) + '</li>').join("") + '</ul>';
    const recentReadings = wide.matches
      ? dataTable("最近量測", recent, measures.slice(0, 4))
      : recent.length ? '<ul class="overview-readings">' + recent.map(row =>
        '<li><div><strong>' + renderValue(row.metric) + '</strong><time datetime="' + e(row.measured_at) + '">' +
        e(row.measured_at.replace("T", " ").slice(0, 16)) + '</time></div><span>' +
        renderValue(row.value) + ' ' + renderValue(row.unit) + '</span></li>').join("") + '</ul>' : empty();
    content = '<div class="work-summary"><div><span>研究中</span><strong>' + renderValue(summary.roster) +
      '</strong></div><div><span>今日晨間填寫</span><strong>' + renderValue(summary.morning) +
      '</strong><small>晚間 ' + e(summary.evening) + '</small></div><div><span>人工待處理</span><strong' +
      ' class="' + manualTone + '">' +
      renderValue(summary.manual) + '</strong></div></div><div class="work-grid">' +
      group("今天的工作", taskList) +
      '<section class="work-side"><figure class="hours"><figcaption>近七天日誌完成數</figcaption><ol>' +
      Array.from({ length: 7 }, (_, index) => {
        const day = dateOffset(index - 6);
        const completed = summary.completion.find(row => row.date === day)?.completed || 0;
        const proportion = 100 * completed / Math.max(1, ...summary.completion.map(row => row.completed));
        return '<li><span class="bar-area"><strong>' + e(completed) + '</strong><span class="bar" style="--bar-height:' +
          proportion + '%"></span></span><time datetime="' + e(day) + '">' + e(day.slice(5)) + '</time></li>';
      }).join("") + '</ol></figure></section></div><div class="work-grid overview-details">' +
      group("最近量測", recentReadings) +
      group("睡眠時長", trend("近況睡眠時長", latest?.tst_minutes, "分鐘")) + '</div>';
  } else if (work === "sleep") {
    content = group("腕動計客觀睡眠", trend("睡眠時長", data.sessions.at(-1)?.tst_minutes, "分鐘") +
      dataTable("客觀睡眠與分期", data.sessions, sleep)) +
      group("同期主觀睡眠日誌", dataTable("主觀日誌", data.diaries, diaries));
  } else if (work === "metrics" || work === "stress") {
    const rows = work === "stress" ? data.metrics.filter(row => ["stress", "fatigue"].includes(row.metric.toLowerCase())) : data.metrics;
    const first = rows[0];
    const steps = first?.platform_kind === "step";
    metricSeries = rows.filter(row => row.metric === first.metric && row.unit === first.unit && row.signal_type === first.signal_type &&
      (!steps || (row.source === first.source && row.device_external_id === first.device_external_id)));
    const hrv = notice("請依訊號來源判讀 HRV／PRV。未確認單位及演算法欄位以缺值顯示。");
    if (stepView) {
      const stepRows = rows.map(row => ({
        ...row,
        measured_at: row.measured_at.slice(0, 19).replace("T", " "),
        source: row.source === "SYNTHETIC" ? "合成資料" : row.source === "doctercloud" ? "DocterCloud" :
          row.source === "DOCTERCLOUD_FIXTURE" ? "DocterCloud 合成同步" : row.source,
      }));
      const chartTitle = stepRows.length ? "步數量測點 · " + stepRows[0].source +
        (first.device_external_id ? " · " + first.device_external_id : "") : "";
      content = notice("依量測時間顯示個別紀錄。同日多筆各自列出，未加總為每日步數。") +
        (first ? trend(chartTitle, metricSeries.at(-1).value, "步") : "") +
        group("走路步數明細", dataTable("走路步數", stepRows,
          [["measured_at", "量測時間（台灣）"], ["value", "步數（步）"], ["source", "資料來源"], ["device_external_id", "裝置"]])) +
        '<div class="local-actions">' + downloadButton("metrics", "下載步數 CSV", "nsysu-steps.csv", null, missing("metrics")) +
        downloadButton("metrics-json", "下載步數 JSON", "nsysu-steps.json", null, missing("metrics")) + '</div>';
    } else content = (first ? trend(steps ? "步數量測點" : first.metric + " 趨勢", metricSeries.at(-1).value, first.unit) : "") +
      group("量測明細", dataTable("量測明細", rows, measures)) +
      (work === "metrics" && data.pressure.length ? group("同次量測血壓（mmHg）", dataTable("配對血壓", data.pressure,
        [["measured_at", "時間"], ["SBP", "收縮壓"], ["DBP", "舒張壓"], ["source", "來源"]])) : "") +
      (work === "metrics" ? '<div class="local-actions">' + downloadButton("metrics", "下載生理資料 CSV", "nsysu-metrics.csv", null, missing("metrics")) + '</div>' + hrv : '');
  } else if (work === "parameters") {
    content = parameterContent(data.parameters);
  } else if (work === "diaries") {
    content = dataTable("歷史日誌", data.diaries, diaries) +
      (data.diaries.length ? '<form class="filters" id="diary-revision"><label>修訂睡眠品質<select name="record">' +
        data.diaries.map(row => option(row.id, row.date + " · " + row.id)).join("") +
        '</select></label><button type="submit" class="quiet">檢視修訂紀錄</button></form><dialog id="diary-editor" aria-labelledby="diary-edit-title"></dialog>' : "") +
      '<div class="local-actions">' + downloadButton("diaries", "下載日誌 CSV", "nsysu-diaries.csv", null, missing("diaries")) + '</div>' +
      '<details><summary>完整日誌欄位</summary>' + dataTable("完整歷史日誌", data.diaries) + '</details>';
  } else if (work === "comparison") {
    content = notice("只對應同一醒來日期。舊日期定義待確認的日誌會以獨立資料列呈現。") +
      dataTable("研究資料比較", data.comparison) +
      '<div class="local-actions">' + downloadButton("comparison", "下載比較 CSV", "nsysu-comparison.csv", null, missing("diaries") || missing("sessions")) + '</div>';
  } else if (work === "raw") {
    content = table("原始資料來源", ["來源", "筆數", "狀態", "下載"], [
      ["客觀睡眠", renderValue(missing("sessions") ? null : data.sessions.length), data.unavailable.includes("sessions") ? "暫時無法讀取" : data.sessions.length ? "已取得" : "空資料",
        downloadButton("sessions-json", "睡眠 JSON", "nsysu-sessions-json.json", null, missing("sessions"))],
      ["生理量測", renderValue(missing("metrics") ? null : data.metrics.length), data.unavailable.includes("metrics") ? "暫時無法讀取" : data.metrics.length ? "已取得" : "空資料",
        downloadButton("metrics-json", "生理 JSON", "nsysu-metrics-json.json", null, missing("metrics"))],
    ]) + '<div class="local-actions">' + downloadButton("raw", data.unavailable.length ? "下載可取得資料 JSON" : "下載授權 JSON", "nsysu-raw.json") + '</div>' +
      '<details><summary>匯入檔案與手錶資料同步</summary><p>本機只使用隔離的手錶連線資料。匯入請選擇合成 JSON 或 CSV。</p>' +
      '<div class="local-actions"><button class="quiet" type="button" id="sync-data"' +
      (window.NSYSU_V9 ? ' disabled>提交手錶同步任務' : '>同步並儲存手錶資料') + '</button></div>' +
      (window.NSYSU_V9 ? '<section role="status" class="sync-state" id="v9-sync-status" aria-label="手錶同步狀態">正在讀取同步狀態。</section>' +
        '<button type="button" class="quiet" id="sync-retry" hidden>重新讀取同步狀態</button>' : "") +
      '<form id="data-import" class="filters" data-member="' + e(selected.get("member")) + '"><label>內容<select name="kind"><option value="sleep">睡眠紀錄</option>' +
      '<option value="metrics">生理指標</option><option value="step">DocterCloud 走路步數</option></select></label><label>格式<select name="adapter">' +
      '<option value="canonical">標準 JSON／CSV</option><option value="doctercloud_v5_4">手錶平台原始 JSON</option></select></label>' +
      '<label>來源代碼<input name="source" value="authorized_export" required></label><label>資料檔案<input name="file" type="file" accept=".json,.csv" required aria-describedby="step-import-hint"></label>' +
      '<p id="step-import-hint" hidden>請選擇受試者 <strong class="number">' + e(selected.get("member")) + '</strong> 的 DocterCloud 合成步數 JSON。</p>' +
      '<button type="submit" class="action">核對並匯入</button></form>' + dataTable("同步及匯入紀錄", data.imports) + '</details>';
  }
  panel().innerHTML = content;
  const canvas = panel().querySelector("canvas");
  if (canvas) {
    let points = work === "weekly" ? data.daily.map(row => [row.date, row.Duration]) :
      (data.sessions || []).map(row => [row.sleep_date, row.tst_minutes]);
    if (["metrics", "stress"].includes(work)) points = metricSeries.map(row => [row.measured_at, row.value]);
    drawChart(canvas, points, metricSeries[0]?.platform_kind !== "step");
  }
  panel().querySelectorAll("[data-download]").forEach(button => button.onclick = () => exportData(button));
  const syncButton = $("#sync-data");
  if (syncButton && window.NSYSU_V9) {
    const node = $("#v9-sync-status");
    const retryButton = $("#sync-retry");
    const params = new URLSearchParams(selected);
    import("/v9-static/sync.js").then(({ mountSync }) => {
      if (!node.isConnected) return;
      mountSync({ node, button: syncButton, retryButton, params, api, onExpired: () => clearResearch("管理者登入已逾期，請重新登入。") });
      syncButton.disabled = false;
    }).catch(() => { if (node.isConnected) node.textContent = "暫時無法取得資料，請重新嘗試。"; });
  } else syncButton?.addEventListener("click", event => persistResearch(event.currentTarget, "sync"));
  const importForm = $("#data-import");
  let previousFormat;
  importForm?.elements.kind.addEventListener("change", () => {
    const { kind, adapter, source, file } = importForm.elements;
    const steps = kind.value === "step";
    if (steps) {
      previousFormat = [adapter.value, source.value];
      adapter.value = "doctercloud_v5_4";
      source.value = "doctercloud";
    } else if (previousFormat) {
      [adapter.value, source.value] = previousFormat;
      previousFormat = undefined;
    }
    adapter.disabled = source.disabled = steps;
    file.accept = steps ? ".json" : ".json,.csv";
    $("#step-import-hint").hidden = !steps;
  });
  importForm?.addEventListener("submit", event => {
    event.preventDefault();
    persistResearch(event.currentTarget.querySelector("button"), "import", event.currentTarget);
  });
  $("#diary-revision")?.addEventListener("submit", event => editDiaryQuality(event, data.diaries));
  panel().querySelectorAll("[data-work]").forEach(link => {
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      work = link.dataset.work;
      history.pushState(null, "", workUrl(work));
      workspace(true);
    };
  });
  $("#cohort")?.addEventListener("click", () => queryData(false, true));
  $("#revision")?.addEventListener("submit", event => reviseAlertness(event, data.alerts));
}

async function persistResearch(button, operation, form) {
  if (button.disabled) return;
  button.disabled = true;
  const finish = api.progress(status(), operation === "sync" ? "正在同步研究資料。" : "正在核對並匯入研究資料。");
  const params = requestParameters();
  const data = { member: params.get("member") };
  try {
    if (form) {
      const file = form.elements.file.files[0];
      if (!file || file.size > 8000000) {
        finish("請選擇 8 MB 以內的合成資料檔案。");
        return;
      }
      const { kind, adapter, source } = form.elements;
      if (kind.value === "step" && data.member !== form.dataset.member) {
        finish("受試者已變更。請重新查詢，再選擇該受試者的步數檔案。");
        return;
      }
      Object.assign(data, { kind: kind.value, format: file.name.split(".").pop().toLowerCase(),
        adapter: adapter.value, source: source.value });
      data.content = await file.text();
    }
    const result = await api.request(endpoint + "data/" + operation + "?" + params, { method: "POST", data, timeout: 120000 });
    if (result.status === "empty") {
      finish(form ? "檔案中沒有可匯入的紀錄。" : "此期間沒有手錶資料可同步。");
      return;
    }
    finish(data.kind === "step" ? "已匯入 " + result.metrics + " 筆走路步數紀錄。" :
      "已儲存 " + result.sessions + " 筆睡眠紀錄及 " + result.metrics + " 筆生理量測。");
    await queryData();
  } catch (error) {
    finish(data.kind === "step" && error.code === 422 ?
      "步數匯入失敗。請核對受試者、檔案完整性、量測時間和步數格式。" : api.error(error));
    if (error.code === 401) clearResearch(api.error(error));
  } finally {
    button.disabled = false;
  }
}

async function editDiaryQuality(event, rows) {
  event.preventDefault();
  const row = rows.find(item => String(item.id) === event.currentTarget.elements.record.value);
  if (!row) return;
  const dialog = $("#diary-editor");
  const path = endpoint + "diary-revisions/" + row.id;
  dialog.innerHTML = '<h2 id="diary-edit-title">修訂睡眠品質</h2><p role="status" id="diary-editor-status"></p>';
  dialog.showModal();
  const finish = api.progress($("#diary-editor-status"), "正在讀取修訂歷史。");
  try {
    const history = (await api.request(path)).history;
    if (!dialog.open) return;
    finish();
    dialog.innerHTML += dataTable("日誌修訂歷史", history) +
      '<form class="stack"><label>更正後睡眠品質<select name="quality">' +
      [1, 2, 3, 4, 5].map(value => option(value, value, row.sleep_quality)).join("") + '</select></label>' +
      '<button class="action" type="submit">儲存修訂</button><button class="quiet" type="button" data-close>關閉</button></form>';
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("form").onsubmit = async submit => {
      submit.preventDefault();
      const button = submit.currentTarget.querySelector("[type=submit]");
      button.disabled = true;
      const complete = api.progress($("#diary-editor-status"), "正在儲存修訂。");
      try {
        await api.request(path, { method: "POST", data: {
          version: history.length, quality: Number(submit.currentTarget.elements.quality.value),
        } });
        complete("已儲存。");
        dialog.close();
        await queryData();
      } catch (error) { complete(api.error(error)); }
      finally { button.disabled = false; }
    };
  } catch (error) { finish(api.error(error)); }
}

function trend(title, value, unit) {
  if (value == null) return empty();
  return '<figure class="trend-panel"><div class="trend-heading"><h2>' + e(title) + '</h2><strong class="number">' +
    renderValue(value) + ' <small>' + e(unit || "單位待確認") +
    '</small></strong></div><canvas role="img" aria-label="' + e(title) + '"></canvas></figure>';
}

function drawChart(canvas, points, connect) {
  const timeline = points.map(([label, value]) => ({ label, time: Date.parse(label), value }))
    .filter(point => Number.isFinite(point.time)).sort((left, right) => left.time - right.time);
  const valid = timeline.filter(point => Number.isFinite(point.value));
  canvas.setAttribute("aria-label", canvas.getAttribute("aria-label") + "。 " + valid.map(({ label, value }) => label + " " + value).join("，"));
  function paint() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !valid.length) return;
    const ratio = devicePixelRatio || 1;
    const width = bounds.width, height = bounds.height, padding = 18;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const style = getComputedStyle(canvas);
    const values = valid.map(point => point.value);
    const minimum = Math.min(...values), range = Math.max(...values) - minimum;
    const first = timeline[0], last = timeline.at(-1);
    const span = last.time - first.time;
    const xy = timeline.map(point => Number.isFinite(point.value) ? {
      time: point.time,
      x: span ? padding + (point.time - first.time) / span * (width - 2 * padding) : width / 2,
      y: range ? height - padding - (point.value - minimum) / range * (height - 2.8 * padding) : height / 2,
    } : null);
    ctx.strokeStyle = style.getPropertyValue("--line");
    for (const position of [0.25, 0.5, 0.75]) {
      ctx.beginPath(); ctx.moveTo(0, height * position); ctx.lineTo(width, height * position); ctx.stroke();
    }
    ctx.strokeStyle = ctx.fillStyle = style.getPropertyValue("--accent");
    ctx.lineWidth = 2;
    if (connect) {
      ctx.beginPath();
      xy.forEach((point, index) => {
        if (!point) return;
        const previous = xy[index - 1];
        if (previous && point.time - previous.time < 2 * 86400000) ctx.lineTo(point.x, point.y);
        else ctx.moveTo(point.x, point.y);
      });
      ctx.stroke();
    }
    xy.filter(Boolean).forEach(({ x, y }) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = style.getPropertyValue("--muted");
    ctx.font = style.fontSize + " " + style.fontFamily;
    const sameDay = !connect && first.label.slice(0, 10) === last.label.slice(0, 10);
    const axisLabel = ({ label }) => sameDay ? label.slice(11, 19) : label.slice(0, 10);
    ctx.fillText(axisLabel(first), padding, height - 1);
    if (span) {
      ctx.textAlign = "right";
      ctx.fillText(axisLabel(last), width - padding, height - 1);
    }
  }
  chartObserver = new ResizeObserver(paint);
  chartObserver.observe(canvas);
  paint();
}

function weeklyContent(data) {
  const latest = data.results[0];
  const incomplete = data.unavailable.includes("diaries") || data.unavailable.includes("sessions");
  const duration = data.results.find(row => row.metric_name === "Duration");
  const mobileReadings = '<div class="health-readings"><section class="health-feature">' +
    trend("睡眠時長", duration?.metric_value, duration?.metric_unit) + '</section><div class="readout-list">' +
    data.results.map(row => '<details><summary><span>' + e(row.label) + '<small>有效／到期／預期 ' +
      '<span class="number">' + e(row.valid_days + "／" + row.elapsed_days + "／" + row.expected_days) + '</span></small></span><span><strong class="number">' + e(row.display) +
      '</strong> <span class="outcome ' + (row.health_status === "達標" ? "good" : "attention") + '">' +
      e(row.health_status) + '</span></span><span aria-hidden="true">›</span></summary>' +
      '<p class="method"><span class="number">' + e(row.threshold) + '</span>' +
      (row.missing_reason ? "　" + e(row.missing_reason) : "") + '</p></details>').join("") + '</div></div>';
  return notice(latest ? latest.week_start + " 至 " + latest.week_end + "｜台灣時間。週報獨立於日期區間及裝置篩選。" : "") +
    '<div class="local-actions">' + downloadButton("weekly-csv", "下載每週 CSV", "nsysu-weekly-health.csv", "每週結果", incomplete) +
    downloadButton("weekly-csv", "下載每日 CSV", "nsysu-weekly-daily.csv", "每日有效資料", incomplete) +
    downloadButton("weekly-xlsx", "下載五分頁 Excel", "nsysu-weekly-health.xlsx", null, incomplete) +
    '<button type="button" class="quiet" id="cohort">計算已授權受試者比較</button></div>' +
    (wide.matches ? table("六項睡眠健康指標", ["指標", "每週結果", "研究標準", "有效／到期／預期", "判定", "缺失原因"], data.results.map(row => [
      e(row.label), '<span class="measure number">' + e(row.display) + '</span>', '<span class="number">' + e(row.threshold) + '</span>',
      renderValue(row.valid_days) + "／" + renderValue(row.elapsed_days) + "／" + renderValue(row.expected_days),
      '<span class="outcome ' + (row.health_status === "達標" ? "good" : "attention") + '">' + e(row.health_status) + '</span>',
      renderValue(row.missing_reason),
    ])) : mobileReadings) + notice("規律性、時間點、效率及長度的統計細節仍待研究人員確認。判定使用未四捨五入數值。") +
    '<details><summary>每日有效資料、來源與缺失原因</summary>' + dataTable("每日研究資料", data.daily) + '</details>' +
    (data.cohort.length ? group("已授權受試者比較", dataTable("群體比較", data.cohort) +
      (data.cohort_unavailable ? notice(data.cohort_unavailable + " 位有部分來源暫時無法讀取。") : "")) : "") +
    (data.alerts.length ? '<details><summary>晚間警覺程度與授權更正</summary>' + dataTable("晚間評估", data.alerts) +
      '<form id="revision" class="filters"><label>更正日期<select name="date">' +
      data.alerts.map(row => option(row.assessment_date, row.assessment_date)).join("") +
      '</select></label><label>更正分數<select name="score"><option value="">請選擇</option>' +
      [1, 2, 3, 4, 5].map(value => option(String(value), value)).join("") +
      '</select></label><button class="action" type="submit">儲存更正</button></form></details>' : "");
}

async function reviseAlertness(event, alerts) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const date = form.get("date");
  const row = alerts.find(item => item.assessment_date === date);
  if (!row || !form.get("score")) {
    status().textContent = "請選擇更正分數。";
    return;
  }
  await runMutation(event.currentTarget.querySelector("button"), "正在儲存晚間評估更正。", async () => {
    await api.request(endpoint + "alertness-revision", { method: "POST", data: {
      member: $("#controls").elements.member.value, date, revision: row.revision, score: Number(form.get("score")),
    } });
    await queryData();
  });
}

async function exportData(button) {
  if (currentDownload) return;
  button.disabled = true;
  const params = requestParameters();
  if (button.dataset.sheet) params.set("sheet", button.dataset.sheet);
  const controller = new AbortController();
  currentDownload = controller;
  const finish = api.progress(status(), "正在產生研究資料檔案。", () => controller.abort());
  try {
    const blob = await api.request(endpoint + "export/" + button.dataset.download + "?" + params,
      { signal: controller.signal, timeout: 120000, blob: true });
    saveBlob(blob, button.dataset.filename);
    finish("研究資料已準備下載。");
  } catch (error) {
    finish(error.name === "AbortError" ? "已取消下載。" : api.error(error));
    if (error.code === 401) clearResearch(api.error(error));
  } finally {
    button.disabled = false;
    currentDownload = null;
  }
}

function saveBlob(blob, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function runMutation(button, message, action) {
  if (button.disabled) return;
  button.disabled = true;
  const finish = api.progress(status(), message);
  try {
    await action();
    finish("操作已完成。");
  } catch (error) {
    if (error.code === 401) clearResearch(api.error(error));
    else finish(api.error(error));
  } finally {
    button.disabled = false;
  }
}

async function boot() {
  if (window.NSYSU_V9?.journal) return;
  const publicHome = window.NSYSU_V9 && !selected.get("view");
  if (publicHome && !$("#retry-home")) publicPage();
  const retry = $(publicHome ? "#retry-home" : "#retry-initial");
  retry.hidden = true;
  const finish = api.progress(publicHome ? status() : $("#initial-status"), "正在載入研究平台，請稍候。");
  try {
    let auth;
    try {
      if (window.NSYSU_V9) {
        auth = await api.request("/v9-api/bootstrap");
        today = auth.date;
      } else {
        today = (await api.request(endpoint + "health")).date;
        auth = await api.request(endpoint + "session");
      }
    } catch (error) {
      if (error.code === 401) {
        finish();
        clearResearch("管理者登入已逾期，請重新登入。");
        return;
      }
      throw error;
    }
    if (auth.authenticated) {
      roster = (await api.request(endpoint + "roster")).rows;
      signedIn = true;
      workspace();
    } else if (!publicHome) {
      publicPage(["login", "dashboard", "members", "qr", "history", "workspace", "line-members", "reminders"].includes(selected.get("view")));
    }
    finish();
  } catch (error) {
    finish(publicHome && error.code === 403 ? "暫時無法確認登入狀態，請重新連線。" :
      window.NSYSU_V9 ? api.error(error) : navigator.onLine ? "研究服務尚未就緒。請稍候再重新連線。" : api.error(error));
    retry.hidden = false;
  }
}

window.addEventListener("popstate", () => {
  selected = new URLSearchParams(location.search);
  work = Object.hasOwn(sections, selected.get("work")) ? selected.get("work") : "overview";
  if (signedIn) workspace(true);
});
wide.addEventListener("change", () => { if (signedIn) workspace(); });
setInterval(() => {
  if (signedIn && backgroundEnabled && !document.hidden && $("#controls") && !activeQuery && !currentDownload &&
      !selected.has("cohort") && !panel().contains(document.activeElement) && !panel().querySelector("details[open]")) queryData(true);
}, 30000);
$("#retry-initial").onclick = boot;
$("#prototype-style").media = $("#integration-style").media = "all";
window.addEventListener("DOMContentLoaded", boot, { once: true });
