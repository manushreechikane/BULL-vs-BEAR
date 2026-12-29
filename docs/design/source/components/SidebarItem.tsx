"use client";

import React from "react";
import * as SubframeUtils from "../utils";

export interface SidebarItemRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  meta?: React.ReactNode;
  selected?: boolean;
  className?: string;
}

const SidebarItemRoot = React.forwardRef<HTMLDivElement, SidebarItemRootProps>(
  function SidebarItemRoot(
    {
      label,
      meta,
      selected = false,
      className,
      ...otherProps
    }: SidebarItemRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/d8a47815 flex h-8 w-full cursor-pointer items-center gap-2 rounded-medium px-3 group/sidebar hover:bg-surface-hover",
          { "bg-surface-raised": selected },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        {label ? (
          <span
            className={SubframeUtils.twClassNames(
              "grow shrink-0 basis-0 text-body font-body text-subtext-color group-hover/d8a47815:text-default-font",
              { "text-body-bold font-body-bold text-default-font": selected }
            )}
          >
            {label}
          </span>
        ) : null}
        {meta ? (
          <span className="text-figure font-figure text-muted-font">
            {meta}
          </span>
        ) : null}
      </div>
    );
  }
);

export const SidebarItem = SidebarItemRoot;
