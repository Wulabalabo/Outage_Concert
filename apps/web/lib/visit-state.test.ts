import { beforeEach, describe, expect, it } from "vitest";
import { getHasVisited, markVisited } from "./visit-state";

describe("visit-state", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts as a first visit", () => {
    expect(getHasVisited()).toBe(false);
  });

  it("persists that the visitor has opened the dapp", () => {
    markVisited();
    expect(getHasVisited()).toBe(true);
  });
});
