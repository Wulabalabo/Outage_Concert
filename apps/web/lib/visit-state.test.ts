import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getHasVisited, markVisited } from "./visit-state";

describe("visit-state", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts as a first visit", () => {
    expect(getHasVisited()).toBe(false);
  });

  it("persists that the visitor has opened the dapp", () => {
    markVisited();
    expect(getHasVisited()).toBe(true);
  });

  it("uses injected storage", () => {
    const storage = window.localStorage;

    markVisited(storage);

    expect(getHasVisited(storage)).toBe(true);
  });

  it("is safe when browser storage is unavailable", () => {
    vi.stubGlobal("window", undefined);

    expect(getHasVisited()).toBe(false);
    expect(() => markVisited()).not.toThrow();
  });
});
