// Global typings for the Novus by Pendo web agent, loaded by the install snippet in
// src/app/layout.tsx.

type PendoMetadataValue = string | number | boolean | string[] | undefined;

type PendoMetadata = { id: string } & Record<string, PendoMetadataValue>;

type PendoOptions = {
  visitor: PendoMetadata;
  account?: PendoMetadata;
};

interface PendoAgent {
  initialize(options: PendoOptions): void;
  identify(options: PendoOptions): void;
  // Not stubbed by the install snippet, so it only exists once the agent has loaded.
  clearSession?: () => void;
}

interface Window {
  pendo?: PendoAgent;
}
