import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AddConsultantForm } from "./add-form";
import { ToggleStatusButton } from "./toggle-button";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ConsultantsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = user.user_metadata?.role as string | undefined;
  if (role !== "marketing_manager") redirect("/dashboard");

  const { data: consultants } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "sales_consultant")
    .order("created_at", { ascending: false })
    .returns<Profile[]>();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">销售顾问管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            管理所有销售顾问账号，可添加新顾问或切换状态
          </p>
        </div>
      </div>

      {/* Add Consultant Form */}
      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="mb-4 text-base font-semibold">添加销售顾问</h2>
        <AddConsultantForm />
      </div>

      {/* Consultant List */}
      <div className="rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-3 font-medium text-muted-foreground">姓名</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">邮箱</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">手机号</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">状态</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">创建时间</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">操作</th>
              </tr>
            </thead>
            <tbody>
              {!consultants || consultants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    暂无销售顾问数据
                  </td>
                </tr>
              ) : (
                consultants.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.phone}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          c.status === "active"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {c.status === "active" ? "启用" : "停用"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString("zh-CN")}
                    </td>
                    <td className="px-4 py-3">
                      <ToggleStatusButton id={c.id} currentStatus={c.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
