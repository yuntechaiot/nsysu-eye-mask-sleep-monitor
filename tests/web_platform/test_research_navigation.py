"""Behavioral coverage for the single research entry and server-held staff session."""
from datetime import datetime
from pathlib import Path

import pytest
import streamlit as st
from streamlit.testing.v1 import AppTest

from nsysu import dashboard_flow as flow
from nsysu.research_navigation import validated_route
from nsysu.server import create_app
from nsysu.store import Store, StoreError
from nsysu.sleep import TZ

ENTRY = str(Path(__file__).resolve().parents[2] / 'streamlit_app.py')


@pytest.fixture
def isolated(monkeypatch):
    monkeypatch.setattr(st, 'secrets', {})
    monkeypatch.setenv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_SYNTHETIC')
    monkeypatch.setenv('PUBLIC_APP_URL', 'http://127.0.0.1:64711/')
    calls = []
    def request(self, method, path, payload=None, params=None):
        calls.append(path)
        if path == '/rest/v1/rpc/diary_staff_status':
            return True
        return {'app_metadata': {'diary_staff': True}}
    monkeypatch.setattr(Store, 'request', request)
    monkeypatch.setattr(Store, 'rows', lambda self, table, **kw: [{'member_id': 'ycc00000001'}, {'member_id': 'ycc00000050'}] if table == 'research_participants' else [])
    return calls


def saved():
    return {'access_token': 'SYNTHETIC', 'refresh_token': 'SYNTHETIC_REFRESH', 'expires_at': datetime(2030, 1, 1, tzinfo=TZ).timestamp(), 'user': {'id': 'SYNTHETIC', 'app_metadata': {'diary_staff': True}}}


def test_route_accepts_context_but_drops_credentials_and_forged_values():
    assert validated_route({'view': ['dashboard'], 'member': ['ycc00000050'], 'password': ['NEVER'], 'access_token': ['NEVER'], 'date': ['2026-11-19']}) == {'view': 'dashboard', 'member': 'ycc00000050', 'date': '2026-11-19'}
    assert validated_route({'view': 'other', 'member': 'yc00000050', 'invite': 'a' * 64, 'date': '2026-02-30'}) == {}


@pytest.mark.parametrize('view', ['dashboard', 'workspace', 'history', 'qr', 'members'])
def test_unauthenticated_protected_routes_show_login_before_directory(isolated, view):
    app = AppTest.from_file(ENTRY)
    app.query_params['view'] = view
    app.run()
    assert not app.exception
    assert [x.label for x in app.text_input] == ['管理者帳號', '管理者密碼']
    assert not app.selectbox and not app.radio
    assert not isolated


def test_directory_requires_current_server_role_before_querying(isolated, monkeypatch):
    rows = []
    monkeypatch.setattr(Store, 'rows', lambda *a, **kw: rows.append(a) or [])
    client = create_app().test_client()
    assert client.get('/api/participants').status_code == 401
    monkeypatch.setattr(Store, 'request', lambda *a, **kw: False)
    assert client.get('/api/participants', headers={'Authorization': 'Bearer SYNTHETIC'}).status_code == 403
    assert rows == []


def test_one_login_survives_context_changes_and_logout_clears_data(isolated, monkeypatch):
    logins = []
    monkeypatch.setattr(flow, 'login', lambda a, p: logins.append(True) or saved())
    app = AppTest.from_file(ENTRY, default_timeout=20)
    app.query_params['view'] = 'dashboard'
    app.run()
    app.text_input[0].set_value('SYNTHETIC_MANAGER')
    app.text_input[1].set_value('SYNTHETIC_LOCAL_ONLY')
    next(b for b in app.button if b.label == '登入並查看研究資料').click().run()
    assert not app.exception and len(logins) == 1 and not app.text_input
    next(s for s in app.selectbox if s.label == '選擇受試者').set_value('ycc00000001').run()
    assert app.session_state['dashboard_data']['member'] == 'ycc00000001'
    next(s for s in app.selectbox if s.label == '選擇受試者').set_value('ycc00000050').run()
    assert app.session_state['dashboard_data']['member'] == 'ycc00000050'
    next(r for r in app.radio if r.label == '日期範圍').set_value('近 30 天').run()
    assert len(logins) == 1 and not app.text_input and len(app.tabs) == 8
    assert app.query_params['member'] == 'ycc00000050'
    next(b for b in app.button if b.label == '登出管理者帳號').click().run()
    assert 'dashboard_data' not in app.session_state and 'supabase_session' not in app.session_state
    assert not app.tabs and [x.label for x in app.text_input] == ['管理者帳號', '管理者密碼']


@pytest.mark.parametrize(('status', 'message'), [(401, '帳號或密碼不正確'), (403, '研究管理權限'), (503, '暫時無法連線')])
def test_login_distinguishes_credentials_authorization_and_transport(isolated, monkeypatch, status, message):
    def fail(*args):
        raise StoreError(status)
    monkeypatch.setattr(flow, 'login', fail)
    app = AppTest.from_file(ENTRY)
    app.query_params['view'] = 'dashboard'
    app.run()
    app.text_input[0].set_value('SYNTHETIC_MANAGER')
    app.text_input[1].set_value('SYNTHETIC_LOCAL_ONLY')
    next(b for b in app.button if b.label == '登入並查看研究資料').click().run()
    assert not app.exception and any(message in e.value for e in app.error)


def test_reload_context_restores_route_member_and_dates_without_browser_credentials(isolated):
    app = AppTest.from_file(ENTRY, default_timeout=20)
    app.query_params.update({'view': 'dashboard', 'member': 'ycc00000050', 'period': '自訂', 'start': '2026-11-01', 'end': '2026-11-02'})
    app.session_state['supabase_session'] = saved()
    app.run()
    assert not app.exception
    assert app.session_state['dashboard_data']['member'] == 'ycc00000050'
    assert app.session_state['dashboard_data']['start'] == '2026-11-01'
    assert app.session_state['dashboard_data']['end'] == '2026-11-02'


def test_authorization_revoked_clears_cached_data(isolated, monkeypatch):
    app = AppTest.from_file(ENTRY)
    app.query_params['view'] = 'dashboard'
    app.session_state['supabase_session'] = saved()
    app.session_state['dashboard_data'] = {'private': 'SYNTHETIC'}
    monkeypatch.setattr(Store, 'request', lambda *a, **kw: False)
    app.run()
    assert not app.exception and 'dashboard_data' not in app.session_state
    assert 'supabase_session' not in app.session_state and app.text_input


def test_return_from_home_restores_authorized_subject_without_a_second_login(isolated):
    app = AppTest.from_file(ENTRY, default_timeout=20)
    app.query_params['view'] = 'dashboard'
    app.session_state['supabase_session'] = saved()
    app.session_state['_research_context'] = {'member': 'ycc00000050', 'period': '近 7 天'}
    app.run()
    assert not app.exception and not app.text_input
    assert app.session_state['dashboard_data']['member'] == 'ycc00000050'
