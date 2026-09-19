"use client";

import * as React from "react";
import { Label as RadixLabel } from "radix-ui";

import { cnType } from "@/lib/utils";

function Label({
  className,
  ...props
}: React.ComponentProps<typeof RadixLabel.Root>) {
  return (
    <RadixLabel.Root
      data-slot="label"
      className={cnType(
        "text-helper",
        "font-medium text-stone-800 select-none",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
