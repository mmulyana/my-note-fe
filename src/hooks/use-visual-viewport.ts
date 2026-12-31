import { useLayoutEffect, useReducer, type CSSProperties } from "react";

const MARGIN = 8;
const GAP = 6;
const MIN_HEIGHT = 120;

export function useVisualViewport(active: boolean) {
  const [, refresh] = useReducer((tick: number) => tick + 1, 0);

  useLayoutEffect(() => {
    if (!active) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refresh);
    };
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    // note: capture, because scroll events from inner scroll containers don't bubble
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(frame);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [active]);
}

export function placeInViewport(
  anchor: { left: number; top: number; bottom: number },
  width: number,
  height: number,
): CSSProperties {
  const vv = window.visualViewport;
  const minX = (vv?.offsetLeft ?? 0) + MARGIN;
  const maxX = (vv?.offsetLeft ?? 0) + (vv?.width ?? window.innerWidth) - MARGIN;
  const minY = (vv?.offsetTop ?? 0) + MARGIN;
  const maxY = (vv?.offsetTop ?? 0) + (vv?.height ?? window.innerHeight) - MARGIN;

  const below = Math.max(anchor.bottom + GAP, minY);
  const above = Math.min(anchor.top - GAP, maxY);
  const flip = maxY - below < height && above - minY > maxY - below;
  const space = flip ? above - minY : maxY - below;
  const maxHeight = Math.min(height, maxY - minY, Math.max(space, MIN_HEIGHT));

  return {
    left: Math.max(minX, Math.min(anchor.left, maxX - width)),
    width,
    maxHeight,
    // note: flipped with translate, not `bottom`, because browsers disagree on whether the keyboard shrinks the box `bottom` is measured from
    ...(flip
      ? { top: Math.max(above, minY + maxHeight), translate: "0 -100%" }
      : { top: Math.min(below, maxY - maxHeight) }),
  };
}
