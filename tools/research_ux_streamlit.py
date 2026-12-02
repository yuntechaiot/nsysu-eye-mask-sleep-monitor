"""The production Streamlit entry with explicit local provider substitution."""
import os
from pathlib import Path
import sys
from time import sleep

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
if os.environ.get('NSYSU_ACCEPTANCE_MODE') != '1':
    raise RuntimeError('Explicit isolation is required')
import streamlit as st
import requests
from urllib.parse import urlsplit
from nsysu import cloud, dashboard_flow as flow
from nsysu.acceptance_adapter import AcceptanceStore
from nsysu.store import StoreError, diary_email

st.secrets = {}  # Never load a production credential from local Streamlit secrets.
if not hasattr(requests.sessions.Session, '_nsysu_offline_request'):
    original_request = requests.sessions.Session.request
    def local_request(self, method, url, *args, _original=original_request, **kwargs):
        if urlsplit(str(url)).hostname not in ('127.0.0.1', 'localhost'):
            raise RuntimeError('External requests are disabled in isolated preview')
        sleep(min(5, max(0, float(os.environ.get('NSYSU_PREVIEW_DELAY', '0')))))
        return _original(self, method, url, *args, **kwargs)
    requests.sessions.Session._nsysu_offline_request = original_request
    requests.sessions.Session.request = local_request
flow.Store = AcceptanceStore
flow.login = lambda account, password: AcceptanceStore().request('POST', '/auth/v1/token?grant_type=password', {'email': diary_email(account), 'password': password})


def isolated_platform(*args, **kwargs):
    raise StoreError(503)


flow.platform_session = isolated_platform
flow.Platform = isolated_platform


def config(base):
    return {'supabase_url': os.environ['NSYSU_ACCEPTANCE_API'], 'publishable_key': 'sb_publishable_SYNTHETIC',
            'diary_url': base, 'dashboard_url': base + '?view=dashboard', 'timezone': 'Asia/Taipei', 'simulated': True}


cloud.public_config = config
st.session_state['_research_isolated'] = True
cloud.main()
