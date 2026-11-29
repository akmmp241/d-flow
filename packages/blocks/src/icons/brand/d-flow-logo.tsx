/**
 * Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE.txt file for details.
 */

import * as React from "react";

export type DFlowLogoProps = React.ComponentPropsWithoutRef<"svg">;

export function DFlowLogo({ width = "80", height = "80", className, color = "#0A84DC", ...props }: DFlowLogoProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="d-flow"
      className={className}
      {...props}
    >
      <g fill={color}>
        <path d="M71 12h17L77 60C73.4 76.2 61.2 86 43 86H13l3.6-15.5H43c9.7 0 16.3-5.6 18.5-15.2Z" />
        <path d="m13.8 64 2.4-10.4C19.3 39.8 30.4 31 45 31h15.5l-3.6 15.5H45.3c-6.7 0-11 3.5-12.6 10.3L31 64Z" />
      </g>
    </svg>
  );
}
