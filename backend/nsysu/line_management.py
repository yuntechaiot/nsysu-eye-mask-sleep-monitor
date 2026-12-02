"""Staff-only LINE directory and confirmed, version-checked binding release."""
from datetime import datetime

import streamlit as st

from .sleep import TZ
from .store import StoreError

PREFIX = '/functions/v1/nsysu-line/'


def state(row):
    if not row.get('member'):
        return '未綁定'
    return '已綁定' if row.get('binding_active') and row.get('account_active') else '綁定停用'


def label(row):
    return (row.get('nickname') or '暱稱暫無法取得') + ' · ' + row['member'] + ' · ' + row['line_reference']


def render(store):
    st.subheader('LINE 綁定管理')
    st.write('查看官方 LINE 會員對應的 Docter+ 帳號，必要時由管理者解除綁定。')
    st.caption('解除後停止這次綁定的後續提醒、保留已填日誌，Docter+ 帳號即可重新綁定。已送達的訊息無法收回。')
    if store is None:
        st.error('請先以管理者帳號登入。')
        return
    notice = st.session_state.pop('line_admin_notice', None)
    if notice:
        st.success(notice)
    if st.button('重新整理 LINE 名單'):
        st.session_state.pop('line_admin_directory', None)
        st.session_state.pop('line_admin_confirm', None)
    try:
        if 'line_admin_directory' not in st.session_state:
            with st.spinner('正在讀取 LINE 綁定與暱稱，請稍候…'):
                data = store.request('POST', PREFIX + 'admin-members', {})
                if not isinstance(data, dict) or not isinstance(data.get('members'), list):
                    raise ValueError('Invalid directory')
                st.session_state.line_admin_directory = data
        data = st.session_state.line_admin_directory
    except Exception as error:
        st.error('管理者登入已失效或沒有權限，請重新登入。' if isinstance(error, StoreError) and error.status in (401, 403)
                 else 'LINE 名單暫時無法讀取，請稍後按「重新整理 LINE 名單」。')
        return
    rows = data['members']
    checked = datetime.fromisoformat(data['checked_at'].replace('Z', '+00:00')).astimezone(TZ)
    st.caption(f"上次更新：{checked:%Y/%m/%d %H:%M:%S}（台灣時間） · 共 {len(rows)} 位 · 已綁定 {sum(state(r) == '已綁定' for r in rows)} 位 · 未綁定 {sum(state(r) == '未綁定' for r in rows)} 位")
    search = st.text_input('搜尋 LINE 暱稱或 Docter+ 帳號', key='line_admin_search').strip().casefold()
    status = st.selectbox('綁定狀態', ['全部', '已綁定', '未綁定', '綁定停用'], key='line_admin_filter')
    visible = [r for r in rows if (status == '全部' or state(r) == status)
               and (not search or search in ((r.get('nickname') or '') + ' ' + (r.get('member') or '')).casefold())]
    if not visible:
        st.info('目前沒有符合條件的 LINE 會員。' if rows else '目前尚無 LINE 會員紀錄。')
        return
    st.dataframe([{'LINE 暱稱': r.get('nickname') or '暱稱暫無法取得', 'Docter+ 帳號': r.get('member') or '—',
                   '綁定狀態': state(r), 'LINE 識別碼（末碼供同名辨識）': r['line_reference']} for r in visible],
                 hide_index=True, use_container_width=True)
    st.caption('暱稱由 LINE 查詢；若暫時無法取得，仍可依帳號及識別碼核對。名單顯示上次更新結果，可隨時重新整理。')
    bound = {r['line_user']: r for r in visible if r.get('member')}
    if not bound:
        return
    st.markdown('#### 強制解除綁定')
    selected = st.selectbox('選擇要解除的 LINE 會員', list(bound), index=None,
                            placeholder='請選擇會員並核對 Docter+ 帳號', format_func=lambda key: label(bound[key]), key='line_admin_target')
    if not selected:
        return
    row = bound[selected]
    version = (selected, row['member'], row['bound_at'])
    if st.session_state.get('line_admin_confirmation_version') != version:
        st.session_state.line_admin_confirmation_version = version
        st.session_state.pop('line_admin_confirm', None)
    st.warning(f"即將解除「{row.get('nickname') or row['line_reference']}」與 {row['member']} 的綁定。此操作會釋放帳號供重新綁定，並留下管理者操作紀錄。")
    confirmed = st.checkbox('我已核對 LINE 會員與 Docter+ 帳號，確認解除這筆綁定', key='line_admin_confirm')
    if st.button('確認強制解除綁定', disabled=not confirmed, type='primary'):
        try:
            with st.spinner('正在解除綁定並停止後續提醒…'):
                store.request('POST', PREFIX + 'admin-unbind', {'line_user': selected, 'member': row['member'],
                              'bound_at': row['bound_at'], 'confirm': True})
            st.session_state.line_admin_notice = f"已解除 {row['member']} 的 LINE 綁定，後續提醒已停止；現在可重新綁定。"
            for key in ('line_admin_directory', 'line_admin_confirmation_version'):
                st.session_state.pop(key, None)
            st.rerun()
        except StoreError as error:
            if error.status == 409:
                st.session_state.pop('line_admin_directory', None)
                st.session_state.pop('line_admin_confirmation_version', None)
                st.warning('綁定已變更，本次未解除。請重新整理名單並重新核對。')
            else:
                st.error('登入已失效或無管理權限，請重新登入。' if error.status in (401, 403)
                         else '解除綁定未確認完成，請重新整理名單核對狀態後再試。')
        except Exception:
            st.error('解除綁定未確認完成，請重新整理名單核對狀態後再試。')
