"""Synthetic directory for the explicitly isolated Streamlit acceptance app."""
from datetime import datetime

from flask import jsonify, request

from nsysu.sleep import TZ


def attach(app, service):
    with service.state.connect() as db:
        db.executescript('''create table if not exists preview_line_members(
            line_user text primary key,nickname text,member text unique,bound_at text,binding_active integer);
            create table if not exists preview_line_admin_audit(actor text,member text,at text);''')
        for index, name, member, active in [(1, '合成會員 A', 'ycc00000001', 1), (2, '合成會員 B', 'ycc00000002', 1),
                                             (3, '合成會員 C', None, None), (4, None, 'ycc00000003', 0)]:
            db.execute('insert or ignore into preview_line_members values(?,?,?,?,?)',
                       ('U' + str(index) * 32, name, member, '2026-11-19T08:00:00+08:00' if member else None, active))

    @app.post('/acceptance/supabase/functions/v1/nsysu-line/<action>')
    def line_management(action):
        token = request.headers.get('Authorization', '').removeprefix('Bearer ')
        with service.state.connect() as db:
            session = db.execute('select * from acceptance_sessions where token=? and active=1', (token,)).fetchone()
            if not session or session['expires'] <= datetime.now(TZ).timestamp():
                return jsonify(error='Synthetic staff session required'), 401
            if action == 'admin-members':
                rows = []
                for record in db.execute('select * from preview_line_members order by line_user'):
                    row = dict(record)
                    row.update(friend_active=True, binding_active=bool(row['binding_active']) if row['member'] else None,
                               account_active=bool(row['member']), reminder_start='2026-11-20' if row['member'] else None,
                               line_reference=row['line_user'][:5] + '…' + row['line_user'][-4:])
                    rows.append(row)
                return jsonify(members=rows, checked_at=datetime.now(TZ).isoformat())
            if action == 'admin-unbind':
                data = request.get_json(silent=True) or {}
                if data.get('confirm') is not True:
                    return jsonify(error='Confirmation required'), 400
                row = db.execute('select * from preview_line_members where line_user=?', (data.get('line_user'),)).fetchone()
                if not row or not row['member'] or row['member'] != data.get('member') or row['bound_at'] != data.get('bound_at'):
                    return jsonify(error='Binding changed'), 409
                db.execute('insert into preview_line_admin_audit values(?,?,?)',
                           ('synthetic-staff', row['member'], datetime.now(TZ).isoformat()))
                db.execute('update preview_line_members set member=null,bound_at=null,binding_active=null where line_user=?', (row['line_user'],))
                return jsonify(status='unbound', member=row['member'])
        return jsonify(error='Not found'), 404
