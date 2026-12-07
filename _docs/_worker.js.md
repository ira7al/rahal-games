<!-- METADATA: {"source_path": "_worker.js", "source_sha": "5fb88343743302a7a3e9f602c15734ab84e4c639", "extraction_quality": "structural", "model": "gpt-5-mini", "generated_at": "2026-12-07T16:24:57Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "_worker.js",
  "source_hash": "e3782e48f5d360dd1d9bb37f07c7bb414521fee879bc7d14a7a5a74c4a5a4edb",
  "last_updated": "2026-12-07T16:24:57.099360+00:00",
  "git_sha": "5fb88343743302a7a3e9f602c15734ab84e4c639",
  "tokens_used": 17093,
  "complexity_score": 8,
  "estimated_review_time_minutes": 33,
  "external_dependencies": []
}
```

</details>

[Documentation Home](README.md) > **_worker**

---

# _worker.js

> **File:** `_worker.js`

![Complexity: High](https://img.shields.io/badge/Complexity-High-red) ![Review Time: 33min](https://img.shields.io/badge/Review_Time-33min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements server-side worker logic for handling user sessions, game rounds, and betting operations across a variety of casino-style games. It exports a single HttpError class for signaling HTTP-level errors and a large set of module-level functions that perform tasks such as user lookup and creation, session management, nonce handling, chip transactions, and recording bets. The code integrates with external utilities for catalog data, cryptographic and RNG utilities, game engine rounds, public game views, and static assets to coordinate gameplay and state transitions.

  The file contains numerous async functions tailored to game flows (betDice, betCoinflip, betCrash, betRoulette, betPlinko, betMines and related helpers like minesPick and minesCash), RNG provisioning (rngFor, makeRng usage), and round lifecycle actions (startRound, actRound, playStart). It also provides studio account helpers (createStudioUser, studioKeys, verifyStudioToken), cookie/session helpers (cookieOf, sessionCookie, newSession, sessionUser), and utility endpoints for deriving round identifiers and recording bets or chip changes. Overall, the module centralizes the worker-side orchestration required to validate, execute, and persist game and user operations for a multi-game platform.

## Dependencies

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `./lib/catalog.js` | import { CATALOG, getGame, summary } from './lib/catalog.js'; |
| `./lib/core.js` | import { makeRng, sha256Hex, freshDeck, cardVal } from './lib/core.js'; |
| `./lib/engines/index.js` | import { startRound, actRound } from './lib/engines/index.js'; |
| `./lib/public.js` | import { publicGame, sanitiseOpts } from './lib/public.js'; |
| `./assets.js` | import { ASSETS } from './assets.js'; |

## 📁 Directory

This file is at the root of the repository. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Extensive use of async module-level functions for I/O-bound operations and side effects.
- Separation of concerns via imports from specialized modules: catalog, core utilities (RNG, hashing, deck ops), game engines, and public-facing sanitization/view helpers.
- Game-specific handler functions grouped by game type (betX functions and related helpers) to encapsulate betting logic.
- A single lightweight custom error class (HttpError) used to signal HTTP error conditions.

## Maintenance Notes

- Define an HttpError class for raising HTTP-related errors within worker operations.
- Retrieve and manage user and studio accounts, including creation and lookup by email or studio subscription.
- Create and manage sessions and cookies, including session creation, retrieval, and nonce bumping.
- Coordinate RNG and round lifecycle operations for games, including deriving round IDs and seeding RNGs for play.
- Handle game-specific betting flows and outcomes for multiple games (dice, coinflip, crash, roulette, plinko, mines), and record bets and chip transactions.


---

## Functions and Classes


### HttpError

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

HttpError is a specialized Error subclass used to represent errors related to HTTP operations.

Within _worker.js, HttpError supplies a tailored error type for the module's HTTP-related logic, allowing the file to create and propagate HTTP-specific exceptions in a uniform way.

Responsibilities:
- Act as a dedicated Error subtype for HTTP-related failures by extending the built-in Error class.
- Provide a constructor to create and initialize HttpError instances.
- Serve as a consistent error object that can be thrown and caught by code handling HTTP operations.
- Differentiate HTTP errors from other error types to enable targeted error handling and reporting.

#### Inheritance

**Inherits from:** `Error`

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `constructor` | instance | Method constructor.<br>**Signature:** `constructor(status, message, extra)` |

---



### constructor

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def constructor(status, message, extra):
```

#### Description

Initializes a new HttpError instance with an HTTP status code, a human-readable message, and optional extra data.

It sets up the error object so it represents an HTTP-related failure.


