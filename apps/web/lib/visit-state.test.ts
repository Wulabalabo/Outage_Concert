import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getHasVisited, markVisited } from "./visit-state";

describe("visit-state", () => {
  function createThrowingStorage(overrides: Partial<Storage>): Storage {
    return {
      length: 0,
      clear: vi.fn(),
      getItem: vi.fn(),
      key: vi.fn(),
      removeItem: vi.fn(),
      setItem: vi.fn(),
      ...overrides,
    };
  }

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

  it("returns false when storage reads throw", () => {
    const throwingStorage = createThrowingStorage({
      getItem: () => {
        throw new Error("storage unavailable");
      },
    });

    expect(getHasVisited(throwingStorage)).toBe(false);
  });

  it("does not throw when storage writes throw", () => {
    const throwingStorage = createThrowingStorage({
      setItem: () => {
        throw new Error("storage unavailable");
      },
    });

    expect(() => markVisited(throwingStorage)).not.toThrow();
  });
});
