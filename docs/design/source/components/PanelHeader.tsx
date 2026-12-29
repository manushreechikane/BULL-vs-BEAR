"use client";

import React from "react";
import * as SubframeUtils from "../utils";

export interface PanelHeaderRootProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const PanelHeaderRoot = React.forwardRef<HTMLDivElement, PanelHeaderRootProps>(
  function PanelHeaderRoot(
    { title, meta, actions, className, ...otherProps }: PanelHeaderRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-3",
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <div className="flex grow shrink-0 basis-0 gap-2 items-baseline">
          {title ? (
            <span className="text-heading-3 font-heading-3 text-default-font">
              {title}
            </span>
          ) : null}
          {meta ? (
            <span className="text-caption font-caption text-muted-font">
              {meta}
            </span>
          ) : null}
        </div>
        {actions ? (
          <div className="flex items-center gap-1">{actions}</div>
        ) : null}
      </div>
    );
  }
);

export const PanelHeader = PanelHeaderRoot;
