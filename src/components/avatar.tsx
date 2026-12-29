"use client";

import { useState } from "react";
import { PlainImage } from "@/components/plain-image";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

/** Someone's profile picture, or their initials when there is none or it cannot be loaded. */
export function Avatar({
  name,
  url,
  alt = "",
  className,
}: {
  name: string;
  url: string | null;
  /** Leave out where the name is already next to the picture. */
  alt?: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shape = cn("size-9 shrink-0 rounded-md bg-muted text-xs", className);

  if (!url || url === failedUrl)
    return (
      <span
        aria-hidden="true"
        className={cn(
          shape,
          "inline-flex items-center justify-center font-medium tracking-normal text-muted-foreground",
        )}
      >
        {initials(name)}
      </span>
    );
  return (
    <PlainImage
      key={url}
      // An image can fail before React listens for it
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0) setFailedUrl(url);
      }}
      src={url}
      alt={alt}
      onError={() => setFailedUrl(url)}
      className={cn(shape, "object-cover")}
    />
  );
}
