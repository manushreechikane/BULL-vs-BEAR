"use client";

import type { EvidenceItem } from "@/lib/api/types";
import { directionLabel, familyLabel, fmtDateLong, fmtDateShort, reasonText } from "@/lib/client/format";
import { SignalBadge } from "@/components/ui/SignalBadge";

/**
 * Stock evidence row (design: bull case / bear case lists). Shows ID, claim, detail, family badge in
 * the direction colour, source and as-of. Click expands provenance. No score or weight (D-18).
 */
export function StockEvidenceRow({
  id,
  item,
  expanded,
  onToggle,
  highlighted = false,
  last = false,
}: {
  id: string;
  item: EvidenceItem;
  expanded: boolean;
  onToggle: () => void;
  highlighted?: boolean;
  last?: boolean;
}) {
  const dir = directionLabel(item.direction);
  return (
    <div className={`flex w-full flex-col items-start ${last ? "" : "border-b border-solid border-rule"} ${expanded ? "bg-surface-raised" : highlighted ? "bg-surface-raised" : ""}`}>
      <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-raised">
        <span className="w-7 flex-none pt-0.5 text-figure font-figure text-muted-font">{id}</span>
        <span className="flex min-w-0 grow shrink basis-0 flex-col items-start gap-1">
          <span className="text-body-bold font-body-bold text-default-font">{item.title}</span>
          <span className="text-body font-body text-subtext-color">{item.detail}</span>
          <span className="flex flex-wrap items-center gap-2 pt-0.5">
            <SignalBadge text={`${familyLabel(item.family)} · ${dir.text}`} signal={dir.signal} />
            <span className="text-caption font-caption text-muted-font">
              {item.source.name.split(" (")[0]} · {fmtDateShort(item.as_of)}
            </span>
          </span>
        </span>
      </button>
      {expanded ? (
        <div className="flex w-full flex-wrap items-start gap-x-6 gap-y-2 px-4 pb-3 pl-[56px] mobile:pl-4">
          <Provenance label="Source" value={item.source.name} />
          <Provenance label="As of" value={`${fmtDateLong(item.as_of)} close`} />
          <Provenance label="Fetched" value={item.source.fetched_at ? fmtDateLong(item.source.fetched_at) : "—"} />
          <Provenance label="Method" value={item.source.transformation} />
          <Provenance label="30-day count change" value={reasonText(item.expandable.change_30d_reason ?? "not_in_prototype")} />
          <span className="text-caption font-caption text-subtext-color underline">{item.expandable.provenance_note}</span>
        </div>
      ) : null}
    </div>
  );
}

function Provenance({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex max-w-full flex-col items-start gap-0.5">
      <span className="text-caption font-caption text-muted-font">{label}</span>
      <span className="text-caption font-caption text-default-font">{value}</span>
    </div>
  );
}
