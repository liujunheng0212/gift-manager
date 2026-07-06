"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type {
  Gift,
  GiftInsert,
  GiftUpdate,
  GiftInboundInsert,
  GiftRequestInsert,
  GiftRequest,
} from "@/lib/types";

// ── Helpers ────────────────────────────────────────────────

async function assertRole(
  allowed: ("marketing_manager" | "sales_consultant")[],
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: "marketing_manager" | "sales_consultant" }>();

  if (!profile || !allowed.includes(profile.role)) {
    throw new Error("Forbidden: insufficient permissions");
  }

  return { supabase, user, profile };
}

function parseFormData(formData: FormData): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    obj[key] = value;
  }
  return obj;
}

// ── Gift Actions ───────────────────────────────────────────

export async function createGift(formData: FormData) {
  const { supabase } = await assertRole(["marketing_manager"]);

  const raw = parseFormData(formData);

  const schema = z.object({
    name: z.string().min(1, "名称不能为空"),
    category: z.enum([
      "visit_gift",
      "test_drive_gift",
      "order_gift",
      "delivery_gift",
      "event_gift",
      "other",
    ]),
    unit: z.string().min(1, "单位不能为空"),
    unit_price: z.coerce.number().min(0, "单价不能为负数"),
    current_stock: z.coerce.number().int().min(0).default(0),
    warning_stock: z.coerce.number().int().min(0).default(10),
    image_url: z.string().nullable().optional(),
    status: z.enum(["active", "inactive"]).default("active"),
    remark: z.string().nullable().optional(),
  });

  const parsed = schema.parse(raw) as GiftInsert;

  const { error } = await supabase.from("gifts").insert(parsed);
  if (error) throw new Error(error.message);

  revalidatePath("/gifts");
  return { success: true };
}

export async function updateGift(id: string, formData: FormData) {
  const { supabase } = await assertRole(["marketing_manager"]);

  const raw = parseFormData(formData);

  const schema = z.object({
    name: z.string().min(1).optional(),
    category: z
      .enum([
        "visit_gift",
        "test_drive_gift",
        "order_gift",
        "delivery_gift",
        "event_gift",
        "other",
      ])
      .optional(),
    unit: z.string().min(1).optional(),
    unit_price: z.coerce.number().min(0).optional(),
    current_stock: z.coerce.number().int().min(0).optional(),
    warning_stock: z.coerce.number().int().min(0).optional(),
    image_url: z.string().nullable().optional(),
    status: z.enum(["active", "inactive"]).optional(),
    remark: z.string().nullable().optional(),
  });

  const parsed = schema.parse(raw) as GiftUpdate;

  const { error } = await supabase.from("gifts").update(parsed).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/gifts");
  return { success: true };
}

// ── Inbound Action ─────────────────────────────────────────

export async function inboundGift(formData: FormData) {
  const { supabase, user } = await assertRole(["marketing_manager"]);

  const raw = parseFormData(formData);

  const schema = z.object({
    gift_id: z.string().uuid(),
    quantity: z.coerce.number().int().min(1, "数量必须大于0"),
    unit_price: z.coerce.number().min(0, "单价不能为负数"),
    total_amount: z.coerce.number().min(0),
    supplier: z.string().nullable().optional(),
    inbound_date: z.string().min(1, "入库日期不能为空"),
    remark: z.string().nullable().optional(),
  });

  const parsed = schema.parse(raw) as GiftInboundInsert;
  parsed.operator_id = user.id;

  // Insert inbound record
  const { error: inboundError } = await supabase
    .from("gift_inbounds")
    .insert(parsed);

  if (inboundError) throw new Error(inboundError.message);

  // Update gift stock
  const { data: gift } = await supabase
    .from("gifts")
    .select("current_stock")
    .eq("id", parsed.gift_id)
    .single<{ current_stock: number }>();

  if (!gift) throw new Error("Gift not found");

  const beforeStock = gift.current_stock;
  const afterStock = beforeStock + parsed.quantity;

  const { error: stockUpdateError } = await supabase
    .from("gifts")
    .update({ current_stock: afterStock })
    .eq("id", parsed.gift_id);

  if (stockUpdateError) throw new Error(stockUpdateError.message);

  // Record stock movement
  const { error: movementError } = await supabase
    .from("stock_movements")
    .insert({
      gift_id: parsed.gift_id,
      movement_type: "inbound",
      quantity: parsed.quantity,
      before_stock: beforeStock,
      after_stock: afterStock,
      operator_id: user.id,
      reason: "入库",
    });

  if (movementError) throw new Error(movementError.message);

  revalidatePath("/inbound");
  revalidatePath("/gifts");
  return { success: true };
}

// ── Request Actions ────────────────────────────────────────

export async function submitRequest(formData: FormData) {
  const { supabase, user } = await assertRole([
    "marketing_manager",
    "sales_consultant",
  ]);

  const raw = parseFormData(formData);

  const schema = z.object({
    gift_id: z.string().uuid(),
    quantity: z.coerce.number().int().min(1, "数量必须大于0"),
    unit_price: z.coerce.number().min(0),
    total_amount: z.coerce.number().min(0),
    scene: z.string().min(1, "使用场景不能为空"),
    customer_name: z.string().min(1, "客户名称不能为空"),
    customer_phone_last4: z.string().length(4, "请输入手机号后4位"),
    customer_stage: z.string().min(1, "客户阶段不能为空"),
    order_no: z.string().nullable().optional(),
    delivery_date: z.string().nullable().optional(),
    reason: z.string().min(1, "申请原因不能为空"),
  });

  const parsed = schema.parse(raw) as GiftRequestInsert & {
    delivery_date?: string | null;
  };
  parsed.applicant_id = user.id;

  const { error } = await supabase.from("gift_requests").insert(parsed);
  if (error) throw new Error(error.message);

  revalidatePath("/requests");
  return { success: true };
}

