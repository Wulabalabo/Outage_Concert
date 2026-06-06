export type MintConfigView = {
  name: string;
  description: string;
  mintEnabled: boolean;
  mintCount: number;
  maxMintCount: number;
};

export type OutageSftView = {
  objectId: string;
  name: string;
  description: string;
  imageUrl: string;
  serial: number;
};

export type BurnPermitView = {
  objectId: string;
  sftId: string;
  owner: string;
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

function asMoveId(value: unknown): string | null {
  const direct = asString(value);

  if (direct) {
    return direct;
  }

  const record = asRecord(value);
  return asString(record?.id) ?? asString(record?.bytes);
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

function getObjectId(response: SuiObjectResponseLike): string | null {
  return asString(response.data?.objectId) ?? asString(response.object?.objectId) ?? asString(response.objectId);
}

function getMoveFields(response: SuiObjectResponseLike): Record<string, unknown> | null {
  const content = response.data?.content;

  if (content) {
    if (content.dataType !== "moveObject" || !content.fields) {
      return null;
    }

    return content.fields;
  }

  const json = asRecord(response.object?.json) ?? asRecord(response.json);
  return asRecord(json?.fields) ?? json;
}

export function parseMintConfigObject(response: SuiObjectResponseLike): MintConfigView | null {
  const fields = getMoveFields(response);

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

export function parseOutageSftObject(response: SuiObjectResponseLike): OutageSftView | null {
  const objectId = getObjectId(response);
  const fields = getMoveFields(response);

  if (!objectId || !fields) {
    return null;
  }

  const name = asString(fields.name);
  const description = asString(fields.description);
  const imageUrl = asString(fields.image_url);
  const serial = asNumber(fields.serial);

  if (name === null || description === null || imageUrl === null || serial === null) {
    return null;
  }

  return {
    objectId,
    name,
    description,
    imageUrl,
    serial,
  };
}

export function findOwnedOutageSft(objects: SuiObjectResponseLike[]): OutageSftView | null {
  for (const object of objects) {
    const sft = parseOutageSftObject(object);

    if (sft) {
      return sft;
    }
  }

  return null;
}

export function parseBurnPermitObject(response: SuiObjectResponseLike): BurnPermitView | null {
  const objectId = getObjectId(response);
  const fields = getMoveFields(response);

  if (!objectId || !fields) {
    return null;
  }

  const sftId = asMoveId(fields.sft_id);
  const owner = asString(fields.owner);

  if (sftId === null || owner === null) {
    return null;
  }

  return {
    objectId,
    sftId,
    owner,
  };
}

export function findOwnedBurnPermitForSft(
  objects: SuiObjectResponseLike[],
  sftId: string,
  owner: string,
): BurnPermitView | null {
  const normalizedSftId = sftId.toLowerCase();
  const normalizedOwner = owner.toLowerCase();

  for (const object of objects) {
    const permit = parseBurnPermitObject(object);

    if (permit?.sftId.toLowerCase() === normalizedSftId && permit.owner.toLowerCase() === normalizedOwner) {
      return permit;
    }
  }

  return null;
}

export function ownsObjectId(objects: SuiObjectResponseLike[], objectId: string): boolean {
  return objects.some((object) => object.data?.objectId === objectId || object.object?.objectId === objectId || object.objectId === objectId);
}

export function objectOwnedByAddress(response: SuiObjectResponseLike, address: string): boolean {
  const owner = asRecord(response.object?.owner) ?? asRecord(response.data?.owner) ?? asRecord(response.owner);
  const ownerKind = asString(owner?.$kind);
  const ownerAddress = asString(owner?.AddressOwner);
  const isAddressOwner = ownerKind ? ownerKind === "AddressOwner" : ownerAddress !== null;

  return isAddressOwner && ownerAddress?.toLowerCase() === address.toLowerCase();
}
