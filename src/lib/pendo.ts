export type PendoTrackProperties = Record<string, string | number | boolean | null>;

type PendoAgent = {
  track: (eventName: string, properties?: PendoTrackProperties) => void;
};

declare global {
  interface Window {
    pendo?: PendoAgent;
  }
}

/**
 * Sends a client-side Pendo Track Event.
 * No-ops when the Pendo agent is not loaded, and never throws so
 * analytics can't break the product flow.
 */
export function trackPendoEvent(eventName: string, properties?: PendoTrackProperties) {
  if (typeof window === "undefined") {
    return;
  }

  const pendo = window.pendo;
  if (!pendo || typeof pendo.track !== "function") {
    return;
  }

  try {
    pendo.track(eventName, properties);
  } catch {
    // Analytics is best-effort.
  }
}
