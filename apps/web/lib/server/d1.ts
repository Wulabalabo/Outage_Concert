import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1DatabaseLike } from "./vote-store";

export function getVotesDb(): D1DatabaseLike {
  const context = getCloudflareContext();
  const env = context.env as Record<string, unknown>;
  const db = env.OUTAGE_VOTES_DB as D1DatabaseLike | undefined;

  if (!db) {
    throw new Error("OUTAGE_VOTES_DB binding is not configured.");
  }

  return db;
}
