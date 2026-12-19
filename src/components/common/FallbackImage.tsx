"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface FallbackImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  alt?: string;
  fallbackSrc?: string;
}

export function FallbackImage({
  src,
  alt = "Product Image",
  fallbackSrc = "/images/image.png",
  className,
  onError,
  ...props
}: FallbackImageProps) {
  return (
    <img
      {...props}
      src={src || fallbackSrc}
      alt={alt}
      onError={(e) => {
        const target = e.currentTarget;
        if (!target.src.endsWith(fallbackSrc)) {
          target.src = fallbackSrc;
        }
        onError?.(e);
      }}
      className={cn("h-full w-full object-cover rounded-2xl", className)}
    />
  );
}
