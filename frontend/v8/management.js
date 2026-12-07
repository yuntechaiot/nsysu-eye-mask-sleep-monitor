"use strict";

let reminderDay;
let managementGeneration = 0;
let reminderFilters = {};
let qrLibrary;

function managementRequest(action, data = {}) {
  return api.request(endpoint + "line/" + action, { method: "POST", data });
}

async function loadManagement() {
  const generation = viewGeneration;
  const load = ++managementGeneration;
  const complete = api.progress($("#query-status"), work === "roster" ? "正在讀取受試者名冊。" :
    work === "line" ? "正在查詢 LINE 訊息使用量及綁定。" : "正在讀取提醒任務。");
  try {
    if (work === "roster") {
      roster = (await api.request(endpoint + "roster")).rows;
      if (generation === viewGeneration && load === managementGeneration) showRoster();
    } else if (work === "line") {
      const [binding, report] = await Promise.all([
        managementRequest("admin-members"), managementRequest("admin-reminders", { day: today }),
      ]);
      if (generation === viewGeneration && load === managementGeneration) showLine(binding, report);
    } else {
      reminderDay ??= today;
      const report = await managementRequest("admin-reminders", { day: reminderDay });
      if (generation === viewGeneration && load === managementGeneration) showReminders(report);
    }
    if (generation === viewGeneration && load === managementGeneration) complete();
  } catch (error) {
    if (generation !== viewGeneration || load !== managementGeneration) return;
    complete();
    showProblem(error, loadManagement);
  }
}

function showRoster() {
  panel().innerHTML = '<div class="filters"><label>搜尋受試者<input id="roster-search" type="search" placeholder="編號或姓名…"></label>' +
    '<button class="action" type="button" id="new-participant">新增受試者</button></div><div id="roster-table"></div>' +
    '<dialog id="editor" aria-labelledby="editor-title"></dialog><div id="qr-result"></div>';
  function paint() {
    const search = $("#roster-search").value.trim().toLowerCase();
    const matched = roster.filter(row => (row.member + " " + (row.name || "")).toLowerCase().includes(search));
    $("#roster-table").innerHTML = table("受試者名冊", ["受試者", "姓名", "開始", "結束", "狀態", "操作"], matched.map(row => [
      e(row.member), renderValue(row.name), renderValue(row.starts), renderValue(row.ends), row.active ? "研究中" : "已移除",
      '<div class="form-actions"><button type="button" class="quiet" data-edit="' + e(row.member) + '">修改</button>' +
      (row.active ? '<button type="button" class="quiet" data-qr="' + e(row.member) + '">查看固定 QR Code</button>' : '') +
      '<button type="button" class="quiet" data-active="' + e(row.member) + '">' + (row.active ? "移除" : "還原") + '</button></div>',
    ]));
    $("#roster-table").querySelectorAll("[data-edit]").forEach(button => button.onclick = () => rosterEditor(roster.find(row => row.member === button.dataset.edit)));
    $("#roster-table").querySelectorAll("[data-qr]").forEach(button => button.onclick = () => runMutation(button, "正在取得固定 QR Code。", async () => {
      const result = await api.request(endpoint + "fixed-link/" + button.dataset.qr);
      await qr($("#qr-result"), result.url);
      $("#qr-result").scrollIntoView({ block: "nearest" });
    }));
    $("#roster-table").querySelectorAll("[data-active]").forEach(button => button.onclick = () => {
      const row = roster.find(item => item.member === button.dataset.active);
      if (!confirm((row.active ? "移除" : "還原") + " " + row.member + "？")) return;
      runMutation(button, "正在更新受試者狀態。", async () => {
        await api.request(endpoint + "roster", { method: "POST", data: {
          action: row.active ? "archive" : "restore", member: row.member, confirm: true,
        } });
        roster = (await api.request(endpoint + "roster")).rows;
        $("#qr-result").replaceChildren();
        paint();
      });
    });
  }
  $("#new-participant").onclick = () => rosterEditor();
  $("#roster-search").oninput = paint;
  paint();
}

