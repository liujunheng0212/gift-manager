import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, AlertTriangle } from "lucide-react";

const categoryLabels: Record<string, string> = {
  visit_gift: "到店礼",
  test_drive_gift: "试驾礼",
  order_gift: "订车礼",
  delivery_gift: "交车礼",
  event_gift: "活动礼",
  other: "其他",
};

export default async function GiftInventoryPage() {
  const supabase = await createClient();

  const { data: gifts, error } = await supabase
    .from("gifts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-500">加载礼品数据失败: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">礼品库存</h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理所有礼品信息与库存
          </p>
        </div>
        <Link
          href="/gifts/new"
          className="inline-flex items-center justify-center rounded-lg border border-transparent bg-primary text-primary-foreground text-sm font-medium h-8 px-2.5 gap-1.5 hover:bg-primary/80 transition-all shrink-0 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          新增礼品
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>礼品名称</TableHead>
                <TableHead>类别</TableHead>
                <TableHead>单价(元)</TableHead>
                <TableHead>当前库存</TableHead>
                <TableHead>预警库存</TableHead>
                <TableHead>单位</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gifts && gifts.length > 0 ? (
                gifts.map((gift) => {
                  const isLowStock =
                    gift.current_stock <= gift.warning_stock;
                  return (
                    <TableRow key={gift.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {gift.name}
                          {isLowStock && (
                            <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {categoryLabels[gift.category] ?? gift.category}
                      </TableCell>
                      <TableCell>¥{gift.unit_price?.toFixed(2)}</TableCell>
                      <TableCell>
                        <span
                          className={
                            isLowStock
                              ? "text-red-600 font-semibold"
                              : undefined
                          }
                        >
                          {gift.current_stock}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {gift.warning_stock}
                      </TableCell>
                      <TableCell>{gift.unit}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            gift.status === "active" ? "default" : "secondary"
                          }
                          className={
                            gift.status === "active"
                              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                              : undefined
                          }
                        >
                          {gift.status === "active" ? "启用" : "停用"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/gifts/${gift.id}/inbound`}
                          className="inline-flex items-center justify-center rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium h-7 px-2.5 gap-1 transition-all shrink-0 whitespace-nowrap"
                        >
                          <Package className="h-3.5 w-3.5" />
                          入库
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <Package className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                    <p className="text-muted-foreground">暂无礼品数据</p>
                    <Link
                      href="/gifts/new"
                      className="inline-flex items-center justify-center text-sm font-medium text-primary underline-offset-4 hover:underline mt-2"
                    >
                      新增第一个礼品
                    </Link>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
