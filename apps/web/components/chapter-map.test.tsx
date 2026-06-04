import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterMap } from "./chapter-map";

describe("ChapterMap", () => {
  it("shows Chapter 1 completed when the wallet owns an SFT", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Outage Concert")).toBeInTheDocument();
    expect(screen.getByText("Chapter 1")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Chapter 2")).toBeInTheDocument();
    expect(screen.getByText("Live Vote")).toBeInTheDocument();
  });

  it("shows a thumbnail for each chapter card", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByLabelText("Chapter 1 thumbnail")).toBeInTheDocument();
    expect(screen.getByLabelText("Chapter 2 thumbnail")).toBeInTheDocument();
    expect(screen.getByLabelText("Chapter 3 thumbnail")).toBeInTheDocument();
  });

  it("can use the unified chapter header with the title centered and wallet on the right", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Chapter Select");
    expect(within(screen.getByTestId("chapter-header-right")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("keeps Chapter 1 available when the wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Mint Available")).toBeInTheDocument();
  });
});
