# Outage Chronicles Deployment

## Contract

Build and test the Move package:

```bash
sui move build --path contracts/outage_chronicles
sui move test --path contracts/outage_chronicles
```

Publish to the target network:

```bash
sui client switch --env testnet
sui client publish contracts/outage_chronicles --gas-budget 100000000 --json
```

From the publish JSON, copy:

- `packageId` from the published package object.
- `MintConfig` object ID from the created shared object.
- `AdminCap` object ID from the object owned by the publisher address.

## Frontend

Create `apps/web/.env.local` from `apps/web/.env.example` and fill the three object IDs:

```bash
NEXT_PUBLIC_SUI_NETWORK=testnet
NEXT_PUBLIC_PACKAGE_ID=0x...
NEXT_PUBLIC_MINT_CONFIG_ID=0x...
NEXT_PUBLIC_ADMIN_CAP_ID=0x...
NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH=nft.png
NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT=2026-06-21T15:59:59.000Z
```

Run locally:

```bash
bun --cwd apps/web dev
```

Build the Next.js app:

```bash
bun --cwd apps/web build
```

Chapter 2 voting adds API routes backed by Cloudflare D1, so the live deployment must use the OpenNext Worker path below. A static Cloudflare Pages export cannot serve the vote API routes or access D1 storage.

If you need a legacy Chapter 1-only static preview, temporarily use a static-export-only build before deploying to Pages. Do not use that path for Chapter 2 voting.

For Worker deployment, build with OpenNext:

```bash
bun --cwd apps/web cf:build
```

Deploy the OpenNext Worker:

```bash
bun --cwd apps/web cf:deploy
```

OpenNext can require WSL or a Linux CI runner on Windows because its bundler creates symlinks while copying traced server files. A native Windows build can fail with `EPERM: operation not permitted, symlink ...` even after the Next.js build succeeds. Because Chapter 2 includes API routes backed by Cloudflare D1, OpenNext Worker deployment is required for voting. Static Pages remains useful for Chapter 1-only static previews.

`NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH` is optional and defaults to `nft.png`. The frontend passes this internal path to the contract, which expands it under `https://sui-outage-images.mindfrog.xyz/`.

`NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT` is the Chapter 2 poll close time in UTC and must be set to the real future deadline before building the frontend.

Public `NEXT_PUBLIC_*` values are bundled at build time, so set them before running the Cloudflare or static Pages build.

## Chapter 2 Vote Storage

Create the Cloudflare D1 database from `apps/web`:

```bash
bunx wrangler d1 create outage-chronicles-votes
```

Wrangler returns a `database_id`. Add that real ID to `apps/web/wrangler.jsonc` under the D1 binding `OUTAGE_VOTES_DB`. For the current `outage-chronicles-votes` database, Wrangler returned `e405fc3d-c51a-4082-a371-bd3f1518a060`:

```jsonc
{
  "d1_databases": [
    {
      "binding": "OUTAGE_VOTES_DB",
      "database_name": "outage-chronicles-votes",
      "database_id": "e405fc3d-c51a-4082-a371-bd3f1518a060"
    }
  ]
}
```

Do not deploy until `database_id` is set to the real Wrangler-returned UUID; the vote API routes require a real D1 binding at runtime.

Apply the Chapter 2 vote schema locally for development:

```bash
bunx wrangler d1 execute OUTAGE_VOTES_DB --local --file db/chapter_vote.sql
```

Apply the same schema to the remote D1 database before deploying the Worker:

```bash
bunx wrangler d1 execute OUTAGE_VOTES_DB --remote --file db/chapter_vote.sql
```

If a database was initialized with an older vote schema before `nonce` was added, migrate or recreate it before deployment so `votes.nonce`, `vote_events.nonce`, and the `idx_vote_events_nonce` unique index exist.
