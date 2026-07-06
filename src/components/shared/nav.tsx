"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

type NavItem = {
  label: string;
  href: string;
};

const marketingManagerNav: NavItem[] = [
  { label: "首页", href: "/dashboard" },
  { label: "礼品库存", href: "/gifts" },
  { label: "礼品入库", href: "/inbound" },
  { label: "审批中心", href: "/approvals" },
  { label: "发放确认", href: "/distribution" },
  { label: "领取记录", href: "/records" },
  { label: "库存流水", href: "/transactions" },
  { label: "报表中心", href: "/reports" },
  { label: "销售顾问管理", href: "/consultants" },
];

const salesConsultantNav: NavItem[] = [
  { label: "首页", href: "/dashboard" },
  { label: "申请礼品", href: "/apply" },
  { label: "我的申请", href: "/my-requests" },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    async function getUser() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setRole((user.user_metadata?.role as string) ?? null);
        setEmail(user.email ?? null);
      }
    }
    getUser();
  }, []);

  // Don't show nav on login page
  if (pathname.startsWith("/login")) {
    return null;
  }

  const navItems =
    role === "sales_consultant" ? salesConsultantNav : marketingManagerNav;

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4">
        <Link
          href="/dashboard"
          className="mr-6 flex items-center gap-2 font-semibold"
        >
          <span className="text-lg">🎁</span>
          <span className="hidden sm:inline">礼品管理系统</span>
        </Link>

        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {email && (
            <span className="hidden text-sm text-muted-foreground md:inline">
              {email}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={handleLogout}>
            退出登录
          </Button>
        </div>
      </div>
    </header>
  );
}
