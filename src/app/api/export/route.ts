import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import * as XLSX from "xlsx";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const dateFrom = searchParams.get("date_from");
  const dateTo = searchParams.get("date_to");

  if (!type) {
    return NextResponse.json({ error: "Missing type parameter" }, { status: 400 });
  }

  let workbook: XLSX.WorkBook;
  const filename = `export_${type}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  switch (type) {
    case "monthly_report": {
      let query = supabase
        .from("gift_requests")
        .select(`
          *,
          applicant:applicant_id(name, phone),
          gift:gift_id(name, unit_price)
        `)
        .in("status", ["issued", "completed"]);

      if (dateFrom) query = query.gte("issued_at", dateFrom);
      if (dateTo) query = query.lte("issued_at", dateTo);

      const { data: rows } = await query.order("issued_at", { ascending: false });

      const data = (rows ?? []).map((r) => ({
        "发放日期": r.issued_at ? new Date(r.issued_at).toLocaleDateString("zh-CN") : "",
        "销售顾问": (r.applicant as any)?.name ?? "",
        "礼品名称": (r.gift as any)?.name ?? "",
        "数量": r.quantity,
        "单价": (r.gift as any)?.unit_price ?? r.unit_price,
        "总额": r.total_amount,
        "客户姓名": r.customer_name,
        "客户电话": r.customer_phone_last4,
        "客户阶段": r.customer_stage,
        "使用场景": r.scene,
        "申请原因": r.reason,
        "状态": r.status === "issued" ? "已发放" : "已完成",
      }));

      workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, ws, "月度发放报表");
      break;
    }

    case "consultant_ranking": {
      const { data: rows } = await supabase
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

      for (const r of rows ?? []) {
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

      const data = Array.from(map.values())
        .map((e) => {
          const topScene = [...e.scenes.entries()].sort((a, b) => b[1] - a[1])[0];
          return {
            "销售顾问": e.name,
            "领取次数": e.count,
            "总数量": e.totalQty,
            "总金额": e.totalAmount,
            "最常用场景": topScene ? topScene[0] : "-",
          };
        })
        .sort((a, b) => b["领取次数"] - a["领取次数"]);

      workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, ws, "顾问领取排行");
      break;
    }

    case "gift_ranking": {
      const { data: rows } = await supabase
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

      const data = (rows ?? [])
        .map((g) => {
          const issued = issuedMap.get(g.id) ?? { qty: 0, amount: 0 };
          return {
            "礼品名称": g.name,
            "已发放数量": issued.qty,
            "已发放金额": issued.amount,
            "当前库存": g.current_stock,
          };
        })
        .sort((a, b) => b["已发放数量"] - a["已发放数量"]);

      workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, ws, "礼品消耗排行");
      break;
    }

    case "high_value": {
      let query = supabase
        .from("gift_requests")
        .select(`
          *,
          applicant:applicant_id(name, phone),
          gift:gift_id(name, unit_price)
        `)
        .in("status", ["issued", "completed"]);

      if (dateFrom) query = query.gte("issued_at", dateFrom);
      if (dateTo) query = query.lte("issued_at", dateTo);

      const { data: rows } = await query.order("issued_at", { ascending: false });

      const data = (rows ?? [])
        .filter((r) => (r.gift as any)?.unit_price > 100 || r.unit_price > 100)
        .map((r) => ({
          "发放日期": r.issued_at ? new Date(r.issued_at).toLocaleDateString("zh-CN") : "",
          "销售顾问": (r.applicant as any)?.name ?? "",
          "礼品名称": (r.gift as any)?.name ?? "",
          "数量": r.quantity,
          "单价": (r.gift as any)?.unit_price ?? r.unit_price,
          "总额": r.total_amount,
          "客户姓名": r.customer_name,
          "客户电话": r.customer_phone_last4,
          "客户阶段": r.customer_stage,
          "使用场景": r.scene,
          "状态": r.status === "issued" ? "已发放" : "已完成",
        }));

      workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, ws, "高价值礼品明细");
      break;
    }

    case "stock_warning": {
      const { data: allGifts } = await supabase
        .from("gifts")
        .select("*")
        .eq("status", "active");

      const data = (allGifts ?? [])
        .filter((g) => g.current_stock <= g.warning_stock)
        .map((g) => ({
          "礼品名称": g.name,
          "当前库存": g.current_stock,
          "预警库存": g.warning_stock,
          "单位": g.unit,
          "单价": g.unit_price,
          "状态": "库存不足",
        }));

      workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, ws, "库存预警报表");
      break;
    }

    default:
      return NextResponse.json({ error: `Unknown type: ${type}` }, { status: 400 });
  }

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": buffer.byteLength.toString(),
    },
  });
}
