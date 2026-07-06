import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RequestsTableClient } from "@/components/requests/request-table-client";

export default async function MyRequestsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get profile to check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, name")
    .eq("id", user.id)
    .single<{ role: string; name: string }>();

  if (!profile || profile.role !== "sales_consultant") {
    redirect("/dashboard");
  }

  // Fetch the user's own requests with gift name
  const { data: requests } = await supabase
    .from("gift_requests")
    .select(
      `
      *,
      gifts!inner ( name )
    `
    )
    .eq("applicant_id", user.id)
    .order("created_at", { ascending: false });

  const typedRequests = (requests ?? []).map((r) => ({
    ...r,
    gifts: r.gifts as { name: string } | null,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">我的申请</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          查看您提交的所有礼品申请记录
        </p>
      </div>

      <RequestsTableClient requests={typedRequests} />
    </div>
  );
}
