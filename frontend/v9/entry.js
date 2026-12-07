"use strict";

{
  const query = new URLSearchParams(location.search);
  const views = new Set(["diary", "start", "alertness", "submitted"]);
  const staff = new Set(["dashboard", "workspace", "history", "members", "qr", "reminders", "line-members", "login"]);
  const view = query.get("view");
  const journal = views.has(view) || (!staff.has(view) && (query.has("member") || query.has("invite")));
  if (journal) location.replace("/journal" + location.search + location.hash);
  window.NSYSU_V9 = { journal };
}
