const url = "/v9-api/sync";
const labels = { queued: "已排入佇列", running: "同步中", succeeded: "已同步", failed: "同步失敗", cancelled: "已取消" };
const taipei = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", dateStyle: "short", timeStyle: "medium" });

export function mountSync({ node, button, retryButton, params, api, onExpired }) {
  const member = params.get("member");
  let pending;
  let refreshTimer;
  let jobId;
  let lastRender;
  let retries = 0;
  let sending = false;

  function read() {
    if (!node.isConnected || pending) return pending;
    clearTimeout(refreshTimer);
    const search = new URLSearchParams({ member });
    if (jobId) search.set("job", jobId);
    pending = api.request(url + "?" + search).then(({ job, last_success_at: last }) => {
      if (!node.isConnected) return;
      retries = 0;
      retryButton.hidden = true;
      const values = [["來源", "DocterCloud 合成同步"], ["狀態", job ? labels[job.state] : "尚無同步紀錄"],
        ["最後成功同步", last ? taipei.format(new Date(last)) : "尚無紀錄", Boolean(last)]];
      if (job) {
        values.push(["資料區間", job.first + " 至 " + job.last, true]);
        values.push(["提交時間", taipei.format(new Date(job.requested_at)), true]);
        if (job.finished_at) {
          values.push([job.state === "succeeded" ? "本次完成" : "本次嘗試結束",
            taipei.format(new Date(job.finished_at)), true]);
        }
      }
      const render = JSON.stringify(values);
      if (render !== lastRender) {
        const list = document.createElement("dl");
        for (const [label, value, numeric] of values) {
          const item = document.createElement("div");
          const term = document.createElement("dt");
          term.textContent = label;
          const description = document.createElement("dd");
          description.textContent = value;
          if (numeric) description.className = "number";
          item.append(term, description);
          list.append(item);
        }
        node.replaceChildren(list);
        lastRender = render;
      }
      if (job && ["queued", "running"].includes(job.state)) refreshTimer = setTimeout(read, 2000);
    }).catch(error => {
      if (!node.isConnected) return;
      if (error.code === 401) onExpired();
      else {
        node.textContent = api.error(error);
        lastRender = undefined;
        retryButton.hidden = false;
        if (jobId && retries++ < 3) refreshTimer = setTimeout(read, 2000);
      }
    }).finally(() => { pending = undefined; });
    return pending;
  }

  retryButton.addEventListener("click", () => {
    retries = 0;
    void read();
  });

  button.addEventListener("click", async () => {
    if (sending) return;
    sending = button.disabled = true;
    node.textContent = "正在提交同步任務。";
    lastRender = undefined;
    try {
      const { job } = await api.request(url, { method: "POST", data: { member, start: params.get("start"), end: params.get("end") } });
      await pending;
      jobId = job.id;
      await read();
    } catch (error) {
      if (error.code === 401) onExpired();
      else node.textContent = api.error(error);
    } finally {
      sending = button.disabled = false;
    }
  });
  void read();
}

