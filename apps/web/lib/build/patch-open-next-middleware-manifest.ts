import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const OPEN_NEXT_MIDDLEWARE_MANIFEST_REQUIRE =
  "getMiddlewareManifest(){return this.minimalMode?null:require(this.middlewareManifestPath)}";

export const OPEN_NEXT_MIDDLEWARE_MANIFEST_PATCH = "getMiddlewareManifest(){return null}";

type PatchOptions = {
  handlerPath?: string;
  manifestPath?: string;
};

type MiddlewareManifest = {
  functions?: Record<string, unknown>;
  middleware?: Record<string, unknown>;
  sortedMiddleware?: unknown[];
};

export type PatchResult = "already-patched" | "patched";

function isEmptyRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0;
}

function isEmptyMiddlewareManifest(manifest: MiddlewareManifest) {
  return (
    isEmptyRecord(manifest.middleware ?? {}) &&
    isEmptyRecord(manifest.functions ?? {}) &&
    Array.isArray(manifest.sortedMiddleware) &&
    manifest.sortedMiddleware.length === 0
  );
}

export async function patchOpenNextMiddlewareManifest(options: PatchOptions = {}): Promise<PatchResult> {
  const handlerPath =
    options.handlerPath ?? join(".open-next", "server-functions", "default", "apps", "web", "handler.mjs");
  const manifestPath = options.manifestPath ?? join(".next", "server", "middleware-manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf-8")) as MiddlewareManifest;

  if (!isEmptyMiddlewareManifest(manifest)) {
    throw new Error("middleware-manifest.json is not empty; refusing to bypass middleware manifest loading.");
  }

  const handler = await readFile(handlerPath, "utf-8");

  if (handler.includes(OPEN_NEXT_MIDDLEWARE_MANIFEST_PATCH)) {
    return "already-patched";
  }

  if (!handler.includes(OPEN_NEXT_MIDDLEWARE_MANIFEST_REQUIRE)) {
    throw new Error("OpenNext handler middleware manifest require pattern was not found.");
  }

  await writeFile(
    handlerPath,
    handler.replace(OPEN_NEXT_MIDDLEWARE_MANIFEST_REQUIRE, OPEN_NEXT_MIDDLEWARE_MANIFEST_PATCH),
  );

  return "patched";
}

if (import.meta.main) {
  const result = await patchOpenNextMiddlewareManifest();
  console.log(`OpenNext middleware manifest patch: ${result}`);
}
