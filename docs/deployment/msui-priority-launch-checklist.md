# MSUI Priority Launch Checklist

This checklist records the operational artifacts for the Micro SUItegy priority launch.

## Voter Snapshot

- [ ] D1 database name: `outage-chronicles-votes`
- [ ] D1 environment: `<local | preview | production | other>`
- [ ] D1 binding: `OUTAGE_VOTES_DB`
- [ ] Poll ID: `chapter-2-next-signal`
- [ ] Snapshot export command:

```bash
bun run --cwd apps/web msui:voters:export --database outage-chronicles-votes --remote --output <path-to-snapshot.json>
```

- [ ] Snapshot validation command:

```bash
bun run --cwd apps/web msui:voters:validate <path-to-snapshot.json> --min-count <n> --max-count 100
```

- [ ] Snapshot file path: `<path>`
- [ ] Snapshot file hash: `<sha256>`
- [ ] Snapshot capturedAt: `<ISO-8601 timestamp>`
- [ ] Snapshot wallet count: `<count>`

Reminder: the priority voter allocation is capped at 100 SUI total for eligible Chapter 2 voters.

## Voter Pass Issuance

- [ ] Voter pass recipient source: `<snapshot file path and hash>`
- [ ] Voter pass issuance transaction digests:
  - `<digest>`
- [ ] Voter pass package ID: `<package id>`
- [ ] Voter pass object/type IDs: `<object or type ids>`
- [ ] Operator wallet: `<address>`

## SFT Holder Snapshot

- [ ] SFT holder snapshot source: `<indexer query | explorer export | internal script | other>`
- [ ] SFT holder snapshot file path: `<path>`
- [ ] SFT holder snapshot file hash: `<sha256>`
- [ ] SFT holder count: `<count>`
- [ ] SFT collection/type ID: `<type id>`

Reminder: the sponsored reward framing is 100 MSUI SFT for eligible SFT holders.

## BurnPermit Issuance

- [ ] BurnPermit recipient source: `<SFT holder snapshot file path and hash>`
- [ ] BurnPermit issuance transaction digests:
  - `<digest>`
- [ ] BurnPermit package ID: `<package id>`
- [ ] BurnPermit object/type IDs: `<object or type ids>`
- [ ] Operator wallet: `<address>`

## Testnet Rehearsal

- [ ] Testnet package ID: `<package id>`
- [ ] Testnet object IDs: `<object ids>`
- [ ] Testnet voter pass issuance digest: `<digest>`
- [ ] Testnet BurnPermit issuance digest: `<digest>`
- [ ] Testnet claim/redeem rehearsal digests:
  - `<digest>`
- [ ] Testnet verification notes: `<notes>`

## Local Verification

- [x] `bun run move:msui:test` passed on 2026-06-22: 29 tests passed.
- [x] `bun run web:test` passed on 2026-06-22: 27 files and 368 tests passed.
- [x] `bun run web:typecheck` passed on 2026-06-22.
- [x] `bun run web:build` passed on 2026-06-22 with repo-local `XDG_CONFIG_HOME`.
- [ ] `bun run web:cf:build` must be rerun on WSL or Linux before mainnet deployment.
  - Windows/OpenNext local result on 2026-06-22: OpenNext built the Next.js app, then failed bundling the server function because esbuild could not read `.open-next/server-functions/default/node_modules/.bun/next@16.2.6+d0e719b86e9808b5/node_modules/react`, `react-dom`, and `styled-jsx` (`Access is denied`) and then could not resolve `styled-jsx`.

## Mainnet Launch Records

- [ ] Final mainnet package ID: `<package id>`
- [ ] Final mainnet treasury/vault object IDs: `<object ids>`
- [ ] Final mainnet VoterPass type/object IDs: `<type or object ids>`
- [ ] Final mainnet BurnPermit type/object IDs: `<type or object ids>`
- [ ] Final mainnet admin/operator addresses: `<addresses>`
- [ ] Final mainnet launch transaction digests:
  - `<digest>`
- [ ] Public announcement link: `<url>`
- [ ] Post-launch monitoring owner: `<name/address>`
