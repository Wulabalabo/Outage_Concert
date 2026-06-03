import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterMap } from "./chapter-map";

describe("ChapterMap", () => {
  it("shows Chapter 1 completed when the wallet owns an SFT", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Chapter 1")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Chapter 2")).toBeInTheDocument();
    expect(screen.getByText("Live Vote")).toBeInTheDocument();
  });

  it("keeps Chapter 1 available when the wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Mint Available")).toBeInTheDocument();
  });
});