function rosterEditor(row) {
  const dialog = $("#editor");
  dialog.innerHTML = '<h2 id="editor-title">' + (row ? "修改受試者" : "新增受試者") + '</h2>' +
    '<form><label>研究帳號<input name="member" value="' + e(row?.member) + '" pattern="ycc[0-9]{8}" required' + (row ? ' readonly' : '') + '></label>' +
    '<label>姓名<input name="name" maxlength="100" value="' + e(row?.name) + '"></label>' +
    (!row ? '<label>本機研究帳號密碼<input name="password" autocomplete="new-password" type="password" minlength="12" required></label>' : "") +
    '<label>研究開始<input name="starts" type="date" value="' + e(row?.starts) + '"></label>' +
    '<label>研究結束<input name="ends" type="date" value="' + e(row?.ends) + '"></label>' +
    '<p role="status" id="editor-status"></p><div class="form-actions"><button type="submit" class="action">儲存</button>' +
    '<button type="button" class="quiet" data-close>關閉</button></div></form>';
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.querySelector("form").onsubmit = async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("[type=submit]");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const finish = api.progress($("#editor-status"), "正在儲存受試者資料。");
    button.disabled = true;
    try {
      await api.request(endpoint + "roster", { method: "POST", data: { ...data, action: row ? "update" : "create" } });
      roster = (await api.request(endpoint + "roster")).rows;
      finish("受試者資料已儲存。");
      dialog.close();
      showRoster();
      status().textContent = "受試者資料已儲存。";
    } catch (error) {
      if (error.code === 401) clearResearch(api.error(error));
      else finish(api.error(error));
    } finally {
      button.disabled = false;
    }
  };
  dialog.showModal();
}

async function qr(target, url) {
  qrLibrary ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/web/qrcode.min.js";
    script.onload = resolve;
    script.onerror = () => { qrLibrary = null; reject(new Error()); };
    document.head.append(script);
  });
  target.innerHTML = '<p><a href="' + e(url) + '">開啟個人日誌</a></p><div class="qr-graphic" role="img" aria-label="個人固定 QR Code"></div>' +
    '<button type="button" class="quiet">複製個人連結</button>';
  target.querySelector("button").onclick = async () => {
    try { await navigator.clipboard.writeText(url); status().textContent = "已複製個人連結。"; }
    catch { status().textContent = "目前無法使用剪貼簿，請開啟個人日誌連結。"; }
  };
  await qrLibrary;
  if (target.isConnected && target.querySelector(".qr-graphic")) {
    new QRCode(target.querySelector(".qr-graphic"), { text: url, width: 180, height: 180 });
  }
}

const kindName = { morning: "早晨睡眠日誌", evening: "晚間警覺評估" };
const taskName = { completed: "已填寫", manual: "待人工聯繫", waiting: "等待中", not_due: "尚未到提醒時間" };
const contactName = { contacted: "已人工聯繫", confirmed: "已核對聊天室", failed: "聯繫失敗" };

function showReminders(report) {
  panel().innerHTML = '<div class="filters"><label>提醒日期<input type="date" id="reminder-day" value="' + e(report.day) + '"></label>' +
    '<label>受試者<select id="reminder-member">' + option("", "全部", reminderFilters.member) +
    report.roster.map(row => option(row.member, row.member, reminderFilters.member)).join("") + '</select></label>' +
    '<label>日誌類型<select id="reminder-type">' + option("", "全部", reminderFilters.kind) +
    Object.entries(kindName).map(([key, name]) => option(key, name, reminderFilters.kind)).join("") + '</select></label>' +
    '<label>處理狀態<select id="reminder-state">' + option("", "全部", reminderFilters.state) +
    Object.entries(taskName).map(([key, name]) => option(key, name, reminderFilters.state)).join("") + '</select></label></div>' +
    '<a href="https://manager.line.biz/" class="text-link" target="_blank" rel="noreferrer">開啟 LINE 官方帳號管理後台</a>' +
    '<div id="reminder-table"></div><details><summary>人工聯繫歷史</summary>' + dataTable("人工聯繫歷史", report.contacts) + '</details>';
  function paint() {
    const { member, kind, state } = reminderFilters = {
      member: $("#reminder-member").value, kind: $("#reminder-type").value, state: $("#reminder-state").value,
    };
    const tasks = report.tasks.filter(row => (!member || row.member === member) && (!kind || row.assessment_type === kind) && (!state || row.status === state));
    const frame = $("#reminder-table");
    frame.innerHTML = wide.matches ? table("提醒任務", ["受試者", "日誌", "填寫進度", "提醒次數", "人工聯繫", "操作"],
      tasks.map((row, index) => [e(row.member), e(kindName[row.assessment_type]), e(taskName[row.status] || row.status),
        renderValue(row.attempts), renderValue(contactName[row.last_contact]),
        '<button class="quiet" type="button" data-task="' + index + '">查看與記錄</button>'])) :
      '<div class="queue-groups">' + Object.entries(kindName).map(([type, title]) => {
        const selected = tasks.map((row, index) => ({ row, index })).filter(({ row }) => row.assessment_type === type);
        return selected.length ? '<section><h2>' + e(title) + '</h2><ul>' + selected.map(({ row, index }) =>
          '<li><div><strong>' + e(row.member) + '</strong><small>' + e(taskName[row.status] || row.status) +
          ' · ' + e(contactName[row.last_contact] || "尚無聯繫") + '</small><small>提醒 ' + e(row.attempts) +
          ' 次</small></div><button class="quiet" type="button" data-task="' + index + '">查看與記錄</button></li>'
        ).join("") + '</ul></section>' : "";
      }).join("") + '</div>';
    if (!tasks.length) frame.innerHTML = empty();
    $("#reminder-table").querySelectorAll("[data-task]").forEach(button => button.onclick = () => reminderEditor(tasks[Number(button.dataset.task)], report));
  }
  $("#reminder-day").onchange = event => {
    if (!event.target.value) return;
    reminderDay = event.target.value;
    loadManagement();
  };
  ["#reminder-member", "#reminder-type", "#reminder-state"].forEach(selector => $(selector).onchange = paint);
  paint();
}

