"use client";

import { useEffect } from "react";

// A little faster than the way in, since someone is waiting for the next page
const RATE = -1.6;
const LONGEST_WAIT_MS = 1500;

/** After a sign-in: runs the key's trace backwards from wherever it is, then opens `href`. */
export function LeaveWithKey({ href }: { href: string }) {
  useEffect(() => {
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      window.location.assign(href);
    };

    // With reduced motion there is no animation, so this leaves at once
    const animations = [
      ...document.querySelectorAll(".key-trace, .key-groove"),
    ].flatMap((part) => part.getAnimations());
    for (const animation of animations) {
      animation.playbackRate = RATE;
      animation.play();
    }
    Promise.allSettled(animations.map((a) => a.finished)).then(leave);
    // Browsers pause animations in tabs that are out of view
    const timer = setTimeout(leave, LONGEST_WAIT_MS);

    // Coming back with the Back button: the link is used up, so ask for the current state
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      left = true;
      clearTimeout(timer);
      window.removeEventListener("pageshow", onShow);
    };
  }, [href]);

  return (
    <>
      <p role="status" className="sr-only">
        Signed in. Opening the next page.
      </p>
      <noscript>
        <a href={href} className="mt-6 block text-center text-sm underline">
          You&apos;re signed in. Continue
        </a>
      </noscript>
    </>
  );
}
