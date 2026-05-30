export type MintConfigView = {
  name: string;
  description: string;
  mintEnabled: boolean;
  mintCount: number;
  maxMintCount: number;
};

type MoveObjectContent = {
  dataType?: string;
  fields?: Record<string, unknown>;
};

type SuiObjectResponseLike = {
  data?: {
    objectId?: string;
    content?: MoveObjectContent;
    owner?: unknown;
  } | null;
  object?: {
    objectId?: string;
    json?: Record<string, unknown> | null;
    owner?: unknown;
  } | null;
  objectId?: string;
  json?: Record<string, unknown> | null;
  owner?: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function parseMintConfigObject(response: SuiObjectResponseLike): MintConfigView | null {
  const content = response.data?.content;

  let fields: Record<string, unknown> | null = null;

  if (content) {
    if (content.dataType !== "moveObject" || !content.fields) {
      return null;
    }

    fields = content.fields;
  } else {
    const json = asRecord(response.object?.json) ?? asRecord(response.json);
    fields = asRecord(json?.fields) ?? json;
  }

  if (!fields) {
    return null;
  }

  const name = asString(fields.name);
  const description = asString(fields.description);
  const mintEnabled = asBoolean(fields.mint_enabled);
  const mintCount = asNumber(fields.mint_count);
  const maxMintCount = asNumber(fields.max_mint_count);

  if (name === null || description === null || mintEnabled === null || mintCount === null || maxMintCount === null) {
    return null;
  }

  return {
    name,
    description,
    mintEnabled,
    mintCount,
    maxMintCount,
  };
}

export function ownsObjectId(objects: SuiObjectResponseLike[], objectId: string): boolean {
  return objects.some((object) => object.data?.objectId === objectId || object.object?.objectId === objectId || object.objectId === objectId);
}

export function objectOwnedByAddress(response: SuiObjectResponseLike, address: string): boolean {
  const owner = asRecord(response.object?.owner) ?? asRecord(response.data?.owner) ?? asRecord(response.owner);
  const ownerAddress = asString(owner?.AddressOwner);

  return owner?.$kind === "AddressOwner" && ownerAddress?.toLowerCase() === address.toLowerCase();
}
