import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterMap } from "./chapter-map";

vi.mock("@/components/chapter-page-header", () => ({
  ChapterPageHeader({
    leftSlot,
    rightSlot,
    title,
  }: {
    leftSlot?: ReactNode;
    rightSlot?: ReactNode;
    title: string;
  }) {
    return (
      <header
        className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center gap-3 px-4 py-4"
        data-testid="chapter-page-header"
      >
        <div className="flex min-w-0 justify-self-start" data-testid="chapter-header-left">
          {leftSlot}
        </div>
        <div className="min-w-0 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Outage Concert</p>
          <h1 className="truncate text-xl font-bold tracking-normal sm:text-2xl" data-testid="chapter-page-title">
            {title}
          </h1>
        </div>
        <div className="flex min-w-0 justify-self-end" data-testid="chapter-header-right">
          {rightSlot}
        </div>
      </header>
    );
  },
}));

describe("ChapterMap", () => {
  it("renders control console title and chapter routing states", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Outage Control Console")).toBeInTheDocument();
    expect(screen.getByText("第一章")).toBeInTheDocument();
    expect(screen.getByText("停机演唱会")).toBeInTheDocument();
    expect(screen.getByText("已完成")).toBeInTheDocument();
    expect(screen.getByTestId("chapter-1-status-light")).toHaveAttribute("data-state", "complete");
    expect(screen.getByText("Chapter 02")).toBeInTheDocument();
    expect(screen.getByText("投票中")).toBeInTheDocument();
    expect(screen.getByText("Chapter 03")).toBeInTheDocument();
    expect(screen.getByText("Locked")).toBeInTheDocument();
    expect(screen.getByTestId("chapter-map-risk-notice")).toHaveTextContent("没有项目方，只有一个开发者");
    expect(screen.getByTestId("chapter-map-risk-notice")).toHaveTextContent("不构成任何金融或投资建议");
  });

  it("shows Chapter 1 mint state when wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("可领取船票")).toBeInTheDocument();
    expect(screen.queryByText("已完成")).not.toBeInTheDocument();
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

  it("uses the chapter vote video for the Chapter 2 thumbnail", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    const thumbnail = screen.getByLabelText("Chapter 2 thumbnail");
    const video = thumbnail.querySelector("video");

    expect(video).toHaveAttribute("src", "/vote.mp4");
    expect(video).toHaveClass("object-cover", "opacity-85");
  });

  it("keeps unified header with wallet on right", () => {
    render(
      <ChapterMap
        connectButton={<button type="button">Connect</button>}
        hasSft={false}
        menuActions={<button type="button">章节</button>}
        onOpenChapter={vi.fn()}
      />,
    );

    expect(screen.getByTestId("chapter-page-header")).toHaveClass(
      "grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)]",
    );
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Outage Control Console");
    expect(within(screen.getByTestId("chapter-header-left")).getByRole("button", { name: "章节" })).toBeInTheDocument();
    expect(within(screen.getByTestId("chapter-header-right")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("allows vertical scrolling without horizontal overflow", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByRole("main")).toHaveClass("h-dvh", "overflow-x-hidden", "overflow-y-auto");
    expect(screen.getByRole("button", { name: /停机演唱会/i })).toHaveClass("motion-safe:hover:-translate-y-1");
  });

  it("routes only unlocked chapter cards", () => {
    const onOpenChapter = vi.fn();
    render(<ChapterMap hasSft={false} onOpenChapter={onOpenChapter} />);

    fireEvent.click(screen.getByRole("button", { name: /停机演唱会/i }));
    expect(onOpenChapter).toHaveBeenCalledWith("concert");

    fireEvent.click(screen.getByRole("button", { name: /脑洞投票/i }));
    expect(onOpenChapter).toHaveBeenCalledWith("vote");

    expect(screen.queryByRole("button", { name: /Classified Incident/i })).toBeNull();
    expect(screen.getByText("Classified Incident")).toBeInTheDocument();
    expect(screen.getByText("Classified Incident").closest("article")).not.toHaveClass("motion-safe:hover:-translate-y-1");
  });
});
