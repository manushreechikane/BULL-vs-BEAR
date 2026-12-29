"use client";

import React from "react";

export function PanelHeader({
  title,
  meta,
  actions,
  className = "",
}: {
  title?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-3 ${className}`}>
      <div className="flex min-w-0 grow shrink-0 basis-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {title ? <span className="text-heading-3 font-heading-3 text-default-font">{title}</span> : null}
        {meta ? <span className="text-caption font-caption text-muted-font">{meta}</span> : null}
      </div>
      {actions ? <div className="flex flex-none items-center gap-1">{actions}</div> : null}
    </div>
  );
}
