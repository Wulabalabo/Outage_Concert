import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const globalsCss = readFileSync("app/globals.css", "utf8");

function getRuleBody(selector: string) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return globalsCss.match(new RegExp(`${escapedSelector}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? "";
}

describe("global CSS dApp Kit theme", () => {
  it("uses complete CSS color values for dApp Kit popovers and modals", () => {
    const dappKitTheme = getRuleBody("mysten-dapp-kit-connect-button");

    expect(dappKitTheme).toMatch(/--background:\s*(?:hsl|rgb|oklch)\(/);
    expect(dappKitTheme).toMatch(/--foreground:\s*(?:hsl|rgb|oklch)\(/);
    expect(dappKitTheme).toMatch(/--popover:\s*(?:hsl|rgb|oklch)\(/);
    expect(dappKitTheme).toMatch(/--popover-foreground:\s*(?:hsl|rgb|oklch)\(/);
    expect(dappKitTheme).toMatch(/--border:\s*(?:hsl|rgb|oklch)\(/);
  });

  it("keeps the dApp Kit wallet surface above page controls", () => {
    const dappKitTheme = getRuleBody("mysten-dapp-kit-connect-button");

    expect(dappKitTheme).toMatch(/position:\s*relative/);
    expect(dappKitTheme).toMatch(/z-index:\s*122/);
  });
});

describe("global interaction CSS", () => {
  it("sets dark browser chrome and mobile tap behavior", () => {
    expect(getRuleBody("html")).toMatch(/color-scheme:\s*dark/);
    expect(getRuleBody("button")).toMatch(/touch-action:\s*manipulation/);
    expect(getRuleBody("button")).toMatch(/-webkit-tap-highlight-color:\s*rgba\(25,\s*118,\s*255,\s*0\.24\)/);
  });
});

describe("global control room motion CSS", () => {
  it("defines reusable live status and signal fill classes", () => {
    expect(getRuleBody(".control-room-status-light")).toMatch(/border-radius:\s*999px/);
    expect(getRuleBody(".control-room-status-light[data-state=\"live\"]")).toMatch(
      /animation:\s*control-room-pulse/,
    );
    expect(getRuleBody(".control-room-signal-fill")).toMatch(/animation:\s*control-room-signal-fill/);
  });
});
