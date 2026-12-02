# Incident RCA — Last-item race + duplicate payment webhook

## Symptom
Two customers both get an order confirmation for the last unit of a variant.

## Root cause (before fix)
`SELECT stock; if stock > 0: UPDATE stock = stock - 1` was executed without locking.
Two concurrent transactions both read `stock=1` and both wrote `stock=0`.

## Fix
1. `reserve()` uses `SELECT ... FOR UPDATE SKIP LOCKED` and refuses to reserve when `on_hand - reserved < qty`.
2. `orders.idempotency_key` is UNIQUE — repeated checkout with same key returns existing order.
3. `webhook_events(provider, event_id)` is UNIQUE — duplicate payment events are ignored.
4. `payments.provider_id` is UNIQUE — duplicate charges cannot create duplicate payment rows.

## Regression test
`apps/api/src/__tests__/checkout.race.test.ts` — asserts exactly one success.
`apps/api/src/__tests__/payment.idempotency.test.ts` — asserts duplicate webhook is no-op.

## Prevention
- Row locks for any read-then-decrement.
- Idempotency keys on all externally-visible writes.
- Unique constraints on all external IDs.
- Load test in CI (see GitHub Actions job `race-load`).