# FlakeShift · QA handoff for 23 December 2026

**Review the receipt wait.** The original checkout test sometimes read the total before the receipt appeared. FlakeShift verified a candidate in 67 of 69 investigations and held 2 for review. These counts describe repeated trials of one race in the isolated Night Roastery app. No fix was merged.

## Before and after

| Trial group | Measured result |
| --- | ---: |
| Original checkout, all cycles | 207 / 414 (50.0%) passed |
| Original, only cycles with accepted code | 201 / 402 (50.0%) passed |
| Candidate, same quantities and delays as the previous row | 402 / 402 (100.0%) passed |
| Candidate, including five extra delays per accepted change | 737 / 737 (100.0%) passed |
| One-euro overcharges caught by the amount assertion | 134 / 134 (100.0%) detected |

The first six trials use 0, 300, 0, 500, 0 and 700 ms of application latency. The candidate then faces 180, 380, 650, 850 ms and a fifth delay that varies across cycles. The two deliberately incorrect receipts use 0 and 350 ms. Their expected assertion failures count only as detections.

## Diagnosis and correction

In cycle 1, trial before-1, payment began at 397.6 ms on the browser clock. At 427.4 ms the expected total was 36 and the observed value was empty. The receipt arrived at 698.8 ms. Across the campaign, 207 of 207 baseline failures recorded an empty value and an assertion before the receipt.

Tirion replaced the synchronization marker with a wait for the receipt to become visible. The guard compares the whole file with two permitted spellings. The quantity, total and disabled-button assertions stay intact. The verifier rejects edits to the assertions, test selection and timeouts. Review the event that makes the receipt visible before applying the same idea elsewhere.

## Holds

- Cycle 24 — Tirion returned no allowed change. No candidate ran.
- Cycle 52 — Tirion returned no allowed change. No candidate ran.

## Continuous operation

- Paris start 2026-12-23T08:25:52.216+01:00. Paris end 2026-12-23T14:30:27.690+01:00.
- UTC start 2026-12-23T07:25:52.216Z. UTC end 2026-12-23T13:30:27.690Z. Wall duration 6:04:35.474. Monotonic duration 21875.473 seconds.
- One recorded boot on PID 16017, 364 heartbeats and a longest interval of 60.159 seconds between root events. No resume in this job.
- 345 distinct Omega agent results, 69 Tirion runtime sessions, 1,561 completed tool or trial operations and 1,285 checked Playwright archives. Each cycle includes five agent results, including cycles held for review.
- Source revision 197e48a65b65154387e004cb261d71d6beaf2dfd. The source manifest, console, root journal, cycle index and audit output accompany this report.

## Separate recovery exercise

The crash test on revision acb9099 sent SIGKILL to PID 13546. PID 14928 resumed at Diagnostician and exited with code 0. The digest of the original baseline stayed unchanged. The log contains 23 distinct completed operations, each recorded once. This test ran separately before the six-hour job.

## Limits and replay

Application delays are deliberate. The experiment measures one sample checkout and cannot estimate a production flake rate. Candidate correctness beyond this fixture needs human review. The logs are local records, without independent time attestation. Gate scope and results are documented separately.

From the matching source checkout with the full evidence ZIP unpacked, run `python3 docs/audit.py runs/night-20261223`. To inspect the first failure, run `npx playwright show-trace runs/night-20261223/1/before-1.zip` after installing the locked dependencies. Compare `after-1.zip` and `control-1.zip` in the same folder.
