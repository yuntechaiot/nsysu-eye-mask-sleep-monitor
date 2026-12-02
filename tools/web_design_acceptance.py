"""Repeatable Playwright audit of the real, isolated Streamlit application.

No production credentials or URLs. Run preview_research_ux.py first.
"""

import argparse
import hashlib
from importlib.metadata import version
import json
import os
from pathlib import Path
import sqlite3
import time
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import urlopen

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SIZES = [
    (320, 568),
    (360, 800),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1280, 720),
    (1440, 900),
    (1920, 1080),
]
BASE = "http://127.0.0.1:64711/"


def settled(page):
    expect(page.get_by_test_id("stApp")).to_have_attribute(
        "data-test-script-state", "notRunning", timeout=30000
    )
    expect(page.locator("dialog.nsysu-wait-dialog[open]")).to_have_count(
        0, timeout=30000
    )


def content(page, selector):
    deadline = time.monotonic() + 25
    while time.monotonic() < deadline:
        for frame in page.frames:
            if (
                frame.locator(selector).count()
                and frame.locator(selector).first.is_visible()
            ):
                return frame
        page.wait_for_timeout(100)
    raise AssertionError("Expected application content not visible: " + selector)


def audit(page, name, folder, axe):
    settled(page)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
        name + " page overflow"
    )
    for frame in page.frames:
        if frame.locator("body").count() and frame.locator("body").is_visible():
            assert frame.evaluate(
                "document.documentElement.scrollWidth<=innerWidth+1"
            ), name + " embedded document overflow"
    page.screenshot(path=str(folder / (name + ".png")), full_page=True)
    findings = []
    incomplete = []
    if axe:
        for index, frame in enumerate(page.frames):
            if not frame.locator("body").count():
                continue
            # Streamlit's Material icon ligatures need their actual font before
            # a visible-name comparison is meaningful (especially in WebKit).
            frame.evaluate("document.fonts.ready.then(()=>true)")
            frame.add_script_tag(path=str(ROOT / "node_modules/axe-core/axe.min.js"))
            data = frame.evaluate(
                "async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})"
            )
            findings.extend(dict(frame=index, **item) for item in data["violations"])
            incomplete.extend(dict(frame=index, **item) for item in data["incomplete"])
    result = {
        "page": name,
        "axe_ran": axe,
        "axe_violations": findings,
        "axe_incomplete": incomplete,
    }
    (folder / (name + "-axe.json")).write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf8"
    )
    return result


