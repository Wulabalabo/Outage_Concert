import "@testing-library/jest-dom/vitest";
import { createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell";

function renderShell(
  menuActions?: React.ReactNode,
  props?: Partial<React.ComponentProps<typeof AppShell>>,
  children: React.ReactNode = <div>Mint controls</div>,
) {
  return render(
    <AppShell
      connectButton={<button type="button">Connect</button>}
      desktopLeftPanel={<div>Admin controls</div>}
      isMobileMintOpen={false}
      menuActions={menuActions}
      onMobileMintClose={vi.fn()}
      onMobileMintOpen={vi.fn()}
      visual={(isConcertStarted) => (
        <div data-started={isConcertStarted ? "true" : "false"} data-testid="visual">
          Video
        </div>
      )}
      {...props}
    >
      {children}
    </AppShell>,
  );
}

describe("AppShell", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue("[00:01.000]First lyric\n[00:03.500]Second lyric"),
      }),
    );
    Object.defineProperty(window.HTMLMediaElement.prototype, "play", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(window.HTMLMediaElement.prototype, "pause", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the Outage Concert brand and an unscaled wallet wrapper", () => {
    renderShell();

    expect(screen.getByText("Outage Concert")).toBeInTheDocument();
    expect(screen.getByTestId("brand-logo")).toHaveClass("h-11", "w-11", "sm:h-14", "sm:w-14");
    expect(screen.getByTestId("connect-wallet-wrap")).toHaveClass("max-w-full");
    expect(screen.getByTestId("connect-wallet-wrap")).not.toHaveClass("scale-[1.08]");
  });

  it("renders page navigation actions inside the header menu", () => {
    renderShell(<button type="button">Chapters</button>);

    expect(within(screen.getByTestId("header-menu")).getByRole("button", { name: "Chapters" })).toBeInTheDocument();
  });

  it("uses a three-part header with chapter navigation on the left and wallet on the right", () => {
    renderShell(<button type="button">Chapters</button>, { title: "Chapter 01 / The Outage Concert" });

    expect(screen.getByTestId("app-menu-bar")).toHaveClass(
      "sticky",
      "top-0",
      "z-[120]",
    );
    expect(screen.getByTestId("app-menu-bar-frame")).toHaveClass(
      "max-w-[1500px]",
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
      "sm:grid-cols-[minmax(0,1fr)_minmax(0,26.5rem)_minmax(0,1fr)]",
    );
    expect(within(screen.getByTestId("header-left")).getByRole("button", { name: "Chapters" })).toBeInTheDocument();
    expect(screen.getByTestId("header-title")).toHaveTextContent("Outage Concert");
    expect(screen.getByTestId("header-title-copy")).toHaveClass("w-48", "sm:w-[22rem]");
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Chapter 01 / The Outage Concert");
    expect(within(screen.getByTestId("header-actions")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
    expect(screen.getByTestId("header-actions")).toHaveClass("relative", "z-[121]", "overflow-visible");
    expect(screen.getByTestId("connect-wallet-wrap")).toHaveClass("overflow-visible");
    expect(screen.getByTestId("connect-wallet-wrap")).not.toHaveClass("overflow-hidden");
  });

  it("reserves lower page space for future lyrics", () => {
    renderShell();

    expect(screen.getByTestId("lyrics-reserve")).toHaveClass("h-20", "lg:h-24");
    expect(screen.queryByTestId("homepage-risk-disclaimer")).not.toBeInTheDocument();
  });

  it("keeps the start overlay focused on starting the concert", () => {
    renderShell();

    expect(screen.getByTestId("homepage-start-panel")).toContainElement(
      screen.getByRole("button", { name: "开始演唱会" }),
    );
    expect(screen.queryByTestId("homepage-risk-notice")).not.toBeInTheDocument();
  });

  it("removes the start panel after the concert starts", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    await waitFor(() => expect(screen.queryByTestId("homepage-start-panel")).not.toBeInTheDocument());
    expect(screen.getByTestId("current-lyric")).toBeInTheDocument();
  });

  it("loads LRC lyrics and reveals the current lyric progressively", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const audio = document.querySelector("audio");
    expect(audio).not.toBeNull();
    expect(fetch).toHaveBeenCalledWith("/bg.lrc");

    audio!.currentTime = 1;
    fireEvent(audio!, new Event("timeupdate"));

    await waitFor(() => expect(screen.getByTestId("current-lyric")).toHaveTextContent("F"));

    audio!.currentTime = 3.5;
    fireEvent(audio!, new Event("timeupdate"));

    await waitFor(() => expect(screen.getByTestId("current-lyric")).toHaveTextContent("S"));
  });

  it("styles the lyric line as a larger raised caption with looser spacing", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const lyric = await screen.findByTestId("current-lyric");

    expect(lyric).toHaveClass("text-3xl", "sm:text-4xl", "lg:text-5xl", "tracking-[0.14em]", "uppercase");
    expect(lyric).toHaveClass("-translate-y-3", "lg:-translate-y-5");
  });

  it("slides the previous lyric left when the next lyric starts", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const audio = document.querySelector("audio");
    expect(audio).not.toBeNull();

    audio!.currentTime = 1;
    fireEvent(audio!, new Event("timeupdate"));
    await waitFor(() => expect(screen.getByTestId("current-lyric")).toHaveTextContent("F"));

    audio!.currentTime = 3.5;
    fireEvent(audio!, new Event("timeupdate"));

    await waitFor(() => expect(screen.getByTestId("previous-lyric")).toHaveTextContent("FIRST LYRIC"));
    expect(screen.getByTestId("previous-lyric")).toHaveClass("animate-[lyric-slide-left_520ms_ease-out_forwards]");
  });

  it("shows the pre-concert gate before media and mint controls start", () => {
    renderShell();

    const audio = document.querySelector("audio");

    expect(audio).toHaveAttribute("src", "/bg.mp3");
    expect(audio).not.toHaveAttribute("autoplay");
    expect(window.HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "开始演唱会" })).toBeInTheDocument();
    expect(screen.queryByText("Mint controls")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mute background song" })).not.toBeInTheDocument();
    expect(screen.getAllByTestId("visual")[0]).toHaveAttribute("data-started", "false");
  });

  it("starts media and reveals mint controls after the concert starts", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: "开始演唱会" })).not.toBeInTheDocument();
    expect(screen.getByText("Mint controls")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restart background song" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause background song" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mute background song" })).toBeInTheDocument();
    expect(screen.getAllByTestId("visual")[0]).toHaveAttribute("data-started", "true");
  });

  it("pauses and resumes audio and the visual stage from header controls", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Pause background song" }));

    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Play background song" })).toBeInTheDocument();
    expect(screen.getAllByTestId("visual")[0]).toHaveAttribute("data-started", "false");

    fireEvent.click(screen.getByRole("button", { name: "Play background song" }));

    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: "Pause background song" })).toBeInTheDocument();
    expect(screen.getAllByTestId("visual")[0]).toHaveAttribute("data-started", "true");
  });

  it("restarts audio playback from the beginning", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));
    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1));

    const audio = document.querySelector("audio");
    expect(audio).not.toBeNull();
    audio!.currentTime = 3.5;

    fireEvent.click(screen.getByRole("button", { name: "Restart background song" }));

    expect(audio).toHaveProperty("currentTime", 0);
    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2));
    expect(screen.getAllByTestId("visual")[0]).toHaveAttribute("data-started", "true");
  });

  it("uses a speaker control for muting without sitting flush against wallet controls", async () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const speakerButton = await screen.findByRole("button", { name: "Mute background song" });

    expect(screen.getByTestId("header-actions")).toHaveClass("gap-2", "sm:gap-6");
    expect(speakerButton).toHaveClass("h-11", "w-11");
    expect(speakerButton).toHaveAttribute("title", "Mute background song");
    fireEvent.click(speakerButton);

    expect(screen.getByRole("button", { name: "Unmute background song" })).toBeInTheDocument();
    expect(document.querySelector("audio")).toHaveProperty("muted", true);
  });

  it("renders the mobile mint panel as a keyboard-operable dialog", async () => {
    const onMobileMintClose = vi.fn();
    renderShell(undefined, {
      isMobileMintOpen: true,
      onMobileMintClose,
    });

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const dialog = await screen.findByRole("dialog", { name: "Mint Panel" });
    const closeButton = screen.getByRole("button", { name: "Close mint panel" });

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(closeButton).toHaveClass("h-11", "w-11");
    expect(closeButton).toHaveFocus();

    const tabEvent = createEvent.keyDown(dialog, { key: "Tab" });
    fireEvent(dialog, tabEvent);

    expect(tabEvent.defaultPrevented).toBe(true);
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(onMobileMintClose).toHaveBeenCalledTimes(1);
  });

  it("keeps tab focus cycling through controls inside the mobile mint dialog", async () => {
    renderShell(
      undefined,
      {
        isMobileMintOpen: true,
      },
      <button type="button">Confirm Mint</button>,
    );

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    const dialog = await screen.findByRole("dialog", { name: "Mint Panel" });
    const closeButton = screen.getByRole("button", { name: "Close mint panel" });
    const confirmButton = within(dialog).getByRole("button", { name: "Confirm Mint" });

    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(confirmButton).toHaveFocus();

    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(closeButton).toHaveFocus();
  });

  it("keeps the desktop video stage from being hidden by a near-black overlay", () => {
    const { container } = renderShell();

    expect(screen.getAllByTestId("visual")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));
    expect(screen.getByText("Mint controls")).toBeInTheDocument();
    expect(screen.getByTestId("desktop-panel-frame")).toHaveClass("overflow-visible", "p-7");
    expect(container.innerHTML).not.toContain("rgba(0,0,0,0.88)");
  });

  it("places optional desktop controls on the left side of the video stage", () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "开始演唱会" }));

    expect(screen.getByText("Admin controls")).toBeInTheDocument();
    expect(screen.getByTestId("desktop-left-panel-frame")).toHaveClass("justify-start", "pl-4", "xl:pl-7");
    expect(screen.getByTestId("desktop-panel-frame")).not.toHaveTextContent("Admin controls");
  });
});
