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
const mockMicroSuitegyTransactions = vi.hoisted(() => ({
  buildMsuiMintTransaction: vi.fn(),
  buildMintWithVoterPassTransaction: vi.fn(),
  buildBurnSftForMsuiTransaction: vi.fn(),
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

vi.mock("@/lib/sui/micro-suitegy-transactions", () => mockMicroSuitegyTransactions);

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
  mockMicroSuitegyTransactions.buildMsuiMintTransaction.mockReset();
  mockMicroSuitegyTransactions.buildMsuiMintTransaction.mockReturnValue({ kind: "public-msui-mint" });
  mockMicroSuitegyTransactions.buildMintWithVoterPassTransaction.mockReset();
  mockMicroSuitegyTransactions.buildMintWithVoterPassTransaction.mockReturnValue({ kind: "voter-pass-msui-mint" });
  mockMicroSuitegyTransactions.buildBurnSftForMsuiTransaction.mockReset();
  mockMicroSuitegyTransactions.buildBurnSftForMsuiTransaction.mockReturnValue({ kind: "sft-reward-claim" });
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
          mint_phase: "2",
          mint_rate_msui_per_sui: "1500",
          min_mint_mist: "1000000000",
          active_window_rate_msui_per_sui: "1500",
          active_window_cap_mist: "100000000000",
          active_window_minted_mist: "12500000000",
          max_supply_base_units: "21000000000000000000",
          total_minted_base_units: "2500000000",
          total_burned_for_signal_base_units: "0",
          redeem_status: "0",
          risk_sleeve_status: "0",
          governance_mode: "0",
          sft_reward_enabled: true,
          sft_reward_sui_equivalent_mist: "1000000000",
          sft_reward_rate_msui_per_sui: "1500",
          sft_reward_sponsored_mist: "100000000000",
          sft_reward_claimed_count: "0",
          sft_reward_max_claim_count: "100",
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

function voterMintPassResponse(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      objectId: "0xvoterpass",
      content: {
        dataType: "moveObject",
        type: "0xmsuipackage::msui::VoterMintPass",
        fields: {
          owner: "0x123",
          cap_mist: "100000000000",
          used_mist: "25000000000",
          ...overrides,
        },
      },
    },
  };
}

function outageSftResponse() {
  return {
    data: {
      objectId: "0xsft",
      content: {
        dataType: "moveObject",
        fields: {
          name: "Outage SFT",
          description: "Outage holder pass",
          image_url: "ipfs://sft",
          serial: "42",
        },
      },
    },
  };
}

function burnPermitResponse() {
  return {
    data: {
      objectId: "0xburnpermit",
      content: {
        dataType: "moveObject",
        fields: {
          sft_id: "0xsft",
          owner: "0x123",
        },
      },
    },
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });

  return { promise, resolve };
}

