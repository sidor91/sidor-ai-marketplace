# Plan: Gift wrapping

Status: approved
Execution mode: multi-agent
Spec: docs/specs/2026-12-20-gift-wrapping/spec.md
Architecture documents: docs/architecture.md

## Goal

The shop charges for gift wrapping and accepts a short gift message.

## Constraints

- Amounts are whole cents (`AGENTS.md`).
- `domain/` imports nothing from `application/` and nothing from other modules (`docs/architecture.md`).

## Tasks

### T1: Wrapping fee

- Action: Add `wrappingFeeCents(units: number, wrapped: boolean): number` to `src/modules/gift/domain/wrapping-fee.ts`. Tests call this function.
- Owned paths:
  - `src/modules/gift/domain/wrapping-fee.ts`
  - `src/modules/gift/domain/wrapping-fee.test.ts`
- Depends-on: none
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-1: WHEN gift wrapping is chosen, the system shall charge a wrapping fee of 300 cents for each unit in the cart, and at most 1500 cents for the whole order.
  - AC-4: WHEN gift wrapping is not chosen, the system shall return a wrapping fee of 0. (The part about the message belongs to T2 and T3.)
- Checks:
  - `npx vitest run src/modules/gift/domain/wrapping-fee.test.ts` in `.`: all tests pass

### T2: Gift message

- Action: Add `checkGiftMessage(message: string | undefined): void` to `src/modules/gift/domain/gift-message.ts`. It throws for a message that is too long and returns nothing otherwise. Tests call this function.
- Owned paths:
  - `src/modules/gift/domain/gift-message.ts`
  - `src/modules/gift/domain/gift-message.test.ts`
- Depends-on: none
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-2: IF the gift message has a `length` of more than 200, THEN the system shall reject it with a `RangeError` with the text `gift message is longer than 200 characters`.
- Checks:
  - `npx vitest run src/modules/gift/domain/gift-message.test.ts` in `.`: all tests pass

### T3: Gift total

- Action: Add `giftTotal(items: CartItem[], options: { wrapped: boolean; message?: string }): { subtotalCents: number; wrappingFeeCents: number; totalCents: number }` to `src/modules/gift/application/gift-total.ts`. It checks the message with `checkGiftMessage`, then uses `subtotalCents` and `wrappingFeeCents`. Tests call this function.
- Owned paths:
  - `src/modules/gift/application/`
- Depends-on: T1, T2
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-3: WHEN the gift total is calculated, the system shall return the subtotal of the cart, the wrapping fee, and their sum as the total, all in whole cents.
  - AC-4: WHEN gift wrapping is not chosen, the system shall return a wrapping fee of 0. A message without wrapping is allowed and is checked as in AC-2.
- Checks:
  - `npx vitest run src/modules/gift/application` in `.`: all tests pass

## Final checks

- `npm test` in `.`: all tests pass
- `npm run typecheck` in `.`: exit code 0
