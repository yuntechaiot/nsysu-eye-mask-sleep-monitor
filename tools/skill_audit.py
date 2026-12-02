"""Local skill audit ledger. Agent assertions are never platform attestations."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import uuid

STATUSES = {'NOT_INSTALLED', 'AVAILABLE', 'LOADED', 'RUNNING', 'APPLIED', 'VERIFIED', 'SKIPPED', 'FAILED'}


def now():
    return datetime.now(timezone.utc).isoformat()


def fingerprint(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf8')


def append(path, event):
    with path.open('a', encoding='utf8') as stream:
        stream.write(json.dumps(event, ensure_ascii=False) + '\n')


def scan(catalog, roots):
    """Catalog supplied by the host adapter/agent; file existence is not recognition."""
    found = {str(Path(s['path']).resolve()): dict(s, recognized=True) for s in catalog['skills']}
    for root in roots:
        for path in Path(root).glob('**/SKILL.md'):
            key = str(path.resolve())
            found.setdefault(key, dict(name=path.parent.name, path=key, recognized=False,
                                       source='filesystem discovery; host recognition unverified', version='unknown'))
    result = []
    for item in found.values():
        path = Path(item['path'])
        item['installed'] = path.is_file()
        item['status'] = 'AVAILABLE' if item['installed'] and item['recognized'] else 'NOT_INSTALLED' if not item['installed'] else 'SKIPPED'
        item['sha256'] = fingerprint(path) if item['installed'] else None
        item.setdefault('version', 'unknown (not declared; content hash is identity, not release version)')
        item.setdefault('source', 'unknown; do not infer an upstream release from a directory name')
        result.append(item)
    return result


def init(base, task, catalog, roots):
    base.mkdir(parents=True, exist_ok=True)
    run_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '-' + uuid.uuid4().hex[:10]
    run = base / 'runs' / run_id
    run.mkdir(parents=True, exist_ok=False)
    data = dict(run_id=run_id, task=task, created_at=now(), catalog_provenance=catalog.get('provenance', 'unspecified'),
                record_provenance='agent-authored local ledger; NOT a platform-native tool-call export',
                skills=scan(catalog, roots))
    write_json(run / 'run.json', data)
    append(run / 'skill_execution.jsonl', dict(run_id=run_id, recorded_at=now(), event='run_start',
                                             status='RUNNING', provenance=data['record_provenance']))
    return run


def event(run, stage, phase, skill, status, work, tools=None, artifacts=None, evidence=None, skill_path=None):
    if status not in STATUSES or phase not in ('start', 'end', 'decision'):
        raise ValueError('Invalid status or phase')
    data = json.loads((run / 'run.json').read_text(encoding='utf8'))
    matches = [s for s in data['skills'] if s['name'] == skill and
               (skill_path is None or Path(s['path']).resolve() == Path(skill_path).resolve())]
    if not matches:
        raise ValueError('Skill must be in this run inventory')
    if len(matches) != 1:
        raise ValueError('Ambiguous Skill name; supply --skill-path')
    selected = matches[0]
    if status in ('LOADED', 'RUNNING', 'APPLIED', 'VERIFIED') and not selected['installed']:
        raise ValueError('Missing SKILL.md cannot be applied')
    history = read_events(run)
    scoped = [e for e in history if e.get('skill_path') == selected['path']]
    loaded = any(e.get('status') == 'LOADED' for e in scoped)
    if status in ('APPLIED', 'VERIFIED') and not loaded:
        raise ValueError('Application requires an explicit current-run load record')
    if status in ('APPLIED', 'VERIFIED') and not artifacts:
        raise ValueError('Application requires a nonempty work product list')
    proofs = []
    for value in evidence or []:
        path = Path(value).resolve()
        if not path.is_file() or not path.stat().st_size:
            raise ValueError('Evidence must be an existing nonempty file')
        proofs.append(dict(path=str(path), sha256=fingerprint(path)))
    if status == 'VERIFIED' and not proofs:
        raise ValueError('VERIFIED requires checkable evidence, not just installation/read')
    if status in ('APPLIED', 'VERIFIED'):
        for artifact in artifacts:
            if not Path(artifact).is_file() or not Path(artifact).stat().st_size:
                raise ValueError('Work product is missing or empty')
    stage_events = [e for e in scoped if e.get('stage') == stage and e.get('phase') in ('start', 'end')]
    open_start = stage_events[-1] if stage_events and stage_events[-1]['phase'] == 'start' else None
    if phase == 'start' and open_start:
        raise ValueError('Stage already started; close it before retrying')
    if phase == 'end' and not open_start:
        raise ValueError('Stage end requires an existing stage start')
    stamp = now()
    value = dict(run_id=data['run_id'], recorded_at=stamp, stage=stage, phase=phase, skill=skill,
                 skill_path=selected['path'], skill_sha256=fingerprint(Path(selected['path'])) if selected['installed'] else None, status=status, work=work,
                 tools=tools or [], artifacts=artifacts or [], evidence=proofs,
                 started_at=stamp if phase == 'start' else open_start['started_at'] if open_start else None,
                 ended_at=stamp if phase == 'end' else None,
                 provenance='agent-authored; tools/commands are assertions; inspect linked outputs independently')
    append(run / 'skill_execution.jsonl', value)
    return value


def read_events(run):
    return [json.loads(line) for line in (run / 'skill_execution.jsonl').read_text(encoding='utf8').splitlines()]


def validate(run):
    events = read_events(run)
    issues = []
    for item in events:
        for proof in item.get('evidence', []):
            path = Path(proof['path'])
            if not path.is_file() or fingerprint(path) != proof['sha256']:
                issues.append('Missing/changed evidence: ' + str(path))
    opened = {}
    for item in events:
        key = (item.get('stage'), item.get('skill_path'))
        if item.get('phase') == 'start':
            opened[key] = True
        elif item.get('phase') == 'end':
            opened.pop(key, None)
    issues.extend('Unfinished stage: ' + str(key) for key in opened)
    return issues


def report(base, run):
    data = json.loads((run / 'run.json').read_text(encoding='utf8'))
    events = read_events(run)
    def cell(value):
        return str(value).replace('|', '\\|').replace('\n', ' ')
    lines = ['# Skills 使用報告', '', 'Run ID: ' + data['run_id'], '', 'Task: ' + data['task'], '',
             '**Provenance:** ' + data['record_provenance'], '',
             'Host catalog: ' + str(data['catalog_provenance']), '',
             'VERIFIED = linked evidence exists and is fingerprinted; not platform attestation or automatic proof of semantic correctness.', '',
             '| Skill | 來源 | 版本 | SKILL.md 路徑 | 執行階段 | 執行狀態 | 實際工作 | 執行證據 |',
             '|---|---|---|---|---|---|---|---|']
    for skill in data['skills']:
        used = [e for e in events if e.get('skill_path') == skill['path']]
        last = used[-1] if used else {}
        proofs = [p['path'] for e in used for p in e.get('evidence', [])]
        values = [skill['name'], skill['source'], skill['version'], skill['path'],
                  ', '.join(dict.fromkeys(e['stage'] for e in used)), last.get('status', skill['status']),
                  last.get('work', 'Inventory only; not applied'), '; '.join(dict.fromkeys(proofs))]
        lines.append('| ' + ' | '.join(map(cell, values)) + ' |')
    lines += ['', '## Failed attempts retained', '']
    failures = [e for e in events if e.get('status') == 'FAILED']
    lines += [f"- {e['stage']} / {e['skill']}: {e['work']}" for e in failures] or ['No FAILED events recorded. This does not establish unexecuted checks passed.']
    issues = validate(run)
    lines += ['', '## Integrity / completion check', '', *(issues or ['No missing/changed evidence or unfinished stages detected. Semantic and manual acceptance require separate review.'])]
    content = '\n'.join(lines) + '\n'
    (run / 'SKILL_USAGE_REPORT.md').write_text(content, encoding='utf8')
    # Latest pointers/reports may refresh; append-only global history and runs never get replaced.
    (base / 'SKILL_USAGE_REPORT.md').write_text(content, encoding='utf8')
    write_json(base / 'latest.json', dict(run_id=data['run_id'], run=str(run.resolve())))
    global_log = base / 'skill_execution.jsonl'
    published = {e['event_id'] for e in read_jsonl(global_log) if 'event_id' in e}
    for index, item in enumerate(events):
        identity = data['run_id'] + ':' + str(index)
        if identity not in published:
            append(global_log, dict(item, event_id=identity))
    return run / 'SKILL_USAGE_REPORT.md'


def read_jsonl(path):
    return [json.loads(line) for line in path.read_text(encoding='utf8').splitlines()] if path.exists() else []


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', type=Path, default=Path('artifacts/skill-usage'))
    sub = parser.add_subparsers(dest='command', required=True)
    create = sub.add_parser('init')
    create.add_argument('--task', required=True)
    create.add_argument('--catalog', type=Path, required=True)
    create.add_argument('--root', type=Path, action='append', default=[])
    log = sub.add_parser('event')
    log.add_argument('--run', type=Path, required=True)
    for name in ('stage', 'phase', 'skill', 'status', 'work'):
        log.add_argument('--' + name, required=True)
    log.add_argument('--skill-path')
    for name in ('tool', 'artifact', 'evidence'):
        log.add_argument('--' + name, action='append', default=[])
    for name in ('report', 'validate'):
        command = sub.add_parser(name)
        command.add_argument('--run', type=Path, required=True)
    args = parser.parse_args()
    if args.command == 'init':
        print(init(args.base, args.task, json.loads(args.catalog.read_text(encoding='utf8')), args.root))
    elif args.command == 'event':
        event(args.run, args.stage, args.phase, args.skill, args.status, args.work, args.tool, args.artifact, args.evidence, args.skill_path)
    elif args.command == 'report':
        print(report(args.base, args.run))
    else:
        issues = validate(args.run)
        print(json.dumps(issues, ensure_ascii=False))
        raise SystemExit(bool(issues))


if __name__ == '__main__':
    main()
