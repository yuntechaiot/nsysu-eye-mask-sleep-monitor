"""Run the existing Streamlit application with loopback-only synthetic providers.

No production secrets, DocterCloud requests, research writes or real LINE sends.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=64711)
    parser.add_argument('--api-port', type=int, default=64710)
    args = parser.parse_args()
    from tools.preview_acceptance import build
    from run_nsysu import check_port
    from nsysu.server import RedactedRequestHandler
    from flask import jsonify, request
    from datetime import datetime
    from nsysu.reminders import TZ
    from urllib.parse import urlencode
    directory = ROOT / 'private/research-ux'
    check_port('127.0.0.1', args.port, 'Streamlit 驗收')
    check_port('127.0.0.1', args.api_port, '隔離資料服務')
    app = build(args.api_port, args.port, directory)
    access = json.loads((directory / 'access.json').read_text())
    site = f'http://127.0.0.1:{args.port}/'
    app.config['ACCEPTANCE_ORIGINS'] = (site.rstrip('/'),)
    service = app.extensions['reminders']
    from tools.line_management_preview import attach as attach_line_management
    attach_line_management(app, service)
    import secrets
    from werkzeug.security import generate_password_hash
    for number in (2, 3):
        account = f'ycc{number:08}'
        with service.state.connect() as db:
            exists = db.execute('select 1 from acceptance_invites where member=?', (account,)).fetchone()
        if not exists:
            service.state.enroll(account, generate_password_hash(access['research_password']), 'SYNTHETIC_STUDY', account)
            with service.state.connect() as db:
                db.execute('insert into acceptance_invites values(?,?)', (account, secrets.token_hex(32)))
    with service.state.connect() as db:
        invites = list(db.execute('select member,invite from acceptance_invites'))
    links = [{'member': row['member'], 'url': site + '?' + urlencode({'member': row['member'], 'invite': row['invite'], 'date': str(datetime.now(TZ).date())})} for row in invites]

    @app.after_request
    def local_cors(response):
        if request.headers.get('Origin') == site.rstrip('/'):
            response.headers['Access-Control-Allow-Origin'] = site.rstrip('/')
            response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, apikey, Prefer'
            response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
            response.headers['Vary'] = 'Origin'
        response.headers['Cache-Control'] = 'no-store'
        return response

    @app.before_request
    def preview_options():
        if request.method == 'OPTIONS':
            return '', 204

    # Register preflight before the existing isolated adapter's authorization.
    app.before_request_funcs[None].insert(0, app.before_request_funcs[None].pop())

    @app.get('/review')
    def review():
        from html import escape
        return '<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>本機驗收資料</title><style>body{font:18px/1.7 sans-serif;max-width:700px;margin:2rem auto;padding:1rem}a{display:block;margin:1rem 0}summary{cursor:pointer}</style><h1>隔離本機驗收</h1><p>以下資料僅用於本機，不是真實 DocterCloud 帳號；所有寫入只進隔離資料庫，沒有 LINE 推播。</p><a href="' + site + '">開啟網站首頁</a><details><summary>顯示本機測試管理者帳密（請勿截圖）</summary><p>帳號：' + escape(access['admin_account']) + '<br>密碼：' + escape(access['admin_password']) + '</p></details>' + ''.join('<a href="' + escape(row['url'], quote=True) + '">開啟合成受試者 ' + row['member'] + ' 的日誌</a>' for row in links) + '<a href="' + site + '?member=ycc00000001">測試缺少授權的連結</a><a href="' + site + '?member=ycc00000001&amp;invite=' + '0' * 64 + '">測試無效連結</a></html>'

    @app.get('/review/health')
    def review_health():
        return jsonify(isolated=True, line_calls=len(service.line.calls), site=site)

    env = dict(os.environ, NSYSU_ACCEPTANCE_MODE='1', NSYSU_ACCEPTANCE_API=f'http://127.0.0.1:{args.api_port}/acceptance/supabase',
               NSYSU_REVIEW_API=f'http://127.0.0.1:{args.api_port}', PUBLIC_APP_URL=site, VTCA_DIARY_URL=site)
    child = subprocess.Popen([sys.executable, '-m', 'streamlit', 'run', str(ROOT / 'tools/research_ux_streamlit.py'),
                              '--server.address', '127.0.0.1', '--server.port', str(args.port), '--server.headless', 'true',
                              '--browser.gatherUsageStats', 'false'], cwd=ROOT, env=env,
                             creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
    try:
        print('Research UX preview: ' + site, flush=True)
        app.run(host='127.0.0.1', port=args.api_port, threaded=True, use_reloader=False, request_handler=RedactedRequestHandler)
    finally:
        child.terminate()
        child.wait(timeout=10)


if __name__ == '__main__':
    main()

