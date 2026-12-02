"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing-scroll-transitions.module.css";

export function LandingScrollTransitions({
  children,
}: {
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const sections = Array.from(
      root.querySelectorAll<HTMLElement>("[data-landing-section]"),
      (section) => ({ section, value: "" }),
    );
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;

    const update = () => {
      frame = null;
      if (motion.matches) return;
      const viewport = Math.max(1, window.innerHeight);
      const distance = Math.min(420, viewport * 0.52);
      // Measure the wrapper, which stays in the normal flow as its surface moves.
      const positions = sections.map(
        ({ section }) => section.getBoundingClientRect().top,
      );

      sections.forEach((entry, index) => {
        const progress = Math.max(
          0,
          Math.min(1, (viewport - positions[index]) / distance),
        );
        const eased = progress * progress * (3 - 2 * progress);
        const value = progress === 1 ? "" : (1 - eased).toFixed(3);
        if (value === entry.value) return;
        entry.value = value;
        if (value) entry.section.style.setProperty("--landing-entry", value);
        else entry.section.style.removeProperty("--landing-entry");
      });
    };

    const schedule = () => {
      if (!motion.matches && frame === null) {
        frame = window.requestAnimationFrame(update);
      }
    };

    const clear = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      sections.forEach((entry) => {
        entry.section.style.removeProperty("--landing-entry");
        entry.value = "";
      });
    };

    const configure = () => {
      if (motion.matches) clear();
      else schedule();
    };

    const resize =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(schedule)
        : null;
    resize?.observe(root);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    motion.addEventListener("change", configure);
    return () => {
      resize?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      motion.removeEventListener("change", configure);
      clear();
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.landing}>
      {children}
    </div>
  );
}

export function LandingScrollSection({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "50" | "100";
}) {
  return (
    <div data-landing-section className={styles.section} data-tone={tone}>
      <div className={styles.surface}>{children}</div>
    </div>
  );
}
