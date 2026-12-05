"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { usePrefersReducedMotion } from "@/components/aurora/motion/use-reduced-motion";

export interface AnimatedContentProps {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  direction?: "vertical" | "horizontal";
  reverse?: boolean;
  duration?: number;
  delay?: number;
  threshold?: number;
  once?: boolean;
}

export function AnimatedContent({
  children,
  className,
  distance = 10,
  direction = "vertical",
  reverse = false,
  duration = 340,
  delay = 0,
  threshold = 0.08,
  once = true,
}: AnimatedContentProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    const node = containerRef.current;
    if (!node) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      const frameId = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frameId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.some((entry) => entry.isIntersecting);
        if (intersecting) {
          setIsVisible(true);
          if (once) {
            observer.disconnect();
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, prefersReducedMotion, threshold]);

  const revealed = prefersReducedMotion || isVisible;
  const signedDistance = reverse ? -distance : distance;
  const hiddenTransform =
    direction === "horizontal"
      ? `translate3d(${signedDistance}px, 0, 0)`
      : `translate3d(0, ${signedDistance}px, 0)`;

  return (
    <div
      ref={containerRef}
      className={cn(className)}
      style={{
        opacity: revealed ? 1 : 0,
        transform: revealed ? "translate3d(0, 0, 0)" : hiddenTransform,
        transitionProperty: prefersReducedMotion ? "none" : "opacity, transform",
        transitionDuration: prefersReducedMotion ? "0ms" : `${duration}ms`,
        transitionDelay: prefersReducedMotion ? "0ms" : `${delay}ms`,
        transitionTimingFunction: "var(--ease-aurora, cubic-bezier(0.22, 1, 0.36, 1))",
        willChange: revealed || prefersReducedMotion ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

export interface FadeContentProps {
  children: React.ReactNode;
  className?: string;
  blur?: boolean;
  duration?: number;
  delay?: number;
  threshold?: number;
  once?: boolean;
}

export function FadeContent({
  children,
  className,
  blur = false,
  duration = 300,
  delay = 0,
  threshold = 0.08,
  once = true,
}: FadeContentProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    const node = containerRef.current;
    if (!node) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      const frameId = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frameId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.some((entry) => entry.isIntersecting);
        if (intersecting) {
          setIsVisible(true);
          if (once) {
            observer.disconnect();
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, prefersReducedMotion, threshold]);

  const revealed = prefersReducedMotion || isVisible;

  return (
    <div
      ref={containerRef}
      className={cn(className)}
      style={{
        opacity: revealed ? 1 : 0,
        filter:
          blur && !prefersReducedMotion
            ? revealed
              ? "blur(0px)"
              : "blur(4px)"
            : undefined,
        transitionProperty: prefersReducedMotion
          ? "none"
          : blur
            ? "opacity, filter"
            : "opacity",
        transitionDuration: prefersReducedMotion ? "0ms" : `${duration}ms`,
        transitionDelay: prefersReducedMotion ? "0ms" : `${delay}ms`,
        transitionTimingFunction: "var(--ease-aurora, cubic-bezier(0.22, 1, 0.36, 1))",
        willChange: revealed || prefersReducedMotion ? "auto" : "opacity",
      }}
    >
      {children}
    </div>
  );
}
