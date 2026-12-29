# F5J transactional email · separate approval proposal

**Planning only.** No provider configuration, migrations, code, DNS changes or sends. Keep the current in-app channel independent. This is optional for frontend integration. Customer confirmation and password recovery remain separate launch requirements.

Based on the private TIBU-F5J.html review. Proposed seven-template allocation for sign-off. Each needs a subject, preheader, accessible HTML and matching plain text. Confirm the exact receipt variants and copy before implementation.

| Template | Trigger | Recipient and protected destination |
|---|---|---|
| New application | Draft enters pending | Each current admin → application |
| Resubmission | Rejected enters pending | Each current admin → application |
| Submission receipt | Either pending event, with matching copy | Owner → seller status |
| Approved | Pending or rejected becomes approved | Owner → seller dashboard |
| Changes required | Pending becomes rejected | Owner → correction checklist |
| Unpublished | Approved becomes unpublished | Owner → current status |
| Republished | Unpublished becomes approved | Owner → dashboard |

Use persisted status transitions. Rejected → approved is approval even when the adapter says republish. No duplicate receipts on refresh, no historical backfill, no buyer digests, auth links, push, tracking pixels, marketing or bulk recipient lists.

## Implementation order after approval

1. Approve copy, transactional classification, opt-out rules, retention, monitored sender and reply address. Verify domain slots, current auth usage and provider limits. Consider notify.thetibu.in only after approval. Review provider-supplied DKIM, SPF, return-path MX and DMARC alignment separately. Preserve mailbox routing and existing authentication mail.
2. Introduce a new private outbox and event-ledger migration with RLS and no browser grants. Enqueue in the same transaction as the source event. Reuse the application event ID for admin alerts and the seller receipt. Use moderation record IDs for decisions. Deduplicate by event, channel and recipient, accounting for any dual-role recipient. Store opaque references, version, state, attempts and timestamps. No historical migration edits.
3. Build an authenticated server worker with a send-only secret and disabled default switch. Claim small batches with short leases and SKIP LOCKED, commit before transport, then revalidate verified address, active role, ownership, current state and deletion. Suppress stale events and revoked recipients. Do not include raw reasons, contacts or persistent login tokens. Use allowlisted HTTPS routes with login and role rechecks.
4. Use stable idempotency keys and bounded retries inside the verified provider window. Reconcile ambiguous older attempts before replay. Respect Retry-After, back off with jitter, stop permanent failures and isolate exhausted items. Never make provider availability a condition of in-app delivery.
5. Verify webhook signatures over original bytes, timestamp and event identity. Deduplicate replay and tolerate out-of-order events. Distinguish accepted, delivered, delayed, failed, bounced and complained. Suppress hard bounces and complaints. Alert on stalled work and quota pressure using aggregate logs. Delivery status alone cannot establish inbox placement.
6. Test fake transport first, including concurrency, rollback, stale decisions, role loss, escaping, forged links, webhook replay, timeouts and quota exhaustion. Check keyboard, dark mode, large text, images off, 320–600 px, Gmail, Outlook and Apple Mail. Only after explicit send authority use allowlisted provider tests, then a separately approved staff pilot.
7. Start with spending disabled. Example with two admins and 20 submissions including retries as new application events, plus 20 decisions, gives 20 × 3 + 20 = 80 messages/day or 2,400 over 30 days before auth traffic. Reserve auth capacity first. Confirm current quotas, rate limits, idempotency window, regional costs and available capacity at approval. Hard-stop before limits, no automatic upgrades.
8. Release only after sign-off on rendering, zero duplicate or misdirected messages, suppression and recovery. Roll back by stopping the worker, suspending new enqueue if authorized and preserving leases, idempotency records and outcomes for reconciliation. Keep in-app alerts and auth mail running.

## Decisions

- Laiba approves wording, sender identity, escalation mailbox, recipients, preference rules and retention.
- Engineering reviews database isolation, provider controls, privacy, caps and monitoring.
- Owner authorizes implementation separately from DNS, credentials, testing with real recipients, production activation and any charge. No proposed action here constitutes consent.
