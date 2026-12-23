# FlakeShift

Investigate an intermittent Playwright checkout, ask Tirion for a one-line repair, then try to break that repair before a human reviews it. Everything runs on one machine. No process commits a fix or sends the report anywhere.

[Verified repair](evidence/examples/1/QA.md) · [Rejected proposal](evidence/examples/24/QA.md) · [Tirion sessions](docs/build.md) · [Recovery proof](evidence/crash/recovery.json)

[SonarQube Cloud · main](https://sonarcloud.io/dashboard?id=Bettymgt_FlakeShift&branch=main) · [Analysis history](https://github.com/Bettymgt/FlakeShift/commits/main/)

## The six-hour run

[Watch the 2:53 demo](https://raw.githubusercontent.com/Bettymgt/FlakeShift/main/docs/FlakeShift.mp4) · [Script](docs/demo.md) · [QA handoff](evidence/shift/QA.md) · [Timestamped log](runs/night-20261223/events.jsonl) · [Audit](evidence/shift/audit.json)

On December 23, 2026, one Omega worker ran for **6 h 04 min 35 s**, from 07:25:52 to 13:30:27 UTC. It completed 69 investigations of the same checkout race. The guard held two proposals. Across the 67 accepted candidates, the same 402 inputs passed 201 times before the change and 402 times after. All 134 injected overcharges triggered the amount assertion.

The [evidence index](evidence/README.md) includes all 1,285 Playwright traces, the CLI responses and a replay command. The source manifest matches revision `197e48a`. Later commits document and verify that run. The independent audit only needs Python 3.10+ and the local evidence. GitHub Actions also replays the audit and runs the TypeScript checks and Python safety tests on every push to main.

## What fails

Night Roastery is an original sample checkout. A bag costs €12. When the receipt is already available, clicking Pay fills the total immediately. Otherwise the application completes the payment asynchronously. The same test reads the total immediately after the click. It can read an empty string while the transaction is still pending.

The lab varies application latency deliberately and runs real Chromium assertions. It exercises a known race in one sample application. It does not discover arbitrary test suites or estimate the failure rate in production.

## Run locally

Use Linux, Node 24.10 or later in the 24.x line, npm and Chromium. The tested toolchain is Node 24.22.3, Playwright 1.66.1, Tirion 0.6.0.998 and Omega 1.9.0. Set up [local inference and Tirion](docs/local-model.md) first for any command that invokes the agents. The unit tests and type checker need no model. Python 3.10+ is needed for evidence verification and its five path tests.

```bash
npm ci
npm run check
npm test
python3 -m unittest discover -s test -p '*_test.py'

# Choose an installed Chromium, or leave CHROMIUM_PATH unset and run
# npx playwright install chromium
export CHROMIUM_PATH=/usr/bin/chromium
export TIRION_HOME="$PWD/.local/home/.tirion"
export TIRION_OFFLINE=1
export PATH="$PWD/.local/bin:$PATH"

# One complete investigation
npm start -- example
cat runs/example/1/QA.md
npx playwright show-trace runs/example/1/before-1.zip

# Separate destructive test on its own newly spawned child only
npm run crash

# Unattended campaign in the foreground on a machine that stays awake
npm start -- overnight --shift
```

Run from the checkout root. Choose a new lowercase ID for a fresh job. Reuse an ID and the same mode to resume. A finished job exits without replaying it. Use a dedicated checkout and trusted run directories. Keep the model and the CLI available, allow several minutes per cycle and avoid parallel jobs against the same CPU server.

## Five Omega agents

[The graph](src/graph.ts) uses the real Future AGI `AgentWorkflowRunner` with five `agentStep` calls to local Qwen3.5-4B. Four deterministic tools handle browser execution, constrain file changes, measure outcomes and render the report. Model output never decides the pass count.

| Agent | Evidence and decision |
| --- | --- |
| Investigator | Compares six runs at 0, 300, 0, 500, 0 and 700 ms of application latency. A mix of outcomes is required for repair. |
| Diagnostician | Compares the payment, assertion and receipt events on the browser clock. Raw Playwright trace ZIPs allow independent inspection. |
| Repair | Advises a headless, offline Tirion session. Tirion proposes a receipt readiness wait. Only the exact allowed change can become a candidate. |
| Verifier | Reviews checks from eleven runs of the candidate and two negative controls. Each control adds one euro and must fail specifically on the expected and observed amounts. |
| Reporter | Prioritizes a human review step. The renderer uses measured values and links each trial to its trace. Raw model responses remain in the checkpoint for audit. |

Each cycle starts from the original checkout and varies quantity and one latency. This is a repeated stress campaign against a fixed regression. The original source stays unchanged. The guard allows replacing exactly one marker in [checkout.ts](src/checkout.ts) with a visibility wait, explicit or default. Any other difference blocks execution, including a removed assertion, skip, retry, added sleep or timeout increase. A held candidate is never counted as a fix. Check `checks.json` for the verdict even after a successful workflow exit.

## Crash and duration evidence

- `npm run crash` kills the first worker with SIGKILL after the Investigator checkpoint, then starts another process with the same ID. It verifies the resume node, original baseline digest, unique completed operations and negative controls. Inspect `runs/crash-*/recovery.json` and `at-interruption.json`.
- Omega saves checkpoints after supersteps and journals tool calls. Each cycle also caches each completed browser trial and tool result by name with flushed files and atomic replacement. A SQLite exclusive lock prevents concurrent writers. In-flight work may run again if it was never persisted. Keep the same code and evidence across resume. This is process recovery on a local disk, not a distributed transaction.
- The six-hour flag runs full cycles back to back. It measures elapsed time using a monotonic clock and finishes the current cycle after six hours. Restarting resumes work but resets the continuous-duration clock. Never run the crash test on the qualifying job.
- Read `runs/<id>/events.jsonl` for boot, minute heartbeats, cycle completion and end. Each numbered folder holds the step journal, checkpoint, trial JSON and ZIPs, Tirion request and response, candidate when accepted, and QA report. A process ID and ordered timestamps help audit continuity. They cannot independently prove absence of all human input.
- `npm run coverage` collects unit coverage. Follow with `npm run coverage:crash` to add the real recovery test to the same coverage directory. The killed worker cannot flush V8 coverage. Browser-side JavaScript runs outside Node coverage.

## Quality and AI disclosure

The public repository is bound to the SonarQube Cloud project `Bettymgt_FlakeShift`. Check the gate on `main` and compare the latest analyzed commit with the repository. The [first analysis](https://github.com/Bettymgt/FlakeShift/runs/158542038106) was a baseline with no gate verdict. A later check failed on three unsafe file reads in the audit tool. We fixed the paths, added five tests and [verified the unchanged gate](evidence/sonar/README.md) with no issues remaining.

The Cloud project uses [automatic analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/automatic-analysis). That mode does not import LCOV data. Coverage from the local test runs is separate. For a local server with a pre-created project, export the server URL and analysis token via `SONAR_HOST_URL` and `SONAR_TOKEN`, then run `npm run sonar -- -Dsonar.projectKey=flakeshift -Dsonar.qualitygate.wait=true`. Keep secrets out of the checkout. A passing local analysis does not establish a Cloud result.

**Tirion** was the primary coding agent. It planned the approach and generated module drafts, the Omega graph, browser sample, repair and verification logic, persistence, reports, tests and a SonarQube fix. We used its headless Build sessions with a local model and reviewed the returned code before integrating it. Tirion is also called for every eligible runtime repair. **Qwen3.5-4B** runs locally via llama.cpp for both Tirion and Omega. **OpenAI Codex** supported setup, specifications, integration, corrections to generated code, testing, independent evidence verification, security fixes to the audit reader, CI, video preparation and documentation. No paid inference API was used.

See the [build record](docs/build.md) and [demo script](docs/demo.md). The MIT license covers the original project code. External tools, dependencies and model weights retain their own licenses.
