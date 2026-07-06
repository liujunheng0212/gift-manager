"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { submitRequest } from "@/lib/actions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Gift, AlertTriangle } from "lucide-react";
import type { Gift as GiftType } from "@/lib/types";

const scenes = [
  { value: "visit_gift", label: "到店礼" },
  { value: "test_drive_gift", label: "试驾礼" },
  { value: "order_gift", label: "订车礼" },
  { value: "delivery_gift", label: "交车礼" },
  { value: "event_gift", label: "活动礼" },
  { value: "other", label: "其他" },
];

const customerStages = [
  { value: "new_lead", label: "新线索" },
  { value: "contacted", label: "已联系" },
  { value: "visited", label: "已到店" },
  { value: "test_driven", label: "已试驾" },
  { value: "negotiated", label: "洽谈中" },
  { value: "ordered", label: "已订车" },
  { value: "delivered", label: "已交车" },
  { value: "lost", label: "流失" },
];

const fuzzyReasons = [
  "随便看看",
  "想要",
  "需要",
  "申请",
  "test",
  "测试",
  "asdf",
  "111",
  "222",
  "333",
];

function isFuzzyReason(reason: string): boolean {
  const trimmed = reason.trim().toLowerCase();
  if (trimmed.length < 4) return true;
  for (const keyword of fuzzyReasons) {
    if (trimmed.includes(keyword)) return true;
  }
  return /^\d+$/.test(trimmed);
}