export async function approveRequest(id: string) {
  const { supabase, user } = await assertRole(["marketing_manager"]);

  const { error } = await supabase
    .from("gift_requests")
    .update({
      status: "approved",
      approved_by: user.id,
      approved_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending_approval");

  if (error) throw new Error(error.message);

  revalidatePath("/requests");
  return { success: true };
}

export async function rejectRequest(id: string, formData: FormData) {
  const { supabase, user } = await assertRole(["marketing_manager"]);

  const rejected_reason = formData.get("rejected_reason") as string | null;

  const { error } = await supabase
    .from("gift_requests")
    .update({
      status: "rejected",
      approved_by: user.id,
      approved_at: new Date().toISOString(),
      rejected_reason: rejected_reason || null,
    })
    .eq("id", id)
    .eq("status", "pending_approval");

  if (error) throw new Error(error.message);

  revalidatePath("/requests");
  return { success: true };
}

export async function issueGift(id: string) {
  const { supabase, user } = await assertRole(["marketing_manager"]);

  // Get the request
  const { data: request } = await supabase
    .from("gift_requests")
    .select("*")
    .eq("id", id)
    .eq("status", "approved")
    .single<GiftRequest>();

  if (!request) throw new Error("请求未找到或未审批");

  // Check stock
  const { data: gift } = await supabase
    .from("gifts")
    .select("current_stock")
    .eq("id", request.gift_id)
    .single<{ current_stock: number }>();

  if (!gift) throw new Error("礼品未找到");
  if (gift.current_stock < request.quantity) throw new Error("库存不足");

  const beforeStock = gift.current_stock;
  const afterStock = beforeStock - request.quantity;

  // Update request status
  const { error: updateError } = await supabase
    .from("gift_requests")
    .update({
      status: "issued",
      issued_by: user.id,
      issued_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) throw new Error(updateError.message);

  // Reduce stock
  const { error: stockError } = await supabase
    .from("gifts")
    .update({ current_stock: afterStock })
    .eq("id", request.gift_id);

  if (stockError) throw new Error(stockError.message);

  // Record movement
  const { error: movementError } = await supabase
    .from("stock_movements")
    .insert({
      gift_id: request.gift_id,
      movement_type: "issued",
      quantity: request.quantity,
      before_stock: beforeStock,
      after_stock: afterStock,
      related_request_id: id,
      operator_id: user.id,
      reason: "礼品发放",
    });

  if (movementError) throw new Error(movementError.message);

  revalidatePath("/requests");
  return { success: true };
}

export async function voidRequest(id: string, formData: FormData) {
  const { supabase, user } = await assertRole(["marketing_manager"]);

  const reason = (formData.get("reason") as string) || "管理员作废";

  // Get the request
  const { data: request } = await supabase
    .from("gift_requests")
    .select("*")
    .eq("id", id)
    .single<GiftRequest>();

  if (!request) throw new Error("请求未找到");

  // If it was issued, reverse the stock
  if (request.status === "issued" && request.issued_by) {
    const { data: gift } = await supabase
      .from("gifts")
      .select("current_stock")
      .eq("id", request.gift_id)
      .single<{ current_stock: number }>();

    if (gift) {
      const beforeStock = gift.current_stock;
      const afterStock = beforeStock + request.quantity;

      await supabase
        .from("gifts")
        .update({ current_stock: afterStock })
        .eq("id", request.gift_id);

      await supabase.from("stock_movements").insert({
        gift_id: request.gift_id,
        movement_type: "void_reverse",
        quantity: request.quantity,
        before_stock: beforeStock,
        after_stock: afterStock,
        related_request_id: id,
        operator_id: user.id,
        reason: `作废返还: ${reason}`,
      });
    }
  }

  const { error } = await supabase
    .from("gift_requests")
    .update({ status: "voided" })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/requests");
  return { success: true };
}

// ── Consultant Actions ─────────────────────────────────────

export async function addConsultant(formData: FormData) {
  const { supabase } = await assertRole(["marketing_manager"]);

  const raw = parseFormData(formData);

  const schema = z.object({
    email: z.string().email("请输入有效的邮箱"),
    password: z.string().min(6, "密码至少6位"),
    name: z.string().min(1, "姓名不能为空"),
    phone: z.string().min(1, "手机号不能为空"),
  });

  const parsed = schema.parse(raw);

  // Create auth user
  const { data: authData, error: signUpError } = await supabase.auth.admin.createUser({
    email: parsed.email,
    password: parsed.password,
    email_confirm: true,
    user_metadata: { role: "sales_consultant", name: parsed.name },
  });

  if (signUpError) throw new Error(signUpError.message);
  if (!authData.user) throw new Error("创建用户失败");

  // Create or update profile
  const { error: profileError } = await supabase.from("profiles").insert({
    id: authData.user.id,
    name: parsed.name,
    email: parsed.email,
    phone: parsed.phone,
    role: "sales_consultant",
    status: "active",
  });

  if (profileError) throw new Error(profileError.message);

  revalidatePath("/consultants");
  return { success: true };
}

export async function toggleConsultantStatus(id: string, currentStatus: "active" | "inactive") {
  const { supabase } = await assertRole(["marketing_manager"]);

  const newStatus = currentStatus === "active" ? "inactive" : "active";

  const { error } = await supabase
    .from("profiles")
    .update({ status: newStatus })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/consultants");
  return { success: true };
}
