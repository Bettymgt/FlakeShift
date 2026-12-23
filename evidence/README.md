# Evidence index

- `tirion/` contains the 23 initial development prompts and one follow-up audit prompt and their original stdout and stderr. These drafts include rejected answers. The repository history records the integrated code. Verify all 72 original files with `sha256sum -c evidence/tirion/manifest.sha256`. To preserve the hashes, whitespace in raw outputs is unchanged. See [the full session ledger](../docs/build.md).
- `crash/` contains the timed terminal recording of the separate recovery test on revision acb9099, the interrupted checkpoint, the step log and the resulting receipt. Verify with `sha256sum evidence/crash/baseline.json` and compare against `baselineSHA256`. On Linux, replay with `scriptreplay -T evidence/crash/crash1.time -O evidence/crash/crash1.log`. UTC times are original. The terminal includes the run on which a reporter wording issue was found. The later campaign revision limits model output to review priorities.
- The six-hour campaign runs from a separate ID and uses revision 197e48a. Never concatenate its logs with the crash test.

## Two investigations to inspect

- [Cycle 1](examples/1/QA.md) includes the [Tirion exchange](examples/1/tirion.json), [one-line patch](examples/1/candidate.diff), [Omega checkpoint](examples/1/checkpoint.json) and original browser traces. The QA report links to all 19 traces.
- [Cycle 24](examples/24/QA.md) shows a [rejected proposal](examples/24/patch.json). The model returned prose. The guard held it, so there is no candidate and no after score.
- These examples were copied from completed cycles of the continuous job. The accepted source change is shown as a unified diff. The full evidence archive includes the candidate file itself.

## Six-hour campaign

[QA report](shift/QA.md) · [Audit JSON](shift/audit.json) · [All cycle IDs](shift/cycles.csv) · [Launch](shift/launch.txt) · [Root journal](shift/events.jsonl) · [Full stdout and stderr](shift/console.log)

The three archives [1–23](shift/cycles-01-23.zip), [24–46](shift/cycles-24-46.zip) and [47–69](shift/cycles-47-69.zip) include the 3,264 evidence files from the original job. The first includes the shared root files. Only the ephemeral SQLite owner lock is omitted. Each ZIP can be opened separately.

## Check the downloaded evidence

Start from a fresh clone. The [original run log](../runs/night-20261223/events.jsonl) is tracked at the path used by the worker. Compare it to the archived log before extracting the rest of the run. Use Python 3.10 or later in the checkout root. The audit reads files only, runs without model access and exits with an error on inconsistent records.

```bash
(cd evidence/shift && sha256sum -c SHA256SUMS)
cmp runs/night-20261223/events.jsonl evidence/shift/events.jsonl
for archive in evidence/shift/cycles-*.zip; do unzip -nq "$archive"; done
sha256sum -c runs/night-20261223/source.sha256
python3 docs/audit.py runs/night-20261223 > runs/rechecked.json
diff -u evidence/shift/audit.json runs/rechecked.json
```

The audit checks the launch manifest against the checkout, duration on two clocks, one PID, the cycle cursor, completed operation names, five unique agent responses per cycle, Tirion session IDs, trace archives and browser messages. It compares all original and repaired trial inputs, verifies the exact source change and checks the injected prices against the assertion errors. The evidence supports a review of this machine's records. It has no third-party timestamp or external attestation.