async function reminderEditor(task, report) {
  const dialog = document.createElement("dialog");
  const row = report.roster.find(item => item.member === task.member);
  dialog.setAttribute("aria-labelledby", "reminder-title");
  dialog.innerHTML = '<h2 id="reminder-title">' + e(task.member + " · " + kindName[task.assessment_type]) + '</h2>' +
    '<p>' + e(report.day) + '</p><form class="stack"><label>聯繫狀態<select name="result">' +
    Object.entries(contactName).map(([value, name]) => option(value, name)).join("") +
    '</select></label><p role="status" id="contact-status"></p><div class="form-actions">' +
    '<button type="button" class="quiet" data-copy>複製提醒文字</button>' +
    '<button type="button" class="quiet" data-link>複製個人日誌連結</button>' +
    '<button type="submit" class="action"' + (row?.bound ? "" : " disabled") + '>記錄聯繫狀態</button>' +
    '<button type="button" class="quiet" data-close>關閉</button></div></form>';
  panel().append(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.querySelector("[data-copy]").onclick = async () => {
    try {
      await navigator.clipboard.writeText("您好，請填寫 " + report.day + " 的" + kindName[task.assessment_type] + "。");
      $("#contact-status").textContent = "已複製提醒文字。";
    } catch { $("#contact-status").textContent = "目前無法使用剪貼簿。"; }
  };
  dialog.querySelector("[data-link]").onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const finish = api.progress($("#contact-status"), "正在取得…");
    try {
      const fixed = await api.request(endpoint + "fixed-link/" + task.member);
      const url = new URL(fixed.url);
      url.searchParams.set("date", report.day);
      if (task.assessment_type === "evening") url.searchParams.set("view", "alertness");
      await navigator.clipboard.writeText(url.href);
      finish("已複製個人日誌連結。");
    } catch (error) { finish(api.error(error)); }
    finally { button.disabled = false; }
  };
  dialog.querySelector("form").onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("[type=submit]");
    if (button.disabled) return;
    button.disabled = true;
    const finish = api.progress($("#contact-status"), "正在儲存人工聯繫。");
    try {
      await managementRequest("admin-reminder-contact", {
        member: task.member, bound_at: row.bound_at, result: form.elements.result.value, day: report.day, type: task.assessment_type,
      });
      finish("已記錄人工聯繫。");
      dialog.close();
      loadManagement();
    } catch (error) { finish(api.error(error)); }
    finally { button.disabled = false; }
  };
  dialog.showModal();
}

