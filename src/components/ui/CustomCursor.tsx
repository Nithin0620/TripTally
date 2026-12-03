"use client";

import { useEffect, useRef, useState } from "react";

const CLICKABLE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, [data-cursor="pointer"]';

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [recMode, setRecMode] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    const params = new URLSearchParams(window.location.search);
    setRecMode(params.has("rec"));
    setEnabled(true);
    document.body.classList.add("has-custom-cursor");

    const onMove = (e: PointerEvent) => {
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      setVisible(true);
      const target = e.target as HTMLElement | null;
      setHovering(Boolean(target?.closest(CLICKABLE_SELECTOR)));
    };

    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.body.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  if (!enabled) return null;

  const baseSize = recMode ? 50 : 26;
  const hoverSize = recMode ? 58 : 38;
  const pressSize = recMode ? 62 : 44;
  const size = pressed ? pressSize : hovering ? hoverSize : baseSize;
  const half = size / 2;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] rounded-full"
      style={{
        width: size,
        height: size,
        marginLeft: -half,
        marginTop: -half,
        opacity: visible ? 1 : 0,
        backgroundColor: pressed
          ? "transparent"
          : hovering
          ? "rgba(72, 62, 68, 0.35)"
          : "rgba(72, 62, 68, 0.55)",
        border: pressed
          ? `${recMode ? 7 : 5}px solid rgba(20, 16, 18, 0.9)`
          : "0px solid transparent",
        transition:
          "width 0.25s var(--out), height 0.25s var(--out), margin 0.25s var(--out), background-color 0.25s var(--out), border 0.25s var(--out), opacity 0.2s ease",
      }}
    />
  );
}
