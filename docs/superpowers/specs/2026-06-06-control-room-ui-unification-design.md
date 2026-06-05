# Control Room UI Unification Design

Date: 2026-06-06

## Summary

Outage Chronicles will unify the Chapter Map and Chapter 2 vote page under an `Incident Control Room` visual system. The selected layout is `Dashboard First`: the vote page should read as a real-time signal dashboard, while the Chapter Map should read as a control console for entering each chapter.

This design intentionally focuses the first implementation pass on `VotePanel` and `ChapterMap`. The existing Concert flow remains largely intact, with only light visual alignment where needed.

## Goals

- Make the app feel like one coherent product instead of separate page styles.
- Redesign the Chapter 2 vote page as a live signal dashboard.
- Redesign the Chapter Map as a control-console chapter selector.
- Keep the existing dark Obsidian Electric theme, but make it more disciplined and operational.
- Improve visual hierarchy, status readability, and interaction feedback without adding noisy animation.

## Non-Goals

- No redesign of the mint transaction flow.
- No major changes to the audio/video Concert experience.
- No backend, poll logic, or Sui contract changes.
- No new image generation requirement for the first pass.
- No unrelated component refactors outside the UI surface needed for this redesign.

## Visual Direction

The selected direction is `Incident Control Room`.

The app should feel like a live incident console:

- Dark operational base: `#04070d`, `#09131d`, `#0b0e14`.
- Electric signal colors: cyan/blue for live state, muted blue-gray for inactive state.
- Small, precise mono labels for operational metadata.
- Thin borders, low-opacity panels, and restrained glow for active/live elements.
- Status lights and signal bars as the main motion language.

Avoid:

- Generic gradient-orb backgrounds.
- Large decorative cards that make the page feel like a landing page.
- Excessive hover movement or floating panels.
- Blue-only monotony without status contrast.
- Card-in-card visual clutter.

## Vote Page Design

The vote page becomes `Chapter 02 / Signal Vote`.

### Layout

Use a responsive dashboard layout:

- Header row:
  - Chapter title and status.
  - Wallet/connect control.
  - Signal strength badge: disconnected, `1x Public Signal`, or `100x Holder Amplifier`.
- Metrics row:
  - `Weighted Signal`
  - `Raw Wallets`
  - `Holder / Public`
- Signal feed panel:
  - Poll state.
  - Vote rule: latest vote wins.
  - Public wallet weight: `1x`.
  - SFT holder weight: `100x`.
  - Result sync/loading state.
- Vote option grid:
  - Option title.
  - Short joke/description.
  - Signal direction text.
  - Weighted/raw result line.
  - Holder/public result line.
  - Signal strength bar.
  - Vote action button.

### Interaction States

- Current selected option gets a cyan border and subtle glow.
- Vote buttons should have clear disabled states for disconnected wallet, closed poll, and submission.
- Loading results should preserve layout and use placeholder values instead of shifting content.
- Errors stay compact and visible near the dashboard, not buried at the bottom.

### Motion

Use motion sparingly:

- Live status light pulse.
- Signal bars animate from zero to current percentage on render/update.
- Selected option glow can intensify briefly after voting.
- Respect `prefers-reduced-motion`.

## Chapter Map Design

The Chapter Map becomes `Outage Control Console`.

### Layout

Keep the three-chapter structure, but make each chapter a control-console module:

- Chapter index.
- Status light.
- Operational status badge.
- Chapter title.
- One short signal description.
- Thumbnail or abstract visual area where existing media supports it.

### Chapter States

- Chapter 1:
  - `Mint Available` when the wallet does not own the SFT.
  - `Completed` when the wallet owns the SFT.
  - Can still open the Concert chapter.
- Chapter 2:
  - `Live Vote`.
  - Strongest active visual treatment.
  - Opens the redesigned signal dashboard.
- Chapter 3:
  - `Locked`.
  - Muted border, muted status light, lower contrast.

## Concert Alignment

The Concert page does not get a major redesign in the first pass. It should only be aligned enough to avoid feeling detached:

- Reuse the same control-room button, panel, border, and live status language where practical.
- Keep the video/audio/lyrics behavior unchanged.
- Avoid changing the primary Concert flow unless a small style adjustment is necessary for consistency.

## Component Boundaries

Likely touched files:

- `apps/web/components/vote-panel.tsx`
- `apps/web/components/vote-panel.test.tsx`
- `apps/web/components/chapter-map.tsx`
- `apps/web/components/chapter-map.test.tsx`
- `apps/web/app/globals.css`
- Possibly `apps/web/tailwind.config.ts` if named animations or keyframes are needed.

Optional shared helpers should stay small:

- A local status-light component if both pages need the same live/locked/completed indicator.
- Shared class constants only when they reduce meaningful duplication.

Do not introduce a full design-system layer for this pass.

## Copy And Localization

The first implementation should also remove visible mojibake in the voting and chapter UI. Broken Chinese text currently damages the perceived quality and should be replaced with clean English or clean Chinese consistently.

Preferred first-pass copy language: English, matching existing Chapter 1 and control-room terminology.

## Testing

Focused tests should cover:

- Vote panel renders dashboard metrics.
- Vote panel renders disconnected, public `1x`, and holder `100x` states.
- Vote option selected state remains accessible through `aria-current` or `aria-pressed`.
- Chapter Map renders Chapter 1 completed/mint states.
- Chapter Map renders Chapter 2 live state.
- Chapter Map renders Chapter 3 locked state.

Manual visual verification should include:

- Desktop vote page.
- Mobile vote page.
- Desktop Chapter Map.
- Mobile Chapter Map.
- Reduced-motion mode where feasible.

## Acceptance Criteria

- Chapter Map and Vote page clearly share the same Incident Control Room visual language.
- Vote page no longer reads as a generic grid of cards; it reads as a live signal dashboard.
- Chapter Map no longer reads as unrelated promotional cards; it reads as chapter routing inside the same console.
- Text is readable on mobile and desktop.
- No visible mojibake remains in touched UI.
- Motion enhances live state without becoming distracting.
- Existing poll behavior, vote submission, and result display semantics remain unchanged.

## Implementation Sequence

1. Clean broken vote/chapter copy in the touched UI.
2. Redesign `VotePanel` into the dashboard-first layout.
3. Redesign `ChapterMap` into the control-console layout.
4. Add only the CSS/keyframes needed for status lights and signal bars.
5. Update focused component tests.
6. Run typecheck and focused tests.
7. Run browser visual checks for desktop and mobile.
