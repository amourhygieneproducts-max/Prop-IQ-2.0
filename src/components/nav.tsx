
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gauge, Building, Building2, BookText, CreditCard, BookOpen } from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const mainNavItems = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/companies", label: "Companies", icon: Building },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/scoring-analogy", label: "Scoring Analogy", icon: BookText },
  { href: "/guides", label: "Guides", icon: BookOpen },
];

const footerNavItem = { href: "/billing", label: "Billing", icon: CreditCard };

export function Nav() {
  const pathname = usePathname();

  return (
    <>
      <SidebarMenu>
        {mainNavItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href}>
              <SidebarMenuButton
                isActive={pathname === item.href}
                className={cn(
                  "w-full justify-start",
                  pathname === item.href && "bg-sidebar-accent"
                )}
                tooltip={{
                  children: item.label,
                  className: "bg-primary text-primary-foreground"
                }}
              >
                <item.icon className="size-5" />
                <span className="truncate">{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
      <div className="mt-auto">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href={footerNavItem.href}>
              <SidebarMenuButton
                isActive={pathname === footerNavItem.href}
                className={cn(
                  "w-full justify-start",
                  pathname === footerNavItem.href && "bg-sidebar-accent"
                )}
                tooltip={{
                  children: footerNavItem.label,
                  className: "bg-primary text-primary-foreground"
                }}
              >
                <footerNavItem.icon className="size-5" />
                <span className="truncate">{footerNavItem.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </>
  );
}
