"use client";

import type { ReactNode } from "react";
import type { BvbApiError } from "@/lib/api/errors";
import type { AbsenceReason, Meta } from "@/lib/api/types";
import { fmtSession, fmtDateLong, reasonText, staleReasonText } from "@/lib/client/format";
import { SignalBadge } from "./SignalBadge";

/** Loading skeleton at the final size (no spinners inside panels, per interaction spec). */
export function PanelSkeleton({ lines = 4, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`flex w-full flex-col gap-2.5 px-4 py-4 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="skeleton h-3 flex-none rounded-small" style={{ width: `${22 + ((i * 13) % 24)}%` }} />
          <div className="skeleton h-3 grow basis-0 rounded-small" style={{ maxWidth: `${70 - i * 8}%` }} />
        </div>
      ))}
    </div>
  );
}

export function PanelError({ error, onRetry, className = "" }: { error: BvbApiError; onRetry?: () => void; className?: string }) {
  const d = error.detail;
  return (
    <div className={`flex w-full flex-col items-start gap-1.5 px-4 py-4 mobile:px-3 ${className}`} role="alert">
      <div className="flex flex-wrap items-center gap-2">
        <SignalBadge text="Error" signal="neutral" />
        <span className="text-caption font-caption text-muted-font">
          {d.code}
          {d.status ? ` · HTTP ${d.status}` : ""}
        </span>
      </div>
      <span className="text-body font-body text-default-font">{d.message}</span>
      {d.retryable && onRetry ? (
        <button type="button" onClick={onRetry} className="rounded-small text-body font-body text-subtext-color underline hover:text-default-font">
          Retry
        </button>
      ) : null}
    </div>
  );
}

/** Panel-level stale banner (contract §8). Session wording for bhavcopy data, filing wording for fundamentals. */
export function StaleBanner({ meta, label }: { meta: Meta; label?: string }) {
  if (meta.data_status !== "stale") return null;
  const staleMeta = meta as Meta & { stale_reason: Meta["stale_reason"] };
  if (meta.freshness_basis === "disclosure") {
    const isMissing = staleMeta.stale_reason === "disclosure_missing";
    const latest = meta.disclosure?.latest_announcement_loaded ? fmtDateLong(meta.disclosure.latest_announcement_loaded) : "an earlier filing";
    return (
      <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-solid border-rule-strong bg-surface-raised px-4 py-2" role="status">
        <SignalBadge text="Stale" signal="neutral" />
        <span className="text-caption font-caption text-default-font">
          {isMissing ? "Newer filing not yet loaded" : `Fundamentals check overdue · last checked ${meta.disclosure?.last_refreshed_at ? fmtDateLong(meta.disclosure.last_refreshed_at) : "unknown"}`}
          {" · "}
          showing data as disclosed on {latest}
        </span>
      </div>
    );
  }
  return (
    <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-solid border-rule-strong bg-surface-raised px-4 py-2" role="status">
      <SignalBadge text="Stale" signal="neutral" />
      <span className="text-caption font-caption text-default-font">
        Stale data · showing close of {meta.loaded_session ? fmtSession(meta.loaded_session) : "an earlier session"}
        {label ? ` (${label})` : ""} · {meta.sessions_missing} {meta.sessions_missing === 1 ? "session" : "sessions"} missing
      </span>
      <span className="text-caption font-caption text-muted-font">· {staleReasonText(staleMeta.stale_reason)}</span>
      <button type="button" onClick={() => window.location.reload()} className="ml-auto rounded-small text-caption font-caption text-subtext-color underline hover:text-default-font">
        Check again
      </button>
    </div>
  );
}

/** Quiet header note for partial payloads: no stale banner (contract §8). */
export function PartialNote({ meta, className = "" }: { meta: Meta; className?: string }) {
  if (meta.data_status !== "partial") return null;
  const when = meta.freshness_basis === "disclosure" ? "the latest filing snapshot" : meta.expected_session ? fmtSession(meta.expected_session) : "the latest session";
  return (
    <div className={`flex w-full items-center gap-2 border-b border-solid border-rule bg-surface px-4 py-1.5 ${className}`} role="status">
      <span className="text-caption font-caption text-muted-font">
        Partial data · some fields are missing for {when}. Missing fields show their reason; no placeholder values are used.
      </span>
    </div>
  );
}

/** Unavailable / field-absent state. Never a placeholder number. */
export function UnavailableBox({
  reason,
  title,
  note,
  className = "",
  children,
}: {
  reason?: AbsenceReason | null;
  title?: string;
  note?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`flex w-full flex-col items-start gap-1.5 rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5 ${className}`}>
      <SignalBadge text="Unavailable" signal="neutral" />
      <span className="text-body font-body text-default-font">{title ?? reasonText(reason)}</span>
      {note ? <span className="text-caption font-caption text-subtext-color">{note}</span> : null}
      {children}
    </div>
  );
}

/** Inline missing-field line for a single absent value (contract §2.4). */
export function AbsentValue({ reason, compact = false }: { reason?: AbsenceReason | string | null; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${compact ? "" : "text-body font-body"} text-subtext-color`}>
      <span className="inline-block h-1.5 w-1.5 rounded-none bg-neutral-signal" aria-hidden="true" />
      <span className={compact ? "text-caption font-caption" : ""}>{reasonText(reason)}</span>
    </span>
  );
}
