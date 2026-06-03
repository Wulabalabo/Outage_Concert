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
NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT=2026-01-01T00:00:00Z
```

Run locally:

```bash
bun --cwd apps/web dev
```

Build a static export for Cloudflare Pages:

```bash
bun --cwd apps/web build
```

Use `apps/web/out` as the Cloudflare Pages output directory. This static Pages deployment can serve the static UI, but it cannot serve Chapter 2 vote API routes or access D1 storage. For a live voting deployment, use the OpenNext Worker deployment below.

In the Cloudflare dashboard, set:

- Root directory: `apps/web`
- Build command: `bun install && bun run build`
- Output directory: `out`

If deploying from the CLI, run this after `bun --cwd apps/web build`:

```bash
bunx wrangler pages deploy apps/web/out --project-name outage-chronicles
```

Cloudflare Workers build with OpenNext:

```bash
bun --cwd apps/web cf:build
```

Deploy the OpenNext Worker:

```bash
bun --cwd apps/web cf:deploy
```

OpenNext can require WSL on Windows because its bundler creates symlinks. Because Chapter 2 includes API routes backed by Cloudflare D1, OpenNext Worker deployment is required for voting. Static Pages remains useful for previewing static UI only.

`NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH` is optional and defaults to `nft.png`. The frontend passes this internal path to the contract, which expands it under `https://sui-outage-images.mindfrog.xyz/`.

`NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT` is the Chapter 2 poll close time in UTC and must be set before building the frontend.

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
