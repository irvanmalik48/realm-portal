"use client";

import { useEffect, useState } from "react";
import { Key } from "@/components/key-cut";
import { ARRIVAL_COOKIE } from "@/lib/arrival";

/**
 * The other half of LeaveWithKey: the server draws the key where the sign-in page left it,
 * and CSS alone uncovers the page and undraws the key, so nothing waits for JavaScript.
 */
export function KeyArrival() {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    document.cookie = `${ARRIVAL_COOKIE}=; path=/; max-age=0`;
  }, []);

  if (!shown) return null;
  return (
    <div
      aria-hidden="true"
      className="key-arrival"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setShown(false);
      }}
    >
      <Key seed="realm" outline className="key-centered" />
    </div>
  );
}
