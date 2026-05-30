# Sui NFT Dapp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first working Outage Chronicles Sui NFT mint dapp with a Next.js/shadcn frontend, a Sui Move NFT contract, admin mint controls, and Cloudflare deployment notes.

**Architecture:** Use a small monorepo with `apps/web` for the frontend and `contracts/outage_chronicles` for the Move package. Contract state is held in a shared `MintConfig` object plus an owned `AdminCap`; the frontend reads these objects from Sui RPC and builds transaction blocks for public mint and admin updates.

**Tech Stack:** Sui Move, Next.js App Router, TypeScript, Tailwind CSS, shadcn-style local UI primitives, `@mysten/dapp-kit`, `@mysten/sui`, Vitest, Cloudflare OpenNext adapter.

---

## File Structure

- Create `package.json`: root workspace scripts for install, tests, typecheck, and build.
- Create `apps/web/package.json`: frontend package scripts and dependencies.
- Create `apps/web/app/*`: Next.js app entry, metadata, providers, and page.
- Create `apps/web/components/*`: app shell, mint panel, admin panel, living background, and UI primitives.
- Create `apps/web/lib/sui/*`: env parsing, object parsing, admin ownership, and transaction builders.
- Create `apps/web/src/**/*.test.ts`: Vitest coverage for env parsing, object parsing, and transaction intent helpers.
- Create `contracts/outage_chronicles/Move.toml`: Sui Move package manifest.
- Create `contracts/outage_chronicles/sources/outage_chronicles.move`: NFT contract.
- Create `contracts/outage_chronicles/tests/outage_chronicles_tests.move`: Move unit tests.
- Create `docs/deployment.md`: publish and Cloudflare deployment steps.

## Task 1: Root Workspace

**Files:**
- Create: `package.json`
- Create: `.gitignore`

- [ ] **Step 1: Add root workspace scripts**

Create `package.json`:

```json
{
  "name": "outage-chronicles",
  "private": true,
  "workspaces": [
    "apps/*"
  ],
  "scripts": {
    "web:dev": "bun --cwd apps/web dev",
    "web:build": "bun --cwd apps/web build",
    "web:typecheck": "bun --cwd apps/web typecheck",
    "web:test": "bun --cwd apps/web test",
    "move:build": "sui move build --path contracts/outage_chronicles",
    "move:test": "sui move test --path contracts/outage_chronicles"
  }
}
```

- [ ] **Step 2: Add ignored generated files**

Create `.gitignore`:

```gitignore
node_modules/
.next/
.open-next/
.vercel/
.wrangler/
dist/
coverage/
*.log
.env
.env.local
.superpowers/
contracts/outage_chronicles/build/
```

- [ ] **Step 3: Verify root scripts are discoverable**

Run: `bun pm pkg get scripts`

Expected: JSON output includes `web:dev`, `web:test`, `web:typecheck`, `web:build`, `move:build`, and `move:test`.

## Task 2: Move Contract Tests First

**Files:**
- Create: `contracts/outage_chronicles/Move.toml`
- Create: `contracts/outage_chronicles/sources/outage_chronicles.move`
- Create: `contracts/outage_chronicles/tests/outage_chronicles_tests.move`

- [ ] **Step 1: Create minimal Move package and failing tests**

Create `Move.toml`:

```toml
[package]
name = "outage_chronicles"
edition = "2024.beta"

[dependencies]
Sui = { git = "https://github.com/MystenLabs/sui.git", subdir = "crates/sui-framework/packages/sui-framework", rev = "framework/testnet" }

[addresses]
outage_chronicles = "0x0"
```

Create `sources/outage_chronicles.move` with only module/type stubs that do not yet implement required behavior.

Create tests that cover:

```move
#[test]
fun init_starts_paused() { /* asserts mint_enabled false */ }

#[test]
fun admin_updates_metadata_and_toggle() { /* asserts metadata and enabled changes */ }

#[test]
#[expected_failure(abort_code = outage_chronicles::outage_chronicles::EMintPaused)]
fun mint_aborts_when_paused() { /* calls mint while paused */ }

#[test]
#[expected_failure(abort_code = outage_chronicles::outage_chronicles::EEmptyImageUrl)]
fun mint_requires_image_url() { /* opens mint then passes empty URL */ }

#[test]
fun mint_creates_nft_with_current_metadata() { /* asserts name, description, image_url, serial */ }
```

- [ ] **Step 2: Run tests to verify red**

Run: `sui move test --path contracts/outage_chronicles`

Expected: FAIL because the module stubs do not expose the required behavior.

- [ ] **Step 3: Implement the contract**

Implement:

```move
public struct AdminCap has key, store { id: UID }
public struct MintConfig has key { id: UID, name: String, description: String, mint_enabled: bool, mint_count: u64 }
public struct OutageNft has key, store { id: UID, name: String, description: String, image_url: String, serial: u64 }
```

Implement `init`, `set_metadata`, `set_mint_enabled`, `mint`, and test-only accessors needed by the unit tests.

- [ ] **Step 4: Run Move tests to verify green**

Run: `sui move test --path contracts/outage_chronicles`

Expected: PASS for all contract tests.

## Task 3: Frontend Scaffold

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/next.config.ts`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/app/layout.tsx`
- Create: `apps/web/app/page.tsx`
- Create: `apps/web/app/providers.tsx`
- Create: `apps/web/app/globals.css`

- [ ] **Step 1: Add frontend package and config**

