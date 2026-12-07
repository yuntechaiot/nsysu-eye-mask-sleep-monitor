"""Build the independent Pages upload directory using only Python's stdlib."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from nsysu.journal_document import journal_document

V9 = ROOT / "frontend/v9"
V8 = ROOT / "frontend/v8"
WEB = ROOT / "frontend/web"
V7 = ROOT / "design-exploration/v7"
APP_ASSETS = ("app.css", "api.js", "app.js", "management.js", "journal.css", "journal.js")
PREFIXES = {"/v7/": "prototype/", "/v8/assets/": "research/", "/web/": "journal/", "/v9-static/": "platform/"}
ASSET_URL = re.compile("|".join(re.escape(prefix) for prefix in PREFIXES))


def build(output):
    output = Path(output)
    index = (V8 / "index.html").read_text(encoding="utf-8")
    index = index.replace('<meta name="theme-color"', '<link rel="icon" href="/v9-static/favicon.svg">\n  <meta name="theme-color"')
    index = index.replace('<script src="/v8/assets/api.js"', '<script src="/v9-static/entry.js" defer></script>\n  <script src="/v8/assets/api.js"')
    index = index.replace("正在載入研究平台</p>\n      <p>系統正在建立連線並準備服務，請稍候。", "正在載入研究平台，請稍候。")
    journal = journal_document().replace("深睡體驗營｜睡眠日誌與研究資料", "睡眠日誌｜NSYSU 睡眠與生理研究平台")
    journal = journal.replace('<html lang="zh-Hant">', '<html lang="zh-Hant" data-v9-journal>', 1)
    journal = journal.replace('content="#f5f5f7"', 'content="#F8F9FA"')
    journal = journal.replace("<body data-v8-journal>", "<body data-v8-journal data-v9-journal>")
    journal = journal.replace(">深睡體驗營</a>", ">NSYSU 睡眠與生理研究平台</a>", 1)
    journal = journal.replace("</head>", '<link rel="icon" href="/v9-static/favicon.svg"></head>', 1)
    documents = {"index.html": index, "journal/index.html": journal, "404.html": (V9 / "404.html").read_text(encoding="utf-8")}
    web_names = set(re.findall(r'(?:href|src)="/web/([^"]+)"', journal)) | {"qrcode.min.js", "QRCODE-LICENSE.txt"}
    files = {"prototype/styles.css": V7 / "styles.css",
             **{f"research/{name}": V8 / name for name in APP_ASSETS},
             **{f"research/fonts/{path.name}": path for path in (V8 / "fonts").iterdir() if path.is_file()},
             **{f"journal/{name}": WEB / name for name in web_names},
             **{f"platform/{name}": V9 / name for name in ("entry.js", "sync.js", "favicon.svg", "ledger.css")}}
    source = {name: path.read_bytes() for name, path in files.items()}
    digest = sha256()
    for name, data in sorted(source.items()):
        digest.update(name.encode() + b"\0" + sha256(data).digest())
    for value in PREFIXES.values():
        digest.update(value.encode())
    release = digest.hexdigest()[:20]

    def assets_rewrite(value):
        return ASSET_URL.sub(lambda match: f"/assets/{release}/" + PREFIXES[match[0]], value)

    for name, data in source.items():
        if name.startswith(("research/", "journal/")) and Path(name).suffix in {".css", ".js"}:
            data = assets_rewrite(data.decode("utf-8")).encode()
        target = output / "assets" / release / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    for name, document in documents.items():
        target = output / name
        target.parent.mkdir(parents=True, exist_ok=True)
        document = document.replace("</head>", '<link rel="stylesheet" href="/v9-static/ledger.css">\n</head>', 1)
        target.write_text(assets_rewrite(document), encoding="utf-8")
    for name in ("_headers", "_routes.json", "_worker.js"):
        (output / name).write_bytes((V9 / name).read_bytes())
    manifest = {"release": release, "assets": {name: len(data) for name, data in source.items()},
                "v7_css_sha256": sha256(source["prototype/styles.css"]).hexdigest()}
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Empty or existing dedicated static output directory")
    args = parser.parse_args()
    print(json.dumps(build(args.output), indent=2))

