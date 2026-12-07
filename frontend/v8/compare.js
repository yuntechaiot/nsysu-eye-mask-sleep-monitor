"use strict";

const names = { home: "research-overview", health: "weekly", reminders: "manual-reminders", diary: "morning-diary" };
const screen = document.querySelector("#screen");
const width = document.querySelector("#width");

function compareScreens() {
  const page = screen.value;
  const size = width.value;
  const rows = [
    ["V6 基準", "/v7/evidence/v6-" + names[page] + "-" + size + ".png"],
    ["V7 A · Modern Professional", "/v7/evidence/a-" + page + "-" + size + ".png"],
    ["V7 C · Apple Health Inspired", "/v7/evidence/c-" + page + "-" + size + ".png"],
    ["V8 A × C 本機候選", "/v8-evidence/" + page + "-" + size + ".png"],
  ];
  document.querySelector("#screens").replaceChildren(...rows.map(([label, url]) => {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    const link = document.createElement("a");
    link.href = url;
    const img = document.createElement("img");
    img.src = url;
    img.alt = label + "，" + screen.selectedOptions[0].text + "，" + size + " px";
    img.width = Number(size);
    img.height = size === "390" ? 844 : size === "768" ? 1024 : 900;
    img.addEventListener("error", () => {
      const missing = document.createElement("p");
      missing.textContent = "這個尺寸的截圖尚未取得。";
      link.replaceWith(missing);
    });
    link.append(img);
    figure.append(caption, link);
    return figure;
  }));
}
screen.onchange = width.onchange = compareScreens;
compareScreens();
