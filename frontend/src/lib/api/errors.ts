import type { ApiErrorDetail } from "./types";

/** Error thrown by any BvbApi implementation (mock or HTTP). Mirrors the contract error envelope. */
export class BvbApiError extends Error {
  detail: ApiErrorDetail;

  constructor(detail: ApiErrorDetail) {
    super(detail.message);
    this.name = "BvbApiError";
    this.detail = detail;
  }
}

export function apiError(status: number, code: string, message: string, retryable: boolean): BvbApiError {
  return new BvbApiError({ status, code, message, retryable });
}

export function errorMessage(err: unknown): string {
  if (err instanceof BvbApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Unexpected error.";
}

export function isRetryable(err: unknown): boolean {
  if (err instanceof BvbApiError) return err.detail.retryable;
  return true;
}
