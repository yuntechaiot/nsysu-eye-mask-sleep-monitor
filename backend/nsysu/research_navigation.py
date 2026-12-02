"""Allowlisted non-credential page context from the embedded UI."""
from datetime import date
import re


def validated_route(values):
    result = {}
    for key in ('view', 'member', 'invite', 'date'):
        value = values.get(key)
        if isinstance(value, list):
            value = value[-1] if value else None
        if not isinstance(value, str):
            continue
        if key == 'view' and value in {'logout', 'dashboard', 'history', 'members', 'start', 'diary', 'submitted', 'workspace', 'qr', 'line-members'}:
            result[key] = value
        elif key == 'member' and re.fullmatch(r'ycc[0-9]{8}', value):
            result[key] = value
        elif key == 'invite' and re.fullmatch(r'[a-f0-9]{64}', value):
            result[key] = value
        elif key == 'date':
            try:
                if date.fromisoformat(value).isoformat() == value:
                    result[key] = value
            except ValueError:
                pass
    if 'member' not in result:
        result.pop('invite', None)
    return result
