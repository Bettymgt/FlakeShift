# FlakeShift · QA handoff

**Candidate verified, pending human review**

Cycle 1 · 2026-12-23T07:29:06.323Z · No merge performed

## Measurements

- Before — 50.0% passed (3/6), 3 failed
- After — 100.0% passed (11/11), 0 failed
- Negative control — 2/2 one-euro overcharges caught by the amount assertion

## Failure timeline

[before-1](before-1.zip) · browser clock in milliseconds

    Payment attempt at 397.59999999962747
    Assertion failed at 427.3999999994412ms
    Receipt generated at 698.7999999998137 for amount 36

    expect(received).toBe(expected) // Object.is equality
    
    Expected: "36"
    Received: ""

## Omega Reporter · human review

Review the single receipt wait against the original test. Confirm the three assertions remain unchanged.

## Trial Details

| Trial Name | Trace ZIP | Delay (ms) | Quantity | Observed | Duration (ms) |
|------------|-----------|------------|----------|----------|---------------|
| before-0 | [before-0.zip](before-0.zip) | 0 | 2 | Pass | 821 |
| before-1 | [before-1.zip](before-1.zip) | 300 | 3 | Fail | 821 |
| before-2 | [before-2.zip](before-2.zip) | 0 | 4 | Pass | 492 |
| before-3 | [before-3.zip](before-3.zip) | 500 | 5 | Fail | 1403 |
| before-4 | [before-4.zip](before-4.zip) | 0 | 1 | Pass | 526 |
| before-5 | [before-5.zip](before-5.zip) | 700 | 2 | Fail | 1274 |
| after-0 | [after-0.zip](after-0.zip) | 0 | 2 | Pass | 898 |
| after-1 | [after-1.zip](after-1.zip) | 300 | 3 | Pass | 1057 |
| after-2 | [after-2.zip](after-2.zip) | 0 | 4 | Pass | 499 |
| after-3 | [after-3.zip](after-3.zip) | 500 | 5 | Pass | 1373 |
| after-4 | [after-4.zip](after-4.zip) | 0 | 1 | Pass | 756 |
| after-5 | [after-5.zip](after-5.zip) | 700 | 2 | Pass | 1285 |
| after-6 | [after-6.zip](after-6.zip) | 180 | 3 | Pass | 823 |
| after-7 | [after-7.zip](after-7.zip) | 380 | 4 | Pass | 1323 |
| after-8 | [after-8.zip](after-8.zip) | 650 | 5 | Pass | 1335 |
| after-9 | [after-9.zip](after-9.zip) | 850 | 1 | Pass | 1549 |
| after-10 | [after-10.zip](after-10.zip) | 137 | 2 | Pass | 1018 |
| control-0 | [control-0.zip](control-0.zip) | 0 | 2 | Fail | 817 |
| control-1 | [control-1.zip](control-1.zip) | 350 | 3 | Fail | 1063 |

---
Independent SonarQube Cloud Quality Gate verification required before merge.

[Review the candidate](./candidate.ts)
