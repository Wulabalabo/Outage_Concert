#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_D1_TARGET = "OUTAGE_VOTES_DB";
const DEFAULT_POLL_ID = "chapter-2-next-signal";

type Options = {
  d1Target: string;
  outputPath?: string;
  pollId: string;
  remote: boolean;
};

type Snapshot = {
  pollId: string;
  capturedAt: string;
  wallets: string[];
};

function usage(): string {
  return `Export the MSUI priority voter snapshot from Cloudflare D1.

Usage:
  bun scripts/export-msui-voter-snapshot.ts [flags]

Flags:
  --database <name>    D1 database name or binding passed to wrangler d1 execute.
                       Defaults to ${DEFAULT_D1_TARGET}; configured database name is outage-chronicles-votes.
  --binding <name>     Alias for --database.
  --poll-id <id>       Poll ID to export. Defaults to ${DEFAULT_POLL_ID}.
  --output, -o <path>  Write snapshot JSON to this path. Defaults to stdout.
  --remote             Query the remote D1 database. Omit for local dev D1.
  --help, -h           Show this help.

SQL:
  SELECT DISTINCT lower(wallet_address) AS wallet_address
  FROM votes
  WHERE poll_id = '${DEFAULT_POLL_ID}'
  ORDER BY wallet_address;

Examples:
  bun scripts/export-msui-voter-snapshot.ts --output snapshots/msui-voters.json
  bun scripts/export-msui-voter-snapshot.ts --database outage-chronicles-votes --remote -o snapshots/msui-voters.json
`;
}

function parseArgs(args: string[]): Options {
  const options: Options = {
    d1Target: DEFAULT_D1_TARGET,
    pollId: DEFAULT_POLL_ID,
    remote: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--help" || arg === "-h") {
      process.stdout.write(usage());
      process.exit(0);
    }

    if (arg === "--remote") {
      options.remote = true;
      continue;
    }

    if (arg === "--database" || arg === "--binding" || arg === "--poll-id" || arg === "--output" || arg === "-o") {
      const value = args[index + 1];
      if (!value || value.startsWith("-")) {
        throw new Error(`Missing value for ${arg}.`);
      }

      if (arg === "--database" || arg === "--binding") {
        options.d1Target = value;
      } else if (arg === "--poll-id") {
        options.pollId = value;
      } else {
        options.outputPath = value;
      }

      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${arg}. Run with --help for usage.`);
  }

  return options;
}

function sqlStringLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function buildQuery(pollId: string): string {
  return [
    "SELECT DISTINCT lower(wallet_address) AS wallet_address",
    "FROM votes",
    `WHERE poll_id = ${sqlStringLiteral(pollId)}`,
    "ORDER BY wallet_address;",
  ].join("\n");
}

function wranglerCommand(): string {
  const extension = process.platform === "win32" ? ".cmd" : "";
  const localWrangler = path.join(process.cwd(), "node_modules", ".bin", `wrangler${extension}`);
  return existsSync(localWrangler) ? localWrangler : "wrangler";
}

function runWrangler(options: Options): string {
  const args = ["d1", "execute", options.d1Target, "--command", buildQuery(options.pollId), "--json"];
  if (options.remote) {
    args.push("--remote");
  }

  const result = spawnSync(wranglerCommand(), args, {
    cwd: process.cwd(),
    encoding: "utf8",
    shell: false,
  });

  if (result.error) {
    throw new Error(`Failed to start wrangler: ${result.error.message}`);
  }

  if (result.status !== 0) {
    const stderr = result.stderr.trim();
    const stdout = result.stdout.trim();
    throw new Error(
      [
        `wrangler d1 execute failed with exit code ${result.status}.`,
        stderr ? `stderr:\n${stderr}` : undefined,
        stdout ? `stdout:\n${stdout}` : undefined,
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  return result.stdout;
}

function collectRows(value: unknown, rows: Record<string, unknown>[]): boolean {
  if (!value) {
    return false;
  }

  if (Array.isArray(value)) {
    if (value.every((entry) => entry && typeof entry === "object" && "wallet_address" in entry)) {
      rows.push(...(value as Record<string, unknown>[]));
      return true;
    }

    let foundRows = false;
    for (const entry of value) {
      foundRows = collectRows(entry, rows) || foundRows;
    }
    return foundRows;
  }

  if (typeof value !== "object") {
    return false;
  }

  const objectValue = value as Record<string, unknown>;
  let foundRows = false;
  if (Array.isArray(objectValue.results)) {
    foundRows = collectRows(objectValue.results, rows) || true;
  }
  if (Array.isArray(objectValue.result)) {
    foundRows = collectRows(objectValue.result, rows) || true;
  }
  if (Array.isArray(objectValue.rows)) {
    foundRows = collectRows(objectValue.rows, rows) || true;
  }
  if (Array.isArray(objectValue.data)) {
    foundRows = collectRows(objectValue.data, rows) || true;
  }
  return foundRows;
}

function parseWalletRows(stdout: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Wrangler did not return valid JSON. Run the command manually with --json to inspect output. ${message}`);
  }

  const rows: Record<string, unknown>[] = [];
  const foundRows = collectRows(parsed, rows);

  if (!foundRows) {
    throw new Error(
      "No wallet rows found in Wrangler JSON output. Expected rows under results/result/rows/data with wallet_address fields.",
    );
  }

  return [
    ...new Set(
      rows
        .map((row) => row.wallet_address)
        .filter((wallet): wallet is string => typeof wallet === "string" && wallet.length > 0)
        .map((wallet) => wallet.toLowerCase()),
    ),
  ].sort();
}

async function main(): Promise<void> {
  try {
    const options = parseArgs(process.argv.slice(2));
    const stdout = runWrangler(options);
    const wallets = parseWalletRows(stdout);
    const snapshot: Snapshot = {
      pollId: options.pollId,
      capturedAt: new Date().toISOString(),
      wallets,
    };
    const json = `${JSON.stringify(snapshot, null, 2)}\n`;

    if (options.outputPath) {
      await writeFile(options.outputPath, json, "utf8");
      process.stderr.write(`Wrote ${wallets.length} wallets to ${options.outputPath}\n`);
      return;
    }

    process.stdout.write(json);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n\n${usage()}`);
    process.exit(1);
  }
}

await main();
