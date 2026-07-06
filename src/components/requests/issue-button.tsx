"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { issueGift } from "@/lib/actions";

export default function IssueButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleIssue = () => {
    setError(null);
    startTransition(async () => {
      try {
        await issueGift(requestId);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "操作失败");
      }
    });
  };

  return (
    <div>
      <Button size="xs" variant="default" onClick={handleIssue} disabled={isPending}>
        {isPending ? "发放中..." : "确认发放"}
      </Button>
      {error && <div className="mt-1 text-xs text-destructive">{error}</div>}
    </div>
  );
}
