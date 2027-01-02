/**
 * Going back to the saved view once the card has been left alone.
 *
 * On a shared wall tablet, whoever turns or zooms the plan leaves it that way
 * for the next person. This is only the delay; the card owns the timer and
 * does exactly what its **Reset view** button does when it runs out.
 */

/** Seconds. Below this the plan would move while someone is still looking at it. */
export const MIN_VIEW_RESET = 5;
/** One hour. */
export const MAX_VIEW_RESET = 3600;

/** The `viewResetAfter` delay in milliseconds; 0 when it is off or unusable. */
export function normalizeViewResetAfter(v: unknown): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return 0;
  return Math.min(Math.max(v, MIN_VIEW_RESET), MAX_VIEW_RESET) * 1000;
}
