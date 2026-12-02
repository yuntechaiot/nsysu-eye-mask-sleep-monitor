"""單一 Streamlit 網址：保留最新日誌 HTML 與研究 Dashboard。"""
import json
import hashlib
import re
from urllib.parse import urlencode

from .config import ROOT, public_url
from .store import settings


def app_url():
    import streamlit as st
    try:
        current = st.context.url
    except (AttributeError, RuntimeError):
        current = None
    return public_url(current)


def public_config(base):
    url, key = settings()
    from .reminder_routes import public_line_info
    return {'line': public_line_info(), 'supabase_url': url, 'publishable_key': key, 'timezone': 'Asia/Taipei',
            'staff_auth_url': url + '/functions/v1/nsysu-staff-auth',
            'participant_entry_url': url + '/functions/v1/nsysu-line/diary-access',
            'diary_url': base, 'dashboard_url': base + ('&' if '?' in base else '?') + 'view=dashboard'}


def diary_document(config, query=None):
    """只嵌入版本控制內的固定 HTML／assets；動態資料以安全 JSON 序列化。"""
    query = query or {}
    allowed = {}
    member = str(query.get('member', '')).strip().lower()
    if member:
        if not re.fullmatch(r'ycc[0-9]{8}', member):
            raise ValueError('無效的研究帳號連結，請從官方 LINE 重新開啟個人日誌。')
        allowed['member'] = member
    invite = str(query.get('invite', ''))
    if invite:
        if not member or not re.fullmatch(r'[a-f0-9]{64}', invite):
            raise ValueError('無效的填寫連結，請從官方 LINE 重新開啟完整個人日誌連結。')
        allowed['invite'] = invite
    view = query.get('view')
    if view in {'history', 'members', 'start', 'diary', 'submitted', 'workspace', 'qr'}:
        allowed['view'] = view
    if query.get('auth_return') == '1':
        allowed['auth_return'] = '1'
    target = str(query.get('date', ''))
    if target:
        from datetime import date
        try:
            if date.fromisoformat(target).isoformat() != target:
                raise ValueError
        except ValueError:
            raise ValueError('日誌日期格式不正確，請從官方 LINE 重新開啟個人日誌連結。') from None
        allowed['date'] = target
    html = (ROOT / 'frontend/source/睡眠日誌表單.html').read_text(encoding='utf-8')
    html = re.sub(r'<script src="/web/[^\"]+" defer></script>', '', html)
    css = '\n'.join((ROOT / 'frontend/web' / name).read_text(encoding='utf-8')
                    for name in ['app.css', 'apple.css', 'responsive.css', 'research-entry.css', 'academic-research.css'])
    html = html.replace('<link rel="stylesheet" href="/web/app.css">', '<style>' + css + '</style>')
    html = html.replace('<link rel="stylesheet" href="/web/apple.css">', '')
    html = html.replace('<link rel="stylesheet" href="/web/responsive.css">', '')
    html = html.replace('<link rel="stylesheet" href="/web/research-entry.css">', '')
    html = html.replace('<link rel="stylesheet" href="/web/academic-research.css">', '')
    boot = json.dumps({'config': config, 'initial_query': urlencode(allowed)}, ensure_ascii=False)
    boot = boot.replace('&', '\\u0026').replace('<', '\\u003c').replace('>', '\\u003e')
    scripts = ['<script>window.NSYSU_EMBED=' + boot + ';</script>']
    for name in ['core.js', 'cloud-transport.js', 'page-feedback.js', 'request-status.js', 'qrcode.min.js', 'participants.js', 'invitations.js', 'management.js', 'history.js', 'diary.js', 'apple-motion.js', 'mobile-ui.js', 'workspace.js', 'participant-entry.js', 'embed-layout.js', 'bootstrap.js']:
        code = (ROOT / 'frontend/web' / name).read_text(encoding='utf-8')
        scripts.append('<script>' + code.replace('</script', '<\\/script') + '</script>')
    return html.replace('</body>', '\n'.join(scripts) + '</body>')


