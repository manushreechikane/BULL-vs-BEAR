"use client";

import React from "react";

export type SignalKind = "bull" | "bear" | "neutral";

export function SignalBadge({
  text,
  signal = "bull",
  className = "",
}: {
  text?: React.ReactNode;
  signal?: SignalKind;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-small border border-solid px-1.5 py-0.5 ${
        signal === "neutral" ? "border-rule-strong bg-surface-raised" : signal === "bear" ? "border-bear-800 bg-bear-900" : "border-bull-800 bg-bull-900"
      } ${className}`}
    >
      <div className={`flex h-1.5 w-1.5 flex-none items-start ${signal === "neutral" ? "bg-neutral-signal" : signal === "bear" ? "bg-bear-500" : "bg-bull-500"}`} />
      {text ? (
        <span className={`whitespace-nowrap text-caption font-caption ${signal === "neutral" ? "text-subtext-color" : signal === "bear" ? "text-bear-300" : "text-bull-300"}`}>
          {text}
        </span>
      ) : null}
    </div>
  );
}
