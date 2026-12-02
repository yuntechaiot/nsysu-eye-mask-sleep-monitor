"""Server requests always release the UI guard, even on errors and nested pages."""
import re

import pytest

from nsysu import request_feedback as feedback


def test_native_page_feedback_is_nested_and_clears_after_failure(monkeypatch):
    scripts, markers = [], []
    class Marker:
        def html(self, value):
            markers.append(value)
    monkeypatch.setattr(feedback.components, 'html', lambda code, **kwargs: scripts.append((code, kwargs)))
    monkeypatch.setattr(feedback.st, 'empty', Marker)
    with pytest.raises(RuntimeError):
        with feedback.page_request_feedback():
            assert 'data-nsysu-feedback-active="1"' in markers[-1]
            with feedback.page_request_feedback():
                assert len(scripts) == 1
                raise RuntimeError('SYNTHETIC_UPSTREAM_FAILURE')
    assert 'data-nsysu-feedback-active="0"' in markers[-1]
    assert len(markers) == 2
    stamps = [int(re.search(r'stamp="(\d+)"', value).group(1)) for value in markers]
    assert stamps[1] > stamps[0]
    assert scripts[0][1] == {'height': 0, 'scrolling': False}
    with feedback.page_request_feedback():
        pass
    assert len(scripts) == 2 and len(markers) == 4
