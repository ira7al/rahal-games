<!-- METADATA: {"source_path": "lib/public.js", "source_sha": "9dc996faf349a80286b18cc048e3cb1274575e02", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "lib/public.js",
  "source_hash": "954e86c1b63b8843afc41f86627321fe1955b06f6d329b113b847c7954e2dc35",
  "last_updated": "2026-12-07T16:23:32.177498+00:00",
  "git_sha": "9dc996faf349a80286b18cc048e3cb1274575e02",
  "tokens_used": 1978,
  "complexity_score": 1,
  "estimated_review_time_minutes": 5,
  "external_dependencies": []
}
```

</details>

[Documentation Home](../README.md) > [lib](./README.md) > **public**

---

# public.js

> **File:** `lib/public.js`

![Complexity: Low](https://img.shields.io/badge/Complexity-Low-green) ![Review Time: 5min](https://img.shields.io/badge/Review_Time-5min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module exposes two module-level utility functions related to preparing game-related data for public use. It provides a function named publicGame, which is intended to produce a public-facing representation of a game, and sanitiseOpts, which is intended to clean or normalise options before they are used or returned. The file groups these small, focused helpers together so other parts of the codebase can convert internal game state and option objects into a safe or consistent form for external consumption.

Both functions are exported at module level rather than as methods of a class, making them straightforward utilities to import and call from other modules. Their names indicate one is focused on producing a public view of a game and the other on sanitising configuration or option objects, keeping responsibilities separated between representation and input sanitisation.

## Dependencies

No dependencies identified.

## 📁 Directory

This file is part of the **lib** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Defines module-level utility functions (no classes or methods).
- Uses camelCase naming for exported functions.

## Maintenance Notes

- Provide a public-facing representation of a game via the publicGame function.
- Cleanse or normalise option objects via the sanitiseOpts function.
- Offer small, reusable utilities at module level for other parts of the codebase to import and call.
- Separate concerns between preparing public data and sanitising input/options.


---

## Functions and Classes


### publicGame

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def publicGame(g):
```

#### Description

Creates and returns a public-safe representation of a game state.

It takes the internal/full game object and produces a version suitable for exposing to clients or other players by removing or hiding private or sensitive details.


g is the full/internal game state object passed into the function; the function reads this object and derives the public-facing view from it.

Returns a sanitized game object that mirrors the original state but with private fields removed or obfuscated so it is safe to share publicly.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `g` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### sanitiseOpts

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def sanitiseOpts(g, opts={}):
```

#### Description

Take an options object and normalize or validate its properties so they are safe and in the expected form for downstream code.

The function accepts a context or configuration object g and an optional opts object, applying sanitisation routines (including an inner helper num) to produce a cleaned options set.


g is a context/configuration object used during sanitisation; opts is an optional options object (defaulting to an empty object) whose fields will be validated and normalized.

Returns the sanitized/normalized options object suitable for use by the rest of the module.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `g` | `Unknown` | ✅ | — |
| `opts` = `{}` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### num

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def num(v, lo, hi):
```

#### Description

Coerce or convert the input v to a numeric value and ensure it lies within the bounds given by lo and hi, returning a value constrained to that interval.

In other words, it produces a number based on v that does not fall below lo or above hi.


Returns the numeric result (v coerced to a number and clamped to the inclusive range [lo, hi]).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `v` | `Unknown` | ✅ | — |
| `lo` | `Unknown` | ✅ | — |
| `hi` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
