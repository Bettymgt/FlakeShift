"""Read-only, independent evidence check. Run from the matching source checkout."""
from collections import Counter
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

EVENT_LOG = 'events.jsonl'
TRIAL_NAME = re.compile(r'(before|after|control)-\d+', re.ASCII)
RUN_ID = re.compile(r'[a-z\d][a-z\d-]{0,39}', re.ASCII)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def select_run(requested):
    """Choose an existing, unlinked campaign by name inside this checkout."""
    base = Path('runs')
    require(not base.is_symlink() and base.is_dir(), 'Missing or linked runs directory')
    for candidate in base.iterdir():
        if str(candidate) != requested or not RUN_ID.fullmatch(candidate.name):
            continue
        require(not candidate.is_symlink() and candidate.is_dir(), 'Invalid campaign directory')
        require(all(not path.is_symlink() for path in candidate.rglob('*')), 'Linked evidence')
        return candidate
    raise ValueError('Choose an existing runs/<id> under the project root')


def data(path):
    return json.loads(path.read_text())


def events(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def timestamp(entry):
    return datetime.fromisoformat(entry['at'].replace('Z', '+00:00'))


def trace_check(directory, trial):
    name = trial['name']
    require(TRIAL_NAME.fullmatch(name), 'Invalid trial name')
    require(trial == data(directory / (name + '.json')), 'Trial data mismatch ' + name)
    require(trial['trace'] == name + '.zip', 'Missing trace link ' + name)
    with zipfile.ZipFile(directory / trial['trace']) as archive:
        require(archive.testzip() is None, 'ZIP CRC mismatch ' + name)
        lines = archive.read('trace.trace').splitlines()
        console = [row['text'] for row in map(json.loads, lines) if row['type'] == 'console']
    require(console and console == trial['events'], 'Browser evidence mismatch ' + name)
    require(trial['passed'] == (not trial['error']), 'Inconsistent error ' + name)
    if trial['broken']:
        amount = trial['quantity'] * 12
        expected = f'Expected: "{amount}"\nReceived: "{amount + 1}"'
        detected = 'expect(received).toBe(expected)' in trial['error'] and expected in trial['error']
        require(trial['wrongAmount'] == detected, 'Control mismatch ' + name)
        require(any(s.endswith(f' for amount {amount + 1}') for s in console), 'No evidence of overcharge')


def verify_inputs(cycle, phase, trials, counts):
    profile = [0, 300, 0, 500, 0, 700]
    delays = {'before': profile, 'after': profile + [180, 380, 650, 850, 100 + (cycle * 37) % 800],
              'control': [0, 350]}[phase]
    require([t['delay'] for t in trials] == delays, 'Unexpected delay sequence ' + phase)
    for i, t in enumerate(trials):
        require(t['quantity'] == (cycle + i) % 5 + 1 and t['name'] == f'{phase}-{i}', 'Unexpected trial input')
        require(t['broken'] == (phase == 'control'), 'Mutation outside controls')
        if phase == 'after' and i < len(profile):
            counts['paired_after_passed'] += t['passed']
        if phase == 'before' and not t['passed']:
            events = t['events']
            if (len(events) == 3 and events[0].startswith('Payment attempt') and
                    events[1].startswith('Assertion failed') and events[2].startswith('Receipt generated')
                    and 'Received: ""' in t['error']):
                counts['empty_before_receipt'] += 1


def load_journal(directory, pid, agent_ids):
    journal = events(directory / EVENT_LOG)
    require(all(e['pid'] == pid and e['kind'] not in {'resume', 'error'} for e in journal), 'Interrupted cycle')
    saved = data(directory / 'checkpoint.json')
    require(saved['phase'] == 'finished', 'Incomplete cycle')
    phases = [e['step'] for e in journal if e.get('phase') == 'after_superstep']
    require(phases == list(range(11)), 'Missing or repeated Omega step')
    for role in ('investigator', 'diagnostician', 'repair', 'verifier', 'reporter'):
        node = saved['state']['nodes'][role]
        require(node['agentId'] == role and node['id'] not in agent_ids and node['content'], 'Missing or repeated agent result')
        agent_ids.add(node['id'])

    return journal


def check_cycle(directory, pid, counts, agent_ids, sessions):
    journal = load_journal(directory, pid, agent_ids)
    baseline = data(directory / 'baseline.json')
    patch = data(directory / 'patch.json')
    checks = data(directory / 'checks.json')
    report = data(directory / 'report.json')
    cycle = int(directory.name)
    verify_inputs(cycle, 'before', baseline['before'], counts)
    if patch['accepted']:
        verify_inputs(cycle, 'after', checks['after'], counts)
        verify_inputs(cycle, 'control', checks['control'], counts)
        counts['paired_trials'] += len(baseline['before'])
        counts['paired_before_passed'] += sum(t['passed'] for t in baseline['before'])
    else:
        require(not checks['after'] and not checks['control'] and not (directory / 'candidate.ts').exists(),
                'Rejected proposal executed')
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
    inputs = set()
    for line in (root / 'source.sha256').read_text().splitlines():
        digest, name = line.split('  ', 1)
        require(re.fullmatch(r'src/[a-z]+\.(?:ts|html)|package(?:-lock)?\.json|config/tirion-local\.toml', name),
                'Unexpected source name')
        inputs.add(name)
        require(hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, 'Different source ' + name)
    require(inputs == {str(f) for f in Path('src').iterdir() if f.is_file()} |
            {'package.json', 'package-lock.json', 'config/tirion-local.toml'}, 'Incomplete source manifest')
    log = events(root / EVENT_LOG)
    start, end = log[0], log[-1]
    require(start['kind'] == 'boot' and start['overnight'] and end['kind'] == 'end', 'Not a completed shift')
    require(sum(e['kind'] == 'boot' for e in log) == 1 and len({e['pid'] for e in log}) == 1, 'Multiple processes')
    gaps = [(timestamp(b) - timestamp(a)).total_seconds() for a, b in zip(log, log[1:])]
    require(min(gaps) >= 0, 'Non-monotone timestamps')
    duration = (timestamp(end) - timestamp(start)).total_seconds()
    require(duration >= 21600 and end['elapsedMs'] >= 21600000, 'Under six hours')
    cycles = [e['cycle'] for e in log if e['kind'] == 'cycle_complete']
    require(cycles == list(range(1, len(cycles)+1)) and cycles, 'Unexpected cycle list')
    require(data(root / 'cursor.json') == {'cycle': len(cycles)+1, 'done': True}, 'Missing completion marker')
    require({d.name for d in root.iterdir() if d.is_dir()} == set(map(str, cycles)), 'Unaccounted cycle')
    terminal = (root / 'console.log').read_text().splitlines()
    records = (root / EVENT_LOG).read_text().splitlines()
    record_set = set(records)
    require([line for line in terminal if line in record_set] == records, 'Console and root journal disagree')
    counts, ids, sessions = Counter(held=0, verified=0), set(), set()
    held = []
    for cycle in cycles:
        check_cycle(root / str(cycle), start['pid'], counts, ids, sessions)
        if not data(root / str(cycle) / 'report.json')['verified']:
            held.append(cycle)
    print(json.dumps(dict(start=start['at'], end=end['at'], pid=start['pid'], wallSeconds=duration,
        monotonicMs=end['elapsedMs'], longestGapSeconds=max(gaps), cycles=len(cycles),
        heartbeats=sum(e['kind'] == 'heartbeat' for e in log), agents=len(ids),
        tirionSessions=len(sessions), traces=counts['before']+counts['after']+counts['control'],
        heldCycles=held, **counts), indent=2))


if __name__ == '__main__':
    require(Path.cwd() == Path(__file__).resolve().parents[1], 'Run from the project root')
    require(len(sys.argv) == 2, 'Usage: python3 docs/audit.py runs/<id>')
    main(select_run(sys.argv[1]))
