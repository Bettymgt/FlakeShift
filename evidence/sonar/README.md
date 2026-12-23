# SonarQube Cloud checks on main

The official [FlakeShift dashboard](https://sonarcloud.io/dashboard?id=Bettymgt_FlakeShift&branch=main) tracks the latest revision. No quality gate, threshold or issue status was changed. The JSON files preserve selected fields from GitHub's check-run API. The text files contain original excerpts from the named CI jobs.

| Revision | Result and action | Source |
| --- | --- | --- |
| 1d1dd45 | Baseline with no computed gate | [Cloud check](https://github.com/Bettymgt/FlakeShift/runs/158542038106) |
| 26f7808 | First pass with three issues still open | [Cloud check](https://github.com/Bettymgt/FlakeShift/runs/158545139567) |
| 3c35431 | Failed on the security rating of C. The required rating was A. | [Cloud check](https://github.com/Bettymgt/FlakeShift/runs/158631451725) |
| c8df1b9 | A read-only CI step exposed the three Python S8707 issue locations in the audit reader. | [CI log](https://github.com/Bettymgt/FlakeShift/actions/runs/51347055409/job/158632716709) · [excerpt](ci-before.txt) |
| 48b69e0 | The gate passed and the issue query for the same revision returned zero open issues. | [Cloud check](https://github.com/Bettymgt/FlakeShift/runs/158634713802) · [CI log](https://github.com/Bettymgt/FlakeShift/actions/runs/51347525388/job/158634328856) · [excerpt](ci-after.txt) |

The independent audit tool previously read a directory supplied on the command line. It now chooses an existing local run by name, checks the repository root, validates run IDs and refuses symbolic links. Five regression tests cover an allowed directory and rejected paths. The original run data still produce the exact published result. The application and agents were unchanged.

[Cloud automatic analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/automatic-analysis) does not import our local coverage. Cloud showed 0.0% coverage on new code. The local Community Build measurements and gate are separate from the event's Cloud verdict.
