"use client";

import { useEffect } from "react";

type TimezoneCaptureProps = {
  currentTimezone: string;
};

export function TimezoneCapture({ currentTimezone }: TimezoneCaptureProps) {
  useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!detectedTimezone || detectedTimezone === currentTimezone) {
      return;
    }

    fetch("/api/profile/timezone", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ timezone: detectedTimezone }),
    }).catch(() => {
      // Non-blocking best-effort update.
    });
  }, [currentTimezone]);

  return null;
}