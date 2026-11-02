"use client";

import { useEffect } from "react";

import { trackPendoEvent } from "@/lib/pendo";

type TimezoneCaptureProps = {
  currentTimezone: string;
};

// Module-level guard so remounts don't re-report the same timezone change
// (at most one success and one failure per change per browser session).
const trackedTimezoneChanges = new Set<string>();

export function TimezoneCapture({ currentTimezone }: TimezoneCaptureProps) {
  useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!detectedTimezone || detectedTimezone === currentTimezone) {
      return;
    }

    const trackTimezoneUpdate = (success: boolean) => {
      const changeKey = `${currentTimezone}->${detectedTimezone}:${success}`;
      if (trackedTimezoneChanges.has(changeKey)) {
        return;
      }
      trackedTimezoneChanges.add(changeKey);

      // Pendo: background profile timezone sync (drives local entry date + streaks).
      trackPendoEvent("timezone_auto_updated", {
        previous_timezone: currentTimezone,
        detected_timezone: detectedTimezone,
        success,
      });
    };

    fetch("/api/profile/timezone", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ timezone: detectedTimezone }),
    })
      .then((response) => {
        trackTimezoneUpdate(response.ok);
      })
      .catch(() => {
        // Non-blocking best-effort update.
        trackTimezoneUpdate(false);
      });
  }, [currentTimezone]);

  return null;
}