def run_case(browser, size, phase, axe, credentials, invitation, folder):
    context = browser.new_context(
        viewport={"width": size[0], "height": size[1]}, reduced_motion="reduce"
    )
    blocked = []

    def intercept(route):
        url = route.request.url
        if url.startswith(
            ("http://127.0.0.1:64710/", "http://127.0.0.1:64711/", "data:", "blob:")
        ):
            route.continue_()
        else:
            blocked.append(url.split("?")[0])
            route.abort()

    context.route("**/*", intercept)
    page = context.new_page()
    results = []
    try:
        page.goto(BASE)
        home = content(page, "#home-page.active")
        button = home.get_by_role("button", name="查看研究資料", exact=True)
        expect(button).to_be_visible()
        assert (
            button.bounding_box()["y"] + button.bounding_box()["height"] <= size[1]
        ), "Home action below fold"
        results.append(audit(page, "home", folder, axe))
        button.click()
        expect(
            page.get_by_role("textbox", name="管理者帳號", exact=True)
        ).to_be_visible(timeout=20000)
        results.append(audit(page, "login", folder, axe))
        page.get_by_role("textbox", name="管理者帳號", exact=True).fill(
            credentials["admin_account"]
        )
        page.get_by_role("textbox", name="管理者密碼", exact=True).fill(
            credentials["admin_password"]
        )
        page.get_by_role("button", name="登入並查看研究資料", exact=True).click()
        expect(
            page.get_by_role("combobox", name="選擇受試者", exact=True)
        ).to_be_visible(timeout=25000)
        settled(page)
        page.get_by_role("combobox", name="選擇受試者", exact=True).click()
        page.get_by_role("option", name="ycc00000050 · 合成受試者", exact=True).click()
        expect(page.get_by_role("tab", name="健康總覽", exact=True)).to_be_visible(
            timeout=25000
        )
        results.append(audit(page, "research", folder, axe))
        if phase == "after":
            page.get_by_text("近 30 天", exact=True).click()
            settled(page)
            page.get_by_role("tab", name="睡眠日誌", exact=True).click()
            settled(page)
            expect(
                page.get_by_role("tabpanel", name="睡眠日誌", exact=True)
            ).to_be_visible()
            # Native sidebar navigation retains the same authorized WebSocket session.
            sidebar_collapsed = page.get_by_role(
                "button", name="Expand sidebar", exact=True
            ).is_visible()
            if sidebar_collapsed:
                page.get_by_role("button", name="Expand sidebar", exact=True).click()
            page.get_by_role("button", name="LINE 綁定管理", exact=True).click()
            expect(
                page.get_by_role(
                    "textbox", name="搜尋 LINE 暱稱或 Docter+ 帳號", exact=True
                )
            ).to_be_visible(timeout=20000)
            if (
                sidebar_collapsed
                and page.get_by_role(
                    "button", name="Collapse sidebar", exact=True
                ).is_visible()
            ):
                page.get_by_role("button", name="Collapse sidebar", exact=True).click()
            results.append(audit(page, "line-members", folder, axe))
        page.goto(BASE + "?" + urlencode(invitation))
        diary = content(page, "#diary-form")
        results.append(audit(page, "diary", folder, axe))
        expect(
            page.get_by_role("textbox", name="管理者帳號", exact=True)
        ).to_have_count(0)
        if phase == "after":
            diary.locator("#f-name").fill("合成驗收")
            diary.locator("#f-headphone").fill("0")
            diary.get_by_role("button", name="下一步", exact=False).click()
            expect(diary.locator('[data-step="1"]')).to_be_visible()
            results.append(audit(page, "diary-times", folder, axe))
            page.goto(BASE + "?member=ycc00000001&invite=" + "0" * 64)
            invalid = content(page, "#link-state-page.active")
            expect(invalid.locator("#link-state-description")).to_contain_text("LINE")
        severe = any(
            v["impact"] in ("critical", "serious")
            for result in results
            for v in result["axe_violations"]
        )
        return {
            "status": "failed" if severe else "passed",
            "functional_status": "passed",
            "accessibility_status": "failed"
            if severe
            else "manual_review_needed"
            if axe and any(r["axe_incomplete"] for r in results)
            else "no_serious_automated_violations"
            if axe
            else "not_run",
            "pages": results,
            "blocked_external_requests": sorted(set(blocked)),
        }
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--phase", choices=["before", "after"], default="after")
    parser.add_argument("--browsers", default="chromium,chrome,msedge,firefox,webkit")
    parser.add_argument("--sizes", default="")
    parser.add_argument("--axe", action="store_true")
    parser.add_argument("--run-id", default="")
    args = parser.parse_args()
    deadline = time.monotonic() + 45
    while True:
        try:
            with urlopen(BASE + "_stcore/health", timeout=1) as response:
                if response.status == 200:
                    break
        except OSError:
            pass
        if time.monotonic() > deadline:
            raise RuntimeError("Isolated Streamlit preview is not ready")
        time.sleep(0.2)
    sizes = (
        [tuple(map(int, s.split("x"))) for s in args.sizes.split(",")]
        if args.sizes
        else SIZES
    )
    phase_output = ROOT / "artifacts/web-design" / args.phase
    output = phase_output / (
        args.run_id or datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    )
    output.mkdir(parents=True, exist_ok=True)
    credentials = json.loads((ROOT / "private/research-ux/access.json").read_text())
    with sqlite3.connect(ROOT / "private/research-ux/state.sqlite3") as db:
        invite = db.execute(
            "select invite from acceptance_invites where member='ycc00000002'"
        ).fetchone()[0]
    from zoneinfo import ZoneInfo

    invitation = {
        "member": "ycc00000002",
        "invite": invite,
        "date": str(datetime.now(ZoneInfo("Asia/Taipei")).date()),
    }
    report = {
        "phase": args.phase,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "arguments": vars(args),
        "python_playwright": version("playwright"),
        "streamlit": version("streamlit"),
        "fixture": "private/research-ux (synthetic only)",
        "source_sha256": {
            str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in [
                ROOT / "backend/nsysu/dashboard_summary.py",
                ROOT / "frontend/web/academic-dashboard.css",
                ROOT / "frontend/web/academic-research.css",
            ]
            if p.exists()
        },
        "cases": [],
        "real_line_messages": 0,
        "production_data_writes": False,
    }
    with sync_playwright() as p:
        for engine in args.browsers.split(","):
            try:
                if engine in ("chrome", "msedge"):
                    browser = p.chromium.launch(channel=engine)
                elif engine == "chromium":
                    existing = (
                        Path(os.environ["LOCALAPPDATA"])
                        / "ms-playwright/chromium-1248/chrome-win64/chrome.exe"
                    )
                    browser = p.chromium.launch(executable_path=str(existing))
                else:
                    browser = getattr(p, engine).launch()
            except Exception as error:
                report["cases"].extend(
                    {
                        "browser": engine,
                        "size": size,
                        "status": "blocked",
                        "error": str(error).splitlines()[0],
                    }
                    for size in sizes
                )
                continue
            for size in sizes:
                folder = output / (engine + "-" + str(size[0]))
                folder.mkdir(exist_ok=True)
                item = {
                    "case_id": engine + "-" + str(size[0]) + "x" + str(size[1]),
                    "browser": engine,
                    "version": browser.version,
                    "size": size,
                    "artifacts": str(folder.relative_to(ROOT)),
                    "started_at": datetime.now(timezone.utc).isoformat(),
                }
                try:
                    item.update(
                        run_case(
                            browser,
                            size,
                            args.phase,
                            args.axe,
                            credentials,
                            invitation,
                            folder,
                        )
                    )
                except Exception as error:
                    # Never put page URLs, personal invitation tokens or credentials in reports.
                    item.update(
                        status="failed",
                        error=type(error).__name__
                        + ": "
                        + str(error).splitlines()[0].split("http")[0],
                    )
                report["cases"].append(item)
                item["ended_at"] = datetime.now(timezone.utc).isoformat()
                (output / "matrix.json").write_text(
                    json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
                )
                print(engine, size, item["status"], flush=True)
            browser.close()
    report["ended_at"] = datetime.now(timezone.utc).isoformat()
    report["exit_code"] = int(any(c["status"] != "passed" for c in report["cases"]))
    (output / "matrix.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
    )
    (phase_output / "latest.json").write_text(
        json.dumps(
            {
                "run": str(output.relative_to(ROOT)),
                "matrix": str((output / "matrix.json").relative_to(ROOT)),
            }
        ),
        encoding="utf8",
    )
    return report["exit_code"]


if __name__ == "__main__":
    raise SystemExit(main())
