"use client";

import React from "react";
import * as SubframeUtils from "../utils";

export interface SignalBadgeRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  text?: React.ReactNode;
  signal?: "bull" | "bear" | "neutral";
  className?: string;
}

const SignalBadgeRoot = React.forwardRef<HTMLDivElement, SignalBadgeRootProps>(
  function SignalBadgeRoot(
    { text, signal = "bull", className, ...otherProps }: SignalBadgeRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/ac60d3db flex items-center gap-1.5 rounded-small border border-solid border-bull-800 bg-bull-900 px-1.5 py-0.5 group/signal",
          {
            "border border-solid border-rule-strong bg-surface-raised":
              signal === "neutral",
            "border border-solid border-bear-800 bg-bear-900":
              signal === "bear",
          },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <div
          className={SubframeUtils.twClassNames(
            "flex h-1.5 w-1.5 flex-none items-start bg-bull-500",
            {
              "bg-neutral-signal": signal === "neutral",
              "bg-bear-500": signal === "bear",
            }
          )}
        />
        {text ? (
          <span
            className={SubframeUtils.twClassNames(
              "whitespace-nowrap text-caption font-caption text-bull-300",
              {
                "text-subtext-color": signal === "neutral",
                "text-bear-300": signal === "bear",
              }
            )}
          >
            {text}
          </span>
        ) : null}
      </div>
    );
  }
);

export const SignalBadge = SignalBadgeRoot;
