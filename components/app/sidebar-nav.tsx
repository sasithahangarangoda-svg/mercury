"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { navItems } from "@/constants/navigation";

function tourAttrForHref(href: string){
  if (href === "/dashboard") return "nav-dashboard";
  const slug = href.replace("/dashboard/", "");
  return `nav-${slug}`;
}

export function SidebarNav() {
  const pathname = usePathname();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    window.location.href = "/login";
  };

  return (
    <Sidebar className="border-r-0 bg-transparent">
      <SidebarHeader className="border-b border-[var(--brand-line)] px-3 py-3">
        <div
          className="flex items-center gap-2.5 px-1"
          data-tour="tour-finish"
        >
          <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-[7px] bg-[var(--brand-surface)] ring-1 ring-[var(--brand-line)]">
            <Image
              src="/logo.png"
              alt="Mercury logo"
              width={24}
              height={24}
              className="h-full w-full object-contain p-0.5"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-[-0.02em] text-sidebar-foreground">
              Mercury
            </p>
            <p className="truncate text-[11px] text-[color:var(--tertiary)]">
              Collections
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-2">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="macos-section-label px-2 py-1.5">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem
                    key={item.href}
                    data-tour={tourAttrForHref(item.href)}
                  >
                    <SidebarMenuButton
                      isActive={active}
                      render={<Link href={item.href} />}
                      className="h-8 rounded-[7px] text-[13px] tracking-[-0.01em]"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-[var(--brand-line)] p-2">
        <button
          type="button"
          onClick={handleLogout}
          className="macos-list-row text-[13px] text-[color:var(--tertiary)] hover:text-destructive"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

export default SidebarNav;
