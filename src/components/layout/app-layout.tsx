'use client';

import type { PropsWithChildren } from "react";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Header } from "@/components/layout/header";
import { Nav } from "@/components/nav";
import Link from 'next/link';
import { AuthGuard } from "@/components/auth/auth-guard";
import { Logo } from "@/components/logo";

export default function AppLayout({ children }: PropsWithChildren) {
  const pathname = usePathname();

  if (pathname === '/login') {
      return <>{children}</>;
  }
  
  return (
    <AuthGuard>
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <Link href="/" className="flex flex-col items-center gap-2 font-semibold text-sidebar-foreground group-data-[collapsible=icon]:justify-center">
              <Logo width={100} height={100} />
              <span className="text-2xl group-data-[collapsible=icon]:hidden">PropIQ</span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <Nav />
          </SidebarContent>
          <SidebarFooter>
            <SidebarSeparator />
            <div className="group-data-[collapsible=icon]:hidden text-xs text-sidebar-foreground/70 space-y-1">
              <p><span className="font-semibold">CLIENT:</span> Ramwall Group</p>
              <p><span className="font-semibold">Subscription:</span> <span className="font-medium text-green-400">Active</span></p>
            </div>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <div className="flex h-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto p-4 md:p-6">
              <div className="mx-auto w-full max-w-7xl">
                {children}
              </div>
            </main>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  );
}