function showLine(bindings, report) {
  const quota = report.quota;
  panel().innerHTML = group("每月 LINE 訊息額度", notice("官方額度目前未確認，排程採保守策略暫停新增推送。") +
    table("LINE 額度", ["項目", "數值"], [
      ["方案參考總額", "3,000 則"], ["官方總額度", renderValue(quota.official_limit)], ["官方已使用", renderValue(quota.official_used)],
      ["剩餘額度", renderValue(quota.remaining)], ["系統本月已預留／已接受", renderValue(quota.local_reserved)],
      ["月底預估", renderValue(quota.forecast)], ["最後查詢", renderValue(quota.queried_at)],
    ]) + '<div class="local-actions"><button data-quota="csv" type="button" class="quiet">下載 LINE 額度 CSV</button><button data-quota="xlsx" type="button" class="quiet">下載 LINE 額度 Excel</button></div>') +
    group("LINE 綁定", table("綁定管理", ["LINE 暱稱", "研究帳號", "狀態", "操作"], bindings.members.map((row, index) => [
      renderValue(row.nickname || row.line_reference), renderValue(row.member), row.binding_active ? "已綁定" : "未啟用",
      row.binding_active ? '<button type="button" class="quiet" data-unbind="' + index + '">解除綁定</button>' : "—",
    ]))) + group("提醒設定", policyForm(report.policy) + participantPolicyForm(report.roster));
  panel().querySelectorAll("[data-quota]").forEach(button => {
    button.onclick = () => runMutation(button, "正在產生 LINE 額度檔案。", async () => {
      const format = button.dataset.quota;
      const blob = await api.request(endpoint + "line-quota/" + format, { blob: true });
      saveBlob(blob, "nsysu-line-quota." + format);
    });
  });
  panel().querySelectorAll("[data-unbind]").forEach(button => button.onclick = () => {
    const row = bindings.members[Number(button.dataset.unbind)];
    if (!confirm("確認解除 " + row.member + " 的 LINE 綁定？")) return;
    runMutation(button, "正在解除綁定。", async () => {
      await managementRequest("admin-unbind", { line_user: row.line_user, member: row.member, bound_at: row.bound_at, confirm: true });
      await loadManagement();
    });
  });
  $("#policy").onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = { ...report.policy };
    for (const input of form.querySelectorAll("input")) {
      data[input.name] = input.type === "checkbox" ? input.checked : input.type === "number" ? Number(input.value) :
        input.value.length === 5 ? input.value + ":00" : input.value;
    }
    runMutation(form.querySelector("button"), "正在儲存提醒設定。", async () => {
      await managementRequest("admin-reminder-settings", data);
      await loadManagement();
    });
  };
  const participant = $("#participant-policy");
  function fillParticipant() {
    const row = report.roster.find(item => item.member === participant.elements.member.value);
    if (!row) return;
    participant.elements.starts.value = row.starts || "";
    participant.elements.ends.value = row.ends || "";
    participant.elements.enabled.checked = row.reminders_enabled;
  }
  participant.elements.member.onchange = fillParticipant;
  fillParticipant();
  participant.onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    runMutation(form.querySelector("button"), "正在儲存個別提醒設定。", async () => {
      await managementRequest("admin-reminder-participant", {
        member: form.elements.member.value, starts: form.elements.starts.value || null,
        ends: form.elements.ends.value || null, enabled: form.elements.enabled.checked,
      });
      await loadManagement();
    });
  };
}

function policyForm(policy) {
  const timeFields = { morning_at: "早晨提醒", evening_at: "晚間提醒", cutoff_at: "當日截止" };
  const numberFields = { daily_cap: "每日總提醒上限", morning_cap: "晨間上限", evening_cap: "晚間上限",
    interval_minutes: "重試間隔（分鐘）", manual_wait_minutes: "人工追蹤等候（分鐘）" };
  return '<form id="policy" class="filters"><label class="toggle"><input type="checkbox" name="enabled"' +
    (policy.enabled ? " checked" : "") + '>啟用排程</label>' +
    Object.entries(timeFields).map(([key, title]) => '<label>' + title + '<input name="' + key + '" type="time" value="' + e(policy[key].slice(0, 5)) + '" required></label>').join("") +
    Object.entries(numberFields).map(([key, title]) => '<label>' + title + '<input name="' + key + '" type="number" min="0" value="' + e(policy[key]) + '" required></label>').join("") +
    '<button type="submit" class="action">儲存提醒設定</button></form>';
}

function participantPolicyForm(rows) {
  return '<details><summary>調整個別受試者研究期間與提醒</summary><form id="participant-policy" class="filters">' +
    '<label>受試者<select name="member" required>' + rows.map(row => option(row.member, row.member)).join("") +
    '</select></label><label>研究開始<input name="starts" type="date"></label><label>研究結束<input name="ends" type="date"></label>' +
    '<label class="toggle"><input type="checkbox" name="enabled">啟用提醒</label><button type="submit" class="action">儲存個別提醒</button></form></details>';
}
