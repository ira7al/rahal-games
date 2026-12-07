<!-- METADATA: {"source_path": "lib/engines/index.js", "source_sha": "8fca1c29ce95eb5c145c92d0f2b6844ae9f2dec6", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/engines/index.js",
  "source_hash": "35446f290fe3bdce1a1d3f4d48aa2e7250aaeab1b39473b1521b51e51e6da2b3",
  "last_updated": "2026-12-07T16:23:28.897456+00:00",
  "git_sha": "8fca1c29ce95eb5c145c92d0f2b6844ae9f2dec6",
  "tokens_used": 1641,
  "complexity_score": 1,
  "estimated_review_time_minutes": 5,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../../README.md) > [lib](../README.md) > [engines](./README.md) > **index**

---

# index.js

> **File:** `lib/engines/index.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 5min](https://img.shields.io/badge/Review_Time-5min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module aggregates and exposes a collection of game engine implementations and provides two asynchronous entry points for driving game rounds. The top of the file imports several engine factories or handlers grouped by category (slots, cards, dice, and arcade), then consolidates them into an ENGINES object and an INTERACTIVE set that marks engines which require interactive play. The module-level async functions startRound and actRound implement the runtime operations used to begin and act within a game round, respectively.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `./slots.js` | import { slots, roulette } from './slots.js'; |
| `./cards.js` | import { blackjack, videoPoker, baccarat, dragonTiger, redDog, andarBahar, casinoHoldem, hiLo } from './cards.js'; |
| `./dice.js` | import { dice, craps, sicBo, coinflip, wheel, lottery } from './dice.js'; |
| `./arcade.js` | import { crash, limbo, plinko, mines, tower, keno, bingo, scratch } from './arcade.js'; |

## 📁 Directory

This file is part of the **engines** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Uses an explicit registry (ENGINES) to map engine names to implementations.
- Defines an INTERACTIVE Set to mark engines that need interactive behaviour.
- Implements asynchronous operations via async functions (startRound and actRound).
- Groups imports by game categories (slots, cards, dice, arcade) for organization.

## Maintenance Notes

- Import engine implementations for different game categories (slots, cards, dice, arcade) and make them available in a single module scope.
- Expose the ENGINES constant as the registry mapping engine names to their implementations.
- Provide the INTERACTIVE set which enumerates engine names that require interactive play flows.
- Offer two asynchronous functions, startRound and actRound, that serve as the entry points for starting a round and performing actions within a round.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `ENGINES` | — | `{…}` |
| `INTERACTIVE` | — | `new Set(['blackjack', 'videoPoker', 'casinoHoldem', 'hiLo', 'mines', 'tower'])` |



---

## Functions and Classes


### startRound

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def startRound(game, wager, rng, opts={}):
```

#### Description

Starts a new round for the provided game using the given wager and source of randomness.

It performs whatever initialization and processing is required to begin a round, applying any optional settings supplied in opts.


game is the game instance or descriptor to run a round for; wager is the stake for this round; rng is the random-number generator or randomness source the engine should use; opts is an optional object carrying additional configuration or flags for this round.

As an async function, it returns a Promise that resolves with the result or state object representing the newly started round.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `game` | `Unknown` | ✅ | — |
| `wager` | `Unknown` | ✅ | — |
| `rng` | `Unknown` | ✅ | — |
| `opts` = `{}` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### actRound

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def actRound(game, state, action, rng):
```

#### Description

Execute a single round of game logic by applying the given action to the current state according to the game's rules, using the provided random number generator when nondeterministic outcomes are required.

The function runs asynchronously and encapsulates any state updates, side effects, or validation that the engine performs for that round.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `game` | `Unknown` | ✅ | — |
| `state` | `Unknown` | ✅ | — |
| `action` | `Unknown` | ✅ | — |
| `rng` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
