#!/usr/bin/env bun
import { readFile } from "node:fs/promises";

const EXPECTED_POLL_ID = "chapter-2-next-signal";

type Options = {
  maxCount?: number;
  minCount?: number;
  snapshotPath: string;
};

type Snapshot = {
  capturedAt?: unknown;
  pollId?: unknown;
  wallets?: unknown;
};

function usage(): string {
  return `Validate an MSUI priority voter snapshot.

Usage:
  bun scripts/validate-msui-voter-snapshot.ts <snapshot.json> [flags]

Flags:
  --min-count <n>  Require at least n wallets.
  --max-count <n>  Require at most n wallets.
  --help, -h       Show this help.

Validates:
  - pollId is ${EXPECTED_POLL_ID}
  - capturedAt is an ISO-ish timestamp
  - wallets is a non-empty array
  - each wallet starts with 0x
  - each wallet is lowercase
  - no duplicate wallets
`;
}

function parseCount(value: string, flag: string): number {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`${flag} must be a non-negative integer.`);
  }
  return count;
}

function parseArgs(args: string[]): Options {
  const options: Partial<Options> = {};

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--help" || arg === "-h") {
      process.stdout.write(usage());
      process.exit(0);
    }

    if (arg === "--min-count" || arg === "--max-count") {
      const value = args[index + 1];
      if (!value || value.startsWith("-")) {
        throw new Error(`Missing value for ${arg}.`);
      }

      if (arg === "--min-count") {
        options.minCount = parseCount(value, arg);
      } else {
        options.maxCount = parseCount(value, arg);
      }

      index += 1;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new Error(`Unknown argument: ${arg}. Run with --help for usage.`);
    }

    if (options.snapshotPath) {
      throw new Error(`Unexpected extra snapshot path: ${arg}.`);
    }

    options.snapshotPath = arg;
  }

  if (!options.snapshotPath) {
    throw new Error("Missing snapshot JSON path.");
  }

  if (options.minCount !== undefined && options.maxCount !== undefined && options.minCount > options.maxCount) {
    throw new Error("--min-count cannot be greater than --max-count.");
  }

  return options as Options;
}

function isIsoishTimestamp(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) && !Number.isNaN(Date.parse(value));
}

function validateSnapshot(snapshot: Snapshot, options: Options): string[] {
  const errors: string[] = [];

  if (snapshot.pollId !== EXPECTED_POLL_ID) {
    errors.push(`pollId must be ${EXPECTED_POLL_ID}.`);
  }

  if (typeof snapshot.capturedAt !== "string" || !isIsoishTimestamp(snapshot.capturedAt)) {
    errors.push("capturedAt must be an ISO-8601 UTC timestamp like 2026-06-22T00:00:00.000Z.");
  }

  if (!Array.isArray(snapshot.wallets) || snapshot.wallets.length === 0) {
    errors.push("wallets must be a non-empty array.");
    return errors;
  }

  const seen = new Set<string>();
  for (const [index, wallet] of snapshot.wallets.entries()) {
    if (typeof wallet !== "string") {
      errors.push(`wallets[${index}] must be a string.`);
      continue;
    }

    if (!wallet.startsWith("0x")) {
      errors.push(`wallets[${index}] must start with 0x.`);
    }

    if (wallet !== wallet.toLowerCase()) {
      errors.push(`wallets[${index}] must be lowercase.`);
    }

    if (seen.has(wallet)) {
      errors.push(`wallets contains duplicate address: ${wallet}.`);
    }
    seen.add(wallet);
  }

  const count = snapshot.wallets.length;
  if (options.minCount !== undefined && count < options.minCount) {
    errors.push(`wallet count ${count} is below --min-count ${options.minCount}.`);
  }
  if (options.maxCount !== undefined && count > options.maxCount) {
    errors.push(`wallet count ${count} is above --max-count ${options.maxCount}.`);
  }

  return errors;
}

async function main(): Promise<void> {
  try {
    const options = parseArgs(process.argv.slice(2));
    const raw = await readFile(options.snapshotPath, "utf8");
    const snapshot = JSON.parse(raw) as Snapshot;
    const errors = validateSnapshot(snapshot, options);

    if (errors.length > 0) {
      process.stderr.write(`Snapshot validation failed:\n${errors.map((error) => `- ${error}`).join("\n")}\n`);
      process.exit(1);
    }

    const count = Array.isArray(snapshot.wallets) ? snapshot.wallets.length : 0;
    process.stdout.write(`Snapshot valid: ${count} wallets for ${EXPECTED_POLL_ID} captured at ${snapshot.capturedAt}.\n`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n\n${usage()}`);
    process.exit(1);
  }
}

await main();
