"use strict";

const api = {
  escape(value) {
    const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, character => replacements[character]);
  },

  error(error) {
    if (!navigator.onLine) return "目前網路離線。連線恢復後請重試。";
    if (error.code === 401) return "登入資訊不正確或工作階段已逾期，請重新登入。";
    if (error.code === 403) return "目前沒有存取權限，請向研究團隊確認。";
    if (error.code === 409) return "這筆資料已變更，請重新查詢後再操作。";
    if (error.code === 422) return "請核對輸入資料與研究日期。";
    if (error.name === "TimeoutError") return "等待時間已超過上限，請重試。";
    return window.NSYSU_V9 ? "暫時無法取得資料，請重新嘗試。" : "服務目前無法連線，請稍後重試。";
  },

  async request(path, { method = "GET", data, signal, timeout = 30000, blob = false } = {}) {
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    if (signal?.aborted) abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeout);
    try {
      const response = await fetch(path, {
        method, signal: controller.signal, cache: "no-store",
        headers: data ? { "Content-Type": "application/json" } : undefined,
        body: data ? JSON.stringify(data) : undefined,
      });
      if (!response.ok) {
        const error = new Error();
        error.code = response.status;
        throw error;
      }
      return blob ? await response.blob() : await response.json();
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  },

  progress(element, message, cancel) {
    element.setAttribute("aria-busy", "true");
    element.replaceChildren();
    const line = document.createElement("span");
    line.textContent = message;
    element.append(line);
    if (cancel) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiet";
      button.textContent = "取消";
      button.addEventListener("click", cancel, { once: true });
      element.append(button);
    }
    const timer = setTimeout(() => {
      line.textContent = "系統仍在處理中，目前等待時間較長。";
    }, 8000);
    return messageAfter => {
      clearTimeout(timer);
      element.setAttribute("aria-busy", "false");
      element.textContent = messageAfter || "";
    };
  },
};
