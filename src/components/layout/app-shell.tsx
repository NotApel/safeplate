"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  History,
  Home,
  LogOut,
  MessageSquare,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/scan", label: "Scan Label", icon: Camera },
  { href: "/history", label: "Scan History", icon: History },
  { href: "/profile", label: "Allergy Profile", icon: UserCheck },
  { href: "/assistant", label: "AI Assistant", icon: MessageSquare },
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/scan", label: "Scan", icon: Camera, primary: true },
  { href: "/history", label: "History", icon: History },
  { href: "/profile", label: "Profile", icon: UserCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-bold text-foreground"
        >
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <span>SafePlate</span>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="min-h-[44px] text-muted-foreground"
        >
          <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </header>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-60 md:flex-col md:border-r md:border-border md:bg-card">
          <div className="flex h-16 items-center gap-2.5 border-b border-border px-6">
            <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-lg font-bold tracking-tight">SafePlate</span>
          </div>

          <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border p-3">
            <Button
              variant="ghost"
              onClick={handleSignOut}
              className="min-h-[44px] w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 pb-24 md:pl-60 md:pb-10">
          <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-card px-2 py-1.5 md:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[44px] min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-xs font-medium ${
                item.primary
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : isActive
                    ? "text-primary"
                    : "text-muted-foreground"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
