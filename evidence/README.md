# Evidence index

- `tirion/` contains all 23 development prompts and their original stdout and stderr. These drafts include rejected answers. The repository history records the integrated code. Verify all 69 original files with `sha256sum -c evidence/tirion/manifest.sha256`. To preserve the hashes, whitespace in raw outputs is unchanged. See [the full session ledger](../docs/build.md).
- `crash/` contains the timed terminal recording of the separate recovery test on revision acb9099, the interrupted checkpoint, the step log and the resulting receipt. Verify with `sha256sum evidence/crash/baseline.json` and compare against `baselineSHA256`. On Linux, replay with `scriptreplay -T evidence/crash/crash1.time -O evidence/crash/crash1.log`. UTC times are original. The terminal includes the run on which a reporter wording issue was found. The later campaign revision limits model output to review priorities.
- The six-hour campaign runs from a separate ID and uses revision 197e48a. Never concatenate its logs with the crash test.

## Two investigations to inspect

- [Cycle 1](examples/1/QA.md) includes the [Tirion exchange](examples/1/tirion.json), [one-line patch](examples/1/candidate.diff), [Omega checkpoint](examples/1/checkpoint.json) and original browser traces. The QA report links to all 19 traces.
- [Cycle 24](examples/24/QA.md) shows a [rejected proposal](examples/24/patch.json). The model returned prose. The guard held it, so there is no candidate and no after score.
- These examples were copied from completed cycles of the continuous job. The accepted source change is shown as a unified diff. The full evidence archive includes the candidate file itself.

## Recheck a full evidence download

Unpack the original evidence archive beside the project files. Use Python 3.10 or later in the checkout root. The audit reads files only, runs without model access and exits with an error on inconsistent records.

```bash
python3 docs/audit.py runs/night-20261223
```

The audit checks the launch manifest against the checkout, duration on two clocks, one PID, the cycle cursor, completed operation names, five unique agent responses per cycle, Tirion session IDs, trace archives and browser messages. It compares all original and repaired trial inputs, verifies the exact source change and checks the injected prices against the assertion errors. The evidence supports a review of this machine's records. It has no third-party timestamp or external attestation.
