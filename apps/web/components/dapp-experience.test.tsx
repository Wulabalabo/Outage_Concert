import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockCurrentAccount = vi.hoisted(() => ({
  value: null as null | { address: string },
}));

vi.mock("@mysten/dapp-kit-react", () => ({
  useCurrentAccount: () => mockCurrentAccount.value,
  useCurrentClient: () => ({ getObject: vi.fn() }),
  useDAppKit: () => ({ signAndExecuteTransaction: vi.fn(), signPersonalMessage: vi.fn() }),
}));

vi.mock("@mysten/dapp-kit-react/ui", () => ({
  ConnectButton: () => <button type="button">Connect</button>,
}));

vi.mock("@/app/providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/chapter-page-header", () => ({
  ChapterPageHeader: ({
    leftSlot,
    rightSlot,
    title,
  }: {
    leftSlot?: React.ReactNode;
    rightSlot?: React.ReactNode;
    title: string;
  }) => (
    <header data-testid="chapter-page-header">
      <div data-testid="chapter-header-left">{leftSlot}</div>
      <div data-testid="chapter-page-title">{title}</div>
      <div data-testid="chapter-header-right">{rightSlot}</div>
    </header>
  ),
}));

beforeEach(() => {
  window.localStorage.clear();
  mockCurrentAccount.value = null;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        poll: {},
        results: {
          byOption: {},
          totalHolderVotes: 0,
          totalPublicVotes: 0,
          totalRawVotes: 0,
          totalWeightedVotes: 0,
        },
      }),
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LoopPreview", () => {
  beforeEach(() => {
    Object.defineProperty(window.HTMLMediaElement.prototype, "play", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(window.HTMLMediaElement.prototype, "pause", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("keeps the full background video framing unobstructed", async () => {
    const { LoopPreview } = await import("./dapp-experience");

    expect(LoopPreview).toBeTypeOf("function");

    const { container } = render(<LoopPreview isActive={false} />);
    const video = container.querySelector("video");

    expect(video).not.toHaveClass("scale-[1.12]", "blur-[1.5px]");
    expect(screen.queryByTestId("texture-grain")).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain("rgba(0,0,0,0.66)");
  });

  it("keeps the background paused and grayscale before the concert starts", async () => {
    const { LoopPreview } = await import("./dapp-experience");

    const { container } = render(<LoopPreview isActive={false} />);
    const video = container.querySelector("video");

    expect(video).not.toHaveAttribute("autoplay");
    expect(video).toHaveClass("grayscale");
    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(window.HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it("plays the background video after the concert starts", async () => {
    const { LoopPreview } = await import("./dapp-experience");

    const { container } = render(<LoopPreview isActive />);
    const video = container.querySelector("video");

    expect(video).toHaveAttribute("autoplay");
    expect(video).not.toHaveClass("grayscale");
    expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});

describe("DappExperience", () => {
  it("shows the concert start screen on first visit", async () => {
    window.localStorage.clear();
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    expect(screen.getByRole("button", { name: "开始演唱会" })).toBeInTheDocument();
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("第一章 / 停机演唱会");
    expect(screen.queryByTestId("homepage-risk-notice")).not.toBeInTheDocument();
    expect(screen.getByTestId("lyrics-reserve")).not.toHaveTextContent("没有项目方");
  });

  it("shows Outage Control Console for returning visitors", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    expect(await screen.findByText("Outage Control Console")).toBeInTheDocument();
    expect(screen.getByTestId("chapter-map-risk-notice")).toHaveTextContent("没有项目方，只有一个开发者");
  });

  it("keeps the first render stable before reading returning visitor state", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    expect(renderToString(<DappExperience />)).toContain("开始演唱会");

    render(<DappExperience />);

    expect(await screen.findByText("Outage Control Console")).toBeInTheDocument();
  });

  it("lets returning visitors open chapter 2, connect, and return to Outage Control Console", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(screen.getByRole("button", { name: /脑洞投票/i }));

    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();

    fireEvent.click(within(screen.getByTestId("chapter-header-left")).getByRole("button", { name: "章节" }));

    expect(await screen.findByText("Outage Control Console")).toBeInTheDocument();
  });

  it("lets returning visitors open chapter 3 and return to Outage Control Console", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    expect(screen.getByRole("region", { name: "Micro SUItegy control panel" })).toBeInTheDocument();
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Chapter 03 / Micro SUItegy");
    expect(screen.getByText("Setup required")).toBeInTheDocument();
    expect(screen.getByText("Micro SUItegy config is not deployed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();

    fireEvent.click(within(screen.getByTestId("chapter-header-left")).getByRole("button", { name: "章节" }));

    expect(await screen.findByText("Outage Control Console")).toBeInTheDocument();
  });

  it("keeps chapter 3 mint offline without leaking errors into other chapters", async () => {
    mockCurrentAccount.value = { address: "0x123" };
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    const amountInput = screen.getByLabelText("SUI amount");
    const mintButton = screen.getByRole("button", { name: "Mint MSUI" });
    expect(amountInput).toBeDisabled();
    expect(mintButton).toBeDisabled();

    fireEvent.click(mintButton);

    expect(screen.queryByText("Micro SUItegy mint execution is not wired yet.")).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByTestId("chapter-header-left")).getByRole("button", { name: "章节" }));
    fireEvent.click(await screen.findByRole("button", { name: /停机演唱会/i }));

    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("第一章 / 停机演唱会");
    expect(screen.queryByText("Micro SUItegy mint execution is not wired yet.")).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByTestId("header-menu")).getByRole("button", { name: "章节" }));
    fireEvent.click(await screen.findByRole("button", { name: /脑洞投票/i }));

    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("第二章 / 脑洞投票");
    expect(screen.queryByText("Micro SUItegy mint execution is not wired yet.")).not.toBeInTheDocument();
  });

  it("uses the same left-title-right header layout on chapter 2", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(screen.getByRole("button", { name: /脑洞投票/i }));

    expect(screen.getByRole("main")).toHaveClass("h-dvh", "overflow-x-hidden", "overflow-y-auto");
    expect(within(screen.getByTestId("chapter-header-left")).getByRole("button", { name: "章节" })).toBeInTheDocument();
    expect(within(screen.getByTestId("chapter-page-header")).getByTestId("chapter-page-title")).toHaveTextContent(
      "第二章 / 脑洞投票",
    );
    expect(within(screen.getByTestId("chapter-header-right")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("uses the chapter vote video as a blurred fixed background on chapter 2", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    const { container } = render(<DappExperience />);

    fireEvent.click(screen.getByRole("button", { name: /脑洞投票/i }));

    const background = container.querySelector('[data-testid="vote-page-background"]');
    const video = background?.querySelector("video");

    expect(background).toHaveClass("fixed", "inset-0", "blur-2xl");
    expect(video).toHaveAttribute("src", "/vote.mp4");
    expect(video).toHaveClass("object-cover", "scale-110");
  });

  it("shows the chapters control in the concert menu on the first-visit screen", async () => {
    window.localStorage.clear();
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    expect(within(screen.getByTestId("header-menu")).getByRole("button", { name: "章节" })).toBeInTheDocument();
  });
});
