import { useEffect, useRef } from "react";

/**
 * Calls `onIntersect` whenever the returned ref's element scrolls into view.
 * Used to drive infinite scrolling sentinels.
 */
export function useIntersection(
  onIntersect: () => void,
  options?: { enabled?: boolean; rootMargin?: string },
) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { enabled = true, rootMargin = "600px" } = options ?? {};
  const callbackRef = useRef(onIntersect);
  callbackRef.current = onIntersect;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) callbackRef.current();
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return ref;
}
