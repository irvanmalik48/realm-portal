import { cn } from "@/lib/utils";

const DEPTHS = 5;

/** FNV-1a, so the same seed always gives the same cut. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return (h ^ (h >>> 15)) >>> 0;
}

type Point = [x: number, y: number];

/** The toothed edge of a blade, left to right: one flat notch per cut. */
function teeth(
  seed: string,
  count: number,
  { x, y, width, step }: { x: number; y: number; width: number; step: number },
): Point[] {
  const inset = width * 0.15;
  return Array.from({ length: count }, (_, i) => {
    const notch = y - (hash(`${i}:${seed}`) % DEPTHS) * step;
    const left = x + i * width;
    return [
      [left + inset, notch],
      [left + width - inset, notch],
    ] as Point[];
  }).flat();
}

const line = (points: Point[]) => points.map(([x, y]) => `L${x} ${y}`).join("");

/** A square crop of the key that belongs to an account, used as its avatar. */
export function KeyTile({
  seed,
  className,
}: {
  seed: string;
  className?: string;
}) {
  const edge = teeth(seed, 4, { x: 0, y: 34, width: 10, step: 3.5 });
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cn("size-9 shrink-0 rounded-md bg-muted", className)}
    >
      <path d={`M0 8V34${line(edge)}L40 34V8Z`} className="fill-primary" />
      <path d="M0 13H40" className="stroke-muted" strokeWidth="1.5" />
    </svg>
  );
}

/** The whole key, cut for one account. */
export function Key({
  seed,
  outline = false,
  className,
}: {
  seed: string;
  /** Draws the key as a line that traces itself once. */
  outline?: boolean;
  className?: string;
}) {
  // The outline runs clockwise, so the teeth are drawn right to left
  const edge = teeth(seed, 8, { x: 112, y: 66, width: 23, step: 4.5 });
  const body = `M82 32H306L318 44L306 66${line(edge.toReversed())}L104 66V72H78A42 42 0 1 1 82 32Z`;
  return (
    <svg
      viewBox="0 0 320 96"
      aria-hidden="true"
      className={cn("h-auto w-full", className)}
    >
      <path
        d={`${body}M36 50A9 9 0 1 0 18 50A9 9 0 1 0 36 50Z`}
        fillRule="evenodd"
        pathLength={1}
        strokeLinejoin="round"
        className={
          outline ? "key-trace fill-primary/10 stroke-primary" : "fill-primary"
        }
      />
      <path
        d="M104 39H304"
        strokeWidth="2"
        className={
          outline ? "stroke-primary/30" : "stroke-primary-foreground/35"
        }
      />
    </svg>
  );
}