status is the HTTP status code for the error, message is a descriptive string, and extra is optional additional information (such as metadata or details) attached to the error.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | `Unknown` | ✅ | — |
| `message` | `Unknown` | ✅ | — |
| `extra` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### bad

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def bad(msg, status=400):
```

#### Description

Constructs or produces an error result using the provided message and HTTP status code, defaulting the status to 400.

It is intended to signal a bad request or similar failure condition.


msg is the error message to include; status is the numeric HTTP status code to use and defaults to 400.

Returns a value representing the error result (containing the given message and status) to be used by the caller or sent as a response.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `msg` | `Unknown` | ✅ | — |
| `status` = `400` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### uid

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def uid(n=10):
```

#### Description

Generate a unique identifier string, using an optional length parameter to control its size.

The function provides a simple way to obtain a short uid when one is needed.


n is the optional length or size parameter for the generated identifier and defaults to 10 if not provided.

Returns the generated unique identifier (typically a string) of the requested length.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `n` = `10` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### json

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def json(obj, status=200, headers={}):
```

#### Description

Create an HTTP response whose body is the JSON serialization of the given object, using the provided status code and additional headers.

It prepares a JSON-formatted response for use in a worker/HTTP context.


obj should be a value that can be JSON-serialized; status is the HTTP status code (default 200); headers is an object of additional response headers to include (default {}).

Returns an HTTP Response-like object containing the JSON string body, the specified status, and merged headers (including appropriate content-type).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `obj` | `Unknown` | ✅ | — |
| `status` = `200` | `Unknown` | ❌ | — |
| `headers` = `{}` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### cookieOf

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def cookieOf(req, name):
```

#### Description

Retrieve the value of a cookie with the given name from the provided request object.

The function looks up the cookie named by the name parameter on the req and returns its value.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `req` | `Unknown` | ✅ | — |
| `name` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### sessionCookie

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def sessionCookie(token, secure):
```

#### Description

Constructs a session cookie using the provided token and a secure flag.

The secure parameter controls whether the cookie includes the Secure attribute (for HTTPS-only delivery).


Returns the session cookie as a string suitable for use as a Set-Cookie header value.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `token` | `Unknown` | ✅ | — |
| `secure` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### getUser

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def getUser(env, id):
```

#### Description

Asynchronously retrieve a user record identified by the given id, using the provided environment bindings (env) for any required configuration or resources.

It performs the operation within an async context and returns the result once available.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `id` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### getUserByEmail

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def getUserByEmail(env, email):
```

#### Description

Asynchronously fetches a user record for the provided email address, using the given environment (env) to access any required resources or configuration.

It is an async function named getUserByEmail intended to look up a user by their email.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `email` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### getUserByStudioSub

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def getUserByStudioSub(env, sub):
```

#### Description

Fetches and returns the user record associated with a given studio subject identifier.

It performs this lookup using the provided environment/context (env) and the studio subject ID (sub).


Returns the user object corresponding to the provided studio subject identifier, or null/undefined if no matching user is found.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `sub` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### createStudioUser

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def createStudioUser(env, sub, name):
```

#### Description

Creates or registers a studio user in the provided environment using the given subject identifier and display name.

The function performs this operation asynchronously and likely persists or updates the user record in the environment.


Returns a Promise that resolves to the result of the create/update operation, typically the created or updated user record or an operation result object.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `sub` | `Unknown` | ✅ | — |
| `name` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### sessionUser

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def sessionUser(env, req):
```

#### Description

Asynchronously handles session-related user processing using the provided environment bindings and incoming request.

It coordinates whatever logic is needed to identify or manage the session user based on env and req.


env is the environment or bindings object passed into the worker (e.g., secrets, KV namespaces, or other runtime bindings); req is the incoming request object that the function will inspect to determine or manipulate the session user.

Returns a Promise that resolves with the result of the session user operation (e.g., user information or a session-related response).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `req` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### newSession

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def newSession(env, userId):
```

#### Description

Asynchronously creates a new session for the specified user within the provided environment.

This function initiates whatever setup is required to begin a session for the given userId in env.


Returns a Promise that resolves when the new session creation completes, typically yielding session-related information (for example a session object or session id).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `userId` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### postChips

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def postChips(env, userId, delta, reason, ref=''):
```

#### Description

Asynchronously records or applies a change in a user's chip balance (positive or negative) by sending or persisting a delta along with a reason and optional reference, using the provided environment context.

It encapsulates the operation of posting that chip change for the specified userId.


