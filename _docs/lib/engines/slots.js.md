<!-- METADATA: {"source_path": "lib/engines/slots.js", "source_sha": "80a37fd11e72d343ea8bd5df7b00be643072a90a", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/engines/slots.js",
  "source_hash": "35cd3352d5cb245f0ab33c9e66e493c3ac7d43cf7bbfdd9329ea37f99ef6f598",
  "last_updated": "2026-12-07T16:23:48.538791+00:00",
  "git_sha": "80a37fd11e72d343ea8bd5df7b00be643072a90a",
  "tokens_used": 3895,
  "complexity_score": 1,
  "estimated_review_time_minutes": 7,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../../README.md) > [lib](../README.md) > [engines](./README.md) > **slots**

---

# slots.js

> **File:** `lib/engines/slots.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 7min](https://img.shields.io/badge/Review_Time-7min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module provides utility routines and constant data for slot and roulette game engines. It exposes a collection of functions for computing expected values and return-to-player metrics for slot configurations (slotLineEV, slotRTP), for normalising paytables or pay values (normaliseSlotPay), and for constructing or interpreting slot symbol arrangements and grids (sym, grid, seq). It also contains roulette-specific utilities and data: two wheel orders for European and American roulette (WHEEL_EURO, WHEEL_AMERICAN), a colorOf helper to determine pocket colour, a roulette object, and a rouletteWins function to evaluate roulette outcomes. A small numeric helper (round6) is imported and used for deterministic rounding of computed results.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `../core.js` | import { round6 } from '../core.js'; |

## 📁 Directory

This file is part of the **engines** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Module-level pure functions that operate on numeric and data inputs (no classes).
- A small set of exported constants representing configuration data (wheel orders, slots).
- Use of a shared numeric rounding helper (round6) for stable numeric results.

## Maintenance Notes

- Calculate single-line expected value and overall RTP for slot machines using slotLineEV and slotRTP.
- Normalise slot pay definitions into a consistent format with normaliseSlotPay.
- Create and manipulate slot symbols, sequences and grids with sym, seq, and grid utilities.
- Provide roulette wheel orders and helpers (WHEEL_EURO, WHEEL_AMERICAN, colorOf, roulette) and evaluate wins with rouletteWins.
- Expose constant slot configuration data via the slots object for use by the engine functions.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `slots` | — | `{…}` |
| `WHEEL_EURO` | — | `[0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, …]` |
| `WHEEL_AMERICAN` | — | `[0, 28, 9, 14, 18, 7, 12, 3, 26, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, …]` |
| `colorOf` | — | `n => n === 0 \|\| n === '00' ? 'green' : RED.has(n) ? 'red' : 'black'` |
| `roulette` | — | `{…}` |



---

## Functions and Classes


### slotLineEV

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def slotLineEV(pay, strips, wild, lineRows):
```

#### Description

Computes the expected value (EV) or payout metrics for a single slot machine payline given the paytable, reel strips, wild symbol definitions, and the set of row indices that make up the line.

It evaluates combinations along the specified line to determine their contribution to the line's overall expectation.


pay is the paytable or payout rules used to value symbol combinations; strips are the arrays representing the symbol sequences on each reel; wild specifies which symbol(s) act as wilds and how they behave; lineRows is the list of row indices (one per reel) that define the payline across the reels.

Returns a numeric expected value (or equivalent payout summary) for the provided payline configuration.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pay` | `Unknown` | ✅ | — |
| `strips` | `Unknown` | ✅ | — |
| `wild` | `Unknown` | ✅ | — |
| `lineRows` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### slotRTP

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def slotRTP(params):
```

#### Description

Calculates the Return-To-Player (RTP) metric for a slot engine given the provided input parameters.

It evaluates the slot configuration or state described by the params object and produces the RTP value for that setup.


params is an input object containing the slot configuration and/or runtime data used to compute RTP (exact fields are determined by the implementation).

Returns the computed RTP value (a numeric representation of the slot's return-to-player).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `params` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### normaliseSlotPay

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def normaliseSlotPay(params, targetRTP):
```

#### Description

Adjusts the slot game pay configuration so that the effective return-to-player matches a desired target.

It normalises the payout values (or paytable) in the provided parameters to align the game's RTP to targetRTP.


Returns the adjusted parameters or pay configuration with normalised payout values such that the computed RTP matches the given targetRTP.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `params` | `Unknown` | ✅ | — |
| `targetRTP` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### sym

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def sym(k, emoji, name):
```

#### Description

Create and return a slot symbol descriptor using the provided key, emoji, and name.

It packages those inputs into the symbol representation used by the slots engine.


Returns an object (symbol descriptor) that includes the given key (k), emoji, and name to represent a slot symbol.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `k` | `Unknown` | ✅ | — |
| `emoji` | `Unknown` | ✅ | — |
| `name` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### grid

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def grid(st, r):
```

#### Description

Compute and return a grid used by the slots engine based on the provided inputs.

The function takes the current slot state and an auxiliary value and produces the grid representation the engine needs.


st is the current slot state or context object that the grid should be derived from; r is an auxiliary parameter (for example a row/reel index, count, or configuration) that influences how the grid is built.

Returns the constructed grid representation (typically an array or object describing the slot cells) used by the calling code.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `st` | `Unknown` | ✅ | — |
| `r` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### seq

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def seq(row, r):
```

#### Description

Processes or generates a sequence-related value using the provided row and r inputs; intended for use within the slots engine logic.

It applies whatever sequence computation or transformation is appropriate for a given row context and the accompanying r parameter.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `row` | `Unknown` | ✅ | — |
| `r` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### rouletteWins

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def rouletteWins(n, bet):
```

#### Description

Calculates the winnings from a roulette-style bet based on the outcome index n and the bet details provided in bet.

It determines how much is won (or lost) for that specific spin and bet configuration.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `n` | `Unknown` | ✅ | — |
| `bet` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
