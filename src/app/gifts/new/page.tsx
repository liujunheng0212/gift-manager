"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createGift } from "@/lib/actions";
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
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

const categories = [
  { value: "visit_gift", label: "到店礼" },
  { value: "test_drive_gift", label: "试驾礼" },
  { value: "order_gift", label: "订车礼" },
  { value: "delivery_gift", label: "交车礼" },
  { value: "event_gift", label: "活动礼" },
  { value: "other", label: "其他" },
];

export default function GiftNewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<string | null>("");
  const [status, setStatus] = useState<string | null>("active");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await createGift(formData);

      if (result?.success) {
        toast.success("礼品创建成功");
        router.push("/gifts");
        router.refresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "创建失败，请重试";
      toast.error(message);
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-2xl font-bold tracking-tight">新增礼品</h1>
          <p className="text-sm text-muted-foreground mt-1">
            添加新的礼品到库存系统
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>礼品信息</CardTitle>
          <CardDescription>填写礼品的基本信息</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="name">
                  礼品名称 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="例如：定制保温杯"
                  required
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">
                  类别 <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="category"
                  value={category}
                  onValueChange={setCategory}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择类别" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Unit */}
              <div className="space-y-2">
                <Label htmlFor="unit">
                  单位 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit"
                  name="unit"
                  placeholder="例如：个/份/箱"
                  required
                />
              </div>

              {/* Unit Price */}
              <div className="space-y-2">
                <Label htmlFor="unit_price">
                  单价(元) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit_price"
                  name="unit_price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  required
                />
              </div>

              {/* Current Stock */}
              <div className="space-y-2">
                <Label htmlFor="current_stock">当前库存</Label>
                <Input
                  id="current_stock"
                  name="current_stock"
                  type="number"
                  min="0"
                  defaultValue="0"
                />
              </div>

              {/* Warning Stock */}
              <div className="space-y-2">
                <Label htmlFor="warning_stock">预警库存</Label>
                <Input
                  id="warning_stock"
                  name="warning_stock"
                  type="number"
                  min="0"
                  defaultValue="10"
                />
              </div>

              {/* Image URL */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="image_url">图片链接</Label>
                <Input
                  id="image_url"
                  name="image_url"
                  placeholder="https://example.com/gift.jpg"
                />
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status">状态</Label>
                <Select
                  name="status"
                  value={status}
                  onValueChange={setStatus}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择状态" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">启用</SelectItem>
                    <SelectItem value="inactive">停用</SelectItem>
                  </SelectContent>
                </Select>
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
                创建礼品
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
