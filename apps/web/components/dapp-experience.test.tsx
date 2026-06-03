import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@mysten/dapp-kit-react", () => ({
  useCurrentAccount: () => null,
  useCurrentClient: () => ({ getObject: vi.fn() }),
  useDAppKit: () => ({ signAndExecuteTransaction: vi.fn(), signPersonalMessage: vi.fn() }),
}));

vi.mock("@mysten/dapp-kit-react/ui", () => ({
  ConnectButton: () => <button type="button">Connect</button>,
}));

vi.mock("@/app/providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

beforeEach(() => {
  window.localStorage.clear();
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

    expect(screen.getByRole("button", { name: /Start Concert/i })).toBeInTheDocument();
  });

  it("shows chapter select for returning visitors", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    expect(screen.getByText("Chapter Select")).toBeInTheDocument();
  });

  it("lets returning visitors open chapter 2, connect, and return to chapter select", async () => {
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(screen.getByRole("button", { name: /The Vote/i }));

    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Back to Chapters|Chapter Select/i }));

    expect(screen.getByText("Chapter Select")).toBeInTheDocument();
  });

  it("shows a chapters control on the first-visit concert screen", async () => {
    window.localStorage.clear();
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    expect(screen.getByRole("button", { name: /Chapters|Chapter Select/i })).toBeInTheDocument();
  });
});