def main():
    import streamlit as st
    from .request_feedback import page_request_feedback
    st.set_page_config(page_title='nsysu-eye-mask-sleep-monitor', page_icon='🌙', layout='wide')
    with page_request_feedback():
        _render()


def _render():
    import streamlit as st
    import streamlit.components.v1 as components
    st.session_state['_nsysu_cloud'] = True
    if st.query_params.get('view') == 'line':
        from .cloud_line_page import main as binding
        binding()
        return
    view = st.query_params.get('view')
    if view == 'logout':
        from .dashboard_flow import clear_workspace, Store
        saved = st.session_state.pop('supabase_session', None)
        st.session_state.pop('platform_token', None)
        clear_workspace()
        if saved:
            try:
                Store(saved['access_token']).request('POST', '/auth/v1/logout?scope=local')
            except Exception:
                pass
        st.query_params.clear()
        st.rerun()
    protected = view in {'dashboard', 'workspace', 'history', 'members', 'qr', 'line-members'}
    if protected and (view in {'dashboard', 'workspace', 'line-members'} or not st.session_state.get('supabase_session')):
        from .dashboard_flow import main as dashboard
        dashboard(configure_page=False)
        return
    if protected:
        from .dashboard_flow import research_store
        try:
            research_store()  # Verify current server-side authorization before any directory/management UI.
        except PermissionError:
            st.rerun()
        except Exception:
            st.error('暫時無法確認研究權限，請稍後重新整理。')
            return
    try:
        config = public_config(app_url())
        if protected:
            config['runtime_session'] = st.session_state['supabase_session']
        document = diary_document(config, st.query_params.to_dict())
    except ValueError as error:
        st.error(str(error))
        st.info('請從官方 LINE 的個人日誌連結開啟。')
        st.link_button('返回官方 LINE', 'https://line.me/R/ti/p/%40823bciot')
        return
    st.markdown('''<style>
    .stApp{background:#f5f5f7}
    .block-container{padding:3.5rem 0 0;max-width:1120px}
    [data-testid="stHeader"]{background:rgba(245,245,247,.9)}
    [data-testid="stIFrame"]{border:0;display:block}
    @media(max-width:767px){
      [data-testid="stHeader"]{min-height:calc(3.5rem + env(safe-area-inset-top,0px));padding-top:env(safe-area-inset-top,0px)}
      .block-container{padding:calc(4rem + env(safe-area-inset-top,0px)) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)!important;min-width:0}
      [data-testid="stMainBlockContainer"]>[data-testid="stVerticalBlock"]{gap:0}
    }
    </style>''', unsafe_allow_html=True)
    # A bidirectional component reports content height and non-credential routes.
    # Streamlit owns the URL and sole page scroll; no fixed-height inner scroller.
    render = components.declare_component('nsysu_research_page', path=str(ROOT / 'frontend/streamlit_shell'))
    sources = [ROOT / 'frontend/source/睡眠日誌表單.html', *sorted((ROOT / 'frontend/web').glob('*.js')), *sorted((ROOT / 'frontend/web').glob('*.css'))]
    revision = hashlib.sha256(json.dumps(config, sort_keys=True).encode() + b''.join(p.read_bytes() for p in sources)).hexdigest()
    value = render(document=document, query=urlencode(st.query_params.to_dict()), revision=revision,
                   handled_event=st.session_state.get('_research_route_event'), key='research_page', default=None)
    if isinstance(value, dict) and value.get('id') != st.session_state.get('_research_route_event'):
        from urllib.parse import parse_qs
        from .research_navigation import validated_route
        query = validated_route(parse_qs(str(value.get('query', '')), keep_blank_values=True))
        st.session_state['_research_route_event'] = value.get('id')
        if query != st.query_params.to_dict():
            st.query_params.from_dict(query)
            st.rerun()
