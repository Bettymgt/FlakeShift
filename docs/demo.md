# FlakeShift · demo script

The English captions carry the story in this silent 2 min 53 s video. The time cuts are labeled. All times inside the evidence use UTC. Each row gives the on-screen sequence and optional narration.

| Time | Show | Caption or narration |
| --- | --- | --- |
| 0:00–0:09 | The receipt arrived too late | Three bags cost €36. The test read an empty total before the receipt appeared. Watch the receipt arrive after the assertion. |
| 0:09–0:18 | Building FlakeShift with Tirion | Tirion was our primary coding agent. We ran its Build mode on a local Qwen model. Codex helped with integration, corrections and testing. |
| 0:18–0:26 | The request and the CLI result | We asked Tirion for TypeScript source. Tool access was disabled. We reviewed its returned code and saved it manually. |
| 0:26–0:36 | From a Build response to an Omega graph | Tirion drafted five agent steps and four tools. We corrected the SDK types and checked the graph before executing it. |
| 0:36–0:50 | Watch the checkpoints advance | Omega records each step. Five agents interpret the evidence. Four tools run the trials, constrain the patch and write the handoff. |
| 0:50–0:59 | What happened in the browser? | The same test passed three times and failed three times. The Diagnostician compared events on the browser clock. |
| 0:59–1:10 | Tirion proposed one line | Wait for the receipt. The guard blocks all other edits, including removed assertions, skipped tests and timeout changes. |
| 1:10–1:20 | Can the test still catch an overcharge? | Eleven repaired trials passed. Then we charged one euro too much. Both negative controls failed on the amount as intended. |
| 1:20–1:28 | A separate job, stopped mid-flight | We killed the real worker after Investigator finished. The last durable checkpoint named Diagnostician as the next agent. |
| 1:28–1:40 | Omega resumed at Diagnostician | The new process loaded the saved checkpoint. It completed the diagnosis without replaying the baseline or Investigator. |
| 1:40–1:48 | One baseline, two process IDs | The integration test checked the original baseline digest and found 23 distinct completed operations, each recorded once. |
| 1:48–1:56 | When Tirion returned prose | The guard held cycles 24 and 52. Neither ran a candidate. The final count excludes both from verified repairs. |
| 1:56–2:04 | Two findings, one validation function | SonarQube flagged unsafe conversion of agent messages. Tirion proposed a strict string check. We applied it to both handoffs. |
| 2:04–2:14 | Six hours on one Omega worker | One PID ran for 6 h 04 min 35 s. Both clocks exceeded six hours. We found no restart and checked all 364 heartbeats. |
| 2:14–2:24 | A stress test of one checkout race | The same checkout race went from 201 to 402 passes in 402 matched trials. All 134 overcharges were detected. |
| 2:24–2:34 | A later check caught unsafe file access | Cloud flagged three file reads. We confined the audit to local runs, rejected symbolic links and added five tests. |
| 2:34–2:44 | Quality Gate passed on main | The unchanged gate passed. No issues remained open. Automatic analysis does not import the separate local coverage measurements. |
| 2:44–2:53 | A reviewer gets the evidence | The reviewer gets the candidate, measurements, negative controls and Playwright traces. FlakeShift never merges a change automatically. |

## Source material

- The opening and negative-control clips use the recorded Playwright screencast frames in [cycle 1](../evidence/examples/1/QA.md), slowed tenfold and held at the end.
- [Tirion Build session](../evidence/tirion/graph.err), [prompt](../evidence/tirion/graph.prompt) and [original answer](../evidence/tirion/graph.out). The [session ledger](build.md) documents how we integrated the drafts.
- The [Omega checkpoint timeline](../evidence/examples/1/events.jsonl) groups close events and speeds up the wait for inference. The node answers come from the corresponding checkpoint.
- The process interruption uses the [original terminal recording](../evidence/crash/crash1.log) and its [timing file](../evidence/crash/crash1.time). The interruption plays at normal speed and the restart at five times speed. To repeat on a new run, use `npm run crash`.
- The [unattended log](../evidence/shift/events.jsonl) and [QA report](../evidence/shift/QA.md) refer to a different process than the recovery test.
- The video shows the [Cloud failure](https://github.com/Bettymgt/FlakeShift/runs/158631451725) and the [passing check after the fix](https://github.com/Bettymgt/FlakeShift/runs/158634713802). The [project dashboard](https://sonarcloud.io/dashboard?id=Bettymgt_FlakeShift&branch=main) tracks later revisions.
