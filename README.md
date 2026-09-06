# Outage Chronicles

A Next.js and Sui application combining collectible minting, holder voting, and an interactive chapter-based interface. The repository name is `Outage_Concert`; the application and packages use **Outage Chronicles**.

The code connects a React frontend to Move contracts and Cloudflare D1-backed APIs. It also contains the **Micro SUItegy** module for reserve/treasury interactions and signal voting.

## Explore the implementation

| Area | Entry point |
| --- | --- |
| Application shell, wallet flows, minting and voting UI | [`apps/web/components/`](apps/web/components/) |
| Sui configuration, object parsing and transaction builders | [`apps/web/lib/sui/`](apps/web/lib/sui/) |
| Server-side ownership checks and vote storage | [`apps/web/lib/server/`](apps/web/lib/server/) |
| HTTP endpoints | [`apps/web/app/api/`](apps/web/app/api/) |
| D1 vote and signal schema | [`apps/web/db/chapter_vote.sql`](apps/web/db/chapter_vote.sql) |
| Collectible minting and burn authorization | [`contracts/outage_chronicles/`](contracts/outage_chronicles/) |
| Micro SUItegy Move package | [`contracts/micro_suitegy/`](contracts/micro_suitegy/) |

Frontend tests cover components, transaction builders, object parsing, configuration, and server helpers. Both Move packages include contract tests. See the scripts in [`package.json`](package.json) for the available checks.

## Local development

Prerequisites: Bun; a Sui-compatible wallet for wallet flows; the Sui CLI if building or testing contracts.

From the repository root:

```sh
bun install --frozen-lockfile
```

Copy [`apps/web/.env.example`](apps/web/.env.example) to `apps/web/.env.local`. Set `NEXT_PUBLIC_SUI_NETWORK` and the package/configuration object IDs for the same network. The example selects Testnet. See the [deployment guide](docs/deployment.md) for the field definitions, optional Micro SUItegy configuration, and D1 setup.

```sh
bun run web:dev
```

Open `http://localhost:3000`. Wallet operations require matching on-chain objects. Voting additionally requires the D1 binding and schema; starting the frontend alone does not provision them.

## Checks

Run from the repository root:

```sh
bun run web:typecheck
bun run web:test
bun run web:build
bun run move:build
bun run move:test
bun run move:msui:build
bun run move:msui:test
```

## Deployment and scope

Read [`docs/deployment.md`](docs/deployment.md) before deployment. The full voting application uses the **OpenNext Cloudflare Worker** path and D1. A static Pages export cannot serve the vote APIs. Native Windows OpenNext builds may require WSL or Linux because of filesystem symlink permissions.

Deployment records are kept with the contracts; they do not establish the current availability of a hosted demo. This README describes the checked-in implementation.
