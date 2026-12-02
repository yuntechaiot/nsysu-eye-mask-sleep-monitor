"""Focused state/submission/export checks using only the isolated app."""

import json
from pathlib import Path
import sqlite3
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright, expect
from web_design_acceptance import ROOT, BASE, content, settled


def main():
    out = ROOT / "artifacts/web-design/reports"
    results = []
    access = json.loads((ROOT / "private/research-ux/access.json").read_text())
    with sqlite3.connect(ROOT / "private/research-ux/state.sqlite3") as db:
        token = db.execute(
            "select invite from acceptance_invites where member='ycc00000002'"
        ).fetchone()[0]
    today = str(datetime.now(ZoneInfo("Asia/Taipei")).date())
    with sync_playwright() as p:
        import os

        browser = p.chromium.launch(
            executable_path=str(
                Path(os.environ["LOCALAPPDATA"])
                / "ms-playwright/chromium-1248/chrome-win64/chrome.exe"
            )
        )
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        ctx.route(
            "**/*",
            lambda route: route.continue_()
            if route.request.url.startswith(
                ("http://127.0.0.1:64710/", "http://127.0.0.1:64711/")
            )
            else route.abort(),
        )
        page = ctx.new_page()
        page.goto(
            BASE
            + "?"
            + urlencode({"member": "ycc00000002", "invite": token, "date": today})
        )
        form = content(page, "#diary-form")
        form.locator("#next-step").click()
        expect(form.locator("#form-error")).to_be_visible()
        results.append({"case": "required-field-error", "status": "passed"})
        form.locator("#f-name").fill("合成設計驗收")
        form.locator("#f-headphone").fill("0")
        form.locator("#next-step").click()
        for name, value in [
            ("f-sleep-time", "2230"),
            ("f-lights-out", "2245"),
            ("f-sleep-onset", "15"),
            ("f-morning-wake-time", "0700"),
            ("f-wake-time", "0715"),
        ]:
            form.locator("#" + name).fill(value)
        form.locator("#next-step").click()
        form.locator("#f-wakeups").fill("0")
        form.locator('#rg-fallback input[value="無"]').check()
        form.locator('#cg-disturbance input[value="無"]').check()
        form.locator('#scale-disturbance [data-v="0"]').click()
        form.locator('#scale-quality [data-v="4"]').click()
        form.locator("#next-step").click()
        expect(form.locator('[data-step="3"]')).to_be_visible()
        # Fail once without reaching even the local data provider, then retry the same form.
        attempts = []

        def fail_once(route):
            attempts.append(1)
            if len(attempts) == 1:
                route.fulfill(status=503, json={"error": "Synthetic upstream failure"})
            else:
                route.continue_()

        ctx.route("**/rpc/submit_invited_diary", fail_once)
        form.locator("#submit-btn").click()
        expect(form.locator("#form-error")).to_be_visible()
        expect(form.locator("#submit-btn")).to_be_enabled()
        results.append(
            {"case": "submission-failure-retains-review", "status": "passed"}
        )
        form.locator("#submit-btn").click()
        expect(form.locator("#success-page")).to_be_visible(timeout=20000)
        expect(form.locator("#submission-receipt")).to_contain_text(today)
        results.append(
            {
                "case": "four-step-isolated-submit-and-receipt",
                "status": "passed",
                "request_attempts": len(attempts),
            }
        )
        page.screenshot(path=str(out / "diary-receipt-mobile.png"), full_page=True)
        page.goto(BASE + "?view=dashboard")
        expect(
            page.get_by_role("textbox", name="管理者帳號", exact=True)
        ).to_be_visible(timeout=15000)
        page.get_by_role("textbox", name="管理者帳號", exact=True).fill(
            access["admin_account"]
        )
        page.get_by_role("textbox", name="管理者密碼", exact=True).fill(
            access["admin_password"]
        )
        page.get_by_role("button", name="登入並查看研究資料", exact=True).click()
        expect(
            page.get_by_role("combobox", name="選擇受試者", exact=True)
        ).to_be_visible(timeout=15000)
        settled(page)
        for member in ["ycc00000050", "ycc00000002"]:
            page.get_by_role("combobox", name="選擇受試者", exact=True).click()
            page.get_by_role(
                "option", name=member + " · 合成受試者", exact=True
            ).click()
            expect(
                page.get_by_role("heading", name=member + " · 合成受試者", exact=True)
            ).to_be_visible(timeout=15000)
            settled(page)
            values = " ".join(page.get_by_test_id("stMetricValue").all_text_contents())
            compact = "".join(values.split())
            assert (
                ("72bpm" in compact)
                if member.endswith("50")
                else ("72bpm" not in compact)
            ), values
        results.append({"case": "participant-context-switch", "status": "passed"})
        page.get_by_role("tab", name="研究比較", exact=True).click()
        settled(page)
        with page.expect_download(timeout=10000) as download:
            page.get_by_role("button", name="下載比較 CSV", exact=True).click()
        assert download.value.suggested_filename.endswith(".csv")
        exported = Path(download.value.path()).read_text(encoding="utf-8-sig")
        assert "ycc00000002" in exported and today in exported
        assert "ycc00000050" not in exported
        results.append({"case": "protected-comparison-csv", "status": "passed"})
        page.get_by_role("button", name="Expand sidebar", exact=True).click()
        page.get_by_role("button", name="登出管理者帳號", exact=True).click()
        expect(
            page.get_by_role("heading", name="管理者登入", exact=True)
        ).to_be_visible()
        expect(page.get_by_test_id("stDataFrame")).to_have_count(0)
        page.reload()
        expect(
            page.get_by_role("heading", name="管理者登入", exact=True)
        ).to_be_visible()
        results.append(
            {"case": "logout-refresh-does-not-reveal-data", "status": "passed"}
        )
        browser.close()
    (out / "focused-scenarios.json").write_text(
        json.dumps(
            {"cases": results, "production_writes": False, "line_messages": 0},
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf8",
    )
    print(json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()
