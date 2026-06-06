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
    );
    expect(screen.getByTestId("app-menu-bar-frame")).toHaveClass(
      "max-w-[1500px]",
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
      "sm:grid-cols-[minmax(0,1fr)_minmax(0,26.5rem)_minmax(0,1fr)]",
    );
    expect(screen.getByTestId("header-left")).toHaveClass("col-start-1", "row-start-2", "justify-self-start");
    expect(screen.getByTestId("header-title")).toHaveTextContent("Outage Concert");
    expect(screen.getByTestId("header-title-copy")).toHaveClass("w-48", "sm:w-[22rem]");
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Chapter 2: The Vote");
    expect(screen.getByTestId("header-actions")).toHaveClass("col-start-2", "row-start-2", "justify-self-end");
  });
});
