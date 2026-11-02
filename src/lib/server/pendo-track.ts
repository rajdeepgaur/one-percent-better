const PENDO_DATA_HOST = process.env.PENDO_DATA_HOST || "data.pendo.io";
const PENDO_TRACK_TIMEOUT_MS = 3000;

type PendoServerTrackEvent = {
  event: string;
  visitorId: string;
  accountId: string;
  properties?: Record<string, string | number | boolean | null>;
};

/**
 * Sends a server-side Pendo Track Event via the Pendo Track API.
 * Requires the PENDO_TRACK_EVENT_SECRET environment variable (Pendo
 * Track Event integration key). Failures are logged and swallowed so
 * tracking never breaks the request.
 */
export async function trackPendoServerEvent({
  event,
  visitorId,
  accountId,
  properties,
}: PendoServerTrackEvent) {
  const integrationKey = process.env.PENDO_TRACK_EVENT_SECRET;
  if (!integrationKey) {
    return;
  }

  try {
    const response = await fetch(`https://${PENDO_DATA_HOST}/data/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-pendo-integration-key": integrationKey,
      },
      body: JSON.stringify({
        type: "track",
        event,
        visitorId,
        accountId,
        timestamp: Date.now(),
        properties: properties || {},
      }),
      signal: AbortSignal.timeout(PENDO_TRACK_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(`Pendo track event "${event}" failed with status ${response.status}`);
    }
  } catch (trackError) {
    console.error(`Pendo track event "${event}" failed`, trackError);
  }
}
