"""Read-only, independent evidence check. Run from the matching source checkout."""
from collections import Counter
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def data(path):
    return json.loads(path.read_text())


def events(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def timestamp(entry):
    return datetime.fromisoformat(entry['at'].replace('Z', '+00:00'))


def trace_check(directory, trial):
    name = trial['name']
    require(trial == data(directory / (name + '.json')), 'Trial data mismatch ' + name)
    require(trial['trace'] == name + '.zip', 'Missing trace link ' + name)
    with zipfile.ZipFile(directory / trial['trace']) as archive:
        require(archive.testzip() is None, 'ZIP CRC mismatch ' + name)
        lines = archive.read('trace.trace').splitlines()
        console = [row['text'] for row in map(json.loads, lines) if row['type'] == 'console']
    require(console and console == trial['events'], 'Browser evidence mismatch ' + name)
    require(trial['passed'] == (not trial['error']), 'Inconsistent error ' + name)


def check_cycle(directory, pid, counts, agent_ids, sessions):
    journal = events(directory / 'events.jsonl')
    require(all(e['pid'] == pid and e['kind'] not in {'resume', 'error'} for e in journal), 'Interrupted cycle')
    saved = data(directory / 'checkpoint.json')
    require(saved['phase'] == 'finished', 'Incomplete cycle')
    phases = [e['step'] for e in journal if e.get('phase') == 'after_superstep']
    require(phases == list(range(11)), 'Missing or repeated Omega step')
    for role in ('investigator', 'diagnostician', 'repair', 'verifier', 'reporter'):
        node = saved['state']['nodes'][role]
        require(node['agentId'] == role and node['id'] not in agent_ids and node['content'], 'Missing or repeated agent result')
        agent_ids.add(node['id'])

    baseline = data(directory / 'baseline.json')
    patch = data(directory / 'patch.json')
    checks = data(directory / 'checks.json')
    report = data(directory / 'report.json')
    require((directory / 'QA.md').is_file(), 'Missing report')
    trials = baseline['before'] + checks['after'] + checks['control']
    expected = ['baseline', 'patch', 'checks', 'report'] + [t['name'] for t in trials]
    completed = [e['name'] for e in journal if e['kind'] == 'done']
    require(len(set(expected)) == len(expected) and sorted(expected) == sorted(completed), 'Missing or duplicate work')
    require(Counter(e['name'] for e in journal if e['kind'] == 'start') == Counter(completed), 'Unpaired operation')
    for trial in trials:
        trace_check(directory, trial)
    for phase, group in [('before', baseline['before']), ('after', checks['after']), ('control', checks['control'])]:
        counts[phase] += len(group)
        counts[phase + '_passed'] += sum(t['passed'] for t in group)
    counts['operations'] += len(completed)
    counts['detections'] += sum(t['wrongAmount'] and not t['passed'] for t in checks['control'])
    require(len(baseline['before']) == 6, 'Baseline length')
    mixed = {t['passed'] for t in baseline['before']} == {True, False}
    require(mixed == baseline['mixed'], 'Incorrect baseline verdict')
    counts['mixed'] += mixed
    if mixed:
        cli = data(directory / 'tirion.json')
        session = re.search(r'tirion: session (sess_[a-z0-9]+)', cli['stderr'])
        require(session and session[1] not in sessions and 'tirion: completed' in cli['stderr'], 'Tirion session missing or reused')
        sessions.add(session[1])
    if patch['accepted']:
        require(mixed, 'Non-mixed repair')
        original = Path('src/checkout.ts').read_text()
        proposed = (directory / 'candidate.ts').read_text()
        options = ["await page.locator('#receipt').waitFor();", "await page.locator('#receipt').waitFor({ state: 'visible' });"]
        require(original.count('// SYNC_POINT') == 1 and any(
            original.replace('// SYNC_POINT', line) == proposed and line in cli['stdout'] for line in options
        ), 'Unexpected code change')
        counts['accepted'] += 1
    verified = patch['accepted'] and len(checks['after']) == 11 and all(
        t['passed'] for t in checks['after']
    ) and len(checks['control']) == 2 and all(
        t['broken'] and t['wrongAmount'] and not t['passed'] for t in checks['control']
    )
    require(verified == checks['verified'] == report['verified'], 'Inconsistent verdict')
    counts['verified'] += verified
    if not verified:
        counts['held'] += 1


def main(root):
    for line in (root / 'source.sha256').read_text().splitlines():
        digest, name = line.split('  ', 1)
        require(hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, 'Different source ' + name)
    log = events(root / 'events.jsonl')
    start, end = log[0], log[-1]
    require(start['kind'] == 'boot' and start['overnight'] and end['kind'] == 'end', 'Not a completed shift')
    require(sum(e['kind'] == 'boot' for e in log) == 1 and len({e['pid'] for e in log}) == 1, 'Multiple processes')
    gaps = [(timestamp(b) - timestamp(a)).total_seconds() for a, b in zip(log, log[1:])]
    require(min(gaps) >= 0, 'Non-monotone timestamps')
    duration = (timestamp(end) - timestamp(start)).total_seconds()
    require(duration >= 21600 and end['elapsedMs'] >= 21600000, 'Under six hours')
    cycles = [e['cycle'] for e in log if e['kind'] == 'cycle_complete']
    require(cycles == list(range(1, len(cycles)+1)) and cycles, 'Unexpected cycle list')
    counts, ids, sessions = Counter(), set(), set()
    for cycle in cycles:
        check_cycle(root / str(cycle), start['pid'], counts, ids, sessions)
    print(json.dumps(dict(start=start['at'], end=end['at'], pid=start['pid'], wallSeconds=duration,
        monotonicMs=end['elapsedMs'], longestGapSeconds=max(gaps), cycles=len(cycles),
        heartbeats=sum(e['kind'] == 'heartbeat' for e in log), agents=len(ids),
        tirionSessions=len(sessions), traces=counts['before']+counts['after']+counts['control'],
        **counts), indent=2))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
