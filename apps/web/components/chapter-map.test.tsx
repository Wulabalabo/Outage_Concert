import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterMap } from "./chapter-map";

describe("ChapterMap", () => {
  it("renders control console title and chapter routing states", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Outage Control Console")).toBeInTheDocument();
    expect(screen.getByText("Chapter 01")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByTestId("chapter-1-status-light")).toHaveAttribute("data-state", "complete");
    expect(screen.getByText("Chapter 02")).toBeInTheDocument();
    expect(screen.getByText("Live Vote")).toBeInTheDocument();
    expect(screen.getByText("Chapter 03")).toBeInTheDocument();
    expect(screen.getByText("Locked")).toBeInTheDocument();
  });

  it("shows Chapter 1 mint state when wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Mint Available")).toBeInTheDocument();
    expect(screen.queryByText("Completed")).not.toBeInTheDocument();
    expect(screen.getByTestId("chapter-1-status-light")).toHaveAttribute("data-state", "live");
  });

  it("uses thumbnail alignment and status lights", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByLabelText("Chapter 1 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByLabelText("Chapter 2 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByLabelText("Chapter 3 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByTestId("chapter-2-status-light")).toHaveAttribute("data-state", "live");
    expect(screen.getByTestId("chapter-3-status-light")).toHaveAttribute("data-state", "locked");
  });

  it("keeps unified header with wallet on right", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByTestId("app-menu-bar")).toHaveClass(
      "grid-cols-1",
      "sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)]",
    );
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Outage Control Console");
    expect(within(screen.getByTestId("header-actions")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("allows vertical scrolling without horizontal overflow", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByRole("main")).toHaveClass("overflow-x-hidden", "overflow-y-auto");
    expect(screen.getByRole("button", { name: /The Outage Concert/i })).toHaveClass("motion-safe:hover:-translate-y-1");
  });
});
