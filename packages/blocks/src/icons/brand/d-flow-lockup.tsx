/**
 * Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE.txt file for details.
 */

import * as React from "react";

export type DFlowLockupProps = React.ComponentPropsWithoutRef<"svg"> & {
  markColor?: string;
};

export function DFlowLockup({
  width = "108",
  height = "28",
  className,
  color = "currentColor",
  markColor = "#0A84DC",
  ...props
}: DFlowLockupProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="12 10 300 78"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="DFlow"
      className={className}
      {...props}
    >
      <g fill={markColor}>
        <path d="M71 12h17L77 60C73.4 76.2 61.2 86 43 86H13l3.6-15.5H43c9.7 0 16.3-5.6 18.5-15.2Z" />
        <path d="m13.8 64 2.4-10.4C19.3 39.8 30.4 31 45 31h15.5l-3.6 15.5H45.3c-6.7 0-11 3.5-12.6 10.3L31 64Z" />
      </g>
      <g fill={color} transform="translate(100 10)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7 9h19c14.8 0 23.5 9.6 23.5 26.5S40.8 62 26 62H7Zm9.2 8v37h9.4c9.2 0 14.5-6.6 14.5-18.5S34.8 17 25.6 17Z"
        />
        <path d="M58 9h33.5v8H67.2v15h21.3v7.8H67.2V62H58Zm41 0h9.2v53H99Z" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M134 24c11.4 0 19.3 8 19.3 19.4 0 11.6-7.9 19.4-19.3 19.4-11.3 0-19.2-7.8-19.2-19.4 0-11.4 7.9-19.4 19.2-19.4Zm0 7.9c-6 0-9.9 4.5-9.9 11.5 0 7.1 3.9 11.6 9.9 11.6s10-4.5 10-11.6c0-7-4-11.5-10-11.5Z"
        />
        <path d="M155 25h9.2l7.1 25.4 7.6-25.4h7.8l7.7 25.4 7.1-25.4h9l-11.6 37h-8.5l-7.7-24.1-7.9 24.1h-8.4Z" />
      </g>
    </svg>
  );
}
