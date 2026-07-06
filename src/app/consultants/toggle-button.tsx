"use client";

import { useTransition } from "react";
import { toggleConsultantStatus } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function ToggleStatusButton({
  id,
  currentStatus,
}: {
  id: string;
  currentStatus: "active" | "inactive";
}) {
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      try {
        const result = await toggleConsultantStatus(id, currentStatus);
        if (result.success) {
          toast.success(
            currentStatus === "active" ? "已停用该顾问" : "已启用该顾问",
          );
        }
      } catch (err: any) {
        toast.error(err.message ?? "操作失败");
      }
    });
  }

  return (
    <Button
      variant={currentStatus === "active" ? "outline" : "default"}
      size="sm"
      disabled={pending}
      onClick={handleToggle}
    >
      {pending ? "处理中..." : currentStatus === "active" ? "停用" : "启用"}
    </Button>
  );
}
