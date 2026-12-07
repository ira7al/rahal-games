<!-- METADATA: {"source_path": "lib/engines/dice.js", "source_sha": "5cb0cd4b42c1ec823535fa53fec7c557eefbc15a", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/engines/dice.js",
  "source_hash": "cf82327be4646ee5d041da3db97b33ce8acbfa4c80539761627c5c2e1ac2eac3",
  "last_updated": "2026-12-07T16:23:33.549053+00:00",
  "git_sha": "5cb0cd4b42c1ec823535fa53fec7c557eefbc15a",
  "tokens_used": 2492,
  "complexity_score": 1,
  "estimated_review_time_minutes": 7,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../../README.md) > [lib](../README.md) > [engines](./README.md) > **dice**

---

# dice.js

> **File:** `lib/engines/dice.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 7min](https://img.shields.io/badge/Review_Time-7min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements a small set of utility functions and constant configuration objects used for modeling simple random gaming engines. It exports six module-level constant objects (dice, craps, sicBo, coinflip, wheel, lottery) that encode parameters or payoff structures for different chance games, and four pure functions (target, roll, sum, total) that operate on numeric inputs to compute outcomes, aggregates, or probability-related measures. The file depends on a few numeric helpers (round2, round6, binom) from a core utilities module to perform rounding and combinatorial calculations where needed.

The overall shape of the module is functional: it provides reusable constants describing several games and small functions for computing roll results, sums, targets, and totals that the rest of the codebase can call to evaluate game outcomes or probabilities. The exported pieces are suitable for programmatic use when simulating or evaluating the simple gaming scenarios represented by the provided constants.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `../core.js` | import { round2, round6, binom } from '../core.js'; |

## 📁 Directory

This file is part of the **engines** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Functional, module-level exports (constants and pure functions) rather than classes or instances
- Uses small numeric helper utilities imported from a core module (round2, round6, binom)
- Encodes game specifications as simple plain objects for programmatic consumption

## Maintenance Notes

- Provide constant configuration objects for common chance games: dice, craps, sicBo, coinflip, wheel, and lottery.
- Implement target(value, goal) to compare or compute target-related outcomes used by game logic.
- Implement roll(...) to simulate or compute a single roll outcome according to provided parameters.
- Implement sum(...) and total(...) to produce aggregated or final numeric results (sums and totals) from roll outcomes or inputs.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `dice` | — | `{…}` |
| `craps` | — | `{…}` |
| `sicBo` | — | `{…}` |
| `coinflip` | — | `{…}` |
| `wheel` | — | `{…}` |
| `lottery` | — | `{…}` |



---

## Functions and Classes


### target

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def target(opts && opts.target):
```

#### Description

Extracts or resolves the target value supplied in an options object for the dice engine.

The function accesses the target property from the provided opts and uses it to determine the engine's target behavior.


Takes a single argument in the form opts && opts.target, meaning the function expects an options object and will read its target property to operate; no other parameters are required.

Returns the target value extracted from the options object (the exact type/value depends on how the calling code supplies opts.target).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `opts && opts.target` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### roll

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def roll(await rng.float()):
```

#### Description

Performs a dice roll using the provided random number generator callback.

It uses the async float-producing RNG to generate the random value(s) needed to compute and return the roll result.


The single parameter is an awaitable RNG function (await rng.float()) that, when awaited, yields a floating-point random number (typically in the 0..1 range) used as the source of randomness for the roll.

Returns the computed roll result (a numeric value representing the outcome of the dice roll) derived from the supplied RNG float.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `await rng.float()` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### sum

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def sum(a, b):
```

#### Description

Takes two inputs and returns their sum.

This function adds the values a and b together and yields the result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `a` | `Unknown` | ✅ | — |
| `b` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### total

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def total(a, s):
```

#### Description

Compute and return an overall total or aggregated result based on the inputs a and s.

The function likely combines or summarizes the provided arguments into a single numeric total.


Returns the computed total (presumably a number) that represents the aggregation or sum derived from the inputs a and s.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `a` | `Unknown` | ✅ | — |
| `s` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
