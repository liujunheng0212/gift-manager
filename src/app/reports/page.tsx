"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Download,
  FileText,
  Trophy,
  Gift,
  Diamond,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────

type MonthlyRow = {
  issued_at: string | null;
  consultant_name: string;
  gift_name: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  customer_name: string;
  customer_phone: string;
  customer_stage: string;
  scene: string;
  reason: string;
  status: string;
};

type ConsultantRank = {
  name: string;
  count: number;
  total_qty: number;
  total_amount: number;
  top_scene: string;
};

type GiftRank = {
  name: string;
  issued_qty: number;
  issued_amount: number;
  current_stock: number;
};

type HighValueRow = MonthlyRow;

type StockWarning = {
  name: string;
  current_stock: number;
  warning_stock: number;
  unit: string;
  unit_price: number;
};

// ── Report Card Component ──────────────────────────────────

function ReportCard({
  title,
  icon,
  downloadLabel,
  onDownload,
  loading,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ReactNode;
  downloadLabel: string;
  onDownload: () => void;
  loading: boolean;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
      <div
        className="flex cursor-pointer items-center justify-between p-4 sm:p-5"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          {icon}
          <h2 className="text-base font-semibold sm:text-lg">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-1 h-4 w-4" />
            )}
            {downloadLabel}
          </Button>
          {open ? (
            <ChevronUp className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
      </div>
      {open && <div className="border-t border-border px-4 pb-4 pt-3 sm:px-5 sm:pb-5">{children}</div>}
    </div>
  );
}

// ── Table Component ────────────────────────────────────────

function SimpleTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  if (rows.length === 0) {
    return <p className="py-4 text-center text-sm text-muted-foreground">暂无数据</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            {headers.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2 font-medium text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className="border-b border-border last:border-0 hover:bg-muted/50">
              {row.map((cell, ci) => (
                <td key={ci} className="whitespace-nowrap px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────

export default function ReportsPage() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  // Data states
  const [monthlyData, setMonthlyData] = useState<MonthlyRow[]>([]);
  const [consultantRank, setConsultantRank] = useState<ConsultantRank[]>([]);
  const [giftRank, setGiftRank] = useState<GiftRank[]>([]);
  const [highValueData, setHighValueData] = useState<HighValueRow[]>([]);
  const [stockWarnings, setStockWarnings] = useState<StockWarning[]>([]);

  // Fetched flags
  const [fetchedMonthly, setFetchedMonthly] = useState(false);
  const [fetchedConsultant, setFetchedConsultant] = useState(false);
  const [fetchedGift, setFetchedGift] = useState(false);
  const [fetchedHighValue, setFetchedHighValue] = useState(false);
  const [fetchedStock, setFetchedStock] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const r = (user.user_metadata?.role as string) ?? null;
      setRole(r);
      if (r !== "marketing_manager") {
        router.push("/dashboard");
      }
    }
    checkAuth();
  }, [router]);

  // ── Fetch helpers ──────────────────────────────────────────

  async function fetchMonthly() {
    if (fetchedMonthly) return;
    setLoading("monthly");
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("gift_requests")
        .select(`
          *,
          applicant:applicant_id(name, phone),
          gift:gift_id(name, unit_price)
        `)
        .in("status", ["issued", "completed"])
        .order("issued_at", { ascending: false })
        .limit(200);

      const rows: MonthlyRow[] = (data ?? []).map((r) => ({
        issued_at: r.issued_at ? new Date(r.issued_at).toLocaleDateString("zh-CN") : "",
        consultant_name: (r.applicant as any)?.name ?? "",
        gift_name: (r.gift as any)?.name ?? "",
        quantity: r.quantity,
        unit_price: (r.gift as any)?.unit_price ?? r.unit_price,
        total_amount: r.total_amount,
        customer_name: r.customer_name,
        customer_phone: r.customer_phone_last4,
        customer_stage: r.customer_stage,
        scene: r.scene,
        reason: r.reason,
        status: r.status === "issued" ? "已发放" : "已完成",
      }));
      setMonthlyData(rows);
      setFetchedMonthly(true);
    } finally {
      setLoading(null);
    }
  }

  async function fetchConsultantRank() {
    if (fetchedConsultant) return;
    setLoading("consultant_ranking");
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("gift_requests")
        .select(`
          quantity,
          total_amount,
          scene,
          applicant:applicant_id(name)
        `)
        .in("status", ["issued", "completed"]);

      const map = new Map<
        string,
        { name: string; count: number; totalQty: number; totalAmount: number; scenes: Map<string, number> }
      >();

      for (const r of data ?? []) {
        const name = (r.applicant as any)?.name ?? "未知";
        if (!map.has(name)) {
          map.set(name, { name, count: 0, totalQty: 0, totalAmount: 0, scenes: new Map() });
        }
        const entry = map.get(name)!;
        entry.count++;
        entry.totalQty += r.quantity;
        entry.totalAmount += r.total_amount;
        entry.scenes.set(r.scene, (entry.scenes.get(r.scene) ?? 0) + 1);
      }

      const result = Array.from(map.values()).map((e) => {
        const topScene = [...e.scenes.entries()].sort((a, b) => b[1] - a[1])[0];
        return {
          name: e.name,
          count: e.count,
          total_qty: e.totalQty,
          total_amount: e.totalAmount,
          top_scene: topScene ? topScene[0] : "-",
        };
      });
      result.sort((a, b) => b.count - a.count);
      setConsultantRank(result);
      setFetchedConsultant(true);
    } finally {
      setLoading(null);
    }
  }

  async function fetchGiftRank() {
    if (fetchedGift) return;
    setLoading("gift_ranking");
    try {
      const supabase = createClient();
      const { data: gifts } = await supabase
        .from("gifts")
        .select("id, name, current_stock, unit_price")
        .eq("status", "active");

      const { data: issuedRows } = await supabase
        .from("gift_requests")
        .select("gift_id, quantity, total_amount")
        .in("status", ["issued", "completed"]);

      const issuedMap = new Map<string, { qty: number; amount: number }>();
      for (const r of issuedRows ?? []) {
        const prev = issuedMap.get(r.gift_id) ?? { qty: 0, amount: 0 };
        issuedMap.set(r.gift_id, { qty: prev.qty + r.quantity, amount: prev.amount + r.total_amount });
      }

      const result = (gifts ?? [])
        .map((g) => {
          const issued = issuedMap.get(g.id) ?? { qty: 0, amount: 0 };
          return {
            name: g.name,
            issued_qty: issued.qty,
            issued_amount: issued.amount,
            current_stock: g.current_stock,
          };
        })
        .sort((a, b) => b.issued_qty - a.issued_qty);
      setGiftRank(result);
      setFetchedGift(true);
    } finally {
      setLoading(null);
    }
  }

  async function fetchHighValue() {
    if (fetchedHighValue) return;
    setLoading("high_value");
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("gift_requests")
        .select(`
          *,
          applicant:applicant_id(name, phone),
          gift:gift_id(name, unit_price)
        `)
        .in("status", ["issued", "completed"])
        .order("issued_at", { ascending: false })
        .limit(200);

      const rows: HighValueRow[] = (data ?? [])
        .filter((r) => (r.gift as any)?.unit_price > 100 || r.unit_price > 100)
        .map((r) => ({
          issued_at: r.issued_at ? new Date(r.issued_at).toLocaleDateString("zh-CN") : "",
          consultant_name: (r.applicant as any)?.name ?? "",
          gift_name: (r.gift as any)?.name ?? "",
          quantity: r.quantity,
          unit_price: (r.gift as any)?.unit_price ?? r.unit_price,
          total_amount: r.total_amount,
          customer_name: r.customer_name,
          customer_phone: r.customer_phone_last4,
          customer_stage: r.customer_stage,
          scene: r.scene,
          reason: r.reason,
          status: r.status === "issued" ? "已发放" : "已完成",
        }));
      setHighValueData(rows);
      setFetchedHighValue(true);
    } finally {
      setLoading(null);
    }
  }

  async function fetchStockWarning() {
    if (fetchedStock) return;
    setLoading("stock_warning");
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("gifts")
        .select("*")
        .eq("status", "active");

      const rows: StockWarning[] = (data ?? [])
        .filter((g) => g.current_stock <= g.warning_stock)
        .map((g) => ({
          name: g.name,
          current_stock: g.current_stock,
          warning_stock: g.warning_stock,
          unit: g.unit,
          unit_price: g.unit_price,
        }));
      setStockWarnings(rows);
      setFetchedStock(true);
    } finally {
      setLoading(null);
    }
  }

  // ── Download via API ───────────────────────────────────────

  const downloadExcel = useCallback(
    (reportType: string) => {
      setLoading(reportType);
      const a = document.createElement("a");
      a.href = `/api/export?type=${reportType}`;
      a.download = `report_${reportType}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => setLoading(null), 1000);
    },
    [],
  );

  if (role !== "marketing_manager") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">报表中心</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看各类数据报表，点击卡片展开详情，点击按钮导出 Excel</p>
      </div>

      {/* 1. 月度礼品发放报表 */}
      <ReportCard
        title="月度礼品发放报表"
        icon={<FileText className="h-5 w-5 text-blue-500" />}
        downloadLabel="导出 Excel"
        onDownload={() => downloadExcel("monthly_report")}
        loading={loading === "monthly_report" || loading === "monthly"}
        defaultOpen={true}
      >
        <div onMouseEnter={fetchMonthly}>
          <SimpleTable
            headers={["发放日期", "销售顾问", "礼品名称", "数量", "单价", "总额", "客户姓名", "电话", "阶段", "场景", "原因", "状态"]}
            rows={monthlyData.map((r) => [
              r.issued_at ?? "",
              r.consultant_name,
              r.gift_name,
              r.quantity,
              `¥${r.unit_price.toFixed(2)}`,
              `¥${r.total_amount.toFixed(2)}`,
              r.customer_name,
              r.customer_phone,
              r.customer_stage,
              r.scene,
              r.reason,
              r.status,
            ])}
          />
        </div>
      </ReportCard>

      {/* 2. 销售顾问领取排行 */}
      <ReportCard
        title="销售顾问领取排行"
        icon={<Trophy className="h-5 w-5 text-yellow-500" />}
        downloadLabel="导出 Excel"
        onDownload={() => downloadExcel("consultant_ranking")}
        loading={loading === "consultant_ranking"}
      >
        <div onMouseEnter={fetchConsultantRank}>
          <SimpleTable
            headers={["销售顾问", "领取次数", "总数量", "总金额", "最常用场景"]}
            rows={consultantRank.map((r) => [
              r.name,
              r.count,
              r.total_qty,
              `¥${r.total_amount.toFixed(2)}`,
              r.top_scene,
            ])}
          />
        </div>
      </ReportCard>

      {/* 3. 礼品消耗排行 */}
      <ReportCard
        title="礼品消耗排行"
        icon={<Gift className="h-5 w-5 text-purple-500" />}
        downloadLabel="导出 Excel"
        onDownload={() => downloadExcel("gift_ranking")}
        loading={loading === "gift_ranking"}
      >
        <div onMouseEnter={fetchGiftRank}>
          <SimpleTable
            headers={["礼品名称", "已发放数量", "已发放金额", "当前库存"]}
            rows={giftRank.map((r) => [
              r.name,
              r.issued_qty,
              `¥${r.issued_amount.toFixed(2)}`,
              r.current_stock,
            ])}
          />
        </div>
      </ReportCard>

      {/* 4. 高价值礼品明细 */}
      <ReportCard
        title="高价值礼品明细（单价 &gt; ¥100）"
        icon={<Diamond className="h-5 w-5 text-rose-500" />}
        downloadLabel="导出 Excel"
        onDownload={() => downloadExcel("high_value")}
        loading={loading === "high_value"}
      >
        <div onMouseEnter={fetchHighValue}>
          <SimpleTable
            headers={["发放日期", "销售顾问", "礼品名称", "数量", "单价", "总额", "客户姓名", "电话", "阶段", "场景", "状态"]}
            rows={highValueData.map((r) => [
              r.issued_at ?? "",
              r.consultant_name,
              r.gift_name,
              r.quantity,
              `¥${r.unit_price.toFixed(2)}`,
              `¥${r.total_amount.toFixed(2)}`,
              r.customer_name,
              r.customer_phone,
              r.customer_stage,
              r.scene,
              r.status,
            ])}
          />
        </div>
      </ReportCard>

      {/* 5. 库存预警报表 */}
      <ReportCard
        title="库存预警报表"
        icon={<AlertTriangle className="h-5 w-5 text-orange-500" />}
        downloadLabel="导出 Excel"
        onDownload={() => downloadExcel("stock_warning")}
        loading={loading === "stock_warning"}
      >
        <div onMouseEnter={fetchStockWarning}>
          <SimpleTable
            headers={["礼品名称", "当前库存", "预警库存", "单位", "单价"]}
            rows={stockWarnings.map((r) => [
              r.name,
              r.current_stock,
              r.warning_stock,
              r.unit,
              `¥${r.unit_price.toFixed(2)}`,
            ])}
          />
        </div>
      </ReportCard>
    </div>
  );
}
