# Sui NFT Dapp Design

Date: 2026-05-30

## Summary

Outage Chronicles is a Sui NFT minting dapp. The first version provides a polished mint experience for ordinary users and a compact admin area for the administrator wallet. The frontend will be rebuilt from the Stitch MCP design system using Next.js, Tailwind CSS, and shadcn/ui rather than embedding Stitch-exported HTML.

The selected visual source is the Stitch project `projects/12412243688054291329`, especially:

- `Outage Chronicles - Immersive Landing`
- `Outage Chronicles - Living Background`

## Goals

- Initialize a maintainable Sui dapp workspace with frontend and Move contract code.
- Build a simple NFT mint contract with admin-controlled mint availability.
- Allow the admin to update the collection `name` and `description`.
- Require each user mint transaction to provide an `image_url`.
- Use the Stitch Obsidian Electric visual system in a Next.js/shadcn implementation.
- Keep the first screen as the usable mint interface, not a marketing landing page.
- Prepare the frontend for Cloudflare deployment.

## Non-Goals

- No marketplace, transfer UI, or NFT gallery beyond basic minted-state feedback.
- No admin allowlist, pricing, royalties, or treasury handling in the first version.
- No direct use of Stitch-exported HTML as production UI.
- No backend API service for the first version.
- No automatic contract deployment from the web app.

## Workspace Structure

The project should use a small monorepo layout:

```text
apps/
  web/
    Next.js frontend
contracts/
  outage_chronicles/
    Sui Move package
docs/
  deployment and contract setup notes
```

The frontend and contract should be independently buildable. Shared generated deployment values will be configured through frontend environment variables rather than hardcoded into components.

## Sui Contract Design

### Objects

`AdminCap`

- Owned object minted to the publisher/admin during package initialization.
- Required for all admin-only entry functions.

`MintConfig`

- Shared object.
- Stores:
  - `name: String`
  - `description: String`
  - `mint_enabled: bool`
  - `mint_count: u64`

`OutageNft`

- Owned NFT object sent to the minter.
- Stores:
  - `id: UID`
  - `name: String`
  - `description: String`
  - `image_url: String`
  - `serial: u64`

### Entry Functions

`init(ctx)`

- Creates `AdminCap`.
- Creates and shares `MintConfig`.
- Sets a default `name`, default `description`, `mint_enabled = false`, and `mint_count = 0`.

`set_metadata(admin_cap, mint_config, name, description, ctx)`

- Requires `AdminCap`.
- Updates `MintConfig.name` and `MintConfig.description`.

`set_mint_enabled(admin_cap, mint_config, enabled, ctx)`

- Requires `AdminCap`.
- Toggles `MintConfig.mint_enabled`.

`mint(mint_config, image_url, ctx)`

- Aborts if `mint_enabled` is false.
- Aborts if `image_url` is empty.
- Increments `mint_count`.
- Creates an `OutageNft` using the current `name` and `description`.
- Transfers the NFT to the transaction sender.

### Errors

- `EMintPaused` when public minting is disabled.
- `EEmptyImageUrl` when `image_url` is empty.

Admin authorization should rely on Move object ownership and function signatures. A caller that does not own `AdminCap` cannot provide it to admin entry functions.

## Frontend Design

### Framework

- Next.js app under `apps/web`.
- TypeScript.
- Tailwind CSS.
- shadcn/ui components.
- Sui wallet integration with `@mysten/dapp-kit`.
- Sui transactions with `@mysten/sui`.
- React Query through the Sui dapp kit provider stack.

### Runtime Configuration

Frontend env vars:

- `NEXT_PUBLIC_SUI_NETWORK`
- `NEXT_PUBLIC_PACKAGE_ID`
- `NEXT_PUBLIC_MINT_CONFIG_ID`
- `NEXT_PUBLIC_ADMIN_CAP_ID`

If required values are missing, the UI should show a clear setup state instead of failing silently.

### User Mint Flow

1. User opens the app.
2. User connects a Sui wallet.
3. App reads `MintConfig`.
4. User enters an `image_url`.
5. User submits a transaction calling `mint`.
6. UI shows pending, success, or failure state.

The mint card should disable submission when:

- Wallet is disconnected.
- Required deployment IDs are missing.
- Minting is paused.
- `image_url` is empty.
- A transaction is already pending.

### Admin Flow

The admin area is compact and appears only when the connected wallet owns the configured `AdminCap`.

Admin controls:

