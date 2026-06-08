import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  OPEN_NEXT_MIDDLEWARE_MANIFEST_PATCH,
  OPEN_NEXT_MIDDLEWARE_MANIFEST_REQUIRE,
  patchOpenNextMiddlewareManifest,
} from "./patch-open-next-middleware-manifest";

async function writeFixture(root: string, manifest: unknown) {
  const handlerPath = join(root, "handler.mjs");
  const manifestPath = join(root, "middleware-manifest.json");

  await mkdir(root, { recursive: true });
  await writeFile(
    handlerPath,
    `class NextNodeServer{${OPEN_NEXT_MIDDLEWARE_MANIFEST_REQUIRE}getOtherManifest(){return true}}`,
  );
  await writeFile(manifestPath, JSON.stringify(manifest));

  return { handlerPath, manifestPath };
}

describe("patchOpenNextMiddlewareManifest", () => {
  it("replaces the dynamic middleware manifest require when the manifest is empty", async ({ task }) => {
    const root = join("node_modules", ".vite-temp", task.id);
    const { handlerPath, manifestPath } = await writeFixture(root, {
      version: 3,
      middleware: {},
      sortedMiddleware: [],
      functions: {},
    });

    await expect(patchOpenNextMiddlewareManifest({ handlerPath, manifestPath })).resolves.toBe("patched");

    await expect(readFile(handlerPath, "utf-8")).resolves.toContain(OPEN_NEXT_MIDDLEWARE_MANIFEST_PATCH);
  });

  it("refuses to patch when the middleware manifest contains middleware", async ({ task }) => {
    const root = join("node_modules", ".vite-temp", `${task.id}-middleware`);
    const { handlerPath, manifestPath } = await writeFixture(root, {
      version: 3,
      middleware: { "/": { files: ["middleware.js"] } },
      sortedMiddleware: ["/"],
      functions: {},
    });

    await expect(patchOpenNextMiddlewareManifest({ handlerPath, manifestPath })).rejects.toThrow(
      "middleware-manifest.json is not empty",
    );
  });
});
