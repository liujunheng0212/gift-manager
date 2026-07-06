"use client";

import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { inboundGift } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Package, PackagePlus } from "lucide-react";
import Link from "next/link";
import type { Gift } from "@/lib/types";

export default function GiftInboundPage() {
  const router = useRouter();
  const params = useParams();
  const giftId = params.id as string;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [gift, setGift] = useState<Gift | null>(null);
  const [inboundDate, setInboundDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    async function fetchGift() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gifts")
        .select("*")
        .eq("id", giftId)
        .single<Gift>();

      if (error || !data) {
        toast.error("礼品不存在或加载失败");
        router.push("/gifts");
        return;
      }
      setGift(data);
      setFetching(false);
    }
    fetchGift();
  }, [giftId, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const qty = Number(formData.get("quantity"));
      const price = Number(formData.get("unit_price"));

      // Calculate total_amount
      formData.set("total_amount", String(qty * price));

      // Set gift_id
      formData.set("gift_id", giftId);

      const result = await inboundGift(formData);

      if (result?.success) {
        toast.success("入库成功");
        router.push("/gifts");
        router.refresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "入库失败，请重试";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  if (fetching) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!gift) {
    return null;
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/gifts"
          className="inline-flex items-center justify-center rounded-lg border border-transparent text-sm font-medium h-7 px-2.5 gap-1 hover:bg-muted hover:text-foreground transition-all shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          返回
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">礼品入库</h1>
          <p className="text-sm text-muted-foreground mt-1">
            增加礼品库存数量
          </p>
        </div>
      </div>

      {/* Gift Info Card */}
      <Card className="bg-muted/30">
        <CardContent className="flex items-center gap-4 py-4">
          <div className="rounded-lg bg-primary/10 p-3">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-lg">{gift.name}</p>
            <p className="text-sm text-muted-foreground">
              当前库存: {gift.current_stock} {gift.unit} · 单价: ¥
              {gift.unit_price?.toFixed(2)}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackagePlus className="h-5 w-5" />
            入库信息
          </CardTitle>
          <CardDescription>填写入库数量和相关信息</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quantity */}
              <div className="space-y-2">
                <Label htmlFor="quantity">
                  入库数量 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  placeholder="例如：100"
                  required
                />
              </div>

              {/* Unit Price */}
              <div className="space-y-2">
                <Label htmlFor="unit_price">
                  入库单价(元) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit_price"
                  name="unit_price"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={gift.unit_price ?? ""}
                  placeholder="0.00"
                  required
                />
              </div>

              {/* Supplier */}
              <div className="space-y-2">
                <Label htmlFor="supplier">供应商</Label>
                <Input
                  id="supplier"
                  name="supplier"
                  placeholder="供应商名称（可选）"
                />
              </div>

              {/* Inbound Date */}
              <div className="space-y-2">
                <Label htmlFor="inbound_date">
                  入库日期 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="inbound_date"
                  name="inbound_date"
                  type="date"
                  value={inboundDate}
                  onChange={(e) => setInboundDate(e.target.value)}
                  required
                />
              </div>

              {/* Remark */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="remark">备注</Label>
                <Textarea
                  id="remark"
                  name="remark"
                  placeholder="可选的备注信息"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Link
                href="/gifts"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium h-8 px-2.5 gap-1.5 transition-all shrink-0 whitespace-nowrap"
              >
                取消
              </Link>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                确认入库
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
