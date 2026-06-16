import { SuiJsonRpcClient, getJsonRpcFullnodeUrl } from "@mysten/sui/jsonRpc";
import { objectOwnedByAddress } from "@/lib/sui/objects";
import type { SuiNetwork } from "@/lib/sui/config";

export type SuiOwnedObjectClient = {
  getOwnedObjects(input: {
    owner: string;
    filter: { StructType: string };
    limit: number;
  }): Promise<{ data?: unknown[] }>;
};

export type SuiObjectOwnerClient = {
  getObject(input: {
    id: string;
    options?: {
      showOwner?: boolean;
    };
  }): Promise<unknown>;
};

export function createServerSuiClient(network: SuiNetwork) {
  return new SuiJsonRpcClient({ url: getJsonRpcFullnodeUrl(network), network });
}

export async function walletHasOutageSft(
  client: SuiOwnedObjectClient,
  walletAddress: string,
  packageId: string,
) {
  const response = await client.getOwnedObjects({
    owner: walletAddress,
    filter: { StructType: `${packageId}::outage_chronicles::OutageSft` },
    limit: 1,
  });

  return (response.data ?? []).length > 0;
}

export async function walletHasMsui(
  client: SuiOwnedObjectClient,
  walletAddress: string,
  msuiCoinType: string,
) {
  const response = await client.getOwnedObjects({
    owner: walletAddress,
    filter: { StructType: `0x2::coin::Coin<${msuiCoinType}>` },
    limit: 1,
  });

  return (response.data ?? []).length > 0;
}

export async function walletOwnsAdminCap(
  client: SuiObjectOwnerClient,
  walletAddress: string,
  adminCapId: string,
) {
  const response = await client.getObject({ id: adminCapId, options: { showOwner: true } });

  return objectOwnedByAddress(response as Parameters<typeof objectOwnedByAddress>[0], walletAddress);
}
