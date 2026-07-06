"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/shared/status-badge";
import { approveRequest, rejectRequest } from "@/lib/actions";

type ApprovalRequest = {
  id: string;
  request_no: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  customer_name: string;
  customer_phone_last4: string;
  customer_stage: string;
  scene: string;
  reason: string;
  created_at: string;
  status: string;
  applicant_name: string;
  gift_name: string;
  current_stock: number;
};

function ApproveRejectButtons({
  request,
  onDone,
}: {
  request: ApprovalRequest;
  onDone: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleApprove = useCallback(async () => {
    setError(null);
    startTransition(async () => {
      try {
        await approveRequest(request.id);
        onDone();
      } catch (e) {
        setError(e instanceof Error ? e.message : "操作失败");
      }
    });
  }, [request.id, onDone]);

  const handleReject = useCallback(async () => {
    setError(null);
    if (!rejectReason.trim()) {
      setError("请输入拒绝原因");
      return;
    }
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.set("rejected_reason", rejectReason);
        await rejectRequest(request.id, formData);
        setShowRejectDialog(false);
        onDone();
      } catch (e) {
        setError(e instanceof Error ? e.message : "操作失败");
      }
    });
  }, [request.id, rejectReason, onDone]);

  return (
    <>
      <div className="flex items-center gap-1">
        <Button size="xs" variant="default" onClick={handleApprove} disabled={isPending}>
          通过
        </Button>
        <Button size="xs" variant="destructive" onClick={() => setShowRejectDialog(true)} disabled={isPending}>
          拒绝
        </Button>
      </div>

      {showRejectDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setShowRejectDialog(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-background p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 text-lg font-semibold">拒绝原因</h3>
            <textarea
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              rows={3}
              placeholder="请输入拒绝原因..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            {error && <div className="mt-2 text-xs text-destructive">{error}</div>}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => { setShowRejectDialog(false); setError(null); }}>
                取消
              </Button>
              <Button variant="destructive" size="sm" onClick={handleReject} disabled={isPending}>
                确认拒绝
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function ApprovalPageClient({
  pendingRequests,
  allRequests,
}: {
  pendingRequests: ApprovalRequest[];
  allRequests: ApprovalRequest[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [refreshKey, setRefreshKey] = useState(0);

  const handleDone = useCallback(() => {
    router.refresh();
    setRefreshKey((k) => k + 1);
  }, [router]);

  const data = tab === "pending" ? pendingRequests : allRequests;

  return (
    <div>
      <div className="mb-4 flex border-b border-border">
        <button
          onClick={() => setTab("pending")}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            tab === "pending"
              ? "border-b-2 border-primary text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          待审批 ({pendingRequests.length})
        </button>
        <button
          onClick={() => setTab("all")}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            tab === "all"
              ? "border-b-2 border-primary text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          全部 ({allRequests.length})
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border" key={refreshKey}>
          <thead>
            <tr className="bg-muted/50">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">申请人</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">礼品名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">数量</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">单价</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">总金额</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">当前库存</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">电话后4位</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户阶段</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">场景</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">申请原因</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">提交时间</th>
              {tab === "pending" ? (
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">操作</th>
              ) : (
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">状态</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.length === 0 ? (
              <tr>
                <td colSpan={tab === "pending" ? 13 : 13} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  暂无数据
                </td>
              </tr>
            ) : (
              data.map((req) => (
                <tr key={req.id} className="border-b border-border transition-colors hover:bg-muted/30">
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.applicant_name}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.gift_name}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.quantity}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">¥{req.unit_price.toFixed(2)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">¥{req.total_amount.toFixed(2)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.current_stock}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.customer_name}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.customer_phone_last4}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.customer_stage}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm">{req.scene}</td>
                  <td className="max-w-[160px] truncate px-3 py-2.5 text-sm" title={req.reason}>{req.reason}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground">
                    {new Date(req.created_at).toLocaleString("zh-CN")}
                  </td>
                  {tab === "pending" ? (
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <ApproveRejectButtons request={req} onDone={handleDone} />
                    </td>
                  ) : (
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <StatusBadge status={req.status} />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
