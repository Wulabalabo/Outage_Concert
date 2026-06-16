import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockCurrentAccount = vi.hoisted(() => ({
  value: null as null | { address: string },
}));
const mockSuiClient = vi.hoisted(() => ({
  getObject: vi.fn(),
  listOwnedObjects: vi.fn(),
}));
const mockDAppKit = vi.hoisted(() => ({
  signAndExecuteTransaction: vi.fn(),
  signPersonalMessage: vi.fn(),
}));
const mockDappConfig = vi.hoisted(() => ({
  value: {
    isConfigured: false as const,
    network: "testnet" as const,
    defaultMintImagePath: "nft.png",
    missing: ["NEXT_PUBLIC_PACKAGE_ID", "NEXT_PUBLIC_MINT_CONFIG_ID", "NEXT_PUBLIC_ADMIN_CAP_ID"],
  } as import("@/lib/sui/config").DappConfig,
}));
const mockMicroSuitegyConfig = vi.hoisted(() => ({
  value: {
    isConfigured: false as const,
    network: "testnet" as const,
    missing: [
      "NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID",
      "NEXT_PUBLIC_MSUI_COIN_TYPE",
    ],
  } as import("@/lib/sui/micro-suitegy-config").MicroSuitegyConfig,
}));

vi.mock("@mysten/dapp-kit-react", () => ({
  useCurrentAccount: () => mockCurrentAccount.value,
  useCurrentClient: () => mockSuiClient,
  useDAppKit: () => mockDAppKit,
}));

vi.mock("@mysten/dapp-kit-react/ui", () => ({
  ConnectButton: () => <button type="button">Connect</button>,
}));

vi.mock("@/app/providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/lib/sui/config", () => ({
  get dappConfig() {
    return mockDappConfig.value;
  },
}));

vi.mock("@/lib/sui/micro-suitegy-config", () => ({
  get microSuitegyConfig() {
    return mockMicroSuitegyConfig.value;
  },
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
  vi.resetModules();
  window.localStorage.clear();
  mockCurrentAccount.value = null;
  mockSuiClient.getObject.mockReset();
  mockSuiClient.listOwnedObjects.mockReset();
  mockSuiClient.getObject.mockResolvedValue({ data: null });
  mockSuiClient.listOwnedObjects.mockResolvedValue({ objects: [] });
  mockDAppKit.signAndExecuteTransaction.mockReset();
  mockDAppKit.signAndExecuteTransaction.mockResolvedValue({
    $kind: "Transaction",
    Transaction: { digest: "defaultDigest", status: { success: true } },
  });
  mockDAppKit.signPersonalMessage.mockReset();
  mockDappConfig.value = {
    isConfigured: false,
    network: "testnet",
    defaultMintImagePath: "nft.png",
    missing: ["NEXT_PUBLIC_PACKAGE_ID", "NEXT_PUBLIC_MINT_CONFIG_ID", "NEXT_PUBLIC_ADMIN_CAP_ID"],
  };
  mockMicroSuitegyConfig.value = {
    isConfigured: false,
    network: "testnet",
    missing: [
      "NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID",
      "NEXT_PUBLIC_MSUI_COIN_TYPE",
    ],
  };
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

function configureMicroSuitegy() {
  mockMicroSuitegyConfig.value = {
    isConfigured: true,
    network: "testnet",
    packageId: "0xmsuipackage",
    reserveStateId: "0xreserve",
    treasuryVaultId: "0xvault",
    adminCapId: "0xmsuiadmin",
    msuiCoinType: "0xmsuipackage::msui::MSUI",
    missing: [],
  };
}

function configureOutageSft() {
  mockDappConfig.value = {
    isConfigured: true,
    network: "testnet",
    packageId: "0xoutagepackage",
    mintConfigId: "0xmintconfig",
    adminCapId: "0xadmincap",
    defaultMintImagePath: "nft.png",
    missing: [],
  };
}

function reserveStateResponse(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      objectId: "0xreserve",
      content: {
        dataType: "moveObject",
        type: "0xmsuipackage::msui::ReserveState",
        fields: {
          mint_enabled: true,
          mint_rate_msui_per_sui: "1500",
          min_mint_mist: "1000000000",
          max_supply_base_units: "21000000000000000000",
          total_minted_base_units: "2500000000",
          total_burned_for_signal_base_units: "0",
          redeem_status: "0",
          risk_sleeve_status: "0",
          governance_mode: "0",
          ...overrides,
        },
      },
    },
  };
}

function treasuryVaultResponse(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      objectId: "0xvault",
      content: {
        dataType: "moveObject",
        type: "0xmsuipackage::msui::TreasuryVault",
        fields: {
          balance: "123450000000",
          total_sui_received_mist: "123450000000",
          total_sui_withdrawn_mist: "0",
          reserved_sui_mist: "0",
          deployed_sui_mist: "0",
          ...overrides,
        },
      },
    },
  };
}

