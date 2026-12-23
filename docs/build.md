# How FlakeShift was built

The initial plan, code and tests were drafted with Tirion 0.6.0.998 in offline Build mode. The primary authoring interface was the CLI's direct answer. Codex supplied detailed interfaces, saved the returned source after review, corrected mistakes and tested the integration. No permissions were given to a model to execute arbitrary shell commands. Tirion could not directly read or write project files in these sessions. The generated source and the final commits therefore differ.

The first store response contained a task list. The initial launcher and browser fixture mixed incompatible APIs. We discarded those versions and requested smaller functions. Corrections included awaiting web assertions, using context tracing, removing extra browser launches, replacing a non-exclusive lock with SQLite, persisting progress atomically and validating the negative controls. The original reporter also confused trial counts with assertion counts. The final renderer gets numbers from observed trials and limits the model to prioritizing a review step.

The first local SonarQube analysis identified two S6551 findings in tool handoffs. We passed both to Tirion, which proposed the string validator used in the tools module. Reviewer validation is still required. No gate settings were changed.

## Session ledger

The UTC times and IDs below come from the local CLI's `tirion sessions show <id> --json` output. The digest column identifies the original standard output before formatting or corrections. It is the first 16 hexadecimal characters of SHA-256. These sessions include rejected drafts. Runtime calls appear separately in each cycle's `tirion.json`.

| Task | Start UTC on Dec 23 2026 | End UTC | Session | Output digest |
| --- | --- | --- | --- | --- |
| plan | 05:40:01 | 05:43:54 | `sess_044594a74476f367` | `47b1da69e608791c` |
| package | 05:43:54 | 05:47:36 | `sess_a3fca9d55faa1692` | `1766ebd25eb53243` |
| graph | 05:43:55 | 05:53:06 | `sess_cf16a614f575b900` | `6a74645ebaa909b2` |
| store | 05:47:40 | 05:54:54 | `sess_1ad8364f219ed2bb` | `bcb3bfc72dc8d83a` |
| tsconfig | 05:53:07 | 05:57:40 | `sess_1b95b846de4976d3` | `3139db746b6ec52d` |
| main | 05:54:54 | 06:03:36 | `sess_08560e0ff3be1944` | `46e566d1a8af0701` |
| persistence | 05:57:41 | 06:10:13 | `sess_452141b8085c880a` | `f8e5ce51ee531608` |
| sample | 06:03:37 | 06:13:32 | `sess_a65f5efc93b50f7f` | `c580621b68ba9fba` |
| cycle | 06:10:17 | 06:16:16 | `sess_6c9c704683c2879b` | `4ce7938d1df1bb7a` |
| checkout | 06:13:33 | 06:18:36 | `sess_d73f1f17baf7f9a9` | `8f7de7f266a1eaeb` |
| shift | 06:16:16 | 06:21:17 | `sess_9d4ba13b1ff851ac` | `3d708668eca65770` |
| trials | 06:18:36 | 06:26:39 | `sess_104275a1d59df78b` | `e90f806f2b897d6f` |
| html | 06:21:22 | 06:31:43 | `sess_a63188714d0e6eea` | `54fecb501830b120` |
| repair | 06:26:39 | 06:38:28 | `sess_1a488cccb419e6cd` | `9364180bd577f9a2` |
| dom | 06:31:43 | 06:41:17 | `sess_7ac027c0dc69a0ce` | `776b649715281c2e` |
| tools | 06:38:28 | 06:47:45 | `sess_df103912c4191552` | `531af0801ddbc65c` |
| lock | 06:41:17 | 06:49:29 | `sess_91f62afc51215189` | `73cc9dcc0374fe9c` |
| report | 06:47:46 | 06:56:50 | `sess_ed178c798c642049` | `9dec344e86df4c64` |
| verify | 06:51:05 | 06:59:47 | `sess_881e036bc3640cc3` | `6b830cd6fc916c65` |
| tests | 06:56:51 | 07:06:06 | `sess_12e7e1f188ca8400` | `4e9684690abd89f8` |
| collect | 06:59:48 | 07:08:26 | `sess_0bc8c45b0b3ae96f` | `901fb68b68ae1b28` |
| crash | 07:00:36 | 07:15:34 | `sess_c93f3a03ebbe88f2` | `9e5e49acc6c2e911` |
| sonar | 07:15:35 | 07:19:20 | `sess_73c12a205fed8385` | `ddc0115f47007011` |


## Follow-up audit

After the continuous run, a broader local scan identified three maintenance issues in the independent Python verifier. In Build session `sess_fb44521a5331da81` (13:30:42–13:39:54 UTC), Tirion [returned a task list](../evidence/tirion/audit.out) and produced no source. This attempt is recorded separately from the 23 initial sessions. Codex factored the journal checks into a helper, used one constant for its path and made the digit class concise with ASCII semantics. Rechecking the downloaded archives yielded the original audit byte for byte. The runtime and its recorded source manifest stayed unchanged.

## Reproducing the authoring method

Use a fresh prompt that describes the module and its typed interfaces. The command writes the answer to standard output. Review it before saving code. Sessions are local to the authoring machine. No public model endpoint or secret is required.

```bash
TIRION_OFFLINE=1 tirion --mode build --access manual --no-subagents \
  --deny-tool '*' --max-model-requests 1 --max-output-tokens 2300 \
  --no-memory-auto-save --timeout 1200 --prompt "$(cat task.txt)"
```

The token budget varied by task. Runtime repair uses the same restricted mode and a much smaller output budget. Both the raw answer and the visible diff should be reviewed. A completed session only establishes that Tirion returned an answer.
