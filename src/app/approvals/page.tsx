import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ApprovalPageClient from "@/components/requests/approval-client";

export default async function ApprovalsPage() {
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
            您没有权限访问此页面。仅市场经理可以查看审批中心。
          </p>
        </div>
      </div>
    );
  }

  // Fetch pending approval requests
  const { data: pendingRaw } = await supabase
    .from("gift_requests")
    .select(
      `
      *,
      applicant:profiles!gift_requests_applicant_id_fkey ( name ),
      gifts!inner ( name, current_stock )
    `
    )
    .eq("status", "pending_approval")
    .order("created_at", { ascending: false });

  // Fetch all requests (for "all" tab)
  const { data: allRaw } = await supabase
    .from("gift_requests")
    .select(
      `
      *,
      applicant:profiles!gift_requests_applicant_id_fkey ( name ),
      gifts!inner ( name, current_stock )
    `
    )
    .order("created_at", { ascending: false })
    .limit(200);

  function mapRequests(
    raw: any[] | null
  ): Array<{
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
  }> {
    return (raw ?? []).map((r: any) => ({
      id: r.id,
      request_no: r.request_no,
      quantity: r.quantity,
      unit_price: r.unit_price,
      total_amount: r.total_amount,
      customer_name: r.customer_name,
      customer_phone_last4: r.customer_phone_last4,
      customer_stage: r.customer_stage,
      scene: r.scene,
      reason: r.reason,
      created_at: r.created_at,
      status: r.status,
      applicant_name: (r.applicant as { name?: string })?.name ?? "-",
      gift_name: (r.gifts as { name?: string })?.name ?? "-",
      current_stock: (r.gifts as { current_stock?: number })?.current_stock ?? 0,
    }));
  }

  const pendingRequests = mapRequests(pendingRaw);
  const allRequests = mapRequests(allRaw);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">审批中心</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          审批销售顾问提交的礼品申请
        </p>
      </div>

      <ApprovalPageClient
        pendingRequests={pendingRequests}
        allRequests={allRequests}
      />
    </div>
  );
}
