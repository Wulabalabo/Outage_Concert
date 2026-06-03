import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import type { SuiNetwork } from "@/lib/sui/config";

export type SuiOwnedObjectClient = {
  getOwnedObjects(input: {
    owner: string;
    filter: { StructType: string };
    limit: number;
  }): Promise<{ data?: unknown[] }>;
};

export function createServerSuiClient(network: SuiNetwork) {
  return new SuiClient({ url: getFullnodeUrl(network) });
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
