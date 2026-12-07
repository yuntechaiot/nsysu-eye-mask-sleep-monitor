"use strict";

const diaryLinkState = showLinkState;
showLinkState = function (message, title) {
  diaryLinkState(message, title);
  el("journal-retry").hidden = title !== "暫時無法開啟日誌";
};
el("journal-retry").addEventListener("click", () => location.reload());

const journalPending = new Set();
const submissionMessages = {
  submit_invited_diary: "正在儲存您的睡眠日誌，請勿關閉頁面。",
  submit_invited_alertness: "正在儲存您的日間警覺程度評估。",
  check_diary_invitation: "正在確認您的個人填寫連結。",
};

goHome = event => {
  event?.preventDefault();
  if (!saving) location.assign("/");
};

async function journalRequest(name, data) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch("/journal-api/rest/v1/rpc/" + name, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error({
        403: "填寫連結已失效，請從官方 LINE 取得個人連結。",
        409: "這次送出的資料與既有紀錄不同，請聯絡研究團隊。",
        422: name === "submit_invited_alertness" ?
          "這個日期尚未開放評估，或日期超出研究期間。" : "請核對必填內容及研究日期。",
      }[response.status] || (document.body.hasAttribute("data-v9-journal") ?
        "暫時無法取得資料，請重新嘗試。" : "暫時無法與研究服務連線。"));
      error.uncertain = response.status >= 500;
      throw error;
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

diaryRPC = async function (name, data) {
  const node = el("journal-status");
  node.hidden = false;
  node.textContent = submissionMessages[name] || "正在確認提交狀態。";
  node.setAttribute("aria-busy", "true");
  const timer = setTimeout(() => { node.textContent = "系統仍在處理中，目前等待時間較長。"; }, 8000);
  const morning = name === "submit_invited_diary";
  const receipt = morning ? "v8_diary_receipt" : "v8_alertness_receipt";
  const key = morning ? data.p_request_id :
    name === "submit_invited_alertness" ? data.p_member_id + "/" + data.p_assessment_date : null;
  const verification = morning ? { p_member_id: data.p_entry.member_id, p_invite: data.p_invite, p_request_id: key } :
    { p_member_id: data.p_member_id, p_invite: data.p_invite, p_assessment_date: data.p_assessment_date };
  async function checkReceipt() {
    node.textContent = "正在確認這次提交是否已儲存。";
    return (await journalRequest(receipt, verification)).recorded;
  }
  try {
    if (key && journalPending.has(key)) {
      try {
        if (await checkReceipt()) {
          journalPending.delete(key);
          return { status: "success", already_recorded: true };
        }
      } catch { throw new Error("提交狀態尚未確認。您的資料仍在此頁，連線恢復後請重試確認。"); }
    }
    try {
      const value = await journalRequest(name, data);
      if (key) journalPending.delete(key);
      return value;
    } catch (error) {
      if (!key || error.uncertain === false) throw error;
      journalPending.add(key);
      try {
        if (await checkReceipt()) {
          journalPending.delete(key);
          return { status: "success", already_recorded: true };
        }
      } catch { /* Retain the in-memory submission identifier. */ }
      throw new Error("提交狀態尚未確認。您的資料仍在此頁，連線恢復後請重試確認。");
    }
  } finally {
    clearTimeout(timer);
    node.setAttribute("aria-busy", "false");
    node.hidden = true;
  }
};

const journalSubmit = submitInvitedDiary;
submitInvitedDiary = function (row) {
  if (invitationRequest && journalPending.has(invitationRequest.id) && invitationRequest.content !== JSON.stringify(row)) {
    throw new Error("前一次提交尚未確認。請先恢復原填寫內容再確認，或聯絡研究團隊。");
  }
  return journalSubmit(row);
};