export default function ApplyGiftPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [gifts, setGifts] = useState<GiftType[]>([]);
  const [fetching, setFetching] = useState(true);
  const [selectedGiftId, setSelectedGiftId] = useState("");
  const [scene, setScene] = useState("");
  const [customerStage, setCustomerStage] = useState("");
  const [quantity, setQuantity] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [currentStock, setCurrentStock] = useState<number>(0);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    async function fetchGifts() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gifts")
        .select("*")
        .eq("status", "active")
        .order("name");

      if (error) {
        toast.error("加载礼品列表失败");
        return;
      }
      setGifts(data ?? []);
      setFetching(false);
    }
    fetchGifts();
  }, []);

  function handleGiftChange(value: string | null) {
    setSelectedGiftId(value ?? "");
    const gift = gifts.find((g) => g.id === value);
    if (gift) {
      setUnitPrice(gift.unit_price);
      setCurrentStock(gift.current_stock);
    }
  }

  function handleSceneChange(value: string | null) {
    setScene(value ?? "");
  }

  function handleStageChange(value: string | null) {
    setCustomerStage(value ?? "");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const qty = Number(fd.get("quantity"));
    const price = Number(fd.get("unit_price"));

    // Client-side validation
    if (!selectedGiftId) {
      toast.error("请选择礼品");
      return;
    }
    if (qty < 1) {
      toast.error("数量必须大于0");
      return;
    }
    if (qty > currentStock) {
      toast.error("库存不足，当前库存: " + currentStock);
      return;
    }
    if (!customerName.trim()) {
      toast.error("请输入客户名称");
      return;
    }
    if (!customerPhone.trim() || !/^\d{4}$/.test(customerPhone)) {
      toast.error("请输入正确的手机号后4位");
      return;
    }
    if (!customerStage) {
      toast.error("请选择客户阶段");
      return;
    }
    if (!reason.trim()) {
      toast.error("请输入申请原因");
      return;
    }
    if (isFuzzyReason(reason)) {
      toast.error("申请原因过于简单，请详细描述使用场景和需求");
      return;
    }
    if (scene === "order_gift") {
      const orderNo = fd.get("order_no") as string;
      if (!orderNo?.trim()) {
        toast.error("订车礼必须填写订单号");
        return;
      }
    }
    if (scene === "delivery_gift") {
      const deliveryDate = fd.get("delivery_date") as string;
      if (!deliveryDate?.trim()) {
        toast.error("交车礼必须填写交车日期");
        return;
      }
    }

    setLoading(true);

    try {
      // Set computed fields
      fd.set("total_amount", String(qty * price));

      const result = await submitRequest(fd);

      if (result?.success) {
        toast.success("申请已提交");
        router.push("/my-requests");
        router.refresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "提交失败，请重试";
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

  const selectedGift = gifts.find((g) => g.id === selectedGiftId);

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">申请礼品</h1>
        <p className="text-sm text-muted-foreground mt-1">
          填写以下信息提交礼品申请
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            礼品信息
          </CardTitle>
          <CardDescription>选择需要申请的礼品</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="gift_id">
              选择礼品 <span className="text-red-500">*</span>
            </Label>
            <Select
              name="gift_id"
              value={selectedGiftId}
              onValueChange={handleGiftChange}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="请选择礼品" />
              </SelectTrigger>
              <SelectContent>
                {gifts.length > 0 ? (
                  gifts.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name} (库存: {g.current_stock} {g.unit})
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="__none__" disabled>
                    暂无可用礼品
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedGift &&
            selectedGift.current_stock <= selectedGift.warning_stock && (
              <div className="flex items-center gap-2 rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                该礼品库存不足 (当前: {selectedGift.current_stock}/
                {selectedGift.warning_stock})
              </div>
            )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            申请信息
          </CardTitle>
          <CardDescription>填写申请详情</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quantity */}
              <div className="space-y-2">
                <Label htmlFor="quantity">
                  数量 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  placeholder="申请数量"
                  value={quantity || ""}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  required
                />
                {selectedGift && (
                  <p className="text-xs text-muted-foreground">
                    当前库存: {selectedGift.current_stock}{" "}
                    {selectedGift.unit}
                  </p>
                )}
              </div>

              {/* Scene */}
              <div className="space-y-2">
                <Label htmlFor="scene">
                  使用场景 <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="scene"
                  value={scene}
                  onValueChange={handleSceneChange}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择场景" />
                  </SelectTrigger>
                  <SelectContent>
                    {scenes.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Customer Name */}
              <div className="space-y-2">
                <Label htmlFor="customer_name">
                  客户姓名 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="customer_name"
                  name="customer_name"
                  placeholder="客户姓名"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              {/* Customer Phone Last 4 */}
              <div className="space-y-2">
                <Label htmlFor="customer_phone_last4">
                  手机号后4位 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="customer_phone_last4"
                  name="customer_phone_last4"
                  placeholder="后4位数字"
                  maxLength={4}
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, ""))
                  }
                  required
                />
              </div>

              {/* Customer Stage */}
              <div className="space-y-2">
                <Label htmlFor="customer_stage">
                  客户阶段 <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="customer_stage"
                  value={customerStage}
                  onValueChange={handleStageChange}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择阶段" />
                  </SelectTrigger>
                  <SelectContent>
                    {customerStages.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Order No - shown only for order_gift */}
              {scene === "order_gift" && (
                <div className="space-y-2">
                  <Label htmlFor="order_no">
                    订单号 <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="order_no"
                    name="order_no"
                    placeholder="请输入订单号"
                    required
                  />
                </div>
              )}

              {/* Delivery Date - shown only for delivery_gift */}
              {scene === "delivery_gift" && (
                <div className="space-y-2">
                  <Label htmlFor="delivery_date">
                    交车日期 <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="delivery_date"
                    name="delivery_date"
                    type="date"
                    required
                  />
                </div>
              )}

              {/* Reason */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="reason">
                  申请原因 <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="reason"
                  name="reason"
                  placeholder="请详细描述申请原因（至少4个字）"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>

              {/* Expected Date */}
              <div className="space-y-2">
                <Label htmlFor="expected_date">期望领取日期</Label>
                <Input id="expected_date" name="expected_date" type="date" />
              </div>

              {/* Remark */}
              <div className="space-y-2">
                <Label htmlFor="remark">备注</Label>
                <Input
                  id="remark"
                  name="remark"
                  placeholder="其他需要说明的事项"
                />
              </div>
            </div>

            {/* Hidden fields */}
            <input type="hidden" name="unit_price" value={unitPrice} />
            <input type="hidden" name="total_amount" value="0" />

            {/* Summary */}
            {selectedGiftId && quantity > 0 && (
              <div className="rounded-lg bg-muted/50 p-4 text-sm space-y-1">
                <p>
                  礼品:{" "}
                  <span className="font-medium">{selectedGift?.name}</span>
                </p>
                <p>
                  数量: <span className="font-medium">{quantity}</span>{" "}
                  {selectedGift?.unit}
                </p>
                <p>
                  预估金额:{" "}
                  <span className="font-medium">
                    ¥{(quantity * unitPrice).toLocaleString()}
                  </span>
                </p>
              </div>
            )}

            <div className="flex items-center justify-end pt-4 border-t">
              <Button type="submit" disabled={loading}>
                {loading && (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                )}
                提交申请
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