Create a Next.js app package with scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

Add dependencies for Next.js, React, Sui dapp kit, Sui SDK, React Query, class utilities, lucide-react, and dev dependencies for TypeScript/Vitest.

- [ ] **Step 2: Install dependencies**

Run: `bun install`

Expected: dependency lockfile and `node_modules` are created.

- [ ] **Step 3: Add app shell entry**

Create `layout.tsx`, `providers.tsx`, `page.tsx`, and `globals.css` using the Stitch Obsidian Electric theme tokens.

- [ ] **Step 4: Verify scaffold**

Run: `bun --cwd apps/web typecheck`

Expected: PASS with no TypeScript errors.

## Task 4: Sui Frontend Helpers With TDD

**Files:**
- Create: `apps/web/lib/sui/config.ts`
- Create: `apps/web/lib/sui/config.test.ts`
- Create: `apps/web/lib/sui/objects.ts`
- Create: `apps/web/lib/sui/objects.test.ts`
- Create: `apps/web/lib/sui/transactions.ts`
- Create: `apps/web/lib/sui/transactions.test.ts`

- [ ] **Step 1: Write env parsing tests**

Tests should assert:

```ts
parseDappConfig({}).isConfigured === false
parseDappConfig(validEnv).isConfigured === true
parseDappConfig(validEnv).network === "testnet"
```

- [ ] **Step 2: Run env tests red**

Run: `bun --cwd apps/web test lib/sui/config.test.ts`

Expected: FAIL because `config.ts` is missing.

- [ ] **Step 3: Implement env parser**

Implement `parseDappConfig(env)` returning either configured IDs or a missing-key list.

- [ ] **Step 4: Run env tests green**

Run: `bun --cwd apps/web test lib/sui/config.test.ts`

Expected: PASS.

- [ ] **Step 5: Write and implement object parser tests**

Tests should parse Sui object field shapes into:

```ts
{ name: "Sui Outage #3", description: "Mint your outage record.", mintEnabled: true, mintCount: 10 }
```

Also test admin ownership helper returns true when a matching object ID exists in the owned object list.

- [ ] **Step 6: Write and implement transaction tests**

Tests should verify the transaction-intent helpers produce the expected target strings:

```ts
`${packageId}::outage_chronicles::mint`
`${packageId}::outage_chronicles::set_metadata`
`${packageId}::outage_chronicles::set_mint_enabled`
```

## Task 5: Stitch UI Components

**Files:**
- Create: `apps/web/components/living-background.tsx`
- Create: `apps/web/components/app-shell.tsx`
- Create: `apps/web/components/mint-panel.tsx`
- Create: `apps/web/components/admin-panel.tsx`
- Create: `apps/web/components/ui/button.tsx`
- Create: `apps/web/components/ui/input.tsx`
- Create: `apps/web/components/ui/textarea.tsx`
- Create: `apps/web/components/ui/card.tsx`
- Create: `apps/web/components/ui/badge.tsx`
- Create: `apps/web/lib/utils.ts`

- [ ] **Step 1: Add local shadcn-style primitives**

Implement small `Button`, `Input`, `Textarea`, `Card`, and `Badge` primitives using `cn()` and Tailwind classes.

- [ ] **Step 2: Add living background**

Implement a dark rain/command-center background layer using CSS gradients and animation, with `prefers-reduced-motion` respected.

- [ ] **Step 3: Add app shell**

Implement fixed desktop sidebar and mobile header. Use lucide icons for nav and wallet/status affordances.

- [ ] **Step 4: Add mint panel**

Implement image URL form, mint status, disabled states, and transaction action callbacks.

- [ ] **Step 5: Add admin panel**

Implement admin-only metadata form and mint switch controls.

- [ ] **Step 6: Run typecheck**

Run: `bun --cwd apps/web typecheck`

Expected: PASS.

## Task 6: Wire Sui Reads And Transactions

**Files:**
- Modify: `apps/web/app/page.tsx`
- Modify: `apps/web/components/mint-panel.tsx`
- Modify: `apps/web/components/admin-panel.tsx`
- Modify: `apps/web/lib/sui/objects.ts`
- Modify: `apps/web/lib/sui/transactions.ts`

- [ ] **Step 1: Add config and object reads to the page**

Use Sui dapp kit hooks to read config object and admin ownership.

- [ ] **Step 2: Wire mint transaction**

Build and sign transaction for `mint(configId, imageUrl)`.

- [ ] **Step 3: Wire admin transactions**

Build and sign transactions for metadata updates and mint enabled toggles.

- [ ] **Step 4: Verify typecheck**

Run: `bun --cwd apps/web typecheck`

Expected: PASS.

## Task 7: Deployment Docs And Final Verification

**Files:**
- Create: `docs/deployment.md`
- Modify: `apps/web/package.json`
- Modify: `apps/web/next.config.ts`

- [ ] **Step 1: Add Cloudflare scripts**

Add scripts for OpenNext Cloudflare build and local preview once dependencies are present.

- [ ] **Step 2: Add deployment documentation**

Document:

```bash
sui client publish contracts/outage_chronicles
bun install
bun --cwd apps/web build
```

Document the required `NEXT_PUBLIC_*` variables.

- [ ] **Step 3: Final verification**

Run:

```bash
sui move test --path contracts/outage_chronicles
bun --cwd apps/web test
bun --cwd apps/web typecheck
bun --cwd apps/web build
```

Expected: all commands exit 0.
