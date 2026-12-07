"""Shared markup for the isolated participant journal."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def journal_document():
    source = ROOT / "frontend/source" / "睡眠日誌表單.html"
    html = source.read_text(encoding="utf-8")
    html = html.replace("<body>", '<body data-v8-journal>')
    html = html.replace("</head>", '<link rel="stylesheet" href="/v8/assets/journal.css"></head>')
    html = html.replace('<script src="/web/bootstrap.js" defer></script>',
                        '<script src="/v8/assets/journal.js" defer></script><script src="/web/bootstrap.js" defer></script>')
    html = html.replace("<span>☾</span><p>正在準備頁面…</p>",
                        "<strong>NSYSU 睡眠與生理研究平台</strong><p>正在載入研究平台，請稍候。</p>")
    html = html.replace('<main id="main">', '<main id="main"><p id="journal-status" role="status" aria-live="polite" hidden></p>')
    html = html.replace('<button class="btn btn-text" onclick="goHome()">返回研究首頁</button></section>',
                        '<button class="btn" type="button" id="journal-retry" hidden>重新連線</button>'
                        '<button class="btn btn-text" onclick="goHome()">返回研究首頁</button></section>')
    return html

def is_journal_request(params):
    view = params.get("view")
    if view in {"diary", "start", "alertness", "submitted"}:
        return True
    protected = {"dashboard", "workspace", "history", "members", "qr", "reminders", "line-members", "login"}
    return view not in protected and bool({"member", "invite"} & params.keys())
