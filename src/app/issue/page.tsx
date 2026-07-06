import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StatusBadge from "@/components/shared/status-badge";
import IssueButton from "@/components/requests/issue-button";

export default async function IssuePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Check role - only marketing_manager allowed
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: string }>();

  if (!profile || profile.role !== "marketing_manager") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
          <h1 className="text-2xl font-bold text-destructive">403 - 访问被拒绝</h1>
          <p className="mt-2 text-muted-foreground">
            您没有权限访问此页面。
          </p>
        </div>
      </div>
    );
  }

  // Fetch approved (not yet issued) requests
  const { data: requests } = await supabase
    .from("gift_requests")
    .select(
      `
      *,
      applicant:profiles!gift_requests_applicant_id_fkey ( name ),
      approver:profiles!gift_requests_approved_by_fkey ( name ),
      gifts!inner ( name, current_stock )
    `
    )
    .eq("status", "approved")
    .order("approved_at", { ascending: false });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">发放确认</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          确认并发放已审批的礼品申请
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead>
            <tr className="bg-muted/50">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">申请人</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">礼品名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">数量</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户阶段</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">库存</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">审批人</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">审批时间</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">状态</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!requests || requests.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  暂无待发放的申请
                </td>
              </tr>
            ) : (
              requests.map((r: any) => {
                const giftData = r.gifts as { name: string; current_stock: number } | null;
                const applicantData = r.applicant as { name: string } | null;
                const approverData = r.approver as { name: string } | null;
                const stockEnough = (giftData?.current_stock ?? 0) >= r.quantity;

                return (
                  <tr key={r.id} className="border-b border-border transition-colors hover:bg-muted/30">
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{applicantData?.name ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{giftData?.name ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.quantity}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.customer_name}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.customer_stage}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <span className={stockEnough ? "text-green-600" : "text-destructive"}>
                        {giftData?.current_stock ?? 0}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{approverData?.name ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground">
                      {r.approved_at ? new Date(r.approved_at).toLocaleString("zh-CN") : "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <IssueButton requestId={r.id} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
