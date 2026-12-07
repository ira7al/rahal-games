<!-- METADATA: {"source_path": "lib/engines/arcade.js", "source_sha": "db9bb8a022dfbd6bca916dccaba3f74c35bdc47e", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/engines/arcade.js",
  "source_hash": "85a4470fe3d4c842ac59ba23155520dd9d070fa31d37049c90d3c65f13b6ff15",
  "last_updated": "2026-12-07T16:23:34.655334+00:00",
  "git_sha": "db9bb8a022dfbd6bca916dccaba3f74c35bdc47e",
  "tokens_used": 2678,
  "complexity_score": 2,
  "estimated_review_time_minutes": 13,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../../README.md) > [lib](../README.md) > [engines](./README.md) > **arcade**

---

# arcade.js

> **File:** `lib/engines/arcade.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 13min](https://img.shields.io/badge/Review_Time-13min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements a set of utility definitions and payout/odds computations for an "arcade" set of game engines. It exports several module-level constant objects that describe different game types (crash, limbo, plinko, mines, tower, keno, bingo, scratch) and five functions (auto, target, minesMult, towerMult, total) that compute multipliers, targets, totals, or other numeric values used by those games. The module imports numeric helpers round6 and binom from a core utilities module for precise rounding and binomial calculations used in the computations.

The provided functions appear focused on computing game-specific numerical results: auto and target for deriving target values or automation-related outputs, minesMult and towerMult for computing multipliers specific to the Mines and Tower games, and total for aggregating or computing a game total. The constants provide structured parameters or configuration objects for each arcade-style game the engine supports.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `../core.js` | import { round6, binom } from '../core.js'; |

## 📁 Directory

This file is part of the **engines** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Exports only module-level functions and constants (no classes or methods).
- Imports numeric utility functions (round6, binom) from a core utilities module for precise calculations.
- Organizes per-game parameters as constant objects and exposes dedicated computation functions for game logic.

## Maintenance Notes

- Provide configuration objects for multiple arcade games via module constants: crash, limbo, plinko, mines, tower, keno, bingo, and scratch.
- Compute automated or derived numeric targets and values using the auto and target functions.
- Calculate game-specific multipliers for Mines and Tower gameplay through minesMult and towerMult.
- Aggregate or compute a game total value with the total function, using numeric helpers imported from core.js.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `crash` | — | `{…}` |
| `limbo` | — | `{…}` |
| `plinko` | — | `{…}` |
| `mines` | — | `{…}` |
| `tower` | — | `{…}` |
| `keno` | — | `{…}` |
| `bingo` | — | `{…}` |
| `scratch` | — | `{…}` |



---

## Functions and Classes


### auto

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def auto(opts && opts.autoCashout):
```

#### Description

Configures or runs an automatic cashout behavior for the arcade engine using the provided options.

It enables or controls auto-cashout functionality based on the options passed in.


opts is an options object where the key autoCashout (likely a boolean or numeric threshold) toggles or specifies the automatic cashout behavior; if autoCashout is truthy the function will perform or schedule auto-cashout according to that value.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `opts && opts.autoCashout` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### target

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def target(opts && opts.target):
```

#### Description

Function named target that operates on an options object and specifically uses the opts.target property; it provides behavior related to that target value within the arcade engine module.

It is intended to be called with an options object and will act based on the presence or value of opts.target.


Takes a single parameter which is an options object; the function reads and uses the opts.target property from that object to determine its behavior.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `opts && opts.target` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### minesMult

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def minesMult(mines, k):
```

#### Description

Compute the product of two inputs named mines and k, effectively scaling or multiplying the mines value by k.

This function performs a simple numerical multiplication operation between the two arguments.


Returns the numeric product of mines and k.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `mines` | `Unknown` | ✅ | — |
| `k` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### towerMult

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def towerMult(tiles, level):
```

#### Description

Calculate a tower damage (or effect) multiplier based on the provided tiles configuration and the tower's level.

The function uses the tiles and level inputs to determine and return the appropriate multiplicative factor for tower behavior.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tiles` | `Unknown` | ✅ | — |
| `level` | `Unknown` | ✅ | — |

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

Compute and return a total value derived from the two inputs a and s.

The function performs whatever combination or aggregation logic is appropriate for the arcade engine implementation to produce that total.


a and s are the two inputs used to compute the total; their precise types and semantic meanings are determined by the surrounding code, but they represent the values to be combined or evaluated.

Returns the computed total (a single value, typically numeric) resulting from processing a and s.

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
