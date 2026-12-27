# Spec: Gift wrapping

Spec ID: SPEC-2026-12-20-gift-wrapping
Status: approved
Supersedes: none

## Problem and why

Customers ask for gift wrapping before holidays. The shop adds it by hand today and forgets to charge for it.

## Goals / Non-goals

### Goals

- G-1: A customer can have the whole order wrapped for a fee.
- G-2: A customer can add a short message to the gift.

### Non-goals

- Wrapping only some of the items.
- Storing the order or printing the message.

## User stories

- US-1: As a customer, I want my order wrapped, so that I can send it as a gift.
- US-2: As a customer, I want to add a message, so that the receiver knows who sent the gift.

## Acceptance criteria (EARS)

- AC-1: WHEN gift wrapping is chosen, the system shall charge a wrapping fee of 300 cents for each unit in the cart, and at most 1500 cents for the whole order. (Source: US-1, G-1. Verify: unit.)
- AC-2: IF the gift message has a `length` of more than 200, THEN the system shall reject it with a `RangeError` with the text `gift message is longer than 200 characters`. (Source: US-2, G-2. Verify: unit.)
- AC-3: WHEN the gift total is calculated, the system shall return the subtotal of the cart, the wrapping fee, and their sum as the total, all in whole cents. (Source: US-1, G-1. Verify: unit.)
- AC-4: WHEN gift wrapping is not chosen, the system shall return a wrapping fee of 0. A message without wrapping is allowed and is checked as in AC-2. (Source: US-1, US-2. Verify: unit.)

## Edge cases

- An empty cart with wrapping has a fee of 0, because it has no units.
- A message that is missing or empty is allowed.
- Bad cart items, such as a negative quantity, are the caller's responsibility and are not checked.

## Module interactions

A new module `gift` offers one use case, the gift total. It takes the cart items, whether wrapping is chosen, and an optional message. It uses the existing subtotal of the module `cart`.

## Inputs (provenance)

- Cart items: [deterministic: existing type] (`src/modules/cart/domain/cart.ts`:`CartItem`)
- Subtotal: [deterministic: existing calculation] (`src/modules/cart/domain/cart.ts`:`subtotalCents`)
- Wrapping choice and message: [new: user input]

## Untrusted inputs

The message is text from a user. The system checks its length and returns or runs nothing from it.

## Open questions

None.
