import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChapterPageHeader } from "./chapter-page-header";

describe("ChapterPageHeader", () => {
  it("uses the shared app menu bar layout so chapter pages match the concert page", () => {
    render(
      <ChapterPageHeader
        leftSlot={<button type="button">Back to Chapters</button>}
        rightSlot={<button type="button">Connect Wallet</button>}
        title="Chapter 2: The Vote"
      />,
    );

    expect(screen.getByTestId("app-menu-bar")).toHaveClass(
      "sticky",
      "top-0",
      "grid-cols-1",
      "sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)]",
    );
    expect(screen.getByTestId("header-left")).toHaveClass("justify-center", "sm:justify-self-start");
    expect(screen.getByTestId("header-title")).toHaveTextContent("Outage Concert");
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Chapter 2: The Vote");
    expect(screen.getByTestId("header-actions")).toHaveClass("justify-center", "sm:justify-self-end");
  });
});