env supplies the execution/context (e.g., database or API clients), userId identifies the target user, delta is the numeric change to apply, reason is a short explanation for the change, and ref is an optional reference string defaulting to an empty value.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `userId` | `Unknown` | ✅ | — |
| `delta` | `Unknown` | ✅ | — |
| `reason` | `Unknown` | ✅ | — |
| `ref` = `''` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### bumpNonce

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def bumpNonce(env, userId):
```

#### Description

Asynchronously increments or updates a user's nonce value in the provided environment.

The function performs the nonce bump for the specified userId within env.


Returns a Promise that resolves when the nonce bump operation has completed.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `userId` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### meView

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def meView(env, u):
```

#### Description

Asynchronously produce a view or representation related to the current user context.

The function uses the provided environment and user inputs to build or retrieve that view.


Because the function is async, it returns a Promise that resolves with the resulting view or representation produced for the given user and environment.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### recordBet

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def recordBet(env, userId, game, amount, payout, detail):
```

#### Description

Asynchronously records a user's bet for a given game by taking the environment, user id, game identifier, wager amount, expected payout, and an optional detail payload.

It likely persists or logs the bet information so the system can track wagers, payouts, and related metadata.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `userId` | `Unknown` | ✅ | — |
| `game` | `Unknown` | ✅ | — |
| `amount` | `Unknown` | ✅ | — |
| `payout` | `Unknown` | ✅ | — |
| `detail` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### createUser

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def createUser(env, email, password, name):
```

#### Description

Asynchronously creates a new user account using the provided environment context and user credentials (email, password, and display name).

It performs the necessary operations to register or persist the user within the given env.


Returns a Promise that resolves with the result of the create operation, typically the created user's data or an object indicating success/failure.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `email` | `Unknown` | ✅ | — |
| `password` | `Unknown` | ✅ | — |
| `name` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### studioKeys

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def studioKeys(env):
```

#### Description

Asynchronously performs operations related to studio keys within the worker context — for example fetching, preparing, or validating the set of keys used by a studio subsystem.

It runs in the worker (_worker.js) and uses the provided environment to access configuration and secrets as needed.


env is an environment/configuration object provided to the worker; it likely contains runtime configuration, credentials, or bindings that the function uses to locate or manage studio keys.

Returns a Promise that resolves with the result of the studio key operation (for example the fetched keys or a status object).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### verifyStudioToken

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def verifyStudioToken(env, token):
```

#### Description

Asynchronously verifies a Studio authentication token using the provided environment context.

It performs the verification logic (e.g., checking validity or fetching related metadata) for the given token.


env is the execution/environment bindings or context used during verification (for example configuration, secrets, or fetch bindings); token is the Studio authentication token string to be verified.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `token` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### derivedRoundId

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def derivedRoundId(serverSeed, clientSeed, nonce, tag):
```

#### Description

Asynchronously computes a derived round identifier from the provided serverSeed, clientSeed, nonce, and tag, combining these inputs to produce a deterministic round ID for use by the caller.

Returns the computed derived round ID (a deterministic identifier representing the round) as the function's result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `serverSeed` | `Unknown` | ✅ | — |
| `clientSeed` | `Unknown` | ✅ | — |
| `nonce` | `Unknown` | ✅ | — |
| `tag` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### rngFor

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def rngFor(env, u, tag):
```

#### Description

As an asynchronous function named rngFor, it is intended to perform an operation related to a random number generator (or RNG) in the context of the provided environment, user, and tag.

The function likely selects, prepares, or retrieves an RNG resource associated with the given inputs.


env represents the execution environment or context in which the RNG is being requested; u denotes the user, entity, or identifier for whom the RNG is being obtained; tag is an additional qualifier or label used to distinguish or scope the requested RNG (for example a purpose or group).

Being async, it returns a Promise whose resolved value is not specified in the signature (presumably an RNG instance, configuration, or related result).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `tag` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betDice

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betDice(env, u, body):
```

#### Description

Asynchronously handles a dice betting operation using the provided environment, user context, and request body.

It likely performs game logic for a bet and uses a nested roll function to produce the random dice outcome and resolve the bet.


env is the runtime/environment bindings the function uses (e.g., secrets, KV, or other services), u represents the user or user context making the bet, and body is the request payload containing bet details (stake, choice, etc.).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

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

Performs a single roll using a supplied random float from an RNG.

The function consumes the provided random value to produce a roll outcome used by the caller.


Takes one argument which should be the result of awaiting rng.float() — i.e., a floating point random value (typically in the range [0, 1)) supplied by a random number generator.

Returns the numeric roll result computed from the supplied random float.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `await rng.float()` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betCoinflip

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betCoinflip(env, u, body):
```

#### Description

Asynchronously handles placing a coin flip bet.

The function likely processes the betting request represented by body for the given user u within the environment env and determines or records the bet outcome.


