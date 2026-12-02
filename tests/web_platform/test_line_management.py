from copy import deepcopy

import pytest
from streamlit.testing.v1 import AppTest

from nsysu import line_management as page
from nsysu.store import StoreError


class Store:
    def __init__(self):
        self.calls = []
        self.failure = None
        self.rows = [{'line_user': 'U' + '1' * 32, 'nickname': '合成會員 A', 'member': 'ycc00000001',
                      'line_reference': 'U1111…1111', 'bound_at': '2026-11-19T08:00:00Z', 'binding_active': True, 'account_active': True},
                     {'line_user': 'U' + '2' * 32, 'nickname': '合成會員 B', 'member': None, 'line_reference': 'U2222…2222'}]

    def request(self, method, path, payload):
        self.calls.append((path, payload))
        if self.failure:
            raise StoreError(self.failure)
        if path.endswith('admin-unbind'):
            self.rows[0]['member'] = None
            return {'status': 'unbound'}
        return {'members': deepcopy(self.rows), 'checked_at': '2026-11-20T08:00:00Z'}


@pytest.fixture
def ui(monkeypatch):
    store = Store()
    monkeypatch.setattr(page, 'TEST_STORE', store, raising=False)
    app = AppTest.from_string('import nsysu.line_management as page\npage.render(page.TEST_STORE)').run()
    return app, store


def test_list_search_and_confirmed_release(ui):
    app, store = ui
    assert not app.exception and len(app.dataframe[0].value) == 2
    app.text_input[0].set_value('ycc00000001').run()
    assert len(app.dataframe[0].value) == 1
    app.selectbox(key='line_admin_target').select('U' + '1' * 32).run()
    assert app.button[-1].disabled
    app.checkbox(key='line_admin_confirm').check().run()
    app.button[-1].click().run()
    assert not app.exception and app.success
    assert 'ycc00000001' in app.success[0].value
    writes = [c for c in store.calls if c[0].endswith('admin-unbind')]
    assert len(writes) == 1 and writes[0][1]['confirm'] is True


def test_failed_directory_has_explicit_error_without_table(ui):
    app, store = ui
    store.failure = 503
    app.button[0].click().run()
    assert app.error and not app.dataframe and not app.exception


def test_stale_binding_reports_conflict_without_success(ui):
    app, store = ui
    app.selectbox(key='line_admin_target').select('U' + '1' * 32).run()
    app.checkbox(key='line_admin_confirm').check().run()
    store.failure = 409
    app.button[-1].click().run()
    assert any('綁定已變更' in warning.value for warning in app.warning)
    assert not app.success


def test_missing_store_never_requests_a_directory():
    app = AppTest.from_string('from nsysu.line_management import render\nrender(None)').run()
    assert app.error and not app.dataframe
