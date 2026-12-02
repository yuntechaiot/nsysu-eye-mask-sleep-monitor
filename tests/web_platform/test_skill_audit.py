import importlib.util
from pathlib import Path

import pytest

spec = importlib.util.spec_from_file_location('skill_audit', Path(__file__).parents[2] / 'tools/skill_audit.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


@pytest.fixture
def run(tmp_path):
    skill = tmp_path / 'sample/SKILL.md'
    skill.parent.mkdir()
    skill.write_text('---\nname: sample\ndescription: Synthetic test\n---\n')
    catalog = dict(provenance='synthetic test, not native', skills=[dict(name='sample', path=str(skill))])
    base = tmp_path / 'audit'
    return base, audit.init(base, 'isolated test', catalog, []), catalog


def test_separate_runs_and_idempotent_append_preserve_history(run):
    base, first, catalog = run
    audit.event(first, '01', 'start', 'sample', 'RUNNING', 'work')
    audit.event(first, '01', 'end', 'sample', 'SKIPPED', 'not applicable')
    audit.report(base, first)
    before = (base / 'skill_execution.jsonl').read_bytes()
    audit.report(base, first)
    assert (base / 'skill_execution.jsonl').read_bytes() == before
    second = audit.init(base, 'second task', catalog, [])
    audit.report(base, second)
    assert first != second and (first / 'SKILL_USAGE_REPORT.md').is_file()
    assert (base / 'skill_execution.jsonl').read_bytes().startswith(before)


def test_cannot_verify_installation_read_or_empty_products(run, tmp_path):
    _, folder, _ = run
    with pytest.raises(ValueError):
        audit.event(folder, '01', 'decision', 'sample', 'VERIFIED', 'false claim')
    audit.event(folder, '01', 'decision', 'sample', 'LOADED', 'read')
    with pytest.raises(ValueError):
        audit.event(folder, '01', 'decision', 'sample', 'VERIFIED', 'read only', artifacts=[str(tmp_path / 'missing')])


def test_evidence_mutation_and_unclosed_stage_are_detected(run, tmp_path):
    _, folder, _ = run
    proof = tmp_path / 'test-output.txt'
    proof.write_text('1 real synthetic check passed')
    audit.event(folder, '01', 'decision', 'sample', 'LOADED', 'read')
    audit.event(folder, '01', 'start', 'sample', 'RUNNING', 'work')
    assert audit.validate(folder)
    audit.event(folder, '01', 'end', 'sample', 'VERIFIED', 'implemented', artifacts=[str(proof)], evidence=[str(proof)])
    assert audit.validate(folder) == []
    proof.write_text('changed')
    assert 'changed evidence' in audit.validate(folder)[0]


def test_discovery_does_not_claim_host_recognition(run, tmp_path):
    _, _, catalog = run
    other = tmp_path / 'other/SKILL.md'
    other.parent.mkdir()
    other.write_text('different installed file')
    rows = audit.scan(catalog, [tmp_path / 'other'])
    discovered = next(r for r in rows if not r['recognized'])
    assert discovered['installed'] and discovered['status'] == 'SKIPPED'
    assert discovered['version'].startswith('unknown')


def test_duplicate_names_require_path_and_do_not_share_load_or_report(run, tmp_path):
    base, _, catalog = run
    other = tmp_path / 'second/SKILL.md'
    other.parent.mkdir()
    other.write_text('another skill with same name')
    catalog['skills'].append(dict(name='sample', path=str(other)))
    folder = audit.init(base, 'duplicates', catalog, [])
    with pytest.raises(ValueError, match='Ambiguous'):
        audit.event(folder, '01', 'decision', 'sample', 'LOADED', 'read')
    first_path = catalog['skills'][0]['path']
    audit.event(folder, '01', 'decision', 'sample', 'LOADED', 'first read', skill_path=first_path)
    with pytest.raises(ValueError, match='load record'):
        audit.event(folder, '01', 'decision', 'sample', 'APPLIED', 'cross identity',
                    artifacts=[str(other)], skill_path=str(other))
    report = audit.report(base, folder).read_text(encoding='utf8')
    second_row = next(line for line in report.splitlines() if str(other) in line)
    assert 'AVAILABLE' in second_row and 'first read' not in second_row


def test_stage_end_cannot_reuse_closed_start(run):
    _, folder, _ = run
    audit.event(folder, '01', 'start', 'sample', 'RUNNING', 'begin')
    with pytest.raises(ValueError, match='already started'):
        audit.event(folder, '01', 'start', 'sample', 'RUNNING', 'duplicate')
    audit.event(folder, '01', 'end', 'sample', 'SKIPPED', 'closed')
    with pytest.raises(ValueError, match='existing stage start'):
        audit.event(folder, '01', 'end', 'sample', 'SKIPPED', 'duplicate end')


def test_report_keeps_failed_attempt_after_successful_retry(run, tmp_path):
    base, folder, _ = run
    product = tmp_path / 'result.txt'
    product.write_text('isolated regression output')
    audit.event(folder, '01', 'decision', 'sample', 'LOADED', 'read')
    audit.event(folder, '01', 'start', 'sample', 'RUNNING', 'attempt')
    audit.event(folder, '01', 'end', 'sample', 'FAILED', 'first attempt failed')
    audit.event(folder, '02', 'start', 'sample', 'RUNNING', 'retry')
    audit.event(folder, '02', 'end', 'sample', 'VERIFIED', 'retry passed',
                artifacts=[str(product)], evidence=[str(product)])
    report = audit.report(base, folder).read_text(encoding='utf8')
    assert 'VERIFIED' in report and 'first attempt failed' in report


def test_absent_catalog_skill_cannot_be_loaded(run, tmp_path):
    base, _, _ = run
    catalog = dict(provenance='synthetic missing fixture', skills=[dict(name='missing', path=str(tmp_path / 'absent/SKILL.md'))])
    folder = audit.init(base, 'absent skill', catalog, [])
    assert 'NOT_INSTALLED' in audit.report(base, folder).read_text(encoding='utf8')
    with pytest.raises(ValueError, match='Missing SKILL.md'):
        audit.event(folder, '01', 'decision', 'missing', 'LOADED', 'false read')