env appears to be an execution environment or context object, u represents the user making the bet, and body contains the request payload or bet details (such as stake and choice).

As an async function, it returns a Promise that resolves with the result of the bet operation (e.g., outcome, updated state, or confirmation).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betCrash

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betCrash(env, u, body):
```

#### Description

Asynchronously handles a 'betCrash' operation, likely performing the server-side logic for placing or processing a bet related to a crash-style game or event using the provided environment, user, and request body.

It coordinates work that involves the environment (env), a user context (u), and the request payload (body) to complete the bet action.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betRoulette

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betRoulette(env, u, body):
```

#### Description

Asynchronously handles a roulette bet request: it processes the incoming bet data, applies game logic and validations, and performs whatever state updates or side effects are necessary (for example settling the bet and updating user state).

The function acts as the entry point for processing a single roulette wager within the worker context.


env represents the execution environment or bindings available to the worker (e.g., database or KV bindings), u represents the user or session information for whom the bet is being placed, and body is the request payload containing the bet details (such as amount, bet type, and any metadata).

Returns a Promise that resolves to the result of processing the bet (for example a response or object indicating success/failure, updated balances, and outcome details).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betPlinko

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betPlinko(env, u, body):
```

#### Description

Asynchronously performs a Plinko betting operation using the provided environment, user, and request body.

It coordinates the inputs to execute a bet in the Plinko game flow (likely validating input, applying game logic, and producing a result).


Returns a Promise that resolves with the outcome or response of the betPlinko operation (the specific shape of the result is not indicated by the signature).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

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

Performs a multiplication-related operation using the two inputs: mines and k.

The function combines or scales the provided mines value(s) with k as part of its computation.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `mines` | `Unknown` | ✅ | — |
| `k` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### betMines

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def betMines(env, u, body):
```

#### Description

Asynchronously handles placing a Mines-style bet: it processes a bet request, applies game logic and state changes, and returns the outcome of that bet.

The function coordinates between the runtime environment, user information, and the request body to execute the bet operation.


env is the execution environment or service context used by the function, u represents the user or player making the bet, and body is the request payload containing the bet details (such as stake, mine layout, or other game-specific parameters).

Returns a Promise that resolves to the result of the bet operation (for example a response object describing win/loss, updated balance, and any state changes).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### minesPick

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def minesPick(env, u, body):
```

#### Description

An asynchronous handler named minesPick that performs a pick action related to mines using the provided environment, user/context, and request body.

It likely carries out the main logic for processing a mines pick operation (e.g., validating input, applying game or system logic, and producing a result).


env is the execution environment or context (e.g., services, configuration), u represents the user or session initiating the action, and body is the request payload containing details for the pick operation.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### minesCash

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def minesCash(env, u):
```

#### Description

Asynchronously performs cash-related processing for mines for a given user or entity.

It operates in the provided execution environment to carry out whatever mining cash logic is required (e.g., updating balances, recording transactions, or triggering downstream actions).


env is the execution environment or context (such as services, configuration, and database access) the function uses to perform its work; u is the user or entity (identifier or object) for whom the mines cash processing is performed.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### playStart

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def playStart(env, u, body):
```

#### Description

Starts or initiates a playback-related operation inside a worker context.

The async function likely coordinates the beginning of a play session or handles the initial play request processing using the provided environment, user/URI, and request body.


env is the execution environment or context object the worker uses (e.g., configuration, services, or runtime handles); u represents a user identifier or resource/URI related to the play action; body is the request payload containing parameters for starting playback.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### playAct

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def playAct(env, u, body):
```

#### Description

Asynchronously performs or orchestrates an "act" using the provided execution environment, user/context identifier, and a request or instruction payload.

It coordinates whatever processing is required to carry out that act and returns when processing is complete.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `env` | `Unknown` | ✅ | — |
| `u` | `Unknown` | ✅ | — |
| `body` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### asset

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```javascript
def asset(path):
```

#### Description

Takes a path and produces or retrieves an asset associated with that path.

It is a helper for working with assets identified by a file or resource path.


path: a string representing the file or resource path of the asset to be resolved or retrieved.

Returns the asset (or a reference to it) corresponding to the given path, such as an asset object, URL, or other representation used by the surrounding code.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### handle

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```javascript
async def handle(req, env):
```

#### Description

Asynchronously handles an incoming HTTP request within the worker context: it receives a request and the environment/bindings and performs the work needed to produce an appropriate response.

req is the incoming request object representing the HTTP request; env is the environment or bindings object (e.g., secrets, KV namespaces, or other runtime bindings) used by the handler.

Returns a promise that resolves to an HTTP response object generated by the handler.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `req` | `Unknown` | ✅ | — |
| `env` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
