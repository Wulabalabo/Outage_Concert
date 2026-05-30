import { useEffect, useState } from "react";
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
  onSaveMetadata,
  onSetMaxMintCount,
  onSetMintEnabled,
}: AdminPanelProps) {
  const [draftName, setDraftName] = useState(name);
  const [draftDescription, setDraftDescription] = useState(description);
  const [draftMaxMintCount, setDraftMaxMintCount] = useState(String(maxMintCount));
  const parsedMaxMintCount = Number(draftMaxMintCount);
  const canSaveMaxMintCount =
    draftMaxMintCount.trim() !== "" && Number.isSafeInteger(parsedMaxMintCount) && parsedMaxMintCount >= 0;

  useEffect(() => {
    setDraftName(name);
    setDraftDescription(description);
    setDraftMaxMintCount(String(maxMintCount));
  }, [name, description, maxMintCount]);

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
          <Input value={draftName} onChange={(event) => setDraftName(event.target.value)} />
        </label>

        <label className="space-y-2 text-sm">
          <span className="text-[#c1c6d6]">Description</span>
          <Textarea value={draftDescription} onChange={(event) => setDraftDescription(event.target.value)} />
        </label>

        <label className="space-y-2 text-sm">
          <span className="text-[#c1c6d6]">Max Mint Count</span>
          <Input
            min={0}
            step={1}
            type="number"
            value={draftMaxMintCount}
            onChange={(event) => setDraftMaxMintCount(event.target.value)}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            disabled={isPending || !draftName.trim() || !draftDescription.trim()}
            onClick={() => onSaveMetadata(draftName, draftDescription)}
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
          disabled={isPending || !canSaveMaxMintCount}
          onClick={() => onSetMaxMintCount(parsedMaxMintCount)}
          type="button"
          variant="secondary"
        >
          Save Max
        </Button>
      </CardContent>
    </Card>
  );
}
