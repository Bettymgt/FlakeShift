# FlakeShift · three-minute demo script

Use actual recordings, with clearly labeled time cuts. The following cut leaves 25 seconds of margin. Never claim Cloud qualification from a local result. Check the closing evidence against the current links before submitting.

| Time | Show | Narration |
| --- | --- | --- |
| 0:00–0:13 | Night Roastery, before trace | A customer buys three bags. Our test sometimes reads an empty total before the receipt arrives. FlakeShift investigates that race and checks whether a repair still catches a real billing bug. |
| 0:13–0:33 | Tirion Build session and graph excerpt | We used Tirion with a free local Qwen model to draft the Omega workflow, its tools and tests. Here is the original Build session. We reviewed the output, corrected SDK calls and used Tirion again to address two Sonar findings. |
| 0:33–0:50 | Actual Omega checkpoints | Investigator compares outcomes across six browser trials. Diagnostician reads the ordering of payment, failed assertion and eventual receipt. On this run, three trials failed. |
| 0:50–1:09 | Tirion response, one-line diff | Repair passes its advice to Tirion. The only permitted change waits for the receipt. Any change to the expected amount, a skip, added sleep or timeout extension fails the code guard. |
| 1:09–1:29 | Candidate and negative control evidence | Verifier repeats the test eleven times. All pass here. Then the application charges one euro too much. Both controls fail at the amount assertion. Those are two detections, not two fixes. |
| 1:29–1:56 | Actual SIGKILL and restart recording | In a separate job we kill the worker after Investigator finishes. The PID changes. Omega loads its saved checkpoint and starts with Diagnostician. The original measurements have the same digest, and each completed operation appears just once. |
| 1:56–2:14 | Campaign log and held cycle | This is the real unattended run. Compare its start and end times. The Reporter also shows exceptions. In cycle 24 the model returned prose. The guard held it for review and credited no repair. |
| 2:14–2:35 | SonarQube gate and QA handoff | Here is the scope of the quality check and the result for this revision. The handoff links the patch and browser traces. A human can inspect the evidence before any merge. |

## Recording references

- Show the original CLI evidence in `evidence/tirion/` and the session ledger in `docs/build.md`.
- Open the actual run directory, inspect the first QA report, then run `diff -u src/checkout.ts runs/night-20261223/1/candidate.ts`. Exit code 1 means there is a diff.
- Use `npm run crash` on a separate ID. The integration test records the received signal, different process IDs, and a digest check. Long inference waits may be cut only when the time jump is clear.
- Point to `events.jsonl`, the independent audit and the actual SonarQube project. Do not put credentials, account settings or unrelated repositories on screen.
