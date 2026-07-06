"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/shared/status-badge";
import type { GiftRequest } from "@/lib/types";

type RequestWithDetails = GiftRequest & {
  gifts?: { name: string } | null;
  applicant?: { name: string } | null;
  approver?: { name: string } | null;
  issuer?: { name: string } | null;
};

export function RequestDetailModal({
  request,
  open,
  onClose,
}: {
  request: RequestWithDetails | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!open || !request) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded-lg bg-background p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">申请详情</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">申请编号：</span>
            <span>{request.request_no}</span>
          </div>
          <div>
            <span className="text-muted-foreground">状态：</span>
            <StatusBadge status={request.status} />
          </div>
          <div>
            <span className="text-muted-foreground">礼品名称：</span>
            <span>{request.gifts?.name ?? "-"}</span>
          </div>
          <div>
            <span className="text-muted-foreground">数量：</span>
            <span>{request.quantity}</span>
          </div>
          <div>
            <span className="text-muted-foreground">单价：</span>
            <span>¥{request.unit_price.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">总金额：</span>
            <span>¥{request.total_amount.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">客户名称：</span>
            <span>{request.customer_name}</span>
          </div>
          <div>
            <span className="text-muted-foreground">客户电话后4位：</span>
            <span>{request.customer_phone_last4}</span>
          </div>
          <div>
            <span className="text-muted-foreground">客户阶段：</span>
            <span>{request.customer_stage}</span>
          </div>
          <div>
            <span className="text-muted-foreground">使用场景：</span>
            <span>{request.scene}</span>
          </div>
          <div className="col-span-2">
            <span className="text-muted-foreground">申请原因：</span>
            <span>{request.reason}</span>
          </div>
          <div>
            <span className="text-muted-foreground">提交时间：</span>
            <span>{new Date(request.created_at).toLocaleString("zh-CN")}</span>
          </div>
          {request.approved_by && (
            <div>
              <span className="text-muted-foreground">审批人：</span>
              <span>{request.approver?.name ?? request.approved_by}</span>
            </div>
          )}
          {request.approved_at && (
            <div>
              <span className="text-muted-foreground">审批时间：</span>
              <span>{new Date(request.approved_at).toLocaleString("zh-CN")}</span>
            </div>
          )}
          {request.issued_by && (
            <div>
              <span className="text-muted-foreground">发放人：</span>
              <span>{request.issuer?.name ?? request.issued_by}</span>
            </div>
          )}
          {request.issued_at && (
            <div>
              <span className="text-muted-foreground">发放时间：</span>
              <span>{new Date(request.issued_at).toLocaleString("zh-CN")}</span>
            </div>
          )}
          {request.rejected_reason && (
            <div className="col-span-2">
              <span className="text-muted-foreground">拒绝原因：</span>
              <span className="text-destructive">{request.rejected_reason}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function RequestRow({
  request,
  onSelect,
}: {
  request: RequestWithDetails;
  onSelect: (r: RequestWithDetails) => void;
}) {
  return (
    <tr
      className="cursor-pointer border-b border-border transition-colors hover:bg-muted/50"
      onClick={() => onSelect(request)}
    >
      <td className="px-4 py-3 text-sm">{request.request_no}</td>
      <td className="px-4 py-3 text-sm text-muted-foreground">
        {new Date(request.created_at).toLocaleString("zh-CN")}
      </td>
      <td className="px-4 py-3 text-sm">{request.gifts?.name ?? "-"}</td>
      <td className="px-4 py-3 text-sm">{request.quantity}</td>
      <td className="px-4 py-3 text-sm">{request.customer_name}</td>
      <td className="px-4 py-3 text-sm">{request.customer_stage}</td>
      <td className="px-4 py-3 text-sm">
        <StatusBadge status={request.status} />
      </td>
    </tr>
  );
}

export function RequestsTableClient({
  requests,
}: {
  requests: RequestWithDetails[];
}) {
  const [selectedRequest, setSelectedRequest] = useState<RequestWithDetails | null>(null);

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead>
            <tr className="bg-muted/50">
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">申请编号</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">提交时间</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">礼品名称</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">数量</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">客户名称</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">客户阶段</th>
              <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {requests.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  暂无申请记录
                </td>
              </tr>
            ) : (
              requests.map((req) => (
                <RequestRow key={req.id} request={req} onSelect={setSelectedRequest} />
              ))
            )}
          </tbody>
        </table>
      </div>

      <RequestDetailModal
        request={selectedRequest}
        open={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />
    </>
  );
}