function mockLiveMsuiReads({
  reserveOverrides = {},
  voterPassObjects = [],
  outageObjects = [],
  burnPermitObjects = [],
}: {
  reserveOverrides?: Record<string, unknown>;
  voterPassObjects?: unknown[];
  outageObjects?: unknown[];
  burnPermitObjects?: unknown[];
} = {}) {
  mockSuiClient.getObject.mockImplementation(({ objectId }: { objectId: string }) => {
    if (objectId === "0xreserve") {
      return Promise.resolve(reserveStateResponse(reserveOverrides));
    }

    if (objectId === "0xvault") {
      return Promise.resolve(treasuryVaultResponse());
    }

    if (objectId === "0xmintconfig") {
      return Promise.resolve({
        data: {
          objectId: "0xmintconfig",
          content: {
            dataType: "moveObject",
            fields: {
              name: "Outage Concert",
              description: "Chapter 1",
              mint_enabled: true,
              mint_count: 1,
              max_mint_count: 100,
            },
          },
        },
      });
    }

    if (objectId === "0xadmincap") {
      return Promise.resolve({ data: { objectId: "0xadmincap", owner: { AddressOwner: "0xadmin" } } });
    }

    return Promise.resolve({ data: null });
  });
  mockSuiClient.listOwnedObjects.mockImplementation(({ type }: { type?: string }) => {
    if (type === "0x2::coin::Coin<0xmsuipackage::msui::MSUI>") {
      return Promise.resolve({ objects: [msuiCoinResponse()] });
    }

    if (type === "0xmsuipackage::msui::VoterMintPass") {
      return Promise.resolve({ objects: voterPassObjects });
    }

    if (type === "0xoutagepackage::outage_chronicles::OutageSft") {
      return Promise.resolve({ objects: outageObjects });
    }

    if (type === "0xoutagepackage::outage_chronicles::BurnPermit") {
      return Promise.resolve({ objects: burnPermitObjects });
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
    expect(screen.getByText("12.5 / 100 SUI used")).toBeInTheDocument();
    expect(screen.getByText("Mint open")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeEnabled();

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeEnabled();
  });

  it("executes a public MSUI mint transaction in public phase and refreshes only Micro SUItegy state on success", async () => {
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
    expect(mockMicroSuitegyTransactions.buildMsuiMintTransaction).toHaveBeenCalledWith({
      packageId: "0xmsuipackage",
      reserveStateId: "0xreserve",
      treasuryVaultId: "0xvault",
      amountMist: "1250000000",
    });
    expect(mockMicroSuitegyTransactions.buildMintWithVoterPassTransaction).not.toHaveBeenCalled();
    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledWith({ transaction: { kind: "public-msui-mint" } });
    expect(mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xreserve")).toHaveLength(2);
    expect(mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xvault")).toHaveLength(2);
    expect(
      mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xmintconfig" || call.objectId === "0xadmincap"),
    ).toHaveLength(outageGetObjectCallsBeforeMint);
    expect(
      mockSuiClient.listOwnedObjects.mock.calls.filter(([call]) => call.type === "0x2::kiosk::Kiosk" || call.type?.includes("outage")),
    ).toHaveLength(outageOwnedCallsBeforeMint);
  });

  it("loads a voter mint pass and executes voter pass mint during voter priority phase", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads({
      reserveOverrides: { mint_phase: "1" },
      voterPassObjects: [voterMintPassResponse()],
    });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    expect(await screen.findByText("75 SUI remaining")).toBeInTheDocument();
    expect(
      mockSuiClient.listOwnedObjects.mock.calls.some(([call]) => call.type === "0xmsuipackage::msui::VoterMintPass"),
    ).toBe(true);
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint with voter pass" }));

    await screen.findByText("Digest: defaultDigest");
    expect(mockMicroSuitegyTransactions.buildMintWithVoterPassTransaction).toHaveBeenCalledWith({
      packageId: "0xmsuipackage",
      reserveStateId: "0xreserve",
      treasuryVaultId: "0xvault",
      voterMintPassId: "0xvoterpass",
      amountMist: "2000000000",
    });
    expect(mockMicroSuitegyTransactions.buildMsuiMintTransaction).not.toHaveBeenCalled();
    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledWith({ transaction: { kind: "voter-pass-msui-mint" } });
  });

  it("does not sign a voter priority mint when the wallet has no voter pass", async () => {
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads({ reserveOverrides: { mint_phase: "1" } });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));

    expect(await screen.findByText("Wallet does not hold a voter mint pass.")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Mint with voter pass" }));

    await waitFor(() => {
      expect(mockDAppKit.signAndExecuteTransaction).not.toHaveBeenCalled();
    });
  });

  it("claims an SFT reward through burn_sft_for_msui when MSUI and Outage config are available", async () => {
    configureOutageSft();
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads({
      outageObjects: [outageSftResponse()],
      burnPermitObjects: [burnPermitResponse()],
    });
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");
    const reserveReadsBeforeClaim = mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xreserve").length;
    const outageReadsBeforeClaim = mockSuiClient.getObject.mock.calls.filter(
      ([call]) => call.objectId === "0xmintconfig" || call.objectId === "0xadmincap",
    ).length;

    fireEvent.click(screen.getByRole("button", { name: "Claim SFT reward" }));

    await screen.findByText("Digest: defaultDigest");
    expect(mockMicroSuitegyTransactions.buildBurnSftForMsuiTransaction).toHaveBeenCalledWith({
      packageId: "0xmsuipackage",
      reserveStateId: "0xreserve",
      sftId: "0xsft",
      burnPermitId: "0xburnpermit",
    });
    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledWith({ transaction: { kind: "sft-reward-claim" } });
    expect(mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xreserve").length).toBeGreaterThan(
      reserveReadsBeforeClaim,
    );
    expect(
      mockSuiClient.getObject.mock.calls.filter(([call]) => call.objectId === "0xmintconfig" || call.objectId === "0xadmincap").length,
    ).toBeGreaterThan(outageReadsBeforeClaim);
  });

  it("does not start SFT reward signing while a public MSUI mint is pending", async () => {
    configureOutageSft();
    configureMicroSuitegy();
    mockCurrentAccount.value = { address: "0x123" };
    mockLiveMsuiReads({
      outageObjects: [outageSftResponse()],
      burnPermitObjects: [burnPermitResponse()],
    });
    const pendingMint = createDeferred<unknown>();
    mockDAppKit.signAndExecuteTransaction.mockReturnValueOnce(pendingMint.promise);
    window.localStorage.setItem("outage_chronicles_has_visited", "1");
    const { default: DappExperience } = await import("./dapp-experience");

    render(<DappExperience />);

    fireEvent.click(await screen.findByRole("button", { name: /Micro SUItegy/i }));
    await screen.findByText("1,500 MSUI / SUI");
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    await waitFor(() => expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Claim SFT reward" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Claim SFT reward" }));

    expect(mockDAppKit.signAndExecuteTransaction).toHaveBeenCalledTimes(1);
    expect(mockMicroSuitegyTransactions.buildBurnSftForMsuiTransaction).not.toHaveBeenCalled();

    pendingMint.resolve({
      $kind: "Transaction",
      Transaction: { digest: "pendingMintDigest", status: { success: true } },
    });
    await screen.findByText("Digest: pendingMintDigest");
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
