"""Cover every Streamlit page run, including server-side network requests.

Only repository-owned JavaScript is executed; credentials and query values are
never interpolated into the client code or feedback markers.
"""
from contextlib import contextmanager
from contextvars import ContextVar
from threading import Lock
from time import time_ns

import streamlit as st
import streamlit.components.v1 as components

from .config import ROOT

_depth: ContextVar[int] = ContextVar('nsysu_feedback_depth', default=0)
_clock_lock = Lock()
_last_stamp = 0


def _stamp():
    global _last_stamp
    with _clock_lock:
        _last_stamp = max(time_ns(), _last_stamp + 1)
        return _last_stamp


@contextmanager
def page_request_feedback():
    if _depth.get():
        yield
        return
    token = _depth.set(1)
    try:
        script = (ROOT / 'frontend/web/page-feedback.js').read_text(encoding='utf-8')
        # The helper runs in a same-origin, zero-height component and installs
        # the portal in our own Streamlit document. It never reads app data.
        script = script.replace('})(window);', '})(window.parent);')
        components.html('<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>網頁請求狀態</title></head><body><!-- NSYSU page feedback host --><script>window.parent.NSYSUNativeFeedback=true;\n' +
                        script.replace('</script', '<\\/script') + '</script></body></html>', height=0, scrolling=False)
        marker = st.empty()
        marker.html(f'<span data-nsysu-feedback-stamp="{_stamp()}" data-nsysu-feedback-active="1" hidden></span>')
        try:
            yield
        finally:
            marker.html(f'<span data-nsysu-feedback-stamp="{_stamp()}" data-nsysu-feedback-active="0" hidden></span>')
    finally:
        _depth.reset(token)
