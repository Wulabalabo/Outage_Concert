import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metadata } from "./layout";

describe("app metadata", () => {
  it("declares a favicon asset for browser tabs", () => {
    expect(metadata.icons).toEqual({
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
      shortcut: "/favicon.svg",
    });
    expect(existsSync("public/favicon.svg")).toBe(true);
  });
});
