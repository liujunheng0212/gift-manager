import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StatusBadge from "@/components/shared/status-badge";

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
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
          <p className="mt-2 text-muted-foreground">您没有权限访问此页面。</p>
        </div>
      </div>
    );
  }

  const sp = await searchParams;
  const applicantId = typeof sp.applicant_id === "string" ? sp.applicant_id : "";
  const giftId = typeof sp.gift_id === "string" ? sp.gift_id : "";
  const customerStage = typeof sp.customer_stage === "string" ? sp.customer_stage : "";
  const fromDate = typeof sp.from === "string" ? sp.from : "";
  const toDate = typeof sp.to === "string" ? sp.to : "";
  const statusFilter = typeof sp.status === "string" ? sp.status : "";

  // Fetch filter options (applicants and gifts)
  const { data: applicants } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("role", "sales_consultant")
    .eq("status", "active");

  const { data: gifts } = await supabase
    .from("gifts")
    .select("id, name")
    .eq("status", "active");

  // Build query for records (issued/completed/voided)
  let query = supabase
    .from("gift_requests")
    .select(
      `
      *,
      applicant:profiles!gift_requests_applicant_id_fkey ( name ),
      gifts!inner ( name ),
      approver:profiles!gift_requests_approved_by_fkey ( name ),
      issuer:profiles!gift_requests_issued_by_fkey ( name )
    `,
      { count: "exact" }
    )
    .in("status", ["issued", "completed"]);

  if (applicantId) {
    query = query.eq("applicant_id", applicantId);
  }
  if (giftId) {
    query = query.eq("gift_id", giftId);
  }
  if (customerStage) {
    query = query.eq("customer_stage", customerStage);
  }
  if (fromDate) {
    query = query.gte("created_at", `${fromDate}T00:00:00`);
  }
  if (toDate) {
    query = query.lte("created_at", `${toDate}T23:59:59`);
  }
  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }

  query = query.order("created_at", { ascending: false }).limit(200);

  const { data: records } = await query;

  // Get unique customer stages for filter
  const { data: stagesData } = await supabase
    .from("gift_requests")
    .select("customer_stage")
    .in("status", ["issued", "completed"]);

  const stages = [
    ...new Set((stagesData ?? []).map((s: any) => s.customer_stage).filter(Boolean)),
  ] as string[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">领取记录</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          查看所有已发放和已完成的礼品领取记录
        </p>
      </div>

      {/* Filters */}
      <form className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-muted/30 p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">申请人</label>
          <select
            name="applicant_id"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={applicantId}
          >
            <option value="">全部</option>
            {(applicants ?? []).map((a: any) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">礼品</label>
          <select
            name="gift_id"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={giftId}
          >
            <option value="">全部</option>
            {(gifts ?? []).map((g: any) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">客户阶段</label>
          <select
            name="customer_stage"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={customerStage}
          >
            <option value="">全部</option>
            {stages.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">起始日期</label>
          <input
            type="date"
            name="from"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={fromDate}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">截止日期</label>
          <input
            type="date"
            name="to"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={toDate}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">状态</label>
          <select
            name="status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={statusFilter}
          >
            <option value="">全部</option>
            <option value="issued">已发放</option>
            <option value="completed">已完成</option>
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
        >
          筛选
        </button>

        <a
          href="/records"
          className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
        >
          重置
        </a>
      </form>

      {/* Records Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead>
            <tr className="bg-muted/50">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">日期</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">申请编号</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">销售顾问</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">礼品</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">数量</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">单价</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">总金额</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">电话</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">客户阶段</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">场景</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">申请原因</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!records || records.length === 0 ? (
              <tr>
                <td colSpan={13} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  暂无记录
                </td>
              </tr>
            ) : (
              records.map((r: any) => {
                const giftData = r.gifts as { name: string } | null;
                const applicantData = r.applicant as { name: string } | null;

                return (
                  <tr key={r.id} className="border-b border-border transition-colors hover:bg-muted/30">
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString("zh-CN")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm font-mono text-xs">{r.request_no}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{applicantData?.name ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{giftData?.name ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.quantity}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">¥{r.unit_price.toFixed(2)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">¥{r.total_amount.toFixed(2)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.customer_name}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.customer_phone_last4}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.customer_stage}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{r.scene}</td>
                    <td className="max-w-[150px] truncate px-3 py-2.5 text-sm" title={r.reason}>{r.reason}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <StatusBadge status={r.status} />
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
