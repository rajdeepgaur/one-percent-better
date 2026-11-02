import { Suspense, type ReactNode } from "react";

import { AppShell } from "@/components/app/app-shell";
import { PendoIdentify } from "@/components/app/pendo-identify";
import { getAuthedContext, getPendoVisitor } from "@/lib/server/app-data";

type AppShellLayoutProps = {
  children: ReactNode;
};

// Identifies the signed-in user to Pendo. Streamed behind Suspense so the extra
// profile/streak lookup never delays the shell or the tab content.
async function PendoVisitorIdentity() {
  const context = await getAuthedContext();
  if (!context) {
    return null;
  }

  const visitor = await getPendoVisitor(context);
  return <PendoIdentify visitor={visitor} />;
}

export default function AppShellLayout({ children }: AppShellLayoutProps) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <Suspense fallback={null}>
        <PendoVisitorIdentity />
      </Suspense>
    </>
  );
}
