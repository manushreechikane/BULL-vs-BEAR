"use client";

import type { EvidenceItem } from "@/lib/api/types";
import { directionLabel, fmtDateLong, fmtDateShort, reasonText } from "@/lib/client/format";
import { SignalBadge } from "./SignalBadge";

/**
 * Evidence row per contract §5.6: direction badge, title, detail, provenance (source · as-of).
 * No score, no weight, no score-length bar (D-18). Clicking expands provenance.
 */
export function EvidenceItemRow({
  item,
  expanded,
  onToggle,
  last = false,
}: {
  item: EvidenceItem;
  expanded: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  const dir = directionLabel(item.direction);
  return (
    <div className={`flex w-full flex-col items-start ${last ? "" : "border-b border-solid border-rule"} ${expanded ? "bg-surface-raised rounded-small" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 px-2 py-2 text-left hover:bg-surface-raised"
      >
        <span className="flex w-[72px] flex-none items-center pt-0.5">
          <SignalBadge text={dir.text} signal={dir.signal} />
        </span>
        <span className="flex min-w-0 grow shrink basis-0 flex-col items-start gap-0.5">
          <span className="text-body-bold font-body-bold text-default-font">{item.title}</span>
          <span className="text-caption font-caption text-subtext-color">{item.detail}</span>
        </span>
        <span className="flex-none whitespace-nowrap text-caption font-caption text-muted-font mobile:hidden">
          {item.source.name} · {fmtDateShort(item.as_of)}
        </span>
      </button>
      {expanded ? (
        <div className="flex w-full flex-wrap items-start gap-x-6 gap-y-2 px-2 pb-3 pl-[84px] mobile:pl-2">
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-caption font-caption text-muted-font">Source</span>
            <span className="text-caption font-caption text-default-font">{item.source.name}</span>
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-caption font-caption text-muted-font">As of</span>
            <span className="text-caption font-caption text-default-font">{fmtDateLong(item.as_of)} close</span>
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-caption font-caption text-muted-font">Method</span>
            <span className="text-caption font-caption text-default-font">{item.source.transformation}</span>
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-caption font-caption text-muted-font">30-day count change</span>
            <span className="text-caption font-caption text-subtext-color">{reasonText(item.expandable.change_30d_reason ?? "not_in_prototype")}</span>
          </div>
          <span className="text-caption font-caption text-subtext-color underline">{item.expandable.provenance_note}</span>
        </div>
      ) : null}
    </div>
  );
}