function msuiCoinResponse(balance = "7000000000") {
  return {
    data: {
      content: {
        dataType: "moveObject",
        type: "0x2::coin::Coin<0xmsuipackage::msui::MSUI>",
        fields: { balance },
      },
    },
  };
}

function mockLiveMsuiReads() {
  mockSuiClient.getObject.mockImplementation(({ objectId }: { objectId: string }) => {
    if (objectId === "0xreserve") {
      return Promise.resolve(reserveStateResponse());
    }

    if (objectId === "0xvault") {
      return Promise.resolve(treasuryVaultResponse());
    }

    return Promise.resolve({ data: null });
  });
  mockSuiClient.listOwnedObjects.mockImplementation(({ type }: { type?: string }) => {
    if (type === "0x2::coin::Coin<0xmsuipackage::msui::MSUI>") {
      return Promise.resolve({ objects: [msuiCoinResponse()] });
    }

    return Promise.resolve({ objects: [] });
  });
}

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

  it("reads live Micro SUItegy state without requiring the Outage SFT config", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads();
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    const metrics = await screen.findByTestId("micro-suitegy-metrics");
    expect(within(metrics).getByText("123.45 SUI")).toBeInTheDocument();
    expect(within(metrics).getByText("2.5 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("7 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("1,500 MSUI / SUI")).toBeInTheDocument();
    expect(screen.getByText("Mint open")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeEnabled();

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeEnabled();
  });

  it("executes an MSUI mint transaction and refreshes only Micro SUItegy state on success", async () => {
    configureOutageSft();
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads();
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");
    const outageGetObjectCallsBeforeMint = mockSuiClient.getObject.mock.calls.filter(
      ([call]) => call.objectId === "0xmintconfig" || call.objectId === "0xadmincap",
    ).length;
    const outageOwnedCallsBeforeMint = mockSuiClient.listOwnedObjects.mock.calls.filter(
      ([call]) => call.type === "0x2::kiosk::Kiosk" || call.type?.includes("outage"),
    ).length;

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1.25" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    await screen.findByText("Digest: defaultDigest");
    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledTimes(1);
    expect(mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xreserve")).toHaveLength(2);
    expect(mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xvault")).toHaveLength(2);
    expect(
      mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xmintconfig" || call.objectId === "0xadmincap"),
    ).toHaveLength(outageGetObjectCallsBeforeMint);
    expect(
      mockSuiClient.listOwnedObjects.mock.calls.filter(([call]) => call.type === "0x2::kiosk::Kiosk" || call.type?.includes("outage")),
    ).toHaveLength(outageOwnedCallsBeforeMint);
  });

  it("sums wallet MSUI balance across all owned coin pages", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockSuiClient.getObject.mockImplementation(({ objectId }: { objectId: string }) => {
      if (objectId === "0xreserve") {
        return Promise.resolve(reserveStateResponse());
      }

      if (objectId === "0xvault") {
        return Promise.resolve(treasuryVaultResponse());
      }

      return Promise.resolve({ data: null });
    });
    mockSuiClient.listOwnedObjects.mockImplementation(({ cursor, type }: { cursor?: string | null; type?: string }) => {
      if (type !== "0x2::coin::Coin<0xmsuipackage::msui::MSUI>") {
        return Promise.resolve({ objects: [] });
      }

      if (!cursor) {
        return Promise.resolve({ objects: [msuiCoinResponse("1000000000")], hasNextPage: true, cursor: "page-2" });
      }

      if (cursor === "page-2") {
        return Promise.resolve({ objects: [msuiCoinResponse("2500000000")], hasNextPage: true, cursor: "page-3" });
      }

      return Promise.resolve({ objects: [msuiCoinResponse("3500000000")], hasNextPage: false, cursor: null });
    });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    const metrics = await screen.findByTestId("micro-suitegy-metrics");
    expect(within(metrics).getByText("7 MSUI")).toBeInTheDocument();
    expect(
      mockSuiClient.listOwnedObjects.mock.calls
        .filter(([call]) => call.type === "0x2::coin::Coin<0xmsuipackage::msui::MSUI>")
        .map(([call]) => call.cursor ?? null),
    ).toEqual([null, "page-2", "page-3"]);
  });

  it("keeps reserve and treasury ready when wallet MSUI balance parsing fails", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockSuiClient.getObject.mockImplementation(({ objectId }: { objectId: string }) => {
      if (objectId === "0xreserve") {
        return Promise.resolve(reserveStateResponse());
      }

      if (objectId === "0xvault") {
        return Promise.resolve(treasuryVaultResponse());
      }

      return Promise.resolve({ data: null });
    });
    mockSuiClient.listOwnedObjects.mockResolvedValue({
      objects: [
        {
          data: {
            content: {
              dataType: "moveObject",
              type: "0x2::coin::Coin<0xmsuipackage::msui::MSUI>",
              fields: { balance: "not-a-number" },
            },
          },
        },
      ],
    });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    const metrics = await screen.findByTestId("micro-suitegy-metrics");
    expect(screen.getByText("Mint open")).toBeInTheDocument();
    expect(screen.queryByText("Setup required")).not.toBeInTheDocument();
    expect(within(metrics).getByText("123.45 SUI")).toBeInTheDocument();
    expect(within(metrics).getByText("2.5 MSUI")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Owned MSUI coin balance was not returned as readable coin objects.");
    expect(screen.getByLabelText("SUI amount")).toBeEnabled();
  });

  it("accepts fractional SUI amounts without a leading zero", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads();
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: ".5" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    await screen.findByText("Digest: defaultDigest");
    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Enter a positive SUI amount with up to 9 decimal places.")).not.toBeInTheDocument();
  });

  it("keeps mint retry enabled after an MSUI signing failure", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads();
    mockDAppKit.signAndExecuteTransaction.mockRejectedValueOnce(new Error("Wallet rejected"));
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Wallet rejected");
    expect(screen.getByText("Mint open")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeEnabled();
  });

  it("scopes Micro SUItegy read failures to chapter 3", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockSuiClient.getObject.mockImplementation(({ objectId }: { objectId: string }) => {
      if (objectId === "0xreserve") {
        return Promise.reject(new Error("ReserveState RPC failed"));
      }

      if (objectId === "0xvault") {
        return Promise.resolve(treasuryVaultResponse());
      }

      return Promise.resolve({ data: null });
    });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("ReserveState RPC failed");
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();

    fireEvent.click(within(screen.getByTestId("chapter-header-left")).getByRole("button"));
    fireEvent.click((await screen.findByTestId("chapter-2-status-light")).closest("button")!);

    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent(/脑洞投票|鑴戞礊鎶曠エ/);
    expect(screen.queryByText("ReserveState RPC failed")).not.toBeInTheDocument();
  });

  it("does not sign an MSUI mint for invalid SUI amounts", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads();
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");

    for (const amount of ["", "0", "-1", "1e3", "1.0000000001", "abc"]) {
      fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: amount } });
      fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));
    }

    await waitFor(() => {
      expect(mockDAppKit.signAndExecuteTransaction).not.toHaveBeenCalled();
    });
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
