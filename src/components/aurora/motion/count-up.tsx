"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "cn";
import { usePrefersReducedMotion } from "@/components/aurora/motion/use-reduced-motion";

export interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  delay?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  startWhenVisible?: boolean;
  className?: string;
}

function inferDecimals(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value)) {
    return 0;
  }
  const parts = String(value).split(".");
  return parts[1] ? Math.min(parts[1].length, 4) : 0;
}

function easeOutExpo(progress: number): number {
  return progress >= 1 ? 1 : 1 - Math.pow(2, -10 * progress);
}

export function CountUp({
  to,
  from = 0,
  duration = 680,
  delay = 0,
  decimals,
  prefix = "",
  suffix = "",
  locale = "es-AR",
  startWhenVisible = true,
  className,
}: CountUpProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const displayRef = useRef<HTMLSpanElement | null>(null);
  const previousToRef = useRef<number | null>(null);
  const hasAnimatedOnceRef = useRef(false);

  const safeTo = Number.isFinite(to) ? to : 0;
  const safeFrom = Number.isFinite(from) ? from : 0;
  const resolvedDecimals =
    typeof decimals === "number"
      ? Math.max(0, Math.min(decimals, 6))
      : Math.max(inferDecimals(safeTo), inferDecimals(safeFrom));

  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: resolvedDecimals,
        maximumFractionDigits: resolvedDecimals,
      }),
    [locale, resolvedDecimals]
  );

  const formattedFinal = `${prefix}${formatter.format(safeTo)}${suffix}`;

  useEffect(() => {
    const node = displayRef.current;
    if (!node) {
      return;
    }

    const startValue =
      previousToRef.current !== null && hasAnimatedOnceRef.current
        ? previousToRef.current
        : safeFrom;

    previousToRef.current = safeTo;

    if (
      prefersReducedMotion ||
      duration <= 0 ||
      startValue === safeTo
    ) {
      node.textContent = formattedFinal;
      hasAnimatedOnceRef.current = true;
      return;
    }

    let frameId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let observer: IntersectionObserver | null = null;
    let cancelled = false;

    const runAnimation = () => {
      if (cancelled) {
        return;
      }

      hasAnimatedOnceRef.current = true;
      node.textContent = `${prefix}${formatter.format(startValue)}${suffix}`;
      const startTime = performance.now();

      const step = (now: number) => {
        if (cancelled) {
          return;
        }
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutExpo(progress);
        const current = startValue + (safeTo - startValue) * eased;

        node.textContent =
          progress >= 1
            ? formattedFinal
            : `${prefix}${formatter.format(current)}${suffix}`;

        if (progress < 1) {
          frameId = window.requestAnimationFrame(step);
        }
      };

      frameId = window.requestAnimationFrame(step);
    };

    const scheduleAnimation = () => {
      if (delay > 0) {
        timeoutId = setTimeout(runAnimation, delay);
      } else {
        runAnimation();
      }
    };

    if (
      !startWhenVisible ||
      hasAnimatedOnceRef.current ||
      typeof IntersectionObserver === "undefined"
    ) {
      scheduleAnimation();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer?.disconnect();
            observer = null;
            scheduleAnimation();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(node);
    }

    return () => {
      cancelled = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      observer?.disconnect();
    };
  }, [
    delay,
    duration,
    formattedFinal,
    formatter,
    prefersReducedMotion,
    prefix,
    safeFrom,
    safeTo,
    startWhenVisible,
    suffix,
  ]);

  return (
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      <span className="sr-only">{formattedFinal}</span>
      <span ref={displayRef} aria-hidden="true">
        {formattedFinal}
      </span>
    </span>
  );
}
