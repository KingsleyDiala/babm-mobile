/**
 * Stripe Terminal Types
 * Shared types for Stripe Terminal hooks
 */

export type TerminalConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "discovering"
  | "error";

export type PaymentCollectionStatus =
  | "idle"
  | "creating"
  | "collecting"
  | "processing"
  | "capturing"
  | "succeeded"
  | "failed"
  | "canceled";
