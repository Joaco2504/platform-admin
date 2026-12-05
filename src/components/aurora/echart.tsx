"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { cn } from "cn";
import { usePrefersReducedMotion } from "@/components/aurora/motion/use-reduced-motion";
import {
  AURORA_THEME_DARK,
  AURORA_THEME_LIGHT,
  ensureAuroraThemes,
} from "@/lib/charts/aurora-themes";
import {
  echarts,
  type AuroraChartOption,
  type ECharts,
} from "@/lib/charts/echarts-setup";

const subscribeClientMount = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

export interface EChartProps {
  option: AuroraChartOption;
  className?: string;
  style?: CSSProperties;
  height?: number | string;
  loading?: boolean;
  empty?: boolean;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  notMerge?: boolean;
  ariaLabel?: string;
  onChartReady?: (instance: ECharts) => void;
  onEvents?: Record<string, (params: unknown) => void>;
}

function applyReducedMotion(
  option: AuroraChartOption,
  reducedMotion: boolean
): AuroraChartOption {
  if (!reducedMotion) {
    return {
      animationDuration: 420,
      animationDurationUpdate: 260,
      animationEasing: "cubicOut",
      ...option,
    };
  }

  const nextSeries = Array.isArray(option.series)
    ? option.series.map((seriesItem) => ({
        ...seriesItem,
        animation: false,
      }))
    : option.series
      ? {
          ...option.series,
          animation: false,
        }
      : undefined;

  return {
    ...option,
    ...(nextSeries !== undefined ? { series: nextSeries } : {}),
    animation: false,
    animationDuration: 0,
    animationDurationUpdate: 0,
  };
}

export function EChart({
  option,
  className,
  style,
  height = 280,
  loading = false,
  empty = false,
  emptyMessage = "No hay datos para el rango seleccionado.",
  emptyAction,
  notMerge = true,
  ariaLabel,
  onChartReady,
  onEvents,
}: EChartProps) {
  const mounted = useSyncExternalStore(
    subscribeClientMount,
    getClientMounted,
    getServerMounted
  );
  const { resolvedTheme } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<ECharts | null>(null);
  const onChartReadyRef = useRef(onChartReady);

  useEffect(() => {
    onChartReadyRef.current = onChartReady;
  }, [onChartReady]);

  const themeName =
    resolvedTheme === "dark" ? AURORA_THEME_DARK : AURORA_THEME_LIGHT;
  const shouldRenderCanvas = mounted && !loading && !empty;

  const resolvedOption = useMemo(
    () => applyReducedMotion(option, prefersReducedMotion),
    [option, prefersReducedMotion]
  );

  // Ciclo de vida de la instancia ECharts y ResizeObserver
  useEffect(() => {
    if (!shouldRenderCanvas) {
      return;
    }

    const container = containerRef.current;
    if (!container) {
      return;
    }

    ensureAuroraThemes();

    const instance = echarts.init(container, themeName, {
      renderer: "canvas",
    });
    instanceRef.current = instance;
    onChartReadyRef.current?.(instance);

    let resizeFrame = 0;
    const scheduleResize = () => {
      if (resizeFrame) {
        window.cancelAnimationFrame(resizeFrame);
      }
      resizeFrame = window.requestAnimationFrame(() => {
        if (!instance.isDisposed()) {
          instance.resize();
        }
      });
    };

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleResize)
        : null;
    observer?.observe(container);

    return () => {
      if (resizeFrame) {
        window.cancelAnimationFrame(resizeFrame);
      }
      observer?.disconnect();
      if (!instance.isDisposed()) {
        instance.dispose();
      }
      if (instanceRef.current === instance) {
        instanceRef.current = null;
      }
    };
  }, [shouldRenderCanvas, themeName]);

  // Aplicación de opciones y eventos sin recrear el canvas
  useEffect(() => {
    const instance = instanceRef.current;
    if (!shouldRenderCanvas || !instance || instance.isDisposed()) {
      return;
    }

    instance.setOption(resolvedOption, { notMerge });

    if (!onEvents) {
      return;
    }

    const entries = Object.entries(onEvents);
    for (const [eventName, handler] of entries) {
      instance.on(eventName, handler);
    }

    return () => {
      if (instance.isDisposed()) {
        return;
      }
      for (const [eventName, handler] of entries) {
        instance.off(eventName, handler);
      }
    };
  }, [notMerge, onEvents, resolvedOption, shouldRenderCanvas, themeName]);

  const resolvedHeight =
    typeof height === "number" ? `${height}px` : height;

  if (!mounted || loading) {
    return (
      <div
        role="status"
        aria-label="Cargando gráfico"
        className={cn(
          "relative w-full overflow-hidden rounded-xl bg-muted/65",
          !prefersReducedMotion && "animate-pulse",
          className
        )}
        style={{ height: resolvedHeight, ...style }}
      >
        <div className="flex h-full flex-col justify-between p-4">
          <div className="h-3 w-28 rounded-md bg-border/70" />
          <div className="flex flex-1 items-end gap-2.5 pt-6 pb-2">
            <div className="h-[36%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[58%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[46%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[74%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[62%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[82%] flex-1 rounded-t-md bg-border/60" />
            <div className="h-[54%] flex-1 rounded-t-md bg-border/60" />
          </div>
          <div className="flex justify-between gap-4">
            <div className="h-2.5 w-10 rounded bg-border/60" />
            <div className="h-2.5 w-10 rounded bg-border/60" />
            <div className="h-2.5 w-10 rounded bg-border/60" />
          </div>
        </div>
      </div>
    );
  }

  if (empty) {
    return (
      <div
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/35 px-4 text-center",
          className
        )}
        style={{ height: resolvedHeight, ...style }}
      >
        <p className="max-w-sm text-sm text-muted-foreground">{emptyMessage}</p>
        {emptyAction ? <div className="pt-1">{emptyAction}</div> : null}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      className={cn("w-full", className)}
      style={{ height: resolvedHeight, ...style }}
    />
  );
}
