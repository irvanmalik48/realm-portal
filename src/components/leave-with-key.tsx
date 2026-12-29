"use client";

import { useEffect } from "react";
import { ARRIVAL_COOKIE, ARRIVAL_MAX_AGE } from "@/lib/arrival";

// Faster than the way in, since someone is waiting for the next page
const RATE = -2;
const LONGEST_WAIT_MS = 2500;

/** Glides the key to the middle of the window while the page around it fades. */
async function centerKey(key: SVGSVGElement) {
  const root = document.documentElement;
  // On wide screens the panel cuts the key off; the glide uncovers the rest of it
  const box = key.getBoundingClientRect();
  const edge = key.closest("section")?.getBoundingClientRect().right;
  const hidden = edge ? Math.max(0, (box.right - edge) / box.width) : 0;
  root.style.setProperty("--key-hidden", `${hidden * 100}%`);
  // Someone quick may get here before the key has drawn itself: finish that on the way
  for (const animation of key.getAnimations({ subtree: true }))
    animation.playbackRate = 3;
  key.style.viewTransitionName = "sign-in-key";
  await document.startViewTransition(() => {
    root.dataset.leaving = "";
    key.classList.add("key-centered");
  }).finished;
}

/** Runs the key's trace backwards from wherever it is. */
async function undrawKey(key: SVGSVGElement) {
  const animations = key.getAnimations({ subtree: true });
  for (const animation of animations) {
    animation.playbackRate = RATE;
    animation.play();
  }
  await Promise.allSettled(animations.map((a) => a.finished));
}

/**
 * After a sign-in: moves the key to the middle, then opens `href`. A page of this portal
 * takes the key over from there (see KeyArrival); for other apps it is undrawn here.
 */
export function LeaveWithKey({
  href,
  toPortal,
}: {
  href: string;
  toPortal: boolean;
}) {
  useEffect(() => {
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      window.location.assign(href);
    };

    const play = async () => {
      const key = document.querySelector<SVGSVGElement>(".key-stage");
      const still = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (!key || still.matches) return;
      if ("startViewTransition" in document) {
        await centerKey(key);
        if (left) return;
        if (toPortal) {
          document.cookie = `${ARRIVAL_COOKIE}=1; path=/; max-age=${ARRIVAL_MAX_AGE}; samesite=lax`;
          return;
        }
      }
      await undrawKey(key);
    };
    play().then(leave, leave);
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
      delete document.documentElement.dataset.leaving;
    };
  }, [href, toPortal]);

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
