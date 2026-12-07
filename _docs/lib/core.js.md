<!-- METADATA: {"source_path": "lib/core.js", "source_sha": "e50f9d8b8a2eef1ab131e44155e456c3c0b10d90", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/core.js",
  "source_hash": "d832f6df6411e869d9080b4bd4a4abff261548effc6bebc08c5168eae44e9061",
  "last_updated": "2026-12-07T16:23:48.813479+00:00",
  "git_sha": "e50f9d8b8a2eef1ab131e44155e456c3c0b10d90",
  "tokens_used": 5108,
  "complexity_score": 1,
  "estimated_review_time_minutes": 6,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../README.md) > [lib](./README.md) > **core**

---

# core.js

> **File:** `lib/core.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 6min](https://img.shields.io/badge/Review_Time-6min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module provides core utilities for card-game logic, cryptographic helpers, random number generation, probability and payout calculations. It defines basic card-related constants (ranks, suits, and a rank-to-value mapping) and several small pure helper functions for working with card objects and numeric rounding. Higher-level utilities include freshDeck and evalHand for deck creation and hand evaluation, asynchronous helpers makeRng and sha256Hex for randomness and hashing, and combinatorics and RTP-related functions (binom, combProb, scaleToRTP, rtpOf) for computing probabilities and scaling payouts to a target return-to-player.

## Dependencies

No dependencies identified.

## 📁 Directory

This file is part of the **lib** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Includes asynchronous functions (makeRng, sha256Hex) alongside synchronous utilities.
- Defines immutable constant arrays and a derived mapping (RANKS, SUITS, RANK_VAL) for core domain data.
- Emphasizes small, focused pure functions for numeric rounding and card value/representation.

## Maintenance Notes

- Expose card constants (RANKS, SUITS) and a rank-to-value lookup (RANK_VAL) for use throughout the codebase.
- Provide small pure helpers for card manipulation and numeric formatting (cardStr, cardVal, round2, round6).
- Create and evaluate card decks and hands via freshDeck and evalHand to support game logic.
- Offer asynchronous utilities: makeRng for generating randomness and sha256Hex for producing SHA-256 hex digests.
- Compute combinatorics and payout-related metrics with binom, combProb, scaleToRTP, and rtpOf to assist probability and RTP calculations.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `RANKS` | — | `['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']` |
| `SUITS` | — | `['S', 'H', 'D', 'C']` |
| `RANK_VAL` | — | `Object.fromEntries(RANKS.map((r, i) => [r, i + 2]))` |
| `cardStr` | — | `c => c.r + c.s` |
| `cardVal` | — | `c => RANK_VAL[c.r]` |
| `round2` | — | `x => Math.round(x * 100) / 100` |
| `round6` | — | `x => Math.round(x * 1e6) / 1e6` |



---

## Functions and Classes


### makeRng

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def makeRng(serverSeed, clientSeed, nonce, roundId):
```

#### Description

Create an asynchronous, deterministic random number generator instance seeded from the provided server and client seeds plus a nonce and round identifier.

The returned RNG exposes helper operations (refill and next) to produce pseudo-random values and to replenish internal entropy as needed.


serverSeed and clientSeed are the two seeds used to derive deterministic randomness; nonce is an integer counter to allow multiple distinct streams from the same seeds; roundId is an identifier for the specific round or context to further diversify the generated sequence.

Returns an async RNG instance that provides at least two operations, refill (to refill internal state/entropy) and next (to produce the next pseudo-random value).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `serverSeed` | `Unknown` | ✅ | — |
| `clientSeed` | `Unknown` | ✅ | — |
| `nonce` | `Unknown` | ✅ | — |
| `roundId` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### refill

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def refill():
```

#### Description

Performs an asynchronous refill operation named refill; it carries out whatever refill/update work is implemented in lib/core.js (e.g., replenishing internal state or resources) and returns when that work completes.

#### Complexity

Not analyzed

---



### next

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def next():
```

#### Description

Asynchronously advances processing to the next step or state within the core workflow.

It performs whatever asynchronous work is required to move forward (e.g., processing the next item, advancing an iterator, or progressing a state machine) and completes when that work is done.


Returns a Promise that resolves when the asynchronous advancement or next-step work has completed.

#### Complexity

Not analyzed

---



### sha256Hex

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def sha256Hex(s):
```

#### Description

Asynchronously computes the SHA-256 digest of the given input and returns that digest encoded as a hexadecimal string.

It provides a promise-based utility for obtaining a hex representation of the SHA-256 hash of s.


A promise that resolves to a lowercase hexadecimal string containing the SHA-256 digest of the provided input.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `s` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### freshDeck

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def freshDeck(decks=1):
```

#### Description

Create and return a fresh set of playing card decks.

The function prepares one or more new decks ready for use, based on the requested number.


decks (optional number) controls how many standard decks to create; it defaults to 1 when not provided.

Returns a newly created representation of the deck or decks (e.g., a collection containing the cards for the requested number of decks).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `decks` = `1` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### evalHand

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def evalHand(cards):
```

#### Description

Evaluates a hand of playing cards represented by the argument and determines its rank or score according to the library's evaluation rules.

cards is a collection (for example, an array or iterable) of card identifiers (strings or card objects) that represent the hand to be evaluated.

Returns a value representing the evaluated rank/score of the provided hand (the exact type/format depends on the library's implementation).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cards` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### binom

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def binom(n, k):
```

#### Description

Compute the binomial coefficient (n choose k), i.e., the number of ways to choose k items from n without regard to order.

It evaluates the combinatorial quantity commonly written C(n, k) or nPk divided by k!.


Returns the binomial coefficient for the given n and k as a numeric value (typically an integer).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `n` | `Unknown` | ✅ | — |
| `k` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### combProb

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def combProb(n, k):
```

#### Description

Computes a combination-based probability or value derived from the two numeric inputs n and k.

The function uses n and k together to produce a probability-related result (for example, a combinatorial probability or weight) based on those parameters.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `n` | `Unknown` | ✅ | — |
| `k` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### scaleToRTP

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def scaleToRTP(mults, probs, target):
```

#### Description

Adjusts a set of payout multipliers so that, when combined with their associated probabilities, the overall expected return-to-player (RTP) matches a specified target value.

mults is an array of payout multipliers, probs is an array of probabilities corresponding to each multiplier, and target is the desired RTP value to scale the multipliers toward.

Returns the adjusted array of multipliers scaled so the weighted expectation (using probs) equals the target RTP.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `mults` | `Unknown` | ✅ | — |
| `probs` | `Unknown` | ✅ | — |
| `target` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### rtpOf

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def rtpOf(mults, probs):
```

#### Description

Compute the expected return (return-to-player) from a distribution of outcome multipliers and their probabilities, by combining the multipliers with their corresponding probabilities to produce an overall expected multiplier or RTP.

mults should be a list/array of outcome multipliers (numeric values); probs should be a list/array of the same length containing the probability of each corresponding multiplier.

A single numeric value representing the expected multiplier / return-to-player computed from the provided multipliers and probabilities.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `mults` | `Unknown` | ✅ | — |
| `probs` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
