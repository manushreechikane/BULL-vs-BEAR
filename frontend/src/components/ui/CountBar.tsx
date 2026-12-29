"use client";

/** Stacked for / neutral / against bar. Segment widths follow contract counts; never a score. */
export function CountBar({
  pro,
  neutral,
  con,
  className = "h-2 gap-0.5",
}: {
  pro: number;
  neutral: number;
  con: number;
  className?: string;
}) {
  const total = pro + neutral + con;
  if (total === 0) {
    return <div className={`flex w-full flex-none items-stretch bg-rule ${className}`} aria-label="No evidence items" />;
  }
  return (
    <div className={`flex w-full flex-none items-stretch ${className}`}>
      {pro > 0 ? <div className="flex self-stretch basis-0 bg-bull-500" style={{ flexGrow: pro }} /> : null}
      {neutral > 0 ? <div className="flex self-stretch basis-0 bg-neutral-signal" style={{ flexGrow: neutral }} /> : null}
      {con > 0 ? <div className="flex self-stretch basis-0 bg-bear-500" style={{ flexGrow: con }} /> : null}
    </div>
  );
}
