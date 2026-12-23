# FlakeShift · QA handoff

**Hold for investigation**

Cycle 24 · 2026-12-23T08:36:18.855Z · No merge performed

## Measurements

- Before — 50.0% passed (3/6), 3 failed
- After — no approved change to run
- Negative control — not run

## Failure timeline

[before-1](before-1.zip) · browser clock in milliseconds

    Payment attempt at 445.80000000074506
    Assertion failed at 469.90000000037253ms
    Receipt generated at 746.6000000014901 for amount 12

    expect(received).toBe(expected) // Object.is equality
    
    Expected: "12"
    Received: ""

## Omega Reporter · human review

Inspect the overcharge controls. Both must fail on the total amount.

## Trial Details

| Trial Name | Trace ZIP | Delay (ms) | Quantity | Observed | Duration (ms) |
|------------|-----------|------------|----------|----------|---------------|
| before-0 | [before-0.zip](before-0.zip) | 0 | 5 | Pass | 642 |
| before-1 | [before-1.zip](before-1.zip) | 300 | 1 | Fail | 865 |
| before-2 | [before-2.zip](before-2.zip) | 0 | 2 | Pass | 492 |
| before-3 | [before-3.zip](before-3.zip) | 500 | 3 | Fail | 1333 |
| before-4 | [before-4.zip](before-4.zip) | 0 | 4 | Pass | 536 |
| before-5 | [before-5.zip](before-5.zip) | 700 | 5 | Fail | 1323 |

---
Independent SonarQube Cloud Quality Gate verification required before merge.
