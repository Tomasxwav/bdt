"use client";

import { useEffect } from "react";

/** Lanza confeti al montar (respeta "reducir movimiento" del sistema). */
export function Celebration() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const colors = ["#0b6e4f", "#f5b700", "#dff3ea", "#ffffff"];

    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 }, colors });
      setTimeout(() => {
        if (cancelled) return;
        confetti({ particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.6 }, colors });
        confetti({ particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.6 }, colors });
      }, 350);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
