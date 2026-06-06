import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type AdminPanelProps = {
  isAdmin: boolean;
  name: string;
  description: string;
  isMintEnabled: boolean;
  isPending: boolean;
  maxMintCount: number;
  onAuthorizeBurn: (sftId: string, owner: string) => void;
  onSaveMetadata: (name: string, description: string) => void;
  onSetMaxMintCount: (maxMintCount: number) => void;
  onSetMintEnabled: (enabled: boolean) => void;
};

export function AdminPanel({
  description,
  isAdmin,
  isMintEnabled,
  isPending,
  maxMintCount,
  name,
  onAuthorizeBurn,
  onSaveMetadata,
  onSetMaxMintCount,
  onSetMintEnabled,
}: AdminPanelProps) {
  const [draftName, setDraftName] = useState(name);
  const [draftDescription, setDraftDescription] = useState(description);
  const [draftMaxMintCount, setDraftMaxMintCount] = useState(String(maxMintCount));
  const [burnSftId, setBurnSftId] = useState("");
  const [burnOwner, setBurnOwner] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null);
  const maxMintCountInputRef = useRef<HTMLInputElement>(null);
  const burnSftIdInputRef = useRef<HTMLInputElement>(null);
  const burnOwnerInputRef = useRef<HTMLInputElement>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    burnOwner?: string;
    burnSftId?: string;
    description?: string;
    maxMintCount?: string;
    name?: string;
  }>({});
  const parsedMaxMintCount = Number(draftMaxMintCount);
  const canSaveMaxMintCount =
    draftMaxMintCount.trim() !== "" && Number.isSafeInteger(parsedMaxMintCount) && parsedMaxMintCount >= 0;
  const canAuthorizeBurn = burnSftId.trim() !== "" && burnOwner.trim() !== "";

  useEffect(() => {
    setDraftName(name);
    setDraftDescription(description);
    setDraftMaxMintCount(String(maxMintCount));
  }, [name, description, maxMintCount]);

  function handleSaveMetadata() {
    const nextErrors = {
      name: draftName.trim() ? undefined : "Enter a collection name.",
      description: draftDescription.trim() ? undefined : "Enter a collection description.",
    };

    setFieldErrors((currentErrors) => ({ ...currentErrors, ...nextErrors }));

    if (nextErrors.name || nextErrors.description) {
      if (nextErrors.name) {
        nameInputRef.current?.focus();
      } else {
        descriptionInputRef.current?.focus();
      }
      return;
    }

    onSaveMetadata(draftName, draftDescription);
  }

  function handleSaveMaxMintCount() {
    if (!canSaveMaxMintCount) {
      setFieldErrors((currentErrors) => ({
        ...currentErrors,
        maxMintCount: "Enter a whole number greater than or equal to 0.",
      }));
      maxMintCountInputRef.current?.focus();
      return;
    }

    setFieldErrors((currentErrors) => ({ ...currentErrors, maxMintCount: undefined }));
    onSetMaxMintCount(parsedMaxMintCount);
  }

  function handleAuthorizeBurn() {
    const nextErrors = {
      burnSftId: burnSftId.trim() ? undefined : "Enter the SFT object ID.",
      burnOwner: burnOwner.trim() ? undefined : "Enter the wallet address that owns this SFT.",
    };

    setFieldErrors((currentErrors) => ({ ...currentErrors, ...nextErrors }));

    if (nextErrors.burnSftId || nextErrors.burnOwner) {
      if (nextErrors.burnSftId) {
        burnSftIdInputRef.current?.focus();
      } else {
        burnOwnerInputRef.current?.focus();
      }
      return;
    }

    onAuthorizeBurn(burnSftId.trim(), burnOwner.trim());
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <Card className="border-[#36516c]/70 bg-[#10131a]/82">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <Badge tone="blue">Admin</Badge>
          <ShieldCheck className="h-4 w-4 text-[#adc7ff]" />
        </div>
        <CardTitle className="text-base">Admin Command</CardTitle>
        <CardDescription>Set collection copy and control public mint availability.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="space-y-2 text-sm">
          <span className="text-[#c1c6d6]">Name</span>
          <Input
            aria-describedby={fieldErrors.name ? "admin-name-error" : undefined}
            aria-invalid={fieldErrors.name ? "true" : undefined}
            autoComplete="off"
            name="collection-name"
            ref={nameInputRef}
            value={draftName}
            onChange={(event) => {
              setDraftName(event.target.value);
              setFieldErrors((currentErrors) => ({ ...currentErrors, name: undefined }));
            }}
          />
        </label>
        {fieldErrors.name ? (
          <p className="text-xs text-[#ffb4ab]" id="admin-name-error">
            {fieldErrors.name}
          </p>
        ) : null}

        <label className="space-y-2 text-sm">
          <span className="text-[#c1c6d6]">Description</span>
          <Textarea
            aria-describedby={fieldErrors.description ? "admin-description-error" : undefined}
            aria-invalid={fieldErrors.description ? "true" : undefined}
            name="collection-description"
            ref={descriptionInputRef}
            value={draftDescription}
            onChange={(event) => {
              setDraftDescription(event.target.value);
              setFieldErrors((currentErrors) => ({ ...currentErrors, description: undefined }));
            }}
          />
        </label>
        {fieldErrors.description ? (
          <p className="text-xs text-[#ffb4ab]" id="admin-description-error">
            {fieldErrors.description}
          </p>
        ) : null}

        <label className="space-y-2 text-sm">
          <span className="text-[#c1c6d6]">Max Mint Count</span>
          <Input
            aria-describedby={fieldErrors.maxMintCount ? "admin-max-mint-count-error" : undefined}
            aria-invalid={fieldErrors.maxMintCount ? "true" : undefined}
            autoComplete="off"
            inputMode="numeric"
            min={0}
            name="max-mint-count"
            ref={maxMintCountInputRef}
            step={1}
            type="number"
            value={draftMaxMintCount}
            onChange={(event) => {
              setDraftMaxMintCount(event.target.value);
              setFieldErrors((currentErrors) => ({ ...currentErrors, maxMintCount: undefined }));
            }}
          />
        </label>
        {fieldErrors.maxMintCount ? (
          <p className="text-xs text-[#ffb4ab]" id="admin-max-mint-count-error">
            {fieldErrors.maxMintCount}
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            disabled={isPending}
            onClick={handleSaveMetadata}
            type="button"
            variant="secondary"
          >
            Save Metadata
          </Button>
          <Button
            disabled={isPending}
            onClick={() => onSetMintEnabled(!isMintEnabled)}
            type="button"
            variant={isMintEnabled ? "danger" : "primary"}
          >
            {isMintEnabled ? "Pause Mint" : "Open Mint"}
          </Button>
        </div>
        <Button
          disabled={isPending}
          onClick={handleSaveMaxMintCount}
          type="button"
          variant="secondary"
        >
          Save Max
        </Button>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <label className="space-y-2 text-sm">
            <span className="text-[#c1c6d6]">SFT Object ID</span>
            <Input
              aria-describedby={fieldErrors.burnSftId ? "admin-burn-sft-id-error" : undefined}
              aria-invalid={fieldErrors.burnSftId ? "true" : undefined}
              autoComplete="off"
              name="sft-object-id"
              ref={burnSftIdInputRef}
              spellCheck={false}
              value={burnSftId}
              onChange={(event) => {
                setBurnSftId(event.target.value);
                setFieldErrors((currentErrors) => ({ ...currentErrors, burnSftId: undefined }));
              }}
            />
          </label>
          {fieldErrors.burnSftId ? (
            <p className="text-xs text-[#ffb4ab]" id="admin-burn-sft-id-error">
              {fieldErrors.burnSftId}
            </p>
          ) : null}

          <label className="space-y-2 text-sm">
            <span className="text-[#c1c6d6]">Owner Address</span>
            <Input
              aria-describedby={fieldErrors.burnOwner ? "admin-burn-owner-error" : undefined}
              aria-invalid={fieldErrors.burnOwner ? "true" : undefined}
              autoComplete="off"
              name="owner-address"
              ref={burnOwnerInputRef}
              spellCheck={false}
              value={burnOwner}
              onChange={(event) => {
                setBurnOwner(event.target.value);
                setFieldErrors((currentErrors) => ({ ...currentErrors, burnOwner: undefined }));
              }}
            />
          </label>
          {fieldErrors.burnOwner ? (
            <p className="text-xs text-[#ffb4ab]" id="admin-burn-owner-error">
              {fieldErrors.burnOwner}
            </p>
          ) : null}

          <Button
            disabled={isPending}
            onClick={handleAuthorizeBurn}
            type="button"
            variant="secondary"
          >
            Issue Burn Permit
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
