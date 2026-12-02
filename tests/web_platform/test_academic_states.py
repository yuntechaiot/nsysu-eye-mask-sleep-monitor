"""Research presentation distinguishes provenance and acquisition failure."""
from streamlit.testing.v1 import AppTest


def test_ppg_variability_summary_does_not_claim_ecg_hrv():
    app = AppTest.from_string('''
from nsysu.dashboard_summary import metric_card
metric_card([dict(metric='SDNN',value=42,unit='ms',source='SYNTHETIC',
 signal_type='PPG',device_external_id='SYNTHETIC_DEVICE',algorithm_version='synthetic-v2',
 measured_at='2026-12-01T07:00:00+08:00')], 'SDNN', 'HRV', 'signal-test')
''').run()
    assert not app.exception
    assert 'PRV' in app.metric[0].label and 'HRV' not in app.metric[0].label
    assert app.metric[0].value == '42 ms'
    assert any('synthetic-v2' in item.value for item in app.caption)


def test_failed_sources_are_not_reported_as_complete_zero_or_empty():
    app = AppTest.from_string('''
from nsysu.dashboard_summary import overview_view
overview_view([], [], [], dict(statuses=dict(sleep=dict(state='error'))))
''').run()
    assert not app.exception
    assert all(item.value == '—' for item in app.metric)
    assert any('不能據此判定總筆數' in item.value for item in app.caption)
    assert not any('所選期間無手錶睡眠紀錄' in item.value for item in app.caption)
    assert all('未完整取得' in item.value for item in app.info)
