"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleCheckBig, UserRound, Waypoints } from "lucide-react";

import { cn } from "@/lib/utils";

const tabs = [
  { label: "Today", href: "/app/today", icon: CircleCheckBig },
  { label: "My Journey", href: "/app/journey", icon: Waypoints },
  { label: "Profile", href: "/app/profile", icon: UserRound },
] as const;

export function BottomTabNav() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    tabs
      .filter((tab) => tab.href !== pathname)
      .forEach((tab) => {
        router.prefetch(tab.href);
      });
  }, [pathname, router]);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2 backdrop-blur"
    >
      <div className="mx-auto grid w-full max-w-md grid-cols-3 gap-2">
        {tabs.map((tab) => {
          const isActive =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch
              scroll={false}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl px-2 py-2 text-xs font-medium transition-colors",
                isActive
                  ? "bg-accent text-brand-strong"
                  : "text-muted hover:bg-surface hover:text-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="mb-1 size-4" aria-hidden="true" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
