import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const movementTypeLabels: Record<string, string> = {
  inbound: "入库",
  issued: "发放",
  adjustment_plus: "调整增加",
  adjustment_minus: "调整减少",
  void_reverse: "冲正",
};

const movementTypeColors: Record<string, string> = {
  inbound: "text-green-600",
  issued: "text-blue-600",
  adjustment_plus: "text-yellow-600",
  adjustment_minus: "text-orange-600",
  void_reverse: "text-purple-600",
};

export default async function StockMovementsPage() {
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

  // Fetch stock movements with gift and operator info
  const { data: movements } = await supabase
    .from("stock_movements")
    .select(
      `
      *,
      gifts!inner ( name ),
      operator:profiles!stock_movements_operator_id_fkey ( name )
    `
    )
    .order("created_at", { ascending: false })
    .limit(500);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">库存流水</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          查看所有库存变动记录
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead>
            <tr className="bg-muted/50">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">时间</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">礼品名称</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">变动类型</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">变动数量</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">变动前库存</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">变动后库存</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">操作人</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">原因</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!movements || movements.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  暂无库存流水记录
                </td>
              </tr>
            ) : (
              movements.map((m: any) => {
                const giftData = m.gifts as { name: string } | null;
                const operatorData = m.operator as { name: string } | null;

                // Determine sign display
                const isPositive =
                  m.movement_type === "inbound" ||
                  m.movement_type === "adjustment_plus" ||
                  m.movement_type === "void_reverse";
                const sign = isPositive ? "+" : "-";
                const qtyColor = isPositive ? "text-green-600" : "text-red-600";

                return (
                  <tr key={m.id} className="border-b border-border transition-colors hover:bg-muted/30">
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground">
                      {new Date(m.created_at).toLocaleString("zh-CN")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      {giftData?.name ?? "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      <span className={`font-medium ${movementTypeColors[m.movement_type] ?? ""}`}>
                        {movementTypeLabels[m.movement_type] ?? m.movement_type}
                      </span>
                    </td>
                    <td className={`whitespace-nowrap px-3 py-2.5 text-sm font-medium ${qtyColor}`}>
                      {sign}{m.quantity}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{m.before_stock}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">{m.after_stock}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm">
                      {operatorData?.name ?? "-"}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5 text-sm text-muted-foreground" title={m.reason ?? ""}>
                      {m.reason ?? "-"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-xs text-muted-foreground">
        共 {(movements ?? []).length} 条记录
      </div>
    </div>
  );
}
