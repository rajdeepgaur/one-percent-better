import type { ReactNode } from "react";

import { AppShell } from "@/components/app/app-shell";

type AppShellLayoutProps = {
  children: ReactNode;
};

export default function AppShellLayout({ children }: AppShellLayoutProps) {
  return <AppShell>{children}</AppShell>;
}