- Update `name`.
- Update `description`.
- Open mint.
- Pause mint.

The admin section should not dominate the public mint experience. It should sit below or adjacent to the mint card as a secondary command panel.

### Read Model

The first version can read `MintConfig` directly from Sui RPC. The UI needs a small client helper that:

- Fetches the shared config object.
- Parses `name`, `description`, `mint_enabled`, and `mint_count`.
- Checks whether the connected address owns the configured `AdminCap`.

## Stitch Design System Implementation

The production UI should follow the Stitch MCP design rather than the temporary visual companion mockup.

### Theme

Name: Obsidian Electric

Core colors:

- Base: `#0b0e14`
- Surface: `#10131a`
- Surface container: `#1d2026`
- Surface high: `#272a31`
- Text: `#e1e2eb`
- Muted text: `#c1c6d6`
- Outline: `#414754`
- Primary: `#1a73e8`
- Primary light: `#adc7ff`
- Secondary: `#00d1ff`
- Tertiary: `#7000ff`
- Error: `#ffb4ab`

Fonts:

- Headline: Sora
- Body: Geist
- Technical labels and addresses: JetBrains Mono

Shape:

- Cards and structural containers: 8px radius.
- Inputs: equal or smaller radius than their parent card.
- Buttons may use pill rounding when matching the Stitch primary action style.

### Layout

Desktop:

- Fixed left command-center navigation.
- Main visual/background area.
- Right-side mint command card.
- Footer links and small system text.

Mobile:

- Top compact header.
- Background remains visible but subdued.
- Mint card becomes the main content.
- Admin controls stack below mint card.

### Visual Layer

The design should evoke the Stitch screenshots:

- Dark, rainy, high-contrast environment.
- Subtle animated/living background treatment.
- NFT/media frame with command-center metadata styling.
- Low-opacity borders and controlled electric glow around primary actions.

Avoid:

- One-note purple/blue gradient page.
- Decorative orbs or generic bokeh backgrounds.
- Marketing hero layout that delays the usable mint form.
- Card-in-card nesting.

## Component Boundaries

Suggested frontend modules:

- `app/providers.tsx`: Sui wallet and query providers.
- `components/app-shell.tsx`: responsive shell and navigation.
- `components/mint-panel.tsx`: public mint form and transaction states.
- `components/admin-panel.tsx`: admin-only controls.
- `components/living-background.tsx`: Stitch-inspired background layer.
- `lib/sui/config.ts`: environment parsing and constants.
- `lib/sui/objects.ts`: config/admin-cap read helpers.
- `lib/sui/transactions.ts`: transaction builders.

The contract module should remain small and focused:

- `sources/outage_chronicles.move`
- `tests/outage_chronicles_tests.move`

## Error Handling

Frontend errors should be visible and actionable:

- Missing deployment IDs: show setup message.
- Wallet disconnected: prompt connect.
- Mint paused: show paused status.
- RPC read failure: show retryable read error.
- Transaction failure: show compact error summary.

Move contract aborts should map to clear UI messages where practical.

## Testing

Contract tests:

- Initial config starts paused.
- Admin can update name and description.
- Admin can open and pause mint.
- Public mint aborts while paused.
- Public mint requires non-empty image URL.
- Public mint creates NFT with current metadata and increments serial.

Frontend tests:

- Mint button disabled for disconnected wallet.
- Mint button disabled when minting is paused.
- Admin panel hidden without `AdminCap`.
- Admin controls render when admin ownership check succeeds.
- Environment parser reports missing deployment IDs.

Visual verification:

- Desktop and mobile screenshots.
- Confirm background is nonblank and content remains readable.
- Confirm text does not overflow buttons, cards, or side navigation.

## Deployment

Cloudflare deployment should use the current Next.js-on-Cloudflare path, with project scripts documented in `apps/web`.

The deployment guide must include:

- Install/build command.
- Cloudflare build output command.
- Required `NEXT_PUBLIC_*` variables.
- Sui package publish command.
- Where to copy `PACKAGE_ID`, `MINT_CONFIG_ID`, and `ADMIN_CAP_ID`.

## Open Questions

- Whether the NFT should implement additional display metadata standards beyond storing fields directly.
- Whether `AdminCap` ID should be hardcoded as an env var or discovered from an indexer later.
- Whether to include a generated default background asset in the repo or implement the living background in CSS/canvas.

For the first implementation, use direct object fields, env var IDs, and a CSS/canvas living background.
