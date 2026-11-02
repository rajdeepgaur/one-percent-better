"use client";

import { useEffect } from "react";

import { identifyPendoVisitor, type PendoVisitor } from "@/lib/pendo";

type PendoIdentifyProps = {
  visitor: PendoVisitor;
};

export function PendoIdentify({ visitor }: PendoIdentifyProps) {
  useEffect(() => {
    identifyPendoVisitor(visitor);
  }, [visitor]);

  return null;
}
