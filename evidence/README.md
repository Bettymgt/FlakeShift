# Evidence index

- `tirion/` contains five sample development prompts and their original stdout and stderr. These are drafts, not the integrated code. To preserve the hashes, whitespace in raw outputs is unchanged. See [the full session ledger](../docs/build.md).
- `crash/` contains the timed terminal recording of the separate recovery test on revision acb9099, the interrupted checkpoint, the step log and the resulting receipt. Verify with `sha256sum evidence/crash/baseline.json` and compare against `baselineSHA256`. On Linux, replay with `scriptreplay -T evidence/crash/crash1.time -O evidence/crash/crash1.log`. UTC times are original. The terminal includes the run on which a reporter wording issue was found. The later campaign revision limits model output to review priorities.
- The six-hour campaign runs from a separate ID and uses revision 197e48a. Never concatenate its logs with the crash test.
