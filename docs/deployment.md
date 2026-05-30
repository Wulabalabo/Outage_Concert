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
```

Run locally:

```bash
bun --cwd apps/web dev
```

Build a static export for Cloudflare Pages:

```bash
bun --cwd apps/web build
```

Use `apps/web/out` as the Cloudflare Pages output directory. In the Cloudflare dashboard, set:

- Root directory: `apps/web`
- Build command: `bun install && bun run build`
- Output directory: `out`

If deploying from the CLI, run this after `bun --cwd apps/web build`:

```bash
bunx wrangler pages deploy apps/web/out --project-name outage-chronicles
```

Optional Cloudflare Workers build with OpenNext:

```bash
bun --cwd apps/web cf:build
```

Deploy the OpenNext Worker:

```bash
bun --cwd apps/web cf:deploy
```

OpenNext can require WSL on Windows because its bundler creates symlinks. The static Pages path above is the recommended deployment target for this client-only wallet app.

`NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH` is optional and defaults to `nft.png`. The frontend passes this internal path to the contract, which expands it under `https://sui-outage-images.mindfrog.xyz/`.

Public `NEXT_PUBLIC_*` values are bundled at build time, so set them before running the Cloudflare or static Pages build.
