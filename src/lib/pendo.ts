// Client-side helpers for the Novus by Pendo web agent. The agent itself is loaded
// and initialized (anonymously, exactly once) by the scripts in src/app/layout.tsx.

export type PendoVisitor = {
  id: string;
  email?: string;
  full_name?: string;
  timezone?: string;
  createdAt?: string;
  updatedAt?: string;
  currentStreak: number;
  longestStreak: number;
  lastEntryDate?: string;
};

export function identifyPendoVisitor(visitor: PendoVisitor) {
  window.pendo?.identify({ visitor });
}

export function clearPendoSession() {
  window.pendo?.clearSession?.();
}
