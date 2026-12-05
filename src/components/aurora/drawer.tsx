"use client";

import type { ReactNode, RefObject } from "react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "cn";
import { IconButton } from "@/components/aurora/icon-button";

const subscribeClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  headerContent?: ReactNode;
  footer?: ReactNode;
  side?: "left" | "right";
  widthClassName?: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
  children: ReactNode;
}

export function Drawer({
  open,
  onOpenChange,
  ariaLabel,
  title,
  subtitle,
  headerContent,
  footer,
  side = "left",
  widthClassName = "w-[296px] max-w-[86vw]",
  returnFocusRef,
  className,
  children,
}: DrawerProps) {
  const mounted = useSyncExternalStore(
    subscribeClient,
    getClientSnapshot,
    getServerSnapshot
  );
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    if (open) {
      wasOpenRef.current = true;
      previousActiveRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const focusFrame = window.requestAnimationFrame(() => {
        if (closeButtonRef.current) {
          closeButtonRef.current.focus({ preventScroll: true });
        } else {
          panelRef.current?.focus({ preventScroll: true });
        }
      });

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onOpenChange(false);
          return;
        }

        if (event.key !== "Tab" || !panelRef.current) {
          return;
        }

        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          panelRef.current.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement;

        if (event.shiftKey) {
          if (current === first || current === panelRef.current) {
            event.preventDefault();
            last.focus();
          }
        } else if (current === last) {
          event.preventDefault();
          first.focus();
        }
      };

      document.addEventListener("keydown", handleKeyDown);

      return () => {
        window.cancelAnimationFrame(focusFrame);
        document.body.style.overflow = prevOverflow;
        document.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = returnFocusRef?.current ?? previousActiveRef.current;
      if (target && target.isConnected) {
        window.requestAnimationFrame(() => {
          target.focus({ preventScroll: true });
        });
      }
      previousActiveRef.current = null;
    }
  }, [mounted, onOpenChange, open, returnFocusRef]);

  if (!mounted) {
    return null;
  }

  const closedTranslate =
    side === "right" ? "translate-x-full" : "-translate-x-full";
  const sidePosition = side === "right" ? "right-0 border-l" : "left-0 border-r";

  return createPortal(
    <div
      data-slot="aurora-drawer-root"
      data-state={open ? "open" : "closed"}
      aria-hidden={!open}
      inert={!open ? true : undefined}
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none"
      )}
    >
      {/* Backdrop translúcido */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className={cn(
          "fixed inset-0 bg-[#0B1020]/45 backdrop-blur-[2px] transition-opacity duration-[var(--duration-normal)] ease-[var(--ease-aurora)] dark:bg-[#050814]/65",
          open ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Panel deslizable */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className={cn(
          "fixed top-0 bottom-0 flex flex-col border-border bg-card text-foreground shadow-[var(--aurora-shadow-lg)] outline-none transition-[transform,visibility] duration-[var(--duration-normal)] ease-[var(--ease-aurora)]",
          sidePosition,
          widthClassName,
          open ? "visible translate-x-0" : `invisible ${closedTranslate}`,
          className
        )}
      >
        {/* Encabezado */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3.5">
          {headerContent ? (
            <div className="min-w-0 flex-1">{headerContent}</div>
          ) : (
            <div className="min-w-0 flex-1">
              {title ? (
                <div className="truncate font-display text-sm font-bold text-foreground">
                  {title}
                </div>
              ) : null}
              {subtitle ? (
                <div className="truncate text-xs text-muted-foreground">
                  {subtitle}
                </div>
              ) : null}
            </div>
          )}

          <IconButton
            ref={closeButtonRef}
            icon="close"
            size="sm"
            variant="ghost"
            label="Cerrar menú"
            onClick={() => onOpenChange(false)}
          />
        </div>

        {/* Contenido scrollable */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {children}
        </div>

        {/* Pie opcional */}
        {footer ? (
          <div className="shrink-0 border-t border-border bg-secondary/45 px-4 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
