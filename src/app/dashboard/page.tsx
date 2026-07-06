import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Gift,
  Package,
  Clock,
  Calendar,
  TrendingUp,
  DollarSign,
  User,
  Star,
} from "lucide-react";

const categoryLabels: Record<string, string> = {
  visit_gift: "到店礼",
  test_drive_gift: "试驾礼",
  order_gift: "订车礼",
  delivery_gift: "交车礼",
  event_gift: "活动礼",
  other: "其他",
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <p className="p-6 text-muted-foreground">请先登录</p>;
  }

  const role = user.user_metadata?.role as string | undefined;

  if (role === "sales_consultant") {
    return <SalesConsultantDashboard supabase={supabase} userId={user.id} />;
  }

  return <MarketingManagerDashboard supabase={supabase} />;
}

async function MarketingManagerDashboard({
  supabase,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  const monthStr = startOfMonth.toISOString().slice(0, 10);

  // Total gifts count
  const { count: totalGifts } = await supabase
    .from("gifts")
    .select("*", { count: "exact", head: true })
    .eq("status", "active");

  // Total stock quantity
  const { data: stockData } = await supabase
    .from("gifts")
    .select("current_stock")
    .eq("status", "active");
  const totalStockQty =
    stockData?.reduce((sum, g) => sum + (g.current_stock ?? 0), 0) ?? 0;

  // Pending approvals count
  const { count: pendingApprovals } = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending_approval");

  // Today's applications
  const { count: todayApplications } = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .gte("created_at", today);

  // Monthly issued count
  const { count: monthlyIssued } = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("status", "issued")
    .gte("created_at", monthStr);

  // Monthly cost
  const { data: monthlyCostData } = await supabase
    .from("gift_requests")
    .select("total_amount")
    .in("status", ["issued", "completed"])
    .gte("created_at", monthStr);
  const monthlyCost =
    monthlyCostData?.reduce((sum, r) => sum + (r.total_amount ?? 0), 0) ?? 0;

  // Top requester
  const { data: topRequesterData } = await supabase
    .from("gift_requests")
    .select("applicant_id")
    .in("status", ["issued", "completed", "approved"]);
  const requesterCounts: Record<string, number> = {};
  for (const r of topRequesterData ?? []) {
    requesterCounts[r.applicant_id] =
      (requesterCounts[r.applicant_id] ?? 0) + 1;
  }
  let topRequesterId: string | null = null;
  let topRequesterCount = 0;
  for (const [id, count] of Object.entries(requesterCounts)) {
    if (count > topRequesterCount) {
      topRequesterCount = count;
      topRequesterId = id;
    }
  }
  let topRequesterName = "N/A";
  if (topRequesterId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", topRequesterId)
      .single();
    topRequesterName = profile?.name ?? "未知";
  }

  // Top consumed gift
  const { data: topGiftData } = await supabase
    .from("gift_requests")
    .select("gift_id, quantity")
    .in("status", ["issued", "completed"]);
  const giftCounts: Record<string, number> = {};
  for (const r of topGiftData ?? []) {
    giftCounts[r.gift_id] = (giftCounts[r.gift_id] ?? 0) + (r.quantity ?? 0);
  }
  let topGiftId: string | null = null;
  let topGiftQty = 0;
  for (const [id, qty] of Object.entries(giftCounts)) {
    if (qty > topGiftQty) {
      topGiftQty = qty;
      topGiftId = id;
    }
  }
  let topGiftName = "N/A";
  if (topGiftId) {
    const { data: gift } = await supabase
      .from("gifts")
      .select("name")
      .eq("id", topGiftId)
      .single();
    topGiftName = gift?.name ?? "未知";
  }

  const cards = [
    {
      title: "礼品总数",
      value: totalGifts ?? 0,
      icon: Gift,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950",
    },
    {
      title: "总库存量",
      value: totalStockQty,
      icon: Package,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950",
    },
    {
      title: "待审批",
      value: pendingApprovals ?? 0,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950",
    },
    {
      title: "今日申请",
      value: todayApplications ?? 0,
      icon: Calendar,
      color: "text-violet-600",
      bg: "bg-violet-50 dark:bg-violet-950",
    },
    {
      title: "本月发放",
      value: monthlyIssued ?? 0,
      icon: TrendingUp,
      color: "text-cyan-600",
      bg: "bg-cyan-50 dark:bg-cyan-950",
    },
    {
      title: "本月成本",
      value: `¥${monthlyCost.toLocaleString()}`,
      icon: DollarSign,
      color: "text-rose-600",
      bg: "bg-rose-50 dark:bg-rose-950",
    },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">首页</h1>
        <p className="text-sm text-muted-foreground mt-1">
          礼品管理系统数据概览
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4" />
              最多申请者
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Star className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-lg font-semibold">{topRequesterName}</p>
                <p className="text-sm text-muted-foreground">
                  共 {topRequesterCount} 次申请
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Gift className="h-4 w-4" />
              最受欢迎礼品
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Gift className="h-8 w-8 text-rose-500" />
              <div>
                <p className="text-lg font-semibold">{topGiftName}</p>
                <p className="text-sm text-muted-foreground">
                  已发放 {topGiftQty} 件
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function SalesConsultantDashboard({
  supabase,
  userId,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
}) {
  // Status counts
  const pending = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("applicant_id", userId)
    .eq("status", "pending_approval");

  const approved = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("applicant_id", userId)
    .eq("status", "approved");

  const issued = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("applicant_id", userId)
    .eq("status", "issued");

  const rejected = await supabase
    .from("gift_requests")
    .select("*", { count: "exact", head: true })
    .eq("applicant_id", userId)
    .eq("status", "rejected");

  // Recent 5 requests
  const { data: recentRequests } = await supabase
    .from("gift_requests")
    .select("id, request_no, gift_id, quantity, status, scene, created_at, total_amount")
    .eq("applicant_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  // Enrich with gift names
  let giftNames: Record<string, string> = {};
  if (recentRequests && recentRequests.length > 0) {
    const giftIds = [...new Set(recentRequests.map((r) => r.gift_id))];
    const { data: gifts } = await supabase
      .from("gifts")
      .select("id, name")
      .in("id", giftIds);
    if (gifts) {
      for (const g of gifts) {
        giftNames[g.id] = g.name;
      }
    }
  }

  const statusBadgeColor: Record<string, string> = {
    pending_approval: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    issued: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    completed: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
    voided: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  };

  const statusLabels: Record<string, string> = {
    pending_approval: "待审批",
    approved: "已通过",
    issued: "已发放",
    rejected: "已拒绝",
    completed: "已完成",
    voided: "已作废",
  };

  const sceneLabels: Record<string, string> = {
    visit_gift: "到店礼",
    test_drive_gift: "试驾礼",
    order_gift: "订车礼",
    delivery_gift: "交车礼",
    event_gift: "活动礼",
    other: "其他",
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">我的工作台</h1>
        <p className="text-sm text-muted-foreground mt-1">查看申请状态和进度</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              待审批
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {pending.count ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              已通过
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {approved.count ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              已发放
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {issued.count ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              已拒绝
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {rejected.count ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">最近申请记录</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recentRequests && recentRequests.length > 0 ? (
            <div className="divide-y">
              {recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between px-6 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {giftNames[req.gift_id] ?? "未知礼品"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {sceneLabels[req.scene] ?? req.scene} · ¥
                      {req.total_amount?.toLocaleString()} · {req.quantity}件
                    </p>
                  </div>
                  <Badge
                    className={
                      statusBadgeColor[req.status] ??
                      "bg-gray-100 text-gray-800"
                    }
                  >
                    {statusLabels[req.status] ?? req.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-8 text-center text-sm text-muted-foreground">
              暂无申请记录
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
