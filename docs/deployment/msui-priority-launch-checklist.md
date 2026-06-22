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
- [ ] Active voter window cap: `<SUI amount>`

Reminder: each voter pass defaults to a 100 SUI cap. The active voter window cap is configured separately and limits the aggregate voter-priority window.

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
- [ ] Testnet SFT reward claim rehearsal digests:
  - `<digest>`
- [ ] Testnet verification notes: `<notes>`

## Local Verification

- [x] `bun run move:msui:test` passed on 2026-06-22: 33 tests passed.
- [x] `bun run web:test` passed on 2026-06-22: 27 files and 380 tests passed.
- [x] `bun run web:typecheck` passed on 2026-06-22.
- [x] `bun run web:build` passed on 2026-06-22 with repo-local `XDG_CONFIG_HOME`.
- [x] `sui move build --path contracts/micro_suitegy --build-env mainnet` passed on 2026-06-22 and updated `contracts/micro_suitegy/Move.lock`.
- [ ] `bun run web:cf:build` must be rerun on WSL or Linux before mainnet deployment.
  - Windows/OpenNext local result on 2026-06-22: OpenNext built the Next.js app, then failed bundling the server function because esbuild could not read `.open-next/server-functions/default/node_modules/.bun/next@16.2.6+d0e719b86e9808b5/node_modules/react`, `react-dom`, and `styled-jsx` (`Access is denied`) and then could not resolve `styled-jsx`.

## Move Publish Preflight

- [x] Mainnet launch depends on the already published Outage package. Do not republish `contracts/outage_chronicles` for the MSUI launch.
- [x] Published Outage mainnet package ID: `0x4d44f25e1f09ce78b7aeb7d8cc0803592a9d8cbea79890eb1b7fe2dab7d99058`.
- [x] Outage mainnet publish metadata source: `contracts/outage_chronicles/Published.toml` (`published.mainnet.published-at` and `original-id` match the package ID above).
- [ ] Keep the MSUI dependency as `outage_chronicles = { local = "../outage_chronicles" }` and rely on `contracts/outage_chronicles/Published.toml` for mainnet address resolution. Do not publish with `--with-unpublished-dependencies`.
- [ ] Before final MSUI publish, rerun:

```bash
sui move build --path contracts/micro_suitegy --build-env mainnet
```

- [ ] Commit the resulting `contracts/micro_suitegy/Move.lock` before final publish.
- [ ] Final publish command: `<command>`
- [ ] Final publish digest: `<digest>`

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
