"use client";

import React from "react";
import Link from "next/link";

export function SidebarItem({
  label,
  meta,
  selected = false,
  href,
  onClick,
}: {
  label: React.ReactNode;
  meta?: React.ReactNode;
  selected?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const cls = `flex h-8 w-full cursor-pointer items-center gap-2 rounded-medium px-3 text-left hover:bg-surface-hover ${
    selected ? "bg-surface-raised" : ""
  }`;
  const inner = (
    <>
      <span
        className={`grow shrink-0 basis-0 text-body font-body ${
          selected ? "text-body-bold font-body-bold text-default-font" : "text-subtext-color"
        }`}
      >
        {label}
      </span>
      {meta ? <span className="text-figure font-figure text-muted-font">{meta}</span> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls} aria-current={selected ? "page" : undefined} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={selected}>
      {inner}
    </button>
  );
}
