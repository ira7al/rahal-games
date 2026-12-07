<!-- METADATA: {"source_path": "lib/engines/cards.js", "source_sha": "5e53e059132f2b34bd032be8175944bba34e4866", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/engines/cards.js",
  "source_hash": "a04865e7b54de2143406e9808a392c14f31e082804e548e7a40f998a63b13cfa",
  "last_updated": "2026-12-07T16:23:50.060795+00:00",
  "git_sha": "5e53e059132f2b34bd032be8175944bba34e4866",
  "tokens_used": 6163,
  "complexity_score": 5,
  "estimated_review_time_minutes": 21,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../../README.md) > [lib](../README.md) > [engines](./README.md) > **cards**

---

# cards.js

> **File:** `lib/engines/cards.js`

![Complexity: Medium](https://img.shields.io/badge/Complexity-Medium-yellow) ![Review Time: 21min](https://img.shields.io/badge/Review_Time-21min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements a collection of card game engine utilities and paytable constants used by various casino-style games. It exports configuration objects for multiple games (blackjack, video poker, baccarat, dragon tiger, red dog, andar bahar, casino holdem, hi-lo) and provides a suite of functions that operate on decks and hands: drawing cards, computing hand totals for different games, evaluating video poker ranks and payouts, running dealer play for blackjack, settling outcomes, and computing odds for hi-lo. The module relies on shared core utilities imported from ../core.js to manipulate decks, evaluate hands, and round numerical results.

The functions include both synchronous and asynchronous operations where deck mutation or simulated play is involved (e.g., draw, dealerPlay, bc, draw is async). Several game-specific helper functions are provided: bjTotal, baccTotal, total, cmpTie, vpRank, vpPay, settle, and others that encapsulate the rules and payout logic for their respective games. Paytables and configuration constants are declared at module level to centralize rule parameters and payout schedules.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `../core.js` | import { freshDeck, cardVal, evalHand, round6, RANK_VAL } from '../core.js'; |

## 📁 Directory

This file is part of the **engines** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Exports multiple module-level constants representing game configurations and paytables.
- Mix of synchronous and asynchronous functions (several functions declared async, e.g., draw, dealerPlay, bc).
- Relies on shared core utilities imported from ../core.js for deck and hand operations.
- Function naming groups responsibilities by game (prefixes like bj, bacc, vp, bc, cmpTie, hilo).

## Maintenance Notes

- Expose game-specific configuration objects and paytables for blackjack, video poker, baccarat, dragon tiger, red dog, andar bahar, casino holdem, and hi-lo.
- Provide deck and hand manipulation utilities, including an async draw function and dealerPlay for running dealer actions in blackjack.
- Compute hand totals and comparisons for multiple games (bjTotal, baccTotal, total, cmpTie) and evaluate video poker hands (vpRank).
- Calculate payouts and settle bets using game rules (settle, vpPay, bc) and compute odds for hi-lo (hiloOdds).
- Offer auxiliary helpers for scoring and rounding (e.g., round6 usage through imported core utilities) and to bridge evaluation results to paytables.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `blackjack` | — | `{…}` |
| `VP_PAYTABLES` | — | `{…}` |
| `videoPoker` | — | `{…}` |
| `baccarat` | — | `{…}` |
| `dragonTiger` | — | `{…}` |
| `redDog` | — | `{…}` |
| `andarBahar` | — | `{…}` |
| `casinoHoldem` | — | `{…}` |
| `hiLo` | — | `{…}` |



---

## Functions and Classes


### bjTotal

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def bjTotal(cards):
```

#### Description

Compute the blackjack total for a hand of cards, evaluating card values and choosing ace values (1 or 11) to produce the best legal score without busting when possible.

It returns the hand's optimal numeric total according to standard blackjack rules.


A single numeric value representing the best blackjack total for the provided cards.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cards` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### draw

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def draw(state, rng):
```

#### Description

Asynchronously performs a draw operation using the provided state and random number generator.

It carries out whatever logic is needed to produce or modify the draw outcome based on the current state and rng.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |
| `rng` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### bjView

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def bjView(state, reveal):
```

#### Description

Renders a blackjack game view based on the current game state.

It produces a visual representation of the players' and dealer's hands and related status, using the provided state and reveal flag to control visibility of hidden cards.


state is the current blackjack game state object (hands, scores, turn, etc.); reveal is a boolean that determines whether hidden cards (such as the dealer's hole card) should be shown.

Returns a view representation (e.g., DOM/virtual DOM or structured data) that reflects the blackjack table according to the state and reveal flag.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |
| `reveal` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### dealerPlay

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def dealerPlay(state, rng):
```

#### Description

Asynchronously executes the dealer's play logic for a card game using the provided game state and a random number generator.

It runs the sequence of actions that constitute the dealer's turn according to the engine's rules and updates state as needed.


state is the current game state object that the dealer logic will read from and modify; rng is a random number generator used to make any stochastic decisions during the dealer's play.

Returns a Promise that resolves when the dealer's play completes; the resolved value is the outcome of that asynchronous operation (the exact return value is determined by the implementation).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |
| `rng` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### settle

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def settle(state):
```

#### Description

Perform end-of-step or end-of-turn settlement operations on the given card-engine state object.

It updates and finalizes the state to reflect any pending changes, effects, or transitions that need to be applied after a processing step within the cards engine.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### total

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def total():
```

#### Description

Compute and return a total related to the cards engine in lib/engines/cards.js.

The function takes no arguments and produces an aggregate total.


Returns the computed total value (exact type not specified in the extracted data).

#### Complexity

Not analyzed

---



### vpRank

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def vpRank(cards):
```

#### Description

Compute a ranking for the provided cards based on their victory point value, used to sort or compare cards for scoring or tie-breaking within the card engine.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cards` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### vpPay

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def vpPay(pt, hand):
```

#### Description

Processes a payment of the value represented by the pt argument using the resources or cards provided in hand.

It applies the payment logic for a player or entity using their current hand to cover the specified pt cost.


pt is the amount or cost to be paid; hand is the collection of cards or resources available to satisfy that payment.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pt` | `Unknown` | ✅ | — |
| `hand` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### baccTotal

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def baccTotal(cards):
```

#### Description

Compute the baccarat-style total for a hand of cards provided to the function.

It evaluates the given cards and returns the hand's total according to baccarat scoring rules.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cards` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### bc

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def bc(state, rng):
```

#### Description

Asynchronously performs card-engine operations for the 'bc' routine in lib/engines/cards.js, using the provided game state and random number generator to advance or modify state as part of card handling logic.

It coordinates whatever card-specific behavior is encapsulated by this engine function.


state is the current game or engine state object that the function reads from and updates; rng is a random number generator or RNG interface used to produce any required randomness deterministically.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |
| `rng` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### cmpTie

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def cmpTie(a=[], b=[]):
```

#### Description

Compares two values named a and b, each defaulting to an empty array.

The function is intended to perform a comparative operation between the two inputs (for example to determine ordering or equality) when both are provided as arrays.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `a` = `[]` | `Unknown` | ❌ | — |
| `b` = `[]` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### hiloOdds

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def hiloOdds(state):
```

#### Description

Calculate the probabilities or odds for the high/low outcomes given the current game state.

The function examines the provided state and computes the likelihoods of the possible Hilo results based on that information.


state is an object representing the current cards/game situation (remaining deck, current card, or other relevant Hilo game data) used to derive the odds; its exact shape is determined by the surrounding engine code.

An object or data structure describing the computed odds/probabilities for the possible Hilo outcomes (for example high, low, and possibly tie), suitable for use by the game engine.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
